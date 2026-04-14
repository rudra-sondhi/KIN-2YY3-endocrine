import { useState, useCallback, useMemo, useEffect } from "react";

// ─── Storage helper (window.storage in Claude.ai, localStorage locally) ───
const store = {
  async get(key) {
    try {
      if (window.storage) { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
      const v = localStorage.getItem(key); return v ? JSON.parse(v) : null;
    } catch { return null; }
  },
  async set(key, val) {
    try {
      const s = JSON.stringify(val);
      if (window.storage) { await window.storage.set(key, s); } else { localStorage.setItem(key, s); }
    } catch {}
  }
};

// ─── DATA ───
const DATA = [
  { section:"Anterior Pituitary", name:"Human Growth Hormone (hGH)", producedBy:"Somatotrophs", posReg:"Growth hormone-releasing hormone (GHRH)", negReg:"Growth hormone-inhibiting hormone (GHIH)", highDirect:"Lipolysis, Glucose uptake", highIndirect:"Insulin-like growth factors (IGF)", lowDirect:"Decreases glycogen breakdown during hyperglycemia", otherHormones:"Insulin-like growth factors (IGF)", target:"Liver, skeletal muscle, bone", whenReleased:"Deep sleep, high SNS, FA/AA levels low", medical:"Giantism, Acromegaly" },
  { section:"Anterior Pituitary", name:"Thyroid Stimulating Hormone (TSH)", producedBy:"Thyrotrophs", posReg:"Thyrotropin Releasing Hormone (TRH)", negReg:"High T3/T4", highDirect:"Increase basal metabolic rate, stimulates Thyroid follicular cells", otherHormones:"T3, T4, calcitonin", medical:"Goitre" },
  { section:"Anterior Pituitary", name:"Follicle Stimulating Hormone (FSH)", producedBy:"Gonadotrophs", posReg:"Gonadotropin-releasing Hormone (GnRH)", negReg:"Estrogen in females, Testosterone in males", highDirect:"Formation of follicles, stimulate follicles to release estrogen, stimulates testes to produce sperm", otherHormones:"Estrogen" },
  { section:"Anterior Pituitary", name:"Luteinizing Hormone (LH)", producedBy:"Gonadotrophs", posReg:"Gonadotropin-releasing Hormone (GnRH)", negReg:"Estrogen in females, Testosterone in males", highDirect:"Female: Ovulation, corpus luteum, secrete estrogen and progesterone. Males: stim interstitial cells to secrete testosterone", otherHormones:"Estrogen, Progesterone, testosterone" },
  { section:"Anterior Pituitary", name:"Prolactin (PRL)", producedBy:"Lactotrophs", posReg:"Prolactin Releasing Hormone (PRH)", negReg:"Prolactin Inhibiting Hormone (PIH)", highDirect:"Milk production", whenReleased:"After baby born" },
  { section:"Anterior Pituitary", name:"Adrenocorticotropic Hormone (ACTH)", producedBy:"Corticotrophs", posReg:"Corticotropin-releasing hormone (CRH)", negReg:"Glucocorticoids", highDirect:"Secrete cortisol/glucocorticoids", highIndirect:"Secrete cortisol/glucocorticoids", otherHormones:"Cortisol/glucocorticoids", target:"Adrenal Cortex" },
  { section:"Anterior Pituitary", name:"Melanocyte-stimulating hormone (MSH)", producedBy:"Corticotrophs" },
  { section:"Posterior Pituitary", name:"Antidiuretic Hormone (ADH)", producedBy:"Hypothalamus", posReg:"High Blood Osmotic Pressure", negReg:"Low Blood osmotic pressure / Alcohol", highDirect:"Decrease urine production, decrease sweating, increase BP", target:"Kidney, sweat glands, blood vessels", whenReleased:"High osmotic pressure" },
  { section:"Posterior Pituitary", name:"Oxytocin (OT)", producedBy:"Hypothalamus", posReg:"Stretching of cervix, suckling and baby's cry", target:"Uterus, breasts", whenReleased:"During/After delivery" },
  { section:"Thyroid", name:"Triiodothyronine (T3)", producedBy:"Thyroid Follicle", posReg:"Thyroid Stimulating Hormone (TSH)", medical:"Goitre" },
  { section:"Thyroid", name:"Thyroxine (T4)", producedBy:"Thyroid Follicle", posReg:"Thyroid Stimulating Hormone (TSH)", medical:"Goitre" },
  { section:"Thyroid", name:"Calcitonin", producedBy:"Parafollicular Cells", posReg:"Elevated Ca2+" },
  { section:"Parathyroid", name:"Parathyroid Hormone (PTH)", producedBy:"Chief Cells", posReg:"Low Ca2+ levels", highDirect:"Increased osteoclast, increase reabsorption in Kidney (Ca2+), inhibits phosphate reabsorb, promotes Vit D" },
  { section:"Pancreas", name:"Glucagon", producedBy:"Alpha Cells", negReg:"Hyperglycemia, Somatostatin", highDirect:"Raise blood glucose (liver glycogen, gluconeogenesis)", whenReleased:"Hypoglycemia" },
  { section:"Pancreas", name:"Insulin", producedBy:"Beta Cells", negReg:"Hypoglycemia, Somatostatin", highDirect:"Lower blood glucose, increase glucose uptake, increased glycogen", whenReleased:"Hyperglycemia" },
  { section:"Pancreas", name:"Somatostatin", producedBy:"Delta Cells", negReg:"Pancreatic Polypeptide", highDirect:"Inhibits glucagon, insulin, slows GI" },
  { section:"Pancreas", name:"Pancreatic Polypeptide", producedBy:"F Cells", highDirect:"Inhibits somatostatin, gallbladder contraction" },
  { section:"Adrenal", name:"Aldosterone", producedBy:"Zona glomerulosa" },
  { section:"Adrenal", name:"Cortisol", producedBy:"Zona fasciculata", negReg:"High cortisol = negative feedback CRH", highDirect:"Protein breakdown, glucose formation, lipolysis, stress resistance" },
  { section:"Adrenal", name:"Androgens (eg: DHEA)", producedBy:"Zona reticularis", posReg:"Adrenocorticotropic Hormone (ACTH)", highDirect:"Sex drive in females, conversion to estrogen" },
  { section:"Adrenal", name:"Epi/Norepi", producedBy:"Adrenal medulla: Chromaffin cells", posReg:"Stress" },
  { section:"Other", name:"Insulin-like growth factors (IGF)", producedBy:"Upregulation by hGH", highDirect:"Stimulates osteoblasts, increase protein synthesis" },
  { section:"Regulators", name:"Growth hormone-releasing hormone (GHRH)", producedBy:"Hypothalamus", whenReleased:"Hypoglycemia, sleep, SNS" },
  { section:"Regulators", name:"Growth hormone-inhibiting hormone (GHIH)", producedBy:"Hypothalamus", whenReleased:"Hyperglycemia" },
  { section:"Regulators", name:"Prolactin Releasing Hormone (PRH)", producedBy:"Hypothalamus", whenReleased:"Post Birth" },
  { section:"Regulators", name:"Prolactin Inhibiting Hormone (PIH)", producedBy:"Hypothalamus", whenReleased:"All the time" },
  { section:"Regulators", name:"Corticotropin-releasing hormone (CRH)", producedBy:"Hypothalamus" },
  { section:"Regulators", name:"Thyrotropin Releasing Hormone (TRH)", producedBy:"Hypothalamus", negReg:"Elevated T3" },
  { section:"Small Intestine", name:"Cholecystokinin (CCK)", producedBy:"Enteroendocrine cells", highDirect:"Pancreatic juice release, contraction of gallbladder, relax hepatopancreatic ampulla, reduces gastric emptying by contraction of pyloric sphincter", whenReleased:"Intestinal Phase (Last phase)" },
  { section:"Small Intestine", name:"Secretin", producedBy:"Enteroendocrine cells", highDirect:"Pancreatic juice release, lowers gastric secretion", whenReleased:"Intestinal Phase (Last phase)" },
];

const FIELD_LABELS = {
  producedBy:"Produced By", posReg:"⊕ Positive Regulation", negReg:"⊖ Negative Regulation",
  highDirect:"↑ High – Direct Effect", highIndirect:"↑ High – Indirect Effect", lowDirect:"↓ Low – Direct Effect",
  otherHormones:"Other Hormones Released", target:"Target Cells", whenReleased:"When Released", medical:"Medical Conditions",
};

const QUIZZABLE = ["producedBy","posReg","negReg","highDirect","target","whenReleased","section","medical","otherHormones"];
const SECTIONS_ORDER = ["Anterior Pituitary","Posterior Pituitary","Regulators","Thyroid","Parathyroid","Pancreas","Small Intestine","Adrenal","Other"];
const FILTER_OPTIONS = ["All", ...SECTIONS_ORDER];
const SC = {"Anterior Pituitary":"#4f8cff","Posterior Pituitary":"#8b5cf6","Regulators":"#f59e42","Thyroid":"#10b981","Parathyroid":"#ef4444","Pancreas":"#ec4899","Small Intestine":"#14b8a6","Adrenal":"#eab308","Other":"#64748b"};

const CONNECTIONS = [
  ["Growth hormone-releasing hormone (GHRH)","Human Growth Hormone (hGH)","stimulates release"],
  ["Growth hormone-inhibiting hormone (GHIH)","Human Growth Hormone (hGH)","inhibits release"],
  ["Human Growth Hormone (hGH)","Insulin-like growth factors (IGF)","stimulates production"],
  ["Thyrotropin Releasing Hormone (TRH)","Thyroid Stimulating Hormone (TSH)","stimulates release"],
  ["Thyroid Stimulating Hormone (TSH)","Triiodothyronine (T3)","stimulates production"],
  ["Thyroid Stimulating Hormone (TSH)","Thyroxine (T4)","stimulates production"],
  ["Thyroid Stimulating Hormone (TSH)","Calcitonin","stimulates production"],
  ["Triiodothyronine (T3)","Thyroid Stimulating Hormone (TSH)","negative feedback"],
  ["Thyroxine (T4)","Thyroid Stimulating Hormone (TSH)","negative feedback"],
  ["Triiodothyronine (T3)","Thyrotropin Releasing Hormone (TRH)","negative feedback"],
  ["Gonadotropin-releasing Hormone (GnRH)","Follicle Stimulating Hormone (FSH)","stimulates release"],
  ["Gonadotropin-releasing Hormone (GnRH)","Luteinizing Hormone (LH)","stimulates release"],
  ["Follicle Stimulating Hormone (FSH)","Luteinizing Hormone (LH)","co-regulated by GnRH"],
  ["Prolactin Releasing Hormone (PRH)","Prolactin (PRL)","stimulates release"],
  ["Prolactin Inhibiting Hormone (PIH)","Prolactin (PRL)","inhibits release"],
  ["Corticotropin-releasing hormone (CRH)","Adrenocorticotropic Hormone (ACTH)","stimulates release"],
  ["Adrenocorticotropic Hormone (ACTH)","Cortisol","stimulates secretion"],
  ["Adrenocorticotropic Hormone (ACTH)","Androgens (eg: DHEA)","stimulates secretion"],
  ["Cortisol","Corticotropin-releasing hormone (CRH)","negative feedback"],
  ["Cortisol","Adrenocorticotropic Hormone (ACTH)","negative feedback"],
  ["Calcitonin","Parathyroid Hormone (PTH)","antagonistic — Ca2+ balance"],
  ["Parathyroid Hormone (PTH)","Calcitonin","antagonistic — Ca2+ balance"],
  ["Glucagon","Insulin","antagonistic — blood glucose"],
  ["Insulin","Glucagon","antagonistic — blood glucose"],
  ["Somatostatin","Glucagon","inhibits"],
  ["Somatostatin","Insulin","inhibits"],
  ["Pancreatic Polypeptide","Somatostatin","inhibits"],
  ["Somatostatin","Pancreatic Polypeptide","inhibited by"],
  ["Antidiuretic Hormone (ADH)","Aldosterone","both regulate fluid/BP"],
];

function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}

function genQ(pool){
  const item=pool[Math.floor(Math.random()*pool.length)];
  const avail=QUIZZABLE.filter(f=>item[f]&&item[f]!=="-");
  if(!avail.length)return genQ(pool);
  const field=avail[Math.floor(Math.random()*avail.length)];
  const answer=field==="section"?item.section:item[field];
  const label=field==="section"?"Gland / Section":FIELD_LABELS[field];
  const allVals=[...new Set(DATA.filter(d=>{const v=field==="section"?d.section:d[field];return v&&v!=="-"&&v!==answer;}).map(d=>field==="section"?d.section:d[field]))];
  const wrongs=shuffle(allVals).slice(0,3);
  if(wrongs.length<2)return genQ(pool);
  return{item,field,answer,options:shuffle([answer,...wrongs]),label};
}

function findConnections(item) {
  const conns = [];
  CONNECTIONS.forEach(([src,tgt,label]) => {
    if(src===item.name){ const o=DATA.find(d=>d.name===tgt); if(o) conns.push({hormone:o,direction:"→",label}); }
    else if(tgt===item.name){ const o=DATA.find(d=>d.name===src); if(o) conns.push({hormone:o,direction:"←",label}); }
  });
  const seen=new Set();
  return conns.filter(c=>{if(seen.has(c.hormone.name))return false;seen.add(c.hormone.name);return true;});
}

// ─── Dark mode CSS injection ───
const THEME_CSS = `
  :root {
    --bg-app: #ffffff; --bg-primary: #ffffff; --bg-secondary: #f8fafc; --bg-tertiary: #f1f5f9;
    --text-primary: #1a1a2e; --text-secondary: #64748b; --border-primary: #e2e8f0;
    --shadow: rgba(0,0,0,.08); --correct-bg: #dcfce7; --correct-border: #22c55e;
    --incorrect-bg: #fee2e2; --incorrect-border: #ef4444; --card-back-bg: #f8fafc;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg-app: #0f172a; --bg-primary: #1e293b; --bg-secondary: #1e293b; --bg-tertiary: #334155;
      --text-primary: #e2e8f0; --text-secondary: #94a3b8; --border-primary: #334155;
      --shadow: rgba(0,0,0,.3); --correct-bg: #052e16; --correct-border: #16a34a;
      --incorrect-bg: #350a0a; --incorrect-border: #dc2626; --card-back-bg: #1e293b;
    }
  }
  body { background: var(--bg-app) !important; color: var(--text-primary) !important; transition: background .2s, color .2s; }
`;

// ─── COMPONENT ───
export default function App() {
  const [mode, setMode] = useState("menu");
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState(null);
  const [question, setQuestion] = useState(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({}); // { "HormoneName::field": { asked: N, wrong: N } }
  const [statsLoaded, setStatsLoaded] = useState(false);

  // Inject theme CSS once
  useEffect(() => {
    if (!document.getElementById("theme-css")) {
      const s = document.createElement("style"); s.id = "theme-css"; s.textContent = THEME_CSS;
      document.head.appendChild(s);
    }
  }, []);

  // Load stats on mount
  useEffect(() => { store.get("endocrine-quiz-stats").then(v => { if(v) setStats(v); setStatsLoaded(true); }); }, []);

  // Save stats on change
  useEffect(() => { if(statsLoaded) store.set("endocrine-quiz-stats", stats); }, [stats, statsLoaded]);

  const recordAnswer = useCallback((q, correct) => {
    const key = `${q.item.name}::${q.field}`;
    setStats(prev => {
      const entry = prev[key] || { asked:0, wrong:0, hormone:q.item.name, field:q.label };
      return { ...prev, [key]: { ...entry, asked:entry.asked+1, wrong:entry.wrong+(correct?0:1) } };
    });
  }, []);

  const pool = useMemo(() => filter==="All"?DATA:DATA.filter(d=>d.section===filter), [filter]);
  const cards = useMemo(() => shuffle(pool), [pool, mode]);
  const grouped = useMemo(() => {
    const order = filter==="All"?SECTIONS_ORDER:[filter];
    return order.map(s=>({section:s,items:DATA.filter(d=>d.section===s)})).filter(g=>g.items.length);
  }, [filter]);

  // Struggled items: sorted by wrong count, min 1 wrong
  const struggled = useMemo(() => {
    return Object.entries(stats)
      .filter(([,v]) => v.wrong > 0)
      .sort((a,b) => (b[1].wrong/b[1].asked) - (a[1].wrong/a[1].asked))
      .slice(0, 12);
  }, [stats]);

  const font = "'Söhne','Helvetica Neue',sans-serif";

  const FilterBar = () => (
    <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:24}}>
      {FILTER_OPTIONS.map(s=>(
        <button key={s} onClick={()=>setFilter(s)} style={{
          padding:"5px 13px",borderRadius:20,border:"none",cursor:"pointer",fontSize:12,fontWeight:500,
          background:filter===s?(SC[s]||"#4f8cff"):"var(--bg-tertiary)",
          color:filter===s?"#fff":"var(--text-primary)"
        }}>{s}</button>
      ))}
    </div>
  );

  const BackBtn = ({extra}) => (
    <div style={{display:"flex",justifyContent:"space-between",width:"100%",maxWidth:560,marginBottom:14,alignItems:"center"}}>
      <button onClick={()=>setMode("menu")} style={{background:"none",border:"none",cursor:"pointer",fontSize:13,color:"var(--text-secondary)"}}>← Back</button>
      {extra}
    </div>
  );

  // ═══════ MENU ═══════
  if (mode==="menu") return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:font}}>
      <div style={{maxWidth:500,width:"100%",padding:28}}>
        <h1 style={{fontSize:26,fontWeight:700,marginBottom:2,color:"var(--text-primary)"}}>Endocrine System</h1>
        <p style={{color:"var(--text-secondary)",marginBottom:24,fontSize:13}}>Pick a section, then choose how to study</p>
        <FilterBar />
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button onClick={()=>setMode("explore")} style={{flex:"1 1 140px",padding:"16px 0",borderRadius:12,border:"none",cursor:"pointer",fontSize:14,fontWeight:600,background:"var(--bg-secondary)",color:"var(--text-primary)"}}>🧠 Explore & Connect</button>
          <button onClick={()=>{setMode("cards");setCardIdx(0);setFlipped(false);}} style={{flex:"1 1 100px",padding:"16px 0",borderRadius:12,border:"none",cursor:"pointer",fontSize:14,fontWeight:600,background:"var(--bg-secondary)",color:"var(--text-primary)"}}>📇 Flashcards</button>
          <button onClick={()=>{setMode("quiz");setScore(0);setTotal(0);setSelected(null);setQuestion(genQ(pool));}} style={{flex:"1 1 100px",padding:"16px 0",borderRadius:12,border:"none",cursor:"pointer",fontSize:14,fontWeight:600,background:"#4f8cff",color:"#fff"}}>⚡ Quiz</button>
        </div>
        <p style={{textAlign:"center",marginTop:10,fontSize:11,color:"var(--text-secondary)"}}>{pool.length} hormones selected</p>

        {/* Stats panel */}
        {struggled.length > 0 && (
          <div style={{marginTop:28,padding:20,borderRadius:14,background:"var(--bg-secondary)",border:"1px solid var(--border-primary)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div style={{fontSize:14,fontWeight:700,color:"var(--text-primary)"}}>🔴 Needs Work</div>
              <button onClick={async()=>{setStats({});await store.set("endocrine-quiz-stats",{});}} style={{fontSize:11,background:"none",border:"none",cursor:"pointer",color:"var(--text-secondary)",textDecoration:"underline"}}>Reset stats</button>
            </div>
            {struggled.map(([key, v]) => {
              const pct = Math.round((v.wrong / v.asked) * 100);
              const barColor = pct > 60 ? "#ef4444" : pct > 30 ? "#f59e42" : "#eab308";
              return (
                <div key={key} style={{marginBottom:10}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
                    <span style={{color:"var(--text-primary)",fontWeight:500}}>{v.hormone}</span>
                    <span style={{color:"var(--text-secondary)"}}>{v.field} — {v.wrong}/{v.asked} wrong</span>
                  </div>
                  <div style={{height:6,borderRadius:3,background:"var(--bg-tertiary)",overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${pct}%`,borderRadius:3,background:barColor,transition:"width .3s"}} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  // ═══════ EXPLORE ═══════
  if (mode==="explore") return (
    <div style={{minHeight:"100vh",fontFamily:font,padding:24,maxWidth:640,margin:"0 auto"}}>
      <BackBtn />
      <h2 style={{fontSize:20,fontWeight:700,marginBottom:4,color:"var(--text-primary)"}}>Explore & Connect</h2>
      <p style={{fontSize:12,color:"var(--text-secondary)",marginBottom:20}}>Tap a hormone to see its details and connections to others</p>
      <FilterBar />
      {grouped.map(g=>(
        <div key={g.section} style={{marginBottom:28}}>
          <div style={{fontSize:13,fontWeight:700,color:SC[g.section],textTransform:"uppercase",letterSpacing:1.2,marginBottom:10,borderBottom:`2px solid ${SC[g.section]}33`,paddingBottom:6}}>{g.section}</div>
          {g.items.map((item,i)=>{
            const isOpen=expanded===item.name;
            const fields=Object.keys(FIELD_LABELS).filter(f=>item[f]&&item[f]!=="-");
            const conns=isOpen?findConnections(item):[];
            return (
              <div key={i} style={{marginBottom:8}}>
                <button onClick={()=>setExpanded(isOpen?null:item.name)} style={{
                  width:"100%",textAlign:"left",padding:"12px 16px",borderRadius:isOpen?"12px 12px 0 0":"12px",
                  border:"none",cursor:"pointer",fontSize:14,fontWeight:600,
                  background:isOpen?SC[g.section]+"18":"var(--bg-secondary)",
                  color:"var(--text-primary)",borderLeft:`3px solid ${SC[g.section]}`
                }}>
                  {item.name}<span style={{float:"right",fontSize:12,color:"var(--text-secondary)"}}>{isOpen?"▾":"›"}</span>
                </button>
                {isOpen&&(
                  <div style={{padding:"16px 18px",background:"var(--bg-secondary)",borderRadius:"0 0 12px 12px",borderLeft:`3px solid ${SC[g.section]}`}}>
                    <div style={{display:"grid",gap:10,fontSize:13,lineHeight:1.6,color:"var(--text-primary)"}}>
                      {fields.map(f=>(
                        <div key={f}>
                          <div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",letterSpacing:.8,marginBottom:2}}>{FIELD_LABELS[f]}</div>
                          <div>{item[f]}</div>
                        </div>
                      ))}
                    </div>
                    {conns.length>0&&(
                      <div style={{marginTop:16,paddingTop:14,borderTop:"1px solid var(--border-primary)"}}>
                        <div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",letterSpacing:.8,marginBottom:8}}>🔗 Connected Hormones</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                          {conns.map((c,ci)=>(
                            <button key={ci} onClick={()=>setExpanded(c.hormone.name)} style={{
                              padding:"5px 12px",borderRadius:16,border:"none",cursor:"pointer",fontSize:12,fontWeight:500,
                              background:SC[c.hormone.section]+"22",color:SC[c.hormone.section]
                            }}>{c.direction} {c.hormone.name} — {c.label}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  // ═══════ FLASHCARDS ═══════
  if (mode==="cards") {
    const card=cards[cardIdx];
    const fields=Object.keys(FIELD_LABELS).filter(f=>card[f]&&card[f]!=="-");
    return (
      <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:font,padding:24}}>
        <BackBtn extra={<span style={{fontSize:12,color:"var(--text-secondary)"}}>{cardIdx+1}/{cards.length}</span>} />
        <div onClick={()=>setFlipped(!flipped)} style={{
          width:"100%",maxWidth:560,minHeight:300,borderRadius:16,padding:28,cursor:"pointer",
          background:flipped?"var(--card-back-bg)":(SC[card.section]||"#4f8cff"),
          color:flipped?"var(--text-primary)":"#fff",
          transition:"all .3s",display:"flex",flexDirection:"column",justifyContent:"center",
          boxShadow:`0 4px 24px var(--shadow)`
        }}>
          {!flipped?(
            <>
              <div style={{fontSize:11,textTransform:"uppercase",letterSpacing:1.5,opacity:.7,marginBottom:8}}>{card.section}</div>
              <div style={{fontSize:24,fontWeight:700,lineHeight:1.3}}>{card.name}</div>
              <div style={{fontSize:12,opacity:.5,marginTop:24}}>Tap to reveal</div>
            </>
          ):(
            <div style={{fontSize:13,lineHeight:1.9}}>
              <div style={{fontWeight:700,fontSize:16,marginBottom:12,color:SC[card.section]}}>{card.name}</div>
              {fields.map(f=>(<div key={f}><span style={{fontWeight:600,color:"var(--text-secondary)"}}>{FIELD_LABELS[f]}:</span> {card[f]}</div>))}
            </div>
          )}
        </div>
        <div style={{display:"flex",gap:12,marginTop:18}}>
          <button disabled={cardIdx===0} onClick={()=>{setCardIdx(i=>i-1);setFlipped(false);}} style={{padding:"10px 22px",borderRadius:10,border:"none",cursor:"pointer",fontSize:13,background:"var(--bg-tertiary)",color:"var(--text-primary)",opacity:cardIdx===0?.4:1}}>Prev</button>
          <button disabled={cardIdx>=cards.length-1} onClick={()=>{setCardIdx(i=>i+1);setFlipped(false);}} style={{padding:"10px 22px",borderRadius:10,border:"none",cursor:"pointer",fontSize:13,background:"#4f8cff",color:"#fff",opacity:cardIdx>=cards.length-1?.4:1}}>Next</button>
        </div>
      </div>
    );
  }

  // ═══════ QUIZ ═══════
  const q=question;
  if(!q)return null;
  const isCorrect=selected===q.answer;
  const answered=selected!==null;
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:font,padding:24}}>
      <BackBtn extra={<span style={{fontSize:13,color:"var(--text-secondary)",fontWeight:600}}>{score}/{total}</span>} />
      <div style={{width:"100%",maxWidth:560,borderRadius:16,padding:28,background:"var(--bg-secondary)",boxShadow:`0 2px 16px var(--shadow)`}}>
        <div style={{fontSize:11,textTransform:"uppercase",letterSpacing:1.5,color:SC[q.item.section],fontWeight:600,marginBottom:6}}>{q.item.section}</div>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4,color:"var(--text-primary)"}}>{q.item.name}</div>
        <div style={{fontSize:13,color:"var(--text-secondary)",marginBottom:22}}>What is the <strong>{q.label}</strong>?</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {q.options.map((opt,i)=>{
            let bg="var(--bg-primary)",border="1px solid var(--border-primary)";
            if(answered&&opt===q.answer){bg="var(--correct-bg)";border=`1px solid var(--correct-border)`;}
            else if(answered&&opt===selected&&!isCorrect){bg="var(--incorrect-bg)";border=`1px solid var(--incorrect-border)`;}
            return <button key={i} disabled={answered} onClick={()=>{
              setSelected(opt);setTotal(t=>t+1);
              const correct=opt===q.answer;
              if(correct)setScore(s=>s+1);
              recordAnswer(q,correct);
            }}
              style={{padding:"11px 16px",borderRadius:10,border,background:bg,color:"var(--text-primary)",cursor:answered?"default":"pointer",textAlign:"left",fontSize:13,lineHeight:1.4}}>{opt}</button>;
          })}
        </div>
        {answered&&(
          <div style={{marginTop:18,textAlign:"center"}}>
            <div style={{fontSize:14,fontWeight:600,color:isCorrect?"var(--correct-border)":"var(--incorrect-border)",marginBottom:10}}>{isCorrect?"Correct!":"Incorrect"}</div>
            <button onClick={()=>{setSelected(null);setQuestion(genQ(pool));}} style={{padding:"10px 28px",borderRadius:10,border:"none",cursor:"pointer",fontSize:13,fontWeight:600,background:"#4f8cff",color:"#fff"}}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}