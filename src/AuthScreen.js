import React, { useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { supabase, supabaseConfigured } from "./supabase";

export default function AuthScreen() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!supabaseConfigured) {
      setError("Supabase is not configured for this deployment. Add REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in Vercel.");
      return;
    }

    if (!email.trim() || password.length < 6) {
      setError("Enter a valid email and a password with at least 6 characters.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage("Account created. Check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{minHeight:"100vh",background:"var(--bg,#12141C)",color:"var(--text,#ECEDF2)",display:"flex",alignItems:"center",justifyContent:"center",padding:20,fontFamily:"'IBM Plex Sans',sans-serif"}}>
      <style>{`
        :root{--bg:#12141C;--panel:#1B1E28;--panel2:#12141C;--border:#242836;--border2:#2E3242;--text:#ECEDF2;--text2:#DADCE3;--muted:#8B90A0;--accent:#E3A53D;}
        :root[data-theme="light"]{--bg:#F5F7FA;--panel:#FFFFFF;--panel2:#F0F2F5;--border:#DDE2EA;--border2:#C8CFDA;--text:#18202A;--text2:#303A48;--muted:#687385;--accent:#B87908;}
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box}
        input:focus{outline:1.5px solid var(--accent)}
      `}</style>
      <div style={{width:"100%",maxWidth:410,background:"var(--panel)",border:"1px solid var(--border)",borderRadius:18,padding:24}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:24}}>
          <div style={{width:42,height:42,borderRadius:11,background:"linear-gradient(135deg,var(--accent),#C47FBF)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <BookOpen size={21} color="var(--bg)"/>
          </div>
          <div>
            <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:21,fontWeight:700}}>Bank PO Ledger</div>
            <div style={{fontSize:11,color:"var(--muted)"}}>Your officer badge is waiting.</div>
          </div>
        </div>

        <div style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:18,fontWeight:600,marginBottom:5}}>
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:18}}>
          {mode === "signin" ? "Sign in to sync your preparation across devices." : "Your study data will be stored securely in Supabase."}
        </div>

        <form onSubmit={submit}>
          <label style={{display:"block",fontSize:11,color:"var(--muted)",marginBottom:5}}>Email</label>
          <input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} style={{width:"100%",background:"var(--bg)",border:"1px solid var(--border2)",borderRadius:9,padding:"11px 12px",color:"var(--text)",marginBottom:12}} placeholder="you@example.com"/>

          <label style={{display:"block",fontSize:11,color:"var(--muted)",marginBottom:5}}>Password</label>
          <input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} style={{width:"100%",background:"var(--bg)",border:"1px solid var(--border2)",borderRadius:9,padding:"11px 12px",color:"var(--text)",marginBottom:14}} placeholder="At least 6 characters"/>

          {error && <div style={{background:"#2A1D22",border:"1px solid #5A2D38",color:"#FF9A9A",borderRadius:9,padding:"9px 10px",fontSize:12,lineHeight:1.45,marginBottom:12}}>{error}</div>}
          {message && <div style={{background:"#1B2A22",border:"1px solid #2A4035",color:"#8FD1AE",borderRadius:9,padding:"9px 10px",fontSize:12,lineHeight:1.45,marginBottom:12}}>{message}</div>}

          <button disabled={busy} type="submit" style={{width:"100%",background:"var(--accent)",border:"none",borderRadius:10,padding:"11px",color:"var(--bg)",fontWeight:700,cursor:busy?"wait":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
            {busy && <Loader2 size={15} style={{animation:"spin 1s linear infinite"}}/>}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <button onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");setMessage("");}} style={{width:"100%",marginTop:12,background:"transparent",border:"1px solid var(--border2)",borderRadius:10,padding:"10px",color:"var(--text2)",cursor:"pointer"}}>
          {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
