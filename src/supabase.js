import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function getSignedInUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user ?? null;
}

export function notifyDataChanged() {
  window.dispatchEvent(new Event("ledger-data-changed"));
}

function localGet(key) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function localSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const emptyDay = () => ({
  checkedIds: [],
  mistakes: { conceptual: 0, calculation: 0, selection: 0 },
  note: "",
});

export async function loadDay(key) {
  const user = await getSignedInUser();
  if (!user) return { ...emptyDay(), ...(localGet(`day:${key}`) || {}) };

  const { data, error } = await supabase
    .from("daily_data")
    .select("checked_ids,mistakes,note")
    .eq("user_id", user.id)
    .eq("day_key", key)
    .maybeSingle();

  if (error) throw error;

  return {
    ...emptyDay(),
    ...(data
      ? {
          checkedIds: data.checked_ids || [],
          mistakes: {
            ...emptyDay().mistakes,
            ...(data.mistakes || {}),
          },
          note: data.note || "",
        }
      : {}),
  };
}

export async function saveDay(key, day) {
  const user = await getSignedInUser();
  if (!user) {
    localSet(`day:${key}`, day);
    notifyDataChanged();
    return;
  }

  const { error } = await supabase.from("daily_data").upsert(
    {
      user_id: user.id,
      day_key: key,
      checked_ids: day.checkedIds || [],
      mistakes: day.mistakes || emptyDay().mistakes,
      note: day.note || "",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,day_key" }
  );

  if (error) throw error;
  notifyDataChanged();
}

export async function loadScorecards() {
  const user = await getSignedInUser();
  if (!user) return localGet("scorecards") || [];

  const { data, error } = await supabase
    .from("scorecards")
    .select("week_key,data,updated_at")
    .eq("user_id", user.id)
    .order("week_key", { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    ...(row.data || {}),
    week: row.week_key,
    savedAt: row.updated_at || row.data?.savedAt,
  }));
}

export async function saveScorecards(list) {
  const user = await getSignedInUser();
  if (!user) {
    localSet("scorecards", list);
    notifyDataChanged();
    return;
  }

  const rows = (list || []).map((entry) => ({
    user_id: user.id,
    week_key: entry.week,
    data: entry,
    updated_at: entry.savedAt || new Date().toISOString(),
  }));

  if (rows.length) {
    const { error } = await supabase
      .from("scorecards")
      .upsert(rows, { onConflict: "user_id,week_key" });
    if (error) throw error;
  }

  notifyDataChanged();
}

export async function loadTopicStatus() {
  const user = await getSignedInUser();
  if (!user) return localGet("topic-status-v2") || {};

  const { data, error } = await supabase
    .from("topic_status")
    .select("topic_key,status")
    .eq("user_id", user.id);

  if (error) throw error;

  return Object.fromEntries(
    (data || []).map((row) => [row.topic_key, row.status])
  );
}

export async function saveTopicStatus(map) {
  const user = await getSignedInUser();
  if (!user) {
    localSet("topic-status-v2", map);
    notifyDataChanged();
    return;
  }

  const rows = Object.entries(map || {}).map(([topic_key, status]) => ({
    user_id: user.id,
    topic_key,
    status,
    updated_at: new Date().toISOString(),
  }));

  if (rows.length) {
    const { error } = await supabase
      .from("topic_status")
      .upsert(rows, { onConflict: "user_id,topic_key" });
    if (error) throw error;
  }

  notifyDataChanged();
}

function normalizeLocalNote(note) {
  return {
    id:
      typeof note.id === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(note.id)
        ? note.id
        : crypto.randomUUID(),
    title: note.title || "Untitled",
    body: note.body || "",
    tag: note.tag || "General",
    file_url: note.filePath || note.fileUrl || null,
    file_name: note.fileName || null,
    file_type: note.fileType || null,
    created_at: note.createdAt || new Date().toISOString(),
    updated_at: note.updatedAt || note.createdAt || new Date().toISOString(),
  };
}

async function dbNoteToUi(row) {
  let fileUrl = row.file_url || null;
  // New attachments store the private Storage object path in file_url.
  // Convert that path to a short-lived signed URL for display/download.
  if (fileUrl && !/^https?:\\/\\//i.test(fileUrl) && supabase) {
    const { data } = await supabase.storage.from("note-files").createSignedUrl(fileUrl, 60 * 60);
    fileUrl = data?.signedUrl || null;
  }
  return {
    id: row.id,
    title: row.title,
    body: row.body || "",
    tag: row.tag || "General",
    fileUrl,
    filePath: row.file_url && !/^https?:\\/\\//i.test(row.file_url) ? row.file_url : null,
    fileName: row.file_name || null,
    fileType: row.file_type || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function uploadNoteAttachment(file) {
  const user = await getSignedInUser();
  if (!user) throw new Error("Please sign in before uploading an attachment.");
  if (!file) return null;

  const allowed = file.type === "application/pdf" || file.type.startsWith("image/");
  if (!allowed) throw new Error("Only images and PDF files are supported.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Attachment must be 10 MB or smaller.");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;

  const { error } = await supabase.storage
    .from("note-files")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data, error: urlError } = await supabase.storage
    .from("note-files")
    .createSignedUrl(path, 60 * 60);

  if (urlError) throw urlError;
  return { path, url: data?.signedUrl || null };
}

export async function deleteNoteAttachment(path) {
  if (!supabase || !path) return;
  const user = await getSignedInUser();
  if (!user) return;
  if (!path.startsWith(`${user.id}/`)) throw new Error("You can only delete your own attachment.");
  const { error } = await supabase.storage.from("note-files").remove([path]);
  if (error) throw error;
}

export async function loadNotes() {
  const user = await getSignedInUser();
  if (!user) return localGet("study-notes") || [];

  const { data, error } = await supabase
    .from("notes")
    .select("id,title,body,tag,file_url,file_name,file_type,created_at,updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return await Promise.all((data || []).map(dbNoteToUi));
}

export async function saveNotes(list) {
  const user = await getSignedInUser();
  if (!user) {
    localSet("study-notes", list);
    notifyDataChanged();
    return;
  }

  const rows = (list || []).map(normalizeLocalNote).map((note) => ({
    id: note.id,
    user_id: user.id,
    title: note.title,
    body: note.body,
    tag: note.tag,
    file_url: note.file_url,
    file_name: note.file_name,
    file_type: note.file_type,
    created_at: note.created_at,
    updated_at: note.updated_at,
  }));

  if (rows.length) {
    const { error } = await supabase
      .from("notes")
      .upsert(rows, { onConflict: "id" });
    if (error) throw error;
  }

  // Keep the cloud list in sync with the UI list, including deletions.
  const ids = rows.map((row) => row.id);
  if (ids.length) {
    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("user_id", user.id)
      .not("id", "in", `(${ids.join(",")})`);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("user_id", user.id);
    if (error) throw error;
  }

  notifyDataChanged();
}

export async function migrateLocalDataIfCloudIsEmpty(user) {
  if (!user || !supabase) return;

  const marker = `bankpo-cloud-migrated:${user.id}`;
  if (localStorage.getItem(marker)) return;

  const checks = await Promise.all([
    supabase.from("daily_data").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("topic_status").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("scorecards").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  const hasError = checks.find((r) => r.error);
  if (hasError) throw hasError.error;

  const cloudIsEmpty = checks.every((r) => (r.count || 0) === 0);
  if (!cloudIsEmpty) {
    localStorage.setItem(marker, "1");
    return;
  }

  const dayRows = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith("day:")) continue;
    const value = localGet(key);
    if (!value) continue;
    dayRows.push({
      user_id: user.id,
      day_key: key.slice(4),
      checked_ids: value.checkedIds || [],
      mistakes: value.mistakes || emptyDay().mistakes,
      note: value.note || "",
      updated_at: new Date().toISOString(),
    });
  }

  if (dayRows.length) {
    const { error } = await supabase
      .from("daily_data")
      .upsert(dayRows, { onConflict: "user_id,day_key" });
    if (error) throw error;
  }

  const localTopics = localGet("topic-status-v2") || {};
  const topicRows = Object.entries(localTopics).map(([topic_key, status]) => ({
    user_id: user.id,
    topic_key,
    status,
    updated_at: new Date().toISOString(),
  }));

  if (topicRows.length) {
    const { error } = await supabase
      .from("topic_status")
      .upsert(topicRows, { onConflict: "user_id,topic_key" });
    if (error) throw error;
  }

  const localScorecards = localGet("scorecards") || [];
  const scoreRows = localScorecards
    .filter((entry) => entry.week)
    .map((entry) => ({
      user_id: user.id,
      week_key: entry.week,
      data: entry,
      updated_at: entry.savedAt || new Date().toISOString(),
    }));

  if (scoreRows.length) {
    const { error } = await supabase
      .from("scorecards")
      .upsert(scoreRows, { onConflict: "user_id,week_key" });
    if (error) throw error;
  }

  const localNotes = (localGet("study-notes") || []).map(normalizeLocalNote);
  const noteRows = localNotes.map((note) => ({
    id: note.id,
    user_id: user.id,
    title: note.title,
    body: note.body,
    tag: note.tag,
    file_url: note.file_url,
    file_name: note.file_name,
    file_type: note.file_type,
    created_at: note.created_at,
    updated_at: note.updated_at,
  }));

  if (noteRows.length) {
    const { error } = await supabase
      .from("notes")
      .upsert(noteRows, { onConflict: "id" });
    if (error) throw error;
  }

  localStorage.setItem(marker, "1");
  notifyDataChanged();
}
