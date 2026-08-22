import React, { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft, ChevronRight, Flame, Calendar as CalendarIcon,
  ListChecks, ClipboardList, Check, BookOpen, FileText,
  ChevronDown, ChevronUp, Plus, Trash2, Save, Zap, LogOut
} from "lucide-react";
import AuthScreen from "./AuthScreen";
import InstallAppButton from "./InstallAppButton";
import {
  supabase,
  supabaseConfigured,
  loadDay,
  saveDay,
  loadScorecards,
  saveScorecards,
  loadTopicStatus,
  saveTopicStatus,
  loadNotes,
  saveNotes,
  migrateLocalDataIfCloudIsEmpty,
} from "./supabase";

/* ═══════════════════════════════════════════════════════════════
   MOTIVATIONAL QUOTES — rotates daily
═══════════════════════════════════════════════════════════════ */
const QUOTES = [
  { text: "The bank PO seat is yours. Someone less prepared is also applying today. Outwork them.", author: "Your future self" },
  { text: "Every formula you master today is a question you'll answer in 40 seconds on exam day.", author: "Strategy" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "You don't rise to the level of your goals. You fall to the level of your systems.", author: "James Clear" },
  { text: "One more topic done. One step closer. The gap between you and the cut-off is shrinking.", author: "Progress" },
  { text: "The officer's badge doesn't come to the talented. It goes to the consistent.", author: "Winners" },
  { text: "Small daily improvements are the key to staggering long-term results.", author: "Satya Nadella" },
  { text: "Your violin trains patience. Your maths trains precision. Both make a banker.", author: "Your journey" },
  { text: "Today's study session is tomorrow's confidence in the exam hall.", author: "Certainty" },
  { text: "Don't count the days. Make the days count.", author: "Muhammad Ali" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Anonymous" },
];

function getDailyQuote() {
  const day = Math.floor(Date.now() / 86400000);
  return QUOTES[day % QUOTES.length];
}

/* ═══════════════════════════════════════════════════════════════
   ROUTINE TEMPLATES
═══════════════════════════════════════════════════════════════ */
const TYPES = {
  study: { label: "Study", color: "#E3A53D" },
  break: { label: "Break", color: "#6C93C7" },
  life:  { label: "Life",  color: "#5FB88F" },
};

const TEMPLATES = {
  office: {
    label: "Office day", sub: "Mon · Wed · Fri", targetMin: 120,
    blocks: [
      { id: "o1",  time: "6:45",        title: "Wake up — no phone",                         min: 0,  type: "life"  },
      { id: "o2",  time: "6:45–7:00",   title: "Water, freshen up, light stretch",           min: 15, type: "life"  },
      { id: "o3",  time: "7:00–7:50",   title: "Learn today's concept",                      min: 50, type: "study" },
      { id: "o4",  time: "7:50–8:00",   title: "Break",                                      min: 10, type: "break" },
      { id: "o5",  time: "8:00–8:30",   title: "Practice questions",                         min: 30, type: "study" },
      { id: "o6",  time: "8:30–9:00",   title: "Breakfast + shower",                         min: 30, type: "life"  },
      { id: "o7",  time: "9:00–9:30",   title: "Get ready",                                  min: 30, type: "life"  },
      { id: "o8",  time: "9:30–10:00",  title: "Commute — audio/GK/formulas only",           min: 30, type: "life"  },
      { id: "o9",  time: "10:00–20:30", title: "Work",                                       min: 0,  type: "life"  },
      { id: "o10", time: "20:30–21:00", title: "Dinner",                                     min: 30, type: "life"  },
      { id: "o11", time: "21:00–21:30", title: "Walk — outside, no scrolling",               min: 30, type: "life"  },
      { id: "o12", time: "21:30–22:00", title: "Relax — family / music",                    min: 30, type: "life"  },
      { id: "o13", time: "22:00–22:30", title: "Light revision — formulas, mistake notebook", min: 30, type: "study" },
      { id: "o14", time: "22:30–23:00", title: "Personal time — no studying",               min: 30, type: "life"  },
      { id: "o15", time: "23:15",       title: "Sleep",                                      min: 0,  type: "life"  },
    ],
  },
  wfh: {
    label: "WFH day", sub: "Tue · Thu", targetMin: 180,
    blocks: [
      { id: "w1",  time: "6:45",       title: "Wake up",                                          min: 0,  type: "life"  },
      { id: "w2",  time: "7:00–8:00",  title: "Deep study — concept",                             min: 60, type: "study" },
      { id: "w3",  time: "8:00–8:10",  title: "Break",                                            min: 10, type: "break" },
      { id: "w4",  time: "8:10–9:00",  title: "Deep study — practice",                            min: 50, type: "study" },
      { id: "w5",  time: "9:00–9:45",  title: "Breakfast + shower",                               min: 45, type: "life"  },
      { id: "w6",  time: "10:00–19:00",title: "Work",                                             min: 0,  type: "life"  },
      { id: "w7",  time: "19:30–20:00",title: "Dinner / light snack",                             min: 30, type: "life"  },
      { id: "w8",  time: "20:00–20:30",title: "Walk",                                             min: 30, type: "life"  },
      { id: "w9",  time: "20:45–21:45",title: "Practice — questions → mistakes → reattempt",     min: 60, type: "study" },
      { id: "w10", time: "21:45–22:30",title: "Relax",                                            min: 45, type: "life"  },
      { id: "w11", time: "22:30–23:00",title: "Prep tomorrow + light revision",                   min: 30, type: "study" },
      { id: "w12", time: "23:15",      title: "Sleep",                                            min: 0,  type: "life"  },
    ],
  },
  saturday: {
    label: "Saturday", sub: "Big study day", targetMin: 390,
    blocks: [
      { id: "sa1",  time: "7:00",          title: "Wake up",                                            min: 0,   type: "life"  },
      { id: "sa2",  time: "7:30–9:30",     title: "Block 1 — concept + examples",                      min: 120, type: "study" },
      { id: "sa3",  time: "9:30–10:00",    title: "Breakfast",                                          min: 30,  type: "life"  },
      { id: "sa4",  time: "10:00–12:00",   title: "Block 2 — question-heavy practice",                 min: 120, type: "study" },
      { id: "sa5",  time: "12:00–13:00",   title: "Lunch + rest",                                       min: 60,  type: "life"  },
      { id: "sa6",  time: "13:00–14:00",   title: "Nap — no guilt",                                     min: 60,  type: "life"  },
      { id: "sa7",  time: "14:00–16:00",   title: "Block 3 — timed practice (30q/30min) + analyse",    min: 120, type: "study" },
      { id: "sa8",  time: "16:00–16:30",   title: "Walk",                                               min: 30,  type: "life"  },
      { id: "sa9",  time: "16:30–17:30",   title: "Break / hobby / personal time",                      min: 60,  type: "life"  },
      { id: "sa10", time: "17:30–19:00",   title: "Block 4 — weak areas",                              min: 90,  type: "study" },
      { id: "sa11", time: "19:00 onward",  title: "Dinner + personal time",                             min: 0,   type: "life"  },
      { id: "sa12", time: "22:30–23:15",   title: "Very light revision",                                min: 45,  type: "study" },
      { id: "sa13", time: "23:30",         title: "Sleep",                                              min: 0,   type: "life"  },
    ],
  },
  sunday: {
    label: "Sunday", sub: "Study + violin", targetMin: 330,
    blocks: [
      { id: "su1",  time: "7:00",          title: "Wake up",                                min: 0,   type: "life"  },
      { id: "su2",  time: "7:30–9:30",     title: "Deep study",                             min: 120, type: "study" },
      { id: "su3",  time: "9:30–10:00",    title: "Breakfast",                              min: 30,  type: "life"  },
      { id: "su4",  time: "10:00–12:00",   title: "Practice",                               min: 120, type: "study" },
      { id: "su5",  time: "12:00–13:00",   title: "Lunch",                                  min: 60,  type: "life"  },
      { id: "su6",  time: "13:00–14:00",   title: "Rest",                                   min: 60,  type: "life"  },
      { id: "su7",  time: "14:00–15:30",   title: "Weekly Test — timed, then analyse",      min: 90,  type: "study" },
      { id: "su8",  time: "15:30–16:00",   title: "Walk",                                   min: 30,  type: "life"  },
      { id: "su9",  time: "16:00 onward",  title: "🎻 Violin class — the non-academic reset", min: 0, type: "life"  },
      { id: "su10", time: "19:30–20:30",   title: "Dinner + relax",                         min: 60,  type: "life"  },
      { id: "su11", time: "20:30–21:15",   title: "Review the week's mistakes",             min: 45,  type: "study" },
      { id: "su12", time: "22:45",         title: "Start winding down",                     min: 0,   type: "life"  },
      { id: "su13", time: "23:15",         title: "Sleep",                                  min: 0,   type: "life"  },
    ],
  },
};

/* ═══════════════════════════════════════════════════════════════
   FULL SYLLABUS
═══════════════════════════════════════════════════════════════ */
const SYLLABUS = [
  {
    phase: "Phase 1 — Quantitative Aptitude", color: "#E3A53D",
    sections: [
      { name: "Foundation", topics: ["Number System","HCF & LCM","Simplification (BODMAS)","Approximation","Percentage","Ratio & Proportion","Average"] },
      { name: "Arithmetic", topics: ["Profit & Loss & Discount","Simple Interest","Compound Interest","Time & Work & Wage","Pipes & Cisterns","Speed Time Distance","Boats & Streams","Trains","Mixture & Alligation","Partnership","Age Problems","Mensuration 2D & 3D"] },
      { name: "Advanced Quant", topics: ["Quadratic Equations","Linear Equations","Quantity Comparison (I & II)","Number Series (Missing)","Number Series (Wrong)","Probability","Permutation & Combination","Indices & Surds"] },
      { name: "Data Interpretation", topics: ["Table DI","Missing Table DI","Pie Chart DI","Line Chart DI","Bar Chart DI","Mixed DI","Caselet DI","Venn Diagram Caselet","Radar DI","Scatter / Stock / Funnel DI"] },
      { name: "Data Sufficiency (Quant)", topics: ["Two Statement DS","Three Statement DS"] },
    ],
  },
  {
    phase: "Phase 2 — Reasoning Ability", color: "#6C93C7",
    sections: [
      { name: "Arrangement & Puzzles", topics: ["Seating — Circle","Seating — Square / Triangle","Seating — Linear","Seating — Uncertain Number","Seating — Inscribed","Puzzle — Category / Comparison","Puzzle — Designation","Puzzle — Box / Day / Month / Year","Puzzle — Floor & Flat","Puzzle — Coded / Blood Relation Based","Puzzle — Mixed"] },
      { name: "Logic & Deduction", topics: ["Inequalities — Direct","Inequalities — Indirect","Inequalities — Coded","Syllogism — Only a Few","Syllogism — Reverse / Coded","Statement & Assumption","Statement & Conclusion","Statement & Inference","Course of Action","Cause & Effect","Strength of Argument"] },
      { name: "Coding & Series", topics: ["Coding Decoding — Chinese","Coding Decoding — Binary","Coding Decoding — Clock Based","Input-Output — Shifting","Input-Output — Arranging","Input-Output — Coded","Alpha / Numeric / Symbol Series","Resultant / Coded / Step-wise Series"] },
      { name: "Miscellaneous Reasoning", topics: ["Blood Relations — Normal","Blood Relations — Coded","Order & Ranking","Distance & Direction","Coded Distance & Direction","Data Sufficiency — 2 Statements","Data Sufficiency — 3 Statements","Odd One Out","Word Pair","Number Pair","Number Operation"] },
    ],
  },
  {
    phase: "Phase 3 — English Language", color: "#5FB88F",
    sections: [
      { name: "Reading & Comprehension", topics: ["Reading Comprehension","Cloze Test","Para Jumbles","Sentence Rearrangement","Para / Sentence Completion","Paragraph Completion","Coherent Paragraph","Inferences"] },
      { name: "Grammar & Usage", topics: ["Sentence Correction","Spotting Errors","Sentence Improvement","Sentence Based Errors","Column Based Errors","Spelling Errors","Fill in the Blanks","Word Swap","Word Rearrangement","Word Usage","Starters","Connectors","Idioms & Phrases"] },
    ],
  },
  {
    phase: "Phase 4 — General / Economy / Banking Awareness", color: "#C47FBF",
    sections: [
      { name: "Current Affairs", topics: ["National Current Affairs","International Current Affairs","State Current Affairs","Sports News","Defense News","Science & Technology News","Banking & Insurance News","Business & Economy News","Important Appointments","Important Awards & Honors","Obituaries","Summits & Conferences"] },
      { name: "Static & Banking GK", topics: ["Central Government Schemes","Agreements / MoU","Books & Authors","Important Days","Static GK","Ranks / Reports / Indexes","Union Budget","Apps & Portals","Static Banking","Committees / Councils","RBI In News","International Loans","Abbreviations"] },
    ],
  },
  {
    phase: "Phase 5 — Computer Aptitude", color: "#7FC4A8",
    sections: [
      { name: "Computer Fundamentals", topics: ["Internet","Memory","Computer Abbreviation","Keyboard Shortcuts","Computer Hardware","Microsoft Office","Computer Software","Computer Fundamentals / Terminologies","Networking","Number System (Computer)","Operating System","Basic Of Logic Gates"] },
    ],
  },
];

const STATUS = {
  not_started: { label: "Not started",    color: "#3A3F4E" },
  in_progress:  { label: "In progress",   color: "#E3A53D" },
  done:         { label: "Done",           color: "#5FB88F" },
  revision:     { label: "Needs revision", color: "#C47FBF" },
};

/* ═══════════════════════════════════════════════════════════════
   DATE HELPERS
═══════════════════════════════════════════════════════════════ */
const pad  = (n) => String(n).padStart(2, "0");
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y,m,d]=k.split("-").map(Number); return new Date(y,m-1,d); };
const addDays = (d,n) => { const nd=new Date(d); nd.setDate(nd.getDate()+n); return nd; };
const isSameDay = (a,b) => toKey(a)===toKey(b);
const WEEKDAY_TO_TYPE = ["sunday","office","wfh","office","wfh","office","saturday"];
const dayType = (d) => WEEKDAY_TO_TYPE[d.getDay()];
const fmtHeader = (d) => d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
const isoWeek = (d) => {
  const dt=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const dn=dt.getUTCDay()||7; dt.setUTCDate(dt.getUTCDate()+4-dn);
  const ys=new Date(Date.UTC(dt.getUTCFullYear(),0,1));
  return `${dt.getUTCFullYear()}-W${pad(Math.ceil((((dt-ys)/86400000)+1)/7))}`;
};
const studyMinutes = (type,checkedIds) =>
  TEMPLATES[type].blocks.filter(b=>b.type==="study"&&checkedIds.includes(b.id)).reduce((s,b)=>s+b.min,0);

/* ═══════════════════════════════════════════════════════════════
   STORAGE — Supabase is the source of truth
═══════════════════════════════════════════════════════════════ */
const emptyDay = () => ({
  checkedIds: [],
  mistakes: { conceptual: 0, calculation: 0, selection: 0 },
  note: "",
});

/* ═══════════════════════════════════════════════════════════════
   UI PRIMITIVES
═══════════════════════════════════════════════════════════════ */
function ProgressBar({ pct, color }) {
  return (
    <div style={{height:6,borderRadius:4,background:"#262B38",overflow:"hidden"}}>
      <div style={{height:"100%",width:`${Math.min(100,pct)}%`,background:color,transition:"width .4s ease"}} />
    </div>
  );
}
function TypeDot({ type }) {
  return <span style={{width:7,height:7,borderRadius:"50%",background:TYPES[type].color,display:"inline-block",flexShrink:0}} />;
}

/* ═══════════════════════════════════════════════════════════════
   MOTIVATION BANNER
═══════════════════════════════════════════════════════════════ */
function MotivationBanner() {
  const q = getDailyQuote();
  return (
    <div style={{background:"linear-gradient(135deg,#1E2030,#20242F)",border:"1px solid #2E3650",borderRadius:14,padding:"14px 16px",marginBottom:16,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:-12,right:-8,fontSize:64,opacity:0.06,lineHeight:1,fontFamily:"'Space Grotesk',sans-serif",fontWeight:700,color:"#E3A53D"}}>❝</div>
      <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
        <div style={{width:28,height:28,borderRadius:8,background:"linear-gradient(135deg,#E3A53D,#C47FBF)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
          <Zap size={14} color="#12141C" fill="#12141C" />
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:13,color:"#DADCE3",lineHeight:1.55,fontStyle:"italic"}}>"{q.text}"</div>
          <div style={{fontSize:11,color:"#6C93C7",marginTop:6,fontFamily:"'IBM Plex Mono',monospace"}}>— {q.author}</div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TODAY VIEW
═══════════════════════════════════════════════════════════════ */
function TodayView({ date, setDate, streak }) {
  const key  = toKey(date);
  const type = dayType(date);
  const tpl  = TEMPLATES[type];
  const [day,setDay]     = useState(emptyDay());
  const [loading,setLoading] = useState(true);
  const isToday = isSameDay(date,new Date());

  useEffect(()=>{
    let a=true;
    const load=()=>{setLoading(true);loadDay(key).then(d=>{if(a){setDay(d);setLoading(false);}}).catch(err=>{console.error("Day sync failed:",err);if(a)setLoading(false);});};
    load();
    window.addEventListener("ledger-data-changed",load);
    return()=>{a=false;window.removeEventListener("ledger-data-changed",load);};
  },[key]);

  const toggle = (id) => setDay(prev=>{
    const has=prev.checkedIds.includes(id);
    const next={...prev,checkedIds:has?prev.checkedIds.filter(x=>x!==id):[...prev.checkedIds,id]};
    saveDay(key,next); return next;
  });

  const bumpMistake = (e,cat,delta) => { e.stopPropagation(); setDay(prev=>{
    const next={...prev,mistakes:{...prev.mistakes,[cat]:Math.max(0,prev.mistakes[cat]+delta)}};
    saveDay(key,next); return next;
  });};

  const mins=studyMinutes(type,day.checkedIds);
  const pct=tpl.targetMin>0?(mins/tpl.targetMin)*100:0;
  const hrs=(mins/60).toFixed(1);
  const targetHrs=(tpl.targetMin/60).toFixed(1);

  return (
    <div>
      {isToday && <MotivationBanner />}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <button aria-label="Previous day" onClick={()=>setDate(addDays(date,-1))} style={S.navBtn}><ChevronLeft size={18}/></button>
        <div style={{textAlign:"center"}}>
          <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:17,fontWeight:600,color:"#ECEDF2"}}>{isToday?"Today":fmtHeader(date)}</div>
          {isToday&&<div style={{fontSize:12,color:"#8B90A0",marginTop:2}}>{fmtHeader(date)}</div>}
        </div>
        <button aria-label="Next day" onClick={()=>setDate(addDays(date,1))} style={S.navBtn}><ChevronRight size={18}/></button>
      </div>

      <div style={S.card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div>
            <div style={{fontSize:11,letterSpacing:"0.06em",textTransform:"uppercase",color:"#8B90A0",fontFamily:"'IBM Plex Mono',monospace"}}>{tpl.sub}</div>
            <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:20,fontWeight:600,color:"#ECEDF2",marginTop:2}}>{tpl.label}</div>
          </div>
          {isToday&&(
            <div style={{display:"flex",alignItems:"center",gap:5,background:"#20242F",border:"1px solid #2E3242",borderRadius:20,padding:"5px 10px"}}>
              <Flame size={14} color={streak>0?"#E3A53D":"#565B6B"}/>
              <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:13,color:streak>0?"#ECEDF2":"#565B6B"}}>{streak}</span>
            </div>
          )}
        </div>
        <div style={{marginTop:14}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
            <span style={{fontSize:12,color:"#8B90A0"}}>Study logged</span>
            <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,color:"#ECEDF2"}}>{hrs}h / {targetHrs}h</span>
          </div>
          <ProgressBar pct={pct} color={TYPES.study.color}/>
        </div>
      </div>

      {loading?(
        <div style={{color:"#565B6B",fontSize:13,padding:"24px 0",textAlign:"center"}}>Loading…</div>
      ):(
        <div style={{marginTop:14}}>
          {tpl.blocks.map(b=>{
            const checked=day.checkedIds.includes(b.id);
            return (
              <div key={b.id} onClick={()=>toggle(b.id)} style={{...S.blockRow,background:checked?"#1E2A24":"#1B1E28",borderColor:checked?"#2E4A3B":"#242836"}}>
                <div style={{...S.checkbox,background:checked?TYPES[b.type].color:"transparent",borderColor:checked?TYPES[b.type].color:"#3A3F4E"}}>
                  {checked&&<Check size={12} color="#12141C" strokeWidth={3}/>}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <TypeDot type={b.type}/>
                    <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"#8B90A0"}}>{b.time}</span>
                  </div>
                  <div style={{fontSize:14,color:checked?"#B9C4BE":"#DADCE3",textDecoration:checked?"line-through":"none",marginTop:2}}>{b.title}</div>
                </div>
                {b.min>0&&<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"#565B6B",flexShrink:0}}>{b.min}m</span>}
              </div>
            );
          })}
        </div>
      )}

      <div style={{...S.card,marginTop:14}}>
        <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:14,fontWeight:600,color:"#ECEDF2",marginBottom:12}}>Mistake log</div>
        <div style={{display:"flex",gap:10}}>
          {["conceptual","calculation","selection"].map(cat=>(
            <div key={cat} style={{flex:1,textAlign:"center",background:"#20242F",borderRadius:10,padding:"10px 6px"}}>
              <div style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.05em",color:"#8B90A0",marginBottom:6}}>{cat}</div>
              <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,color:"#ECEDF2",marginBottom:6}}>{day.mistakes[cat]}</div>
              <div style={{display:"flex",justifyContent:"center",gap:6}}>
                <button onClick={e=>bumpMistake(e,cat,-1)} style={S.miniBtn}>−</button>
                <button onClick={e=>bumpMistake(e,cat,+1)} style={S.miniBtn}>+</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CALENDAR VIEW
═══════════════════════════════════════════════════════════════ */
function CalendarView({ onPick }) {
  const [month,setMonth]=useState(()=>{const d=new Date();d.setDate(1);return d;});
  const [data,setData]=useState({});
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let a=true;
    const load=()=>{
      setLoading(true);
      const year=month.getFullYear(),mo=month.getMonth();
      const dim=new Date(year,mo+1,0).getDate();
      const keys=Array.from({length:dim},(_,i)=>toKey(new Date(year,mo,i+1)));
      Promise.all(keys.map(k=>loadDay(k).then(d=>[k,d]))).then(entries=>{
        if(!a)return;
        const map={};
        entries.forEach(([k,d])=>{const tp=dayType(fromKey(k));map[k]=TEMPLATES[tp].targetMin>0?studyMinutes(tp,d.checkedIds)/TEMPLATES[tp].targetMin:0;});
        setData(map);setLoading(false);
      }).catch(err=>{console.error("Calendar sync failed:",err);setLoading(false);});
    };
    load();
    window.addEventListener("ledger-data-changed",load);
    return()=>{a=false;window.removeEventListener("ledger-data-changed",load);};
  },[month]);

  const year=month.getFullYear(),mo=month.getMonth();
  const firstDow=new Date(year,mo,1).getDay();
  const dim=new Date(year,mo+1,0).getDate();
  const cells=[...Array(firstDow).fill(null),...Array.from({length:dim},(_,i)=>i+1)];
  const today=new Date();
  const heat=r=>{if(r===undefined)return"#1B1E28";if(r<=0)return"#241F22";if(r<0.4)return"#3D3624";if(r<0.8)return"#6E5A2A";if(r<1)return"#A8802F";return TYPES.study.color;};
  const tc=r=>r!==undefined&&r>=0.4?"#12141C":"#8B90A0";

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
        <button onClick={()=>setMonth(new Date(year,mo-1,1))} style={S.navBtn}><ChevronLeft size={18}/></button>
        <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:17,fontWeight:600,color:"#ECEDF2"}}>{month.toLocaleDateString(undefined,{month:"long",year:"numeric"})}</div>
        <button onClick={()=>setMonth(new Date(year,mo+1,1))} style={S.navBtn}><ChevronRight size={18}/></button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6,marginBottom:8}}>
        {["S","M","T","W","T","F","S"].map((d,i)=><div key={i} style={{textAlign:"center",fontSize:11,color:"#565B6B",fontFamily:"'IBM Plex Mono',monospace"}}>{d}</div>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6,opacity:loading?0.5:1,transition:"opacity .2s"}}>
        {cells.map((day,i)=>{
          if(day===null)return<div key={i}/>;
          const d=new Date(year,mo,day);const k=toKey(d);const it=isSameDay(d,today);
          return <button key={i} onClick={()=>onPick(d)} style={{aspectRatio:"1",borderRadius:8,border:it?"1.5px solid #E3A53D":"1px solid #262B38",background:heat(data[k]),color:tc(data[k]),fontSize:12,fontFamily:"'IBM Plex Mono',monospace",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>{day}</button>;
        })}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6,marginTop:18,fontSize:11,color:"#8B90A0"}}>
        <span>Less</span>
        {[undefined,0,0.3,0.7,1].map((r,i)=><span key={i} style={{width:12,height:12,borderRadius:3,background:heat(r),border:"1px solid #262B38"}}/>)}
        <span>More</span>
      </div>
      <p style={{fontSize:12,color:"#565B6B",marginTop:10,lineHeight:1.5}}>Tap any day to open its routine. Never miss two in a row.</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SYLLABUS VIEW
═══════════════════════════════════════════════════════════════ */
function SyllabusView() {
  const [statusMap,setStatusMap]=useState({});
  const [loading,setLoading]=useState(true);
  const [expanded,setExpanded]=useState({});

  useEffect(()=>{
    const load=()=>loadTopicStatus().then(m=>{setStatusMap(m);setLoading(false);}).catch(err=>console.error("Topic sync failed:",err));
    load();
    window.addEventListener("ledger-data-changed",load);
    return()=>window.removeEventListener("ledger-data-changed",load);
  },[]);

  const cycleStatus=(topic)=>{
    const order=["not_started","in_progress","done","revision"];
    const cur=statusMap[topic]||"not_started";
    const nxt=order[(order.indexOf(cur)+1)%order.length];
    const nm={...statusMap,[topic]:nxt};setStatusMap(nm);saveTopicStatus(nm);
  };
  const toggleSec=(k)=>setExpanded(p=>({...p,[k]:!p[k]}));

  const allTopics=SYLLABUS.flatMap(ph=>ph.sections.flatMap(s=>s.topics));
  const total=allTopics.length;
  const done=allTopics.filter(t=>statusMap[t]==="done").length;
  const inProg=allTopics.filter(t=>statusMap[t]==="in_progress").length;

  return (
    <div>
      <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:17,fontWeight:600,color:"#ECEDF2",marginBottom:4}}>Full Syllabus Tracker</div>
      <p style={{fontSize:12,color:"#8B90A0",marginBottom:14}}>Maths → Reasoning → English → GK → Computer. Tap any topic to cycle its status.</p>

      <div style={{...S.card,marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:13,color:"#DADCE3",fontWeight:500}}>Overall Progress</span>
          <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,color:"#ECEDF2"}}>{done}/{total}</span>
        </div>
        <ProgressBar pct={total>0?(done/total)*100:0} color="#E3A53D"/>
        <div style={{display:"flex",gap:12,marginTop:10,flexWrap:"wrap"}}>
          {[{label:"Done",count:done,color:STATUS.done.color},{label:"In Progress",count:inProg,color:STATUS.in_progress.color},{label:"Pending",count:total-done-inProg,color:STATUS.not_started.color}].map(s=>(
            <div key={s.label} style={{display:"flex",alignItems:"center",gap:5}}>
              <span style={{width:8,height:8,borderRadius:"50%",background:s.color,display:"inline-block"}}/>
              <span style={{fontSize:11,color:"#8B90A0"}}>{s.label}: <span style={{color:"#ECEDF2",fontFamily:"'IBM Plex Mono',monospace"}}>{s.count}</span></span>
            </div>
          ))}
        </div>
      </div>

      <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>
        {Object.entries(STATUS).map(([k,v])=>(
          <div key={k} style={{display:"flex",alignItems:"center",gap:5,background:"#1B1E28",border:"1px solid #242836",borderRadius:20,padding:"4px 10px"}}>
            <span style={{width:7,height:7,borderRadius:"50%",background:v.color,display:"inline-block"}}/>
            <span style={{fontSize:11,color:"#8B90A0"}}>{v.label}</span>
          </div>
        ))}
        <span style={{fontSize:11,color:"#565B6B",alignSelf:"center"}}>← tap to cycle</span>
      </div>

      {loading?<div style={{color:"#565B6B",fontSize:13,textAlign:"center",padding:"24px 0"}}>Loading…</div>:(
        SYLLABUS.map(phase=>{
          const pt=phase.sections.flatMap(s=>s.topics);
          const pd=pt.filter(t=>statusMap[t]==="done").length;
          return (
            <div key={phase.phase} style={{marginBottom:20}}>
              <div style={{background:"#1B1E28",border:`1px solid ${phase.color}33`,borderRadius:12,padding:"12px 14px",marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,color:phase.color,fontWeight:500}}>{phase.phase}</span>
                  <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"#8B90A0"}}>{pd}/{pt.length}</span>
                </div>
                <ProgressBar pct={pt.length>0?(pd/pt.length)*100:0} color={phase.color}/>
              </div>
              {phase.sections.map(section=>{
                const sk=`${phase.phase}::${section.name}`;
                const isOpen=expanded[sk]!==false;
                const sd=section.topics.filter(t=>statusMap[t]==="done").length;
                return (
                  <div key={section.name} style={{marginBottom:8}}>
                    <button onClick={()=>toggleSec(sk)} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",background:"#20242F",border:"1px solid #2A2F3E",borderRadius:10,padding:"10px 14px",cursor:"pointer",marginBottom:isOpen?6:0}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{width:6,height:6,borderRadius:"50%",background:phase.color,display:"inline-block"}}/>
                        <span style={{fontSize:13,color:"#DADCE3",fontWeight:500}}>{section.name}</span>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"#8B90A0"}}>{sd}/{section.topics.length}</span>
                        {isOpen?<ChevronUp size={14} color="#565B6B"/>:<ChevronDown size={14} color="#565B6B"/>}
                      </div>
                    </button>
                    {isOpen&&(
                      <div style={{paddingLeft:6}}>
                        {section.topics.map(topic=>{
                          const st=statusMap[topic]||"not_started";
                          const si=STATUS[st];
                          return (
                            <div key={topic} onClick={()=>cycleStatus(topic)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderRadius:9,border:"1px solid",marginBottom:5,cursor:"pointer",background:st==="done"?"#1A2520":st==="in_progress"?"#201E15":st==="revision"?"#201A20":"#1B1E28",borderColor:st==="done"?"#2A4035":st==="in_progress"?"#403A20":st==="revision"?"#3A2540":"#242836"}}>
                              <span style={{width:9,height:9,borderRadius:"50%",background:si.color,display:"inline-block",flexShrink:0}}/>
                              <span style={{fontSize:13,flex:1,color:st==="done"?"#7BA090":"#DADCE3",textDecoration:st==="done"?"line-through":"none"}}>{topic}</span>
                              <span style={{fontSize:10,color:si.color,fontFamily:"'IBM Plex Mono',monospace",background:`${si.color}18`,borderRadius:6,padding:"2px 7px",whiteSpace:"nowrap"}}>{si.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NOTES VIEW
═══════════════════════════════════════════════════════════════ */
const TAGS=["Maths","Reasoning","English","GK","Computer","Formula","Mistake","General"];
const TAG_COLORS={Maths:"#E3A53D",Reasoning:"#6C93C7",English:"#5FB88F",GK:"#C47FBF",Computer:"#7FC4A8",Formula:"#E06C75",Mistake:"#FF7B7B",General:"#8B90A0"};

function NotesView() {
  const [notes,setNotes]=useState([]);
  const [loading,setLoading]=useState(true);
  const [newTitle,setNewTitle]=useState("");
  const [newBody,setNewBody]=useState("");
  const [newTag,setNewTag]=useState("Maths");
  const [expandedId,setExpandedId]=useState(null);
  const [editingId,setEditingId]=useState(null);
  const [editBody,setEditBody]=useState("");
  const [search,setSearch]=useState("");

  useEffect(()=>{
    const load=()=>loadNotes().then(n=>{setNotes(n);setLoading(false);}).catch(err=>console.error("Notes sync failed:",err));
    load();
    window.addEventListener("ledger-data-changed",load);
    return()=>window.removeEventListener("ledger-data-changed",load);
  },[]);

  const addNote=()=>{
    if(!newTitle.trim()&&!newBody.trim())return;
    const note={id:crypto.randomUUID(),title:newTitle.trim()||"Untitled",body:newBody.trim(),tag:newTag,createdAt:new Date().toISOString()};
    const next=[note,...notes];setNotes(next);saveNotes(next);setNewTitle("");setNewBody("");
  };
  const deleteNote=(id)=>{const next=notes.filter(n=>n.id!==id);setNotes(next);saveNotes(next);if(expandedId===id)setExpandedId(null);};
  const saveEdit=(id)=>{const next=notes.map(n=>n.id===id?{...n,body:editBody,updatedAt:new Date().toISOString()}:n);setNotes(next);saveNotes(next);setEditingId(null);};
  const filtered=notes.filter(n=>n.title.toLowerCase().includes(search.toLowerCase())||n.body.toLowerCase().includes(search.toLowerCase())||n.tag.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:17,fontWeight:600,color:"#ECEDF2",marginBottom:4}}>Study Notes</div>
      <p style={{fontSize:12,color:"#8B90A0",marginBottom:14}}>Formulas, shortcuts, concepts, mistakes — capture everything here.</p>

      <div style={{...S.card,marginBottom:16}}>
        <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:13,fontWeight:600,color:"#ECEDF2",marginBottom:10}}>Add new note</div>
        <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Title (e.g. Compound Interest trick)" style={{...S.input,marginBottom:8}}/>
        <textarea value={newBody} onChange={e=>setNewBody(e.target.value)} placeholder="Formula, shortcut, concept, or mistake..." style={{...S.input,height:80,resize:"vertical",marginBottom:8}}/>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <select value={newTag} onChange={e=>setNewTag(e.target.value)} style={{...S.input,flex:1,padding:"7px 10px"}}>
            {TAGS.map(t=><option key={t} value={t}>{t}</option>)}
          </select>
          <button onClick={addNote} style={{background:"#E3A53D",border:"none",borderRadius:9,padding:"8px 16px",color:"#12141C",fontWeight:600,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
            <Plus size={14}/> Add
          </button>
        </div>
      </div>

      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notes..." style={{...S.input,marginBottom:14}}/>

      {loading?<div style={{color:"#565B6B",fontSize:13,textAlign:"center",padding:"24px 0"}}>Loading…</div>
       :filtered.length===0?<div style={{color:"#565B6B",fontSize:13,textAlign:"center",padding:"24px 0"}}>{search?"No notes match.":"No notes yet. Add your first formula above."}</div>
       :filtered.map(note=>{
          const isOpen=expandedId===note.id;const isEditing=editingId===note.id;
          const tc=TAG_COLORS[note.tag]||"#8B90A0";
          return (
            <div key={note.id} style={{...S.card,marginBottom:10,borderColor:isOpen?`${tc}44`:"#242836"}}>
              <div onClick={()=>{setExpandedId(isOpen?null:note.id);setEditingId(null);}} style={{display:"flex",alignItems:"flex-start",gap:10,cursor:"pointer"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <span style={{fontSize:10,color:tc,fontFamily:"'IBM Plex Mono',monospace",background:`${tc}18`,borderRadius:6,padding:"2px 7px"}}>{note.tag}</span>
                    <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:10,color:"#565B6B"}}>{new Date(note.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div style={{fontSize:14,color:"#DADCE3",fontWeight:500}}>{note.title}</div>
                  {!isOpen&&note.body&&<div style={{fontSize:12,color:"#8B90A0",marginTop:4,overflow:"hidden",maxHeight:36,lineHeight:1.5}}>{note.body.slice(0,90)}{note.body.length>90?"…":""}</div>}
                </div>
                {isOpen?<ChevronUp size={16} color="#565B6B"/>:<ChevronDown size={16} color="#565B6B"/>}
              </div>
              {isOpen&&(
                <div style={{marginTop:12}}>
                  {isEditing?(
                    <>
                      <textarea value={editBody} onChange={e=>setEditBody(e.target.value)} style={{...S.input,height:120,resize:"vertical",marginBottom:8}} autoFocus/>
                      <div style={{display:"flex",gap:8}}>
                        <button onClick={()=>saveEdit(note.id)} style={{...S.smallBtn,background:"#5FB88F",color:"#12141C"}}><Save size={12}/> Save</button>
                        <button onClick={()=>setEditingId(null)} style={{...S.smallBtn,background:"#262B38",color:"#8B90A0"}}>Cancel</button>
                      </div>
                    </>
                  ):(
                    <>
                      <div style={{fontSize:13,color:"#DADCE3",lineHeight:1.65,whiteSpace:"pre-wrap",background:"#12141C",borderRadius:8,padding:"10px 12px",marginBottom:10,fontFamily:"'IBM Plex Mono',monospace"}}>
                        {note.body||<span style={{color:"#3A3F4E",fontStyle:"italic"}}>No content.</span>}
                      </div>
                      <div style={{display:"flex",gap:8}}>
                        <button onClick={()=>{setEditingId(note.id);setEditBody(note.body);}} style={{...S.smallBtn,background:"#262B38",color:"#DADCE3"}}>Edit</button>
                        <button onClick={()=>deleteNote(note.id)} style={{...S.smallBtn,background:"#3A2020",color:"#E06C75"}}><Trash2 size={12}/> Delete</button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SCORECARD VIEW
═══════════════════════════════════════════════════════════════ */
function ScorecardView() {
  const [list,setList]=useState([]);
  const [loading,setLoading]=useState(true);
  const [form,setForm]=useState({studyHours:"",topicsDone:"",questions:"",accuracy:"",mockScore:"",weakness:"",target:""});
  const cw=isoWeek(new Date());

  useEffect(()=>{
    const load=()=>loadScorecards().then(l=>{setList(l);setLoading(false);}).catch(err=>console.error("Scorecard sync failed:",err));
    load();
    window.addEventListener("ledger-data-changed",load);
    return()=>window.removeEventListener("ledger-data-changed",load);
  },[]);

  const save=()=>{
    const entry={week:cw,...form,savedAt:new Date().toISOString()};
    const next=[entry,...list.filter(l=>l.week!==cw)].sort((a,b)=>b.week.localeCompare(a.week));
    setList(next);saveScorecards(next);
    setForm({studyHours:"",topicsDone:"",questions:"",accuracy:"",mockScore:"",weakness:"",target:""});
  };

  const existing=list.find(l=>l.week===cw);
  const fields=[{key:"studyHours",label:"Study hours"},{key:"topicsDone",label:"Topics completed"},{key:"questions",label:"Questions solved"},{key:"accuracy",label:"Accuracy %"},{key:"mockScore",label:"Mock score"}];

  return (
    <div>
      <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:17,fontWeight:600,color:"#ECEDF2",marginBottom:4}}>Weekly Scorecard</div>
      <p style={{fontSize:12,color:"#8B90A0",marginBottom:16}}>Every Sunday night — {cw}{existing?" (saved — resubmit to overwrite)":""}</p>
      <div style={S.card}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {fields.map(f=>(
            <div key={f.key}>
              <label style={S.label}>{f.label}</label>
              <input value={form[f.key]} onChange={e=>setForm({...form,[f.key]:e.target.value})} style={S.input} inputMode="decimal"/>
            </div>
          ))}
        </div>
        <div style={{marginTop:10}}>
          <label style={S.label}>Major weakness this week</label>
          <textarea value={form.weakness} onChange={e=>setForm({...form,weakness:e.target.value})} style={{...S.input,height:54,resize:"vertical"}}/>
        </div>
        <div style={{marginTop:10}}>
          <label style={S.label}>Target for next week</label>
          <textarea value={form.target} onChange={e=>setForm({...form,target:e.target.value})} style={{...S.input,height:54,resize:"vertical"}}/>
        </div>
        <button onClick={save} style={S.primaryBtn}>Save this week</button>
      </div>
      <div style={{marginTop:22}}>
        <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:14,fontWeight:600,color:"#ECEDF2",marginBottom:10}}>History</div>
        {loading?<div style={{color:"#565B6B",fontSize:13}}>Loading…</div>
         :list.length===0?<div style={{color:"#565B6B",fontSize:13}}>No scorecards saved yet.</div>
         :list.map(l=>(
          <div key={l.week} style={{...S.card,marginBottom:10}}>
            <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,color:"#E3A53D",marginBottom:8}}>{l.week}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,fontSize:13,color:"#DADCE3"}}>
              <div>Hours: <b>{l.studyHours||"—"}</b></div>
              <div>Topics: <b>{l.topicsDone||"—"}</b></div>
              <div>Questions: <b>{l.questions||"—"}</b></div>
              <div>Accuracy: <b>{l.accuracy||"—"}%</b></div>
              <div>Mock: <b>{l.mockScore||"—"}</b></div>
            </div>
            {l.weakness&&<div style={{fontSize:12,color:"#8B90A0",marginTop:8}}>⚠ Weakness: {l.weakness}</div>}
            {l.target&&<div style={{fontSize:12,color:"#6C93C7",marginTop:4}}>→ Target: {l.target}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SHARED STYLES
═══════════════════════════════════════════════════════════════ */
const S = {
  card:       { background:"#1B1E28", border:"1px solid #242836", borderRadius:14, padding:16 },
  blockRow:   { display:"flex", alignItems:"center", gap:12, padding:"12px 14px", borderRadius:12, border:"1px solid", marginBottom:8, cursor:"pointer" },
  checkbox:   { width:20, height:20, borderRadius:6, border:"1.5px solid", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  navBtn:     { background:"#1B1E28", border:"1px solid #242836", borderRadius:10, width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center", color:"#ECEDF2", cursor:"pointer" },
  miniBtn:    { width:24, height:24, borderRadius:6, border:"1px solid #3A3F4E", background:"#12141C", color:"#DADCE3", fontSize:14, cursor:"pointer" },
  label:      { fontSize:11, color:"#8B90A0", display:"block", marginBottom:5 },
  input:      { width:"100%", background:"#12141C", border:"1px solid #2E3242", borderRadius:8, padding:"8px 10px", color:"#ECEDF2", fontSize:13, fontFamily:"'IBM Plex Mono',monospace", boxSizing:"border-box" },
  primaryBtn: { width:"100%", marginTop:14, background:"#E3A53D", border:"none", borderRadius:10, padding:"11px 0", color:"#12141C", fontWeight:600, fontSize:14, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif" },
  smallBtn:   { display:"flex", alignItems:"center", gap:5, border:"none", borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer" },
};

/* ═══════════════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════════════ */
const TABS = [
  { id:"today",     label:"Today",     icon:ListChecks  },
  { id:"calendar",  label:"Calendar",  icon:CalendarIcon},
  { id:"syllabus",  label:"Syllabus",  icon:BookOpen    },
  { id:"notes",     label:"Notes",     icon:FileText    },
  { id:"scorecard", label:"Scorecard", icon:ClipboardList},
];

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab,setTab]   = useState("today");
  const [date,setDate] = useState(new Date());
  const [streak,setStreak] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    migrateLocalDataIfCloudIsEmpty(session.user).catch((error) => {
      console.error("Local-to-cloud migration failed:", error);
    });
  }, [session?.user?.id]);

  const refreshStreak = useCallback(async()=>{
    let count=0,cursor=new Date();
    try {
      for(let i=0;i<120;i++){
        const k=toKey(cursor),tp=dayType(cursor);
        const d=await loadDay(k);
        if(studyMinutes(tp,d.checkedIds)>0){count++;cursor=addDays(cursor,-1);}else break;
      }
    } catch (error) {
      console.error("Streak sync failed:", error);
    }
    setStreak(count);
  },[]);

  useEffect(()=>{refreshStreak();},[refreshStreak,tab,date]);

  useEffect(() => {
    const refresh = () => refreshStreak();
    window.addEventListener("ledger-data-changed", refresh);
    return () => window.removeEventListener("ledger-data-changed", refresh);
  }, [refreshStreak]);

  useEffect(() => {
    if (!session?.user || !supabase) return;

    const userId = session.user.id;
    const channel = supabase
      .channel(`bankpo-sync-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "daily_data", filter: `user_id=eq.${userId}` }, () => window.dispatchEvent(new Event("ledger-data-changed")))
      .on("postgres_changes", { event: "*", schema: "public", table: "topic_status", filter: `user_id=eq.${userId}` }, () => window.dispatchEvent(new Event("ledger-data-changed")))
      .on("postgres_changes", { event: "*", schema: "public", table: "scorecards", filter: `user_id=eq.${userId}` }, () => window.dispatchEvent(new Event("ledger-data-changed")))
      .on("postgres_changes", { event: "*", schema: "public", table: "notes", filter: `user_id=eq.${userId}` }, () => window.dispatchEvent(new Event("ledger-data-changed")))
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error("Realtime sync channel error.");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  if (authLoading) {
    return (
      <div style={{minHeight:"100vh",background:"#12141C",color:"#ECEDF2",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'IBM Plex Sans',sans-serif"}}>
        Loading Bank PO Ledger…
      </div>
    );
  }

  if (!supabaseConfigured || !session) {
    return <AuthScreen />;
  }

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div style={{minHeight:"100vh",background:"#12141C",color:"#ECEDF2",fontFamily:"'IBM Plex Sans',sans-serif",display:"flex",justifyContent:"center"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        input:focus,textarea:focus,select:focus{outline:1.5px solid #E3A53D;}
        ::placeholder{color:#4A4F5E;}
        select{appearance:none;}
        button{font-family:inherit;}
        body{background:#12141C;}
      `}</style>
      <div style={{width:"100%",maxWidth:480,padding:"22px 16px 100px"}}>
        <InstallAppButton />
        <div style={{marginBottom:18}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#E3A53D,#C47FBF)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <BookOpen size={18} color="#12141C"/>
              </div>
              <div>
                <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:20,fontWeight:700,letterSpacing:"-0.01em",color:"#ECEDF2"}}>Bank PO Ledger</div>
                <div style={{fontSize:11,color:"#8B90A0",marginTop:1}}>Synced · {session.user.email}</div>
              </div>
            </div>
            <button onClick={signOut} title="Sign out" style={{background:"#1B1E28",border:"1px solid #2E3242",borderRadius:9,width:34,height:34,color:"#8B90A0",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <LogOut size={15}/>
            </button>
          </div>
        </div>

        {tab==="today"     && <TodayView date={date} setDate={setDate} streak={streak}/>}
        {tab==="calendar"  && <CalendarView onPick={d=>{setDate(d);setTab("today");}}/>}
        {tab==="syllabus"  && <SyllabusView/>}
        {tab==="notes"     && <NotesView/>}
        {tab==="scorecard" && <ScorecardView/>}
      </div>

      <div style={{position:"fixed",bottom:0,left:0,right:0,display:"flex",justifyContent:"center",background:"linear-gradient(to top,#12141C 75%,transparent)",paddingTop:20}}>
        <div style={{display:"flex",gap:3,background:"#1B1E28",border:"1px solid #242836",borderRadius:16,padding:5,marginBottom:14,width:"calc(100% - 32px)",maxWidth:448}}>
          {TABS.map(t=>{
            const Icon=t.icon;const active=tab===t.id;
            return (
              <button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"7px 0",borderRadius:11,border:"none",cursor:"pointer",background:active?"#262B38":"transparent",color:active?"#E3A53D":"#8B90A0",transition:"all .15s"}}>
                <Icon size={16}/>
                <span style={{fontSize:9,fontWeight:500,letterSpacing:"0.01em"}}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
