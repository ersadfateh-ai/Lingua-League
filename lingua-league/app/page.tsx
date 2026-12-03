 "use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import type { LucideIcon } from "lucide-react";
import {
  Activity, BookOpen, Check, CircleHelp, Crown, FileCheck2, Globe2, GraduationCap,
  LayoutDashboard, LogOut, Plus, RefreshCw, Settings, ShieldCheck, Sparkles, Target, Trophy,
  UserRoundPlus, X
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { penaltyForVocabulary as penaltyFor, calculateTotalScore } from "@/lib/scoring.mjs";

type Profile = { id: string; display_name: string; language: string; timezone: string; avatar_url: string | null; is_admin?: boolean; };
type Report = { id: string; participant_id: string; local_date: string; vocabulary_count: number; penalty: number; created_at: string; };
type Grammar = { id: string; participant_id: string; title: string; notes: string; created_at: string; };
type Exam = { id: string; participant_id: string; exam_name: string; score: number; status: "pending"|"approved"|"rejected"; created_at: string; };
type VocabItem = { id:string; participant_id:string; word:string; created_at:string };
type ProblemReport = { id:string; participant_id:string; category:string; message:string; status:string; created_at:string };
type DailyPenalty = { participant_id: string; local_date: string; points: number };
type ReportCorrection = { participant_id: string; correction_penalty: number };
type Tab = "overview"|"vocabulary"|"grammar"|"exams"|"analysis"|"rules"|"settings"|"data"|"problem";

const supabase = (() => { try { return getSupabase(); } catch { return null; } })();
const todayInZone = (zone: string) => new Intl.DateTimeFormat("en-CA", {timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const levels = [
  ["BE","Basic Entry",100],["EL","Elementary",200],["IN","Intermediate",300],
  ["UP","Upper Intermediate",500],["AD","Advanced",1000],["PR","Proficient",2000],
  ["EX","Expert",3000],["MA","Master",4000],["ELT","Elite",5000],["UL","Ultimate",6000]
] as const;

function Ring({ value, max, label, sub, large=false }: {value:number;max:number;label:string;sub:string;large?:boolean}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? value / max * 100 : 0));
  const size = large ? 190 : 116;
  return <div className={`ring-wrap ${large ? "ring-large" : ""}`} style={{width:size,height:size}}>
    <svg viewBox="0 0 120 120" className="ring-svg" aria-label={`${Math.round(pct)} percent`}>
      <circle cx="60" cy="60" r="51" className="ring-track" />
      <circle cx="60" cy="60" r="51" className="ring-progress" strokeDasharray={`${pct*3.204} 320.4`} />
    </svg>
    <div className="ring-center"><strong>{label}</strong><span>{sub}</span></div>
  </div>;
}

function AuthScreen({ onDone }: {onDone:()=>void}) {
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false); const [error,setError] = useState("");
  const [publicRows,setPublicRows] = useState<{name:string;language:string;score:number}[]>([]);
  useEffect(()=>{
    let live=true;
    async function loadPublic(){ if(!supabase)return;
      const [p,r,g,x,d,c]=await Promise.all([
        supabase.from("profiles").select("id,display_name,language"),
        supabase.from("daily_reports").select("participant_id,vocabulary_count,penalty"),
        supabase.from("grammar_entries").select("participant_id"),
        supabase.from("exam_submissions").select("participant_id,score").eq("status","approved"),
        supabase.from("daily_penalties").select("participant_id,points"),
        supabase.from("report_corrections").select("*")
      ]);
      if(!live)return; const rows=(p.data||[]).map(person=>({name:person.display_name,language:person.language,score:(r.data||[]).filter(v=>v.participant_id===person.id).reduce((a,v)=>a+v.vocabulary_count+v.penalty,0)+(g.data||[]).filter(v=>v.participant_id===person.id).length*5+(x.data||[]).filter(v=>v.participant_id===person.id).reduce((a,v)=>a+v.score,0)+(d.data||[]).filter(v=>v.participant_id===person.id).reduce((a,v)=>a+v.points,0)+(c.data||[]).filter(v=>v.participant_id===person.id).reduce((a,v)=>a+v.correction_penalty,0)})).sort((a,b)=>b.score-a.score); setPublicRows(rows);
    } loadPublic(); return ()=>{live=false};
  },[]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError("");
    if (!supabase) { setError("Database connection is not configured. Follow SETUP.md."); return; }
    setBusy(true);
    const result = await supabase.auth.signInWithPassword({email,password});
    setBusy(false);
    if (result.error) setError(result.error.message);
    else onDone();
  }
  return <main className="auth-shell"><div className="auth-art"><div className="brand-mark">LL</div><div className="eyebrow">PUBLIC LANGUAGE LEAGUE</div><h1>Learn more.<br/><em>Rise together.</em></h1><p>A focused competition system for measurable language progress.</p><div className="auth-orbit"><Globe2 size={82}/><span>EN</span><span>DE</span></div></div>
    <form className="auth-card" onSubmit={submit}><div className="eyebrow">LINGUA LEAGUE</div><h2>Welcome to the league</h2><p className="muted">Sign in to record progress and manage your participant account.</p>
      <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
      {error && <div className="error">{error}</div>}
      <button className="primary full" disabled={busy}>{busy?"Please wait…":"Sign in"}</button>
      <div className="public-note">Public league · Participant accounts are created by the league administrator.</div>
      <small className="muted">Access is controlled by participant invitations and database policies.</small><div className="public-standings"><div className="eyebrow">PUBLIC LEAGUE TABLE</div>{publicRows.length?publicRows.map((r,i)=><div className="public-standing" key={r.name}><span>#{i+1}</span><b>{r.name}</b><small>{r.language}</small><strong>{r.score.toLocaleString()} pts</strong></div>):<p className="muted">The league table will appear here when participants are registered.</p>}</div>
    </form></main>;
}

export default function Home() {
  const [session,setSession] = useState<Session | null>(null);
  const [profile,setProfile] = useState<Profile|null>(null);
  const [people,setPeople] = useState<Profile[]>([]);
  const [reports,setReports] = useState<Report[]>([]);
  const [dailyPenalties,setDailyPenalties] = useState<DailyPenalty[]>([]);
  const [corrections,setCorrections] = useState<ReportCorrection[]>([]);
  const [grammar,setGrammar] = useState<Grammar[]>([]);
  const [exams,setExams] = useState<Exam[]>([]);
  const [vocabItems,setVocabItems] = useState<VocabItem[]>([]);
  const [problemReports,setProblemReports] = useState<ProblemReport[]>([]);
  const [vocabFile,setVocabFile] = useState<File|null>(null);
  const [tab,setTab] = useState<Tab>("overview");
  const [loading,setLoading] = useState(true);
  const [modal,setModal] = useState<"report"|"grammar"|"exam"|"participant"|"correction"|null>(null);
  const [count,setCount] = useState("40"); const [date,setDate] = useState(new Date().toISOString().slice(0,10));
  const [title,setTitle] = useState(""); const [notes,setNotes] = useState("");
  const [examName,setExamName] = useState("TEST 1"); const [examScore,setExamScore] = useState("0");
  const [newName,setNewName] = useState(""); const [newEmail,setNewEmail] = useState(""); const [newLanguage,setNewLanguage] = useState("English");
  const [notice,setNotice] = useState("");
  const [problemCategory,setProblemCategory] = useState("bug"); const [problemMessage,setProblemMessage] = useState("");
  const [theme,setTheme] = useState("dark"); const [newPassword,setNewPassword] = useState(""); const [timezone,setTimezone] = useState("Asia/Kabul"); const [displayName,setDisplayName] = useState("");
  const [editingReport,setEditingReport] = useState<Report|null>(null);

  async function load() {
    if (!supabase) { setLoading(false); return; }
    const {data:{session:s}} = await supabase.auth.getSession(); setSession(s);
    if (!s) { setLoading(false); return; }
    const [p,r,g,x,dpen,corr,vocab,problems] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at"),
      supabase.from("daily_reports").select("*").order("local_date",{ascending:false}).limit(120),
      supabase.from("grammar_entries").select("*").order("created_at",{ascending:false}).limit(100),
      supabase.from("exam_submissions").select("*").order("created_at",{ascending:false}).limit(100),
      supabase.from("daily_penalties").select("participant_id,local_date,points"),
      supabase.from("report_corrections").select("*"),
      supabase.from("vocabulary_items").select("id,participant_id,word,created_at").order("created_at",{ascending:false}).limit(1000),
      supabase.from("problem_reports").select("*").order("created_at",{ascending:false}).limit(100)
    ]);
    const list=(p.data||[]) as Profile[]; setPeople(list);
    const own=list.find(v=>v.id===s.user.id)||null; setProfile(own); if(own){setTimezone(own.timezone);setDate(todayInZone(own.timezone));setDisplayName(own.display_name);}
    setReports((r.data||[]) as Report[]); setDailyPenalties((dpen.data||[]) as DailyPenalty[]); setCorrections((corr.data||[]) as ReportCorrection[]); setGrammar((g.data||[]) as Grammar[]); setExams((x.data||[]) as Exam[]); setVocabItems((vocab.data||[]) as VocabItem[]); setProblemReports((problems.data||[]) as ProblemReport[]);
    setLoading(false);
  }
  useEffect(()=>{ load(); if(!supabase)return; const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>load()); return ()=>subscription.unsubscribe(); },[]);
  useEffect(()=>{if(!profile?.id)return;const saved=window.localStorage.getItem(`lingua-theme-${profile.id}`);if(saved)setTheme(saved);},[profile?.id]);
  useEffect(()=>{document.documentElement.dataset.theme=theme;if(profile?.id)window.localStorage.setItem(`lingua-theme-${profile.id}`,theme);},[theme,profile?.id]);
  const myReports = reports.filter(r=>r.participant_id===profile?.id);
  const myGrammar = grammar.filter(g=>g.participant_id===profile?.id);
  const myExams = exams.filter(x=>x.participant_id===profile?.id);
  const vocabPoints = myReports.reduce((s,r)=>s+r.vocabulary_count,0);
  const grammarPoints = myGrammar.length*5;
  const examPoints = myExams.filter(x=>x.status==="approved").reduce((s,x)=>s+x.score,0);
  const penalties = myReports.reduce((s,r)=>s+r.penalty,0) + dailyPenalties.filter(p=>p.participant_id===profile?.id).reduce((s,p)=>s+p.points,0) + corrections.filter(c=>c.participant_id===profile?.id).reduce((s,c)=>s+c.correction_penalty,0);
  const total = calculateTotalScore({vocabulary:vocabPoints,grammarEntries:myGrammar.length,approvedExams:examPoints,penalties});
  const levelIndex = levels.reduce((idx,l,i)=>total>=l[2]?i:idx,-1);
  const level = levels[Math.max(0,levelIndex)];
  const next = levels[Math.min(levels.length-1,Math.max(0,levelIndex+1))];
  const levelBase = levelIndex < 0 ? 0 : level[2];
  const levelMax = levelIndex < 0 ? levels[0][2] : (levelIndex === levels.length-1 ? levels[levelIndex][2] : next[2]);
  const progress = Math.max(0,total-levelBase);
  const leaderboard = useMemo(()=>people.map(p=>{
    const rs=reports.filter(r=>r.participant_id===p.id);
    const gs=grammar.filter(g=>g.participant_id===p.id);
    const es=exams.filter(x=>x.participant_id===p.id&&x.status==="approved");
    const dp=dailyPenalties.filter(v=>v.participant_id===p.id).reduce((a,v)=>a+v.points,0);
    const cp=corrections.filter(v=>v.participant_id===p.id).reduce((a,v)=>a+v.correction_penalty,0);
    return {p,score:calculateTotalScore({vocabulary:rs.reduce((a,r)=>a+r.vocabulary_count,0),grammarEntries:gs.length,approvedExams:es.reduce((a,e)=>a+e.score,0),penalties:rs.reduce((a,r)=>a+r.penalty,0)+dp+cp})};
  }).sort((a,b)=>b.score-a.score),[people,reports,grammar,exams,dailyPenalties,corrections]);

  async function importVocabulary() {
    if(!supabase||!profile||!vocabFile)return;
    if(profile.language.toLowerCase()!=="german"){setNotice("File-based vocabulary import is currently enabled for the German participant.");return;}
    if(vocabFile.size>5*1024*1024){setNotice("The import file must be 5 MB or smaller.");return;}
    const raw=await vocabFile.text();
    const lines=raw.replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const candidates=["\t",";",",","|"].map(delimiter=>({delimiter,score:lines.reduce((n,line)=>n+(line.includes(delimiter)?1:0),0)})).sort((a,b)=>b.score-a.score);
    const delimiter=candidates[0].score?candidates[0].delimiter:null;
    const words=lines.map(line=>(delimiter?line.split(delimiter)[0]:line).trim().replace(/^['"]|['"]$/g,"")).filter(Boolean);
    if(!words.length){setNotice("No vocabulary words were detected in this file.");return;}
    if(words.length>5000){setNotice("A single import can contain up to 5,000 words.");return;}
    const {error}=await supabase.rpc("import_vocabulary_batch",{p_filename:vocabFile.name,p_words:words});
    if(error){setNotice(error.message);return;}
    setNotice(`${words.length} vocabulary entries imported successfully.`);setVocabFile(null);await load();
  }
  async function saveReport() {
    if(!supabase||!profile)return;
    const n=Number(count); if(!Number.isInteger(n)||n<0||n>500){setNotice("Enter a valid count from 0 to 500.");return;}
    const existing=reports.find(r=>r.participant_id===profile.id&&r.local_date===date);
    if(editingReport || existing){setNotice("A report already exists for this date. Use the correction workflow.");return;}
    const {error}=await supabase.from("daily_reports").insert({participant_id:profile.id,local_date:date,vocabulary_count:n,penalty:penaltyFor(n)});
    if(error)setNotice(error.message);else{setNotice("Daily report saved.");setModal(null);await load();}
  }
  async function saveGrammar() {
    if(!supabase||!profile||!title.trim()){setNotice("A grammar title is required.");return;}
    const {error}=await supabase.from("grammar_entries").insert({participant_id:profile.id,title:title.trim(),notes:notes.trim()});
    if(error)setNotice(error.message);else{setNotice("Grammar entry saved. +5 points.");setTitle("");setNotes("");setModal(null);await load();}
  }
  async function saveExam() {
    if(!supabase||!profile)return; const n=Number(examScore);
    if(!Number.isInteger(n)||n<0||n>50){setNotice("Exam score must be between 0 and 50.");return;}
    const {error}=await supabase.from("exam_submissions").insert({participant_id:profile.id,exam_name:examName,score:n,status:"pending"});
    if(error)setNotice(error.message);else{setNotice("Exam submitted for peer approval.");setModal(null);await load();}
  }
  async function approveExam(exam:Exam) {
    if(!supabase){return;}
    const {error}=await supabase.rpc("approve_exam",{p_exam_id:exam.id});
    setNotice(error?error.message:"Exam approved. Points are now official.");await load();
  }
  async function rejectExam(exam:Exam) {
    if(!supabase)return;
    if(!window.confirm("Reject this exam submission? No points will be added."))return;
    const {error}=await supabase.rpc("reject_exam",{p_exam_id:exam.id});
    setNotice(error?error.message:"Exam rejected. No points were added.");await load();
  }
  async function correctReport() {
    if(!supabase||!editingReport)return; const n=Number(count);
    if(!Number.isInteger(n)||n<0||n>500){setNotice("Enter a valid count from 0 to 500.");return;}
    if(!window.confirm("This correction will cost 6 points and be recorded permanently. Continue?"))return;
    const {error}=await supabase.rpc("correct_daily_report",{p_report_id:editingReport.id,p_new_count:n});
    if(error)setNotice(error.message);else{setNotice("Report corrected. A 6-point correction penalty was recorded.");setModal(null);setEditingReport(null);await load();}
  }
  async function createParticipant() {
    if(!supabase){return;}
    const {data:{session:s}}=await supabase.auth.getSession();
    const response=await fetch("/api/admin/participants",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${s?.access_token||""}`},body:JSON.stringify({email:newEmail,displayName:newName,language:newLanguage,timezone:newLanguage==="German"?"Europe/Zurich":"Asia/Kabul",password:""})});
    const result=await response.json(); if(!response.ok){setNotice(result.error||"Could not create participant.");return;}
    setNotice("Invitation sent. The participant must confirm the email and set a password before signing in.");setNewEmail("");setNewName("");setNotes("");setModal(null);await load();
  }

  async function signOut(){await supabase?.auth.signOut();setSession(null);setProfile(null);}
  if(loading)return <div className="loading"><div className="brand-mark">LL</div><span>Preparing your arena…</span></div>;
  if(!session)return <AuthScreen onDone={load}/>;
  if(!profile)return <div className="loading"><ShieldCheck/><h2>Profile setup required</h2><p>Ask the administrator to provision your participant profile.</p><button className="secondary" onClick={signOut}>Sign out</button></div>;

  const nav: {id:Tab;label:string;icon:LucideIcon}[]=[
    {id:"overview",label:"Overview",icon:LayoutDashboard},{id:"vocabulary",label:"Vocabulary",icon:BookOpen},
    {id:"grammar",label:"Grammar",icon:GraduationCap},{id:"exams",label:"Exams",icon:FileCheck2},
    {id:"analysis",label:"League table",icon:Trophy},{id:"rules",label:"Program rules",icon:CircleHelp},
    {id:"settings",label:"Settings",icon:Settings},{id:"data",label:"Data safety",icon:ShieldCheck},{id:"problem",label:"Report a problem",icon:CircleHelp}
  ];
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">LL</div><div><b>LINGUA</b><span>LEAGUE</span></div></div>
    <div className="side-caption">WORKSPACE</div><nav>{nav.map(n=><button key={n.id} className={tab===n.id?"nav-item active":"nav-item"} onClick={()=>setTab(n.id)}><n.icon size={18}/>{n.label}</button>)}</nav>
    <div className="side-bottom"><div className="secure-note"><ShieldCheck size={17}/><span>Public league<br/><b>Verified participant actions</b></span></div><button className="nav-item" onClick={signOut}><LogOut size={18}/>Sign out</button></div></aside>
    <main className="main-area"><header className="topbar"><div><div className="eyebrow">LANGUAGE PERFORMANCE PLATFORM</div><h1>{nav.find(n=>n.id===tab)?.label}</h1></div><div className="top-actions">{profile.is_admin&&<button className="secondary" onClick={()=>setModal("participant")}><UserRoundPlus size={15}/> Add participant</button>}<span className="live-pill"><i/> LIVE ARENA</span><div className="avatar">{profile.display_name.slice(0,1).toUpperCase()}</div><div className="user-meta"><b>{profile.display_name}</b><span>{profile.language} learner</span></div></div></header>
    {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice}<X size={15}/></div>}
    {tab==="overview"&&<><section className="welcome-row"><div><div className="eyebrow">YOUR DAILY MOMENTUM</div><h2>Make every session count, {profile.display_name.split(" ")[0]}.</h2><p>Consistency builds fluency. Your progress is measured, recorded and ranked.</p></div><button className="primary" onClick={()=>{setEditingReport(null);setModal("report")}}><Plus size={17}/> Daily report</button></section>
      <section className="hero-grid"><div className="panel score-panel"><div className="panel-head"><div><span className="eyebrow">TOTAL SCORE</span><h3>Your league position</h3></div><span className="subtle-icon"><Trophy/></span></div><div className="score-flex"><Ring value={progress} max={Math.max(1,levelMax-levelBase)} label={String(total)} sub="POINTS" large/><div className="score-detail"><div className="level-tag">LEVEL {Math.max(1,levelIndex+1)}</div><h2>{level[1]}</h2><p>{level[0]} · {level[2].toLocaleString()} points to unlock</p><div className="progress-track"><span style={{width:`${Math.min(100,progress/Math.max(1,levelMax-levelBase)*100)}%`}}/></div><small>{levelIndex===levels.length-1?"Top level reached":`${Math.max(0,levelMax-total).toLocaleString()} points to next level`}</small></div></div></div>
      <div className="panel daily-panel"><div className="panel-head"><div><span className="eyebrow">DAILY TARGET</span><h3>Vocabulary challenge</h3></div><Target className="green-icon"/></div><Ring value={myReports[0]?.vocabulary_count||0} max={40} label={`${myReports[0]?.vocabulary_count||0}`} sub="/ 40"/><div className="daily-bottom"><b>{(myReports[0]?.vocabulary_count||0)>=40?"Target achieved":"Keep your streak moving"}</b><span>{myReports[0]?.local_date||"No report today"}</span></div></div></section>
      <section className="stats-grid"><Stat icon={BookOpen} label="Vocabulary points" value={vocabPoints}/><Stat icon={GraduationCap} label="Grammar points" value={grammarPoints}/><Stat icon={FileCheck2} label="Approved exams" value={examPoints}/><Stat icon={Activity} label="Penalties" value={penalties}/></section>
      <section className="lower-grid"><div className="panel"><div className="panel-head"><div><span className="eyebrow">RECENT ACTIVITY</span><h3>Learning history</h3></div><button className="icon-button" onClick={load}><RefreshCw size={16}/></button></div>{myReports.slice(0,5).map(r=><div className="activity-row" key={r.id}><div className="activity-icon"><BookOpen size={17}/></div><div className="activity-main"><b>{r.vocabulary_count} vocabulary words</b><span>{r.local_date}</span></div><strong className={r.penalty<0?"negative":"positive"}>{r.penalty>0?"+":""}{r.penalty} penalty</strong></div>)}{myReports.length===0&&<Empty text="Your first daily report will appear here."/>}</div>
      <div className="panel"><div className="panel-head"><div><span className="eyebrow">THE ARENA</span><h3>Current standings</h3></div><Crown className="gold-icon"/></div>{leaderboard.map((r,i)=><div className="rank-row" key={r.p.id}><span className={`rank-number ${i===0?"top":""}`}>{String(i+1).padStart(2,"0")}</span><div className="avatar small">{r.p.display_name.slice(0,1)}</div><div className="rank-person"><b>{r.p.display_name}</b><span>{r.p.language}</span></div><strong>{r.score.toLocaleString()} <small>pts</small></strong></div>)}</div></section></>}
    {tab==="vocabulary"&&<section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">DAILY TRACKING</span><h3>Vocabulary reports</h3><p className="muted">One report per participant per local calendar day.</p></div><button className="primary" onClick={()=>{setEditingReport(null);setModal("report")}}><Plus size={17}/> Add report</button></div><div className="table-wrap"><table><thead><tr><th>Date</th><th>Words</th><th>Points</th><th>Penalty</th><th>Status</th></tr></thead><tbody>{myReports.map(r=><tr key={r.id}><td>{r.local_date}</td><td>{r.vocabulary_count}</td><td>+{r.vocabulary_count}</td><td className={r.penalty<0?"negative":""}>{r.penalty}</td><td><span className="status approved">Recorded</span> <button className="text-button inline-action" onClick={()=>{setEditingReport(r);setCount(String(r.vocabulary_count));setDate(r.local_date);setModal("correction")}}>Correct</button></td></tr>)}</tbody></table>{myReports.length===0&&<Empty text="No vocabulary reports yet."/>}</div><div className="divider-line"/><div className="panel-head"><div><span className="eyebrow">WORD LIBRARY</span><h3>Imported vocabulary</h3><p className="muted">German vocabulary is imported from TXT or CSV. Imported words do not automatically affect daily score reports.</p></div></div>{profile.language.toLowerCase()==="german"&&<div className="import-row"><input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" onChange={e=>setVocabFile(e.target.files?.[0]||null)}/><button className="secondary" disabled={!vocabFile} onClick={importVocabulary}>Import file</button></div>}<div className="word-cloud">{vocabItems.filter(v=>v.participant_id===profile.id).slice(0,150).map(v=><span key={v.id}>{v.word}</span>)}</div>{vocabItems.filter(v=>v.participant_id===profile.id).length===0&&<Empty text="No imported words yet."/>}</section>}
    {tab==="grammar"&&<section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">GRAMMAR MASTERY</span><h3>Grammar notebook</h3><p className="muted">Each valid entry earns exactly 5 points.</p></div><button className="primary" onClick={()=>setModal("grammar")}><Plus size={17}/> Add grammar</button></div>{myGrammar.map(g=><div className="grammar-card" key={g.id}><div><b>{g.title}</b><p>{g.notes||"No additional notes."}</p><small>{new Date(g.created_at).toLocaleDateString()}</small></div><strong>+5</strong></div>)}{myGrammar.length===0&&<Empty text="Your grammar entries will appear here."/>}</section>}
    {tab==="exams"&&<section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">ASSESSMENT CENTRE</span><h3>Exam submissions</h3><p className="muted">Scores remain pending until another participant approves them.</p></div><button className="primary" onClick={()=>setModal("exam")}><Plus size={17}/> Submit score</button></div>{myExams.map(e=><div className="exam-row" key={e.id}><div><b>{e.exam_name}</b><span>{new Date(e.created_at).toLocaleDateString()}</span></div><strong>{e.score}/50</strong><span className={`status ${e.status}`}>{e.status}</span></div>)}{myExams.length===0&&<Empty text="No exam submissions yet."/>}<div className="divider-line"/><h3>Pending peer approvals</h3>{exams.filter(e=>e.status==="pending"&&e.participant_id!==profile.id).map(e=><div className="exam-row" key={e.id}><div><b>{e.exam_name}</b><span>Awaiting your review</span></div><strong>{e.score}/50</strong><button className="approve-button" onClick={()=>approveExam(e)}><Check size={15}/> Approve</button><button className="reject-button" onClick={()=>rejectExam(e)}>Reject</button></div>)}{!exams.some(e=>e.status==="pending"&&e.participant_id!==profile.id)&&<p className="muted">No pending approvals for you.</p>}</section>}
    {tab==="analysis"&&<section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">LIVE LEADERBOARD</span><h3>League table</h3><p className="muted">Official scores only. Pending exams are excluded.</p></div><Trophy className="gold-icon"/></div>{leaderboard.map((r,i)=><div className="leader-card" key={r.p.id}><span className="rank-number">{i+1}</span><div className="avatar">{r.p.display_name.slice(0,1)}</div><div className="rank-person"><b>{r.p.display_name}</b><span>{r.p.language}</span></div><Ring value={r.score%100} max={100} label={String(r.score)} sub="PTS"/><b className="leader-score">{r.score.toLocaleString()} pts</b></div>)}</section>}
    {tab==="rules"&&<section className="panel page-panel"><div className="eyebrow">HOW THE LEAGUE WORKS</div><h3>Program rules</h3>{[["Honesty first","Be honest in every report and assessment. A score on this platform is only a number; dishonest results do not create real knowledge. If you fake progress, you may gain points here but lose time, skills and opportunities in real life. The purpose is genuine improvement, not appearances."],["Vocabulary","Each reported vocabulary word earns 1 point. Daily target: 40 words."],["Daily penalties","40+: 0 · 35–39: −2 · 30–34: −4 · 15–29: −6 · under 15 or no report: −10."],["Grammar","Each valid grammar entry earns 5 points."],["Exams","Each exam is scored out of 50. A score becomes official only after peer approval."],["Corrections","A successful daily report correction incurs a 6-point penalty and is recorded in the audit history."],["Ranking","Participants are ranked by total score. Pending exam scores are excluded."],["Privacy","This is a public league. Names, language, learning records and scores are visible to visitors; only account owners can submit their own records."],["Time rules","Daily reports use each participant's configured IANA time zone."]].map(([a,b])=><div className="rule-row" key={a}><b>{a}</b><p>{b}</p></div>)}</section>}
    {tab==="settings"&&<section className="panel page-panel"><div className="eyebrow">PERSONAL PREFERENCES</div><h3>Account settings</h3><label>Display name<input value={displayName} maxLength={40} onChange={e=>setDisplayName(e.target.value)}/></label><button className="secondary" onClick={async()=>{if(displayName.trim().length<2){setNotice("Display name must contain at least 2 characters.");return;}const {error}=await supabase!.from("profiles").update({display_name:displayName.trim()}).eq("id",profile.id);setNotice(error?error.message:"Display name updated.");await load();}}>Save display name</button><div className="settings-row"><div><b>Learning language</b><span>{profile.language}</span></div></div><div className="settings-row"><div><b>Account email</b><span>{session.user.email}</span></div></div><label>Time zone<select value={timezone} onChange={e=>setTimezone(e.target.value)}><option>Asia/Kabul</option><option>Europe/Zurich</option><option>UTC</option><option>Europe/London</option><option>America/New_York</option></select></label><button className="secondary" onClick={async()=>{const {error}=await supabase!.from("profiles").update({timezone}).eq("id",profile.id);setNotice(error?error.message:"Time zone updated.");await load();}}>Save time zone</button><label>Theme<select value={theme} onChange={e=>setTheme(e.target.value)}><option value="dark">Dark</option><option value="black">Pure Black</option><option value="light">Light</option><option value="midnight">Midnight</option></select></label><label>New password<input type="password" minLength={10} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 10 characters"/></label><button className="secondary" onClick={async()=>{if(newPassword.length<10){setNotice("Use at least 10 characters.");return;}const {error}=await supabase!.auth.updateUser({password:newPassword});setNotice(error?error.message:"Password updated.");setNewPassword("");}}>Update password</button></section>}
    {tab==="data"&&<section className="panel page-panel"><div className="eyebrow">DATA SAFETY & RECOVERY</div><h3>Your records are stored separately from the website code</h3><p className="muted">The app uses Supabase Postgres for persistent records. Deploying a new GitHub commit or Vercel build does not replace the database.</p><button className="secondary" onClick={exportMyData}>Export my account data</button><div className="rule-row"><b>Backups</b><p>Enable scheduled database backups in Supabase and export encrypted copies to a separate storage provider. Restore tests are required; a backup that has never been restored is unverified.</p></div><div className="rule-row"><b>Account security</b><p>Never share passwords. Administrators must keep service-role credentials on the server and outside GitHub.</p></div><div className="rule-row"><b>Public visibility</b><p>Participant names, languages, learning activity and league scores are publicly visible. Do not enter private or sensitive information in public learning notes.</p></div></section>}
    {tab==="problem"&&<section className="panel page-panel"><div className="eyebrow">FEEDBACK & SUPPORT</div><h3>Report a problem</h3><p className="muted">Send a bug report, suggestion or technical issue to the league administrators.</p><label>Category<select value={problemCategory} onChange={e=>setProblemCategory(e.target.value)}><option value="bug">Bug</option><option value="suggestion">Suggestion</option><option value="technical_issue">Technical issue</option></select></label><label>Details<textarea value={problemMessage} onChange={e=>setProblemMessage(e.target.value)} placeholder="Describe the issue clearly (at least 10 characters)…"/></label><button className="primary" onClick={async()=>{if(problemMessage.trim().length<10){setNotice("Please enter at least 10 characters.");return;}const {error}=await supabase!.from("problem_reports").insert({participant_id:profile.id,category:problemCategory,message:problemMessage.trim()});setNotice(error?error.message:"Report submitted.");if(!error){setProblemMessage("");await load();}}}>Submit report</button><div className="divider-line"/><h3>{profile.is_admin?"Submitted reports":"Your submitted reports"}</h3>{problemReports.map(pr=><div className="problem-card" key={pr.id}><div><b>{pr.category.replaceAll("_"," ")}</b><span>{new Date(pr.created_at).toLocaleString()}</span><p>{pr.message}</p></div><span className={`status ${pr.status}`}>{pr.status}</span>{profile.is_admin&&<div className="problem-actions"><button className="secondary" onClick={async()=>{const {error}=await supabase!.rpc("set_problem_report_status",{p_report_id:pr.id,p_status:"reviewing"});setNotice(error?error.message:"Marked as reviewing.");await load();}}>Reviewing</button><button className="approve-button" onClick={async()=>{const {error}=await supabase!.rpc("set_problem_report_status",{p_report_id:pr.id,p_status:"resolved"});setNotice(error?error.message:"Marked resolved.");await load();}}>Resolve</button></div>}</div>)}{problemReports.length===0&&<Empty text="No problem reports yet."/>}</section>}
    <footer className="footer">LINGUA LEAGUE <span>·</span> Built for measurable progress <span>·</span> v1.0</footer></main>
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">LINGUA LEAGUE</div><h3>{modal==="report"?"Daily vocabulary report":modal==="grammar"?"New grammar entry":modal==="exam"?"Submit exam score":"Add participant"}</h3></div><button className="icon-button" onClick={()=>setModal(null)}><X/></button></div>
      {modal==="report"&&<><label>Report date<input type="date" value={date} onChange={e=>setDate(e.target.value)} max={todayInZone(profile.timezone)}/></label><label>Vocabulary words<input type="number" min="0" max="500" value={count} onChange={e=>setCount(e.target.value)}/></label><div className="penalty-preview"><span>Calculated daily penalty</span><b>{penaltyFor(Number(count))} points</b></div><button className="primary full" onClick={saveReport}>Save daily report</button></>}
      {modal==="correction"&&<><label>Report date<input type="date" value={date} disabled/></label><label>Updated vocabulary count<input type="number" min="0" max="500" value={count} onChange={e=>setCount(e.target.value)}/></label><div className="penalty-preview"><span>Correction penalty</span><b>-6 points</b></div><button className="primary full" onClick={correctReport}>Confirm correction</button></>}
      {modal==="grammar"&&<><label>Grammar topic<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Present perfect"/></label><label>Short explanation<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Write a concise note…"/></label><div className="penalty-preview"><span>Points on successful save</span><b>+5 points</b></div><button className="primary full" onClick={saveGrammar}>Save grammar entry</button></>}
      {modal==="exam"&&<><label>Exam<select value={examName} onChange={e=>setExamName(e.target.value)}>{["TEST 1","TEST 2","TEST 3","FINAL TEST"].map(x=><option key={x}>{x}</option>)}</select></label><label>Score (0–50)<input type="number" min="0" max="50" value={examScore} onChange={e=>setExamScore(e.target.value)}/></label><div className="penalty-preview"><span>Approval status</span><b>Pending peer review</b></div><button className="primary full" onClick={saveExam}>Submit for approval</button></>}
      {modal==="participant"&&<><label>Participant name<input value={newName} onChange={e=>setNewName(e.target.value)}/></label><label>Email<input type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)}/></label><label>Language<select value={newLanguage} onChange={e=>setNewLanguage(e.target.value)}><option>English</option><option>German</option><option>French</option><option>Spanish</option></select></label><button className="primary full" onClick={createParticipant}>Create participant account</button></>}
    </div></div>}</div>;
}

function Stat({icon:Icon,label,value}:{icon:LucideIcon;label:string;value:number}){return <div className="stat-card"><div className="stat-icon"><Icon size={18}/></div><span>{label}</span><b>{value.toLocaleString()}</b></div>}
function Empty({text}:{text:string}){return <div className="empty-state"><Sparkles size={22}/><p>{text}</p></div>}
