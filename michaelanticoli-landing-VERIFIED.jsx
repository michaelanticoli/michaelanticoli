import { useState, useEffect, useRef } from "react";

// ─── STYLE INJECTION ─────────────────────────────────────────────────────────
const _s = document.createElement("style");
_s.textContent = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Barlow+Condensed:wght@300;400;600;700;900&family=Karla:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{background:#080808;overflow-x:hidden}
:root{
  --bg:#080808;--gold:#B8924A;
  --gd:rgba(184,146,74,0.12);--gm:rgba(184,146,74,0.28);
  --w:#F5F0E8;--w7:rgba(245,240,232,0.7);
  --w5:rgba(245,240,232,0.5);--w3:rgba(245,240,232,0.3);
  --w15:rgba(245,240,232,0.15)
}
@keyframes up{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@keyframes slow-in{from{opacity:0}to{opacity:1}}
.up{animation:up 0.9s ease both}
.slow-in{animation:slow-in 1.3s ease both}
input{background:transparent;border:none;border-bottom:1px solid var(--gm);
  color:var(--w);font-family:'Karla',sans-serif;font-size:.9rem;
  padding:.6rem 0;width:100%;outline:none;transition:border-color .3s}
input:focus{border-bottom-color:var(--gold)}
input::placeholder{color:var(--w3)}
input[type=date]::-webkit-calendar-picker-indicator,
input[type=time]::-webkit-calendar-picker-indicator{
  filter:invert(.65) sepia(.6) saturate(4);cursor:pointer;opacity:.7}
::-webkit-scrollbar{width:2px}
::-webkit-scrollbar-thumb{background:var(--gd)}
a{color:inherit;text-decoration:none}
`;
document.head.appendChild(_s);

// ─── FONT SHORTHANDS ─────────────────────────────────────────────────────────
const co = { fontFamily:"'Cormorant Garamond',Georgia,serif" };
const ba = { fontFamily:"'Barlow Condensed','Arial Narrow',sans-serif" };
const ka = { fontFamily:"'Karla',sans-serif" };

// ─── ASTROLOGICAL CALCULATIONS ────────────────────────────────────────────────
function calcSun(ds) {
  const d = new Date(ds + "T12:00:00");
  const m = d.getMonth() + 1, n = d.getDate();
  if((m===3&&n>=21)||(m===4&&n<=19)) return "aries";
  if((m===4&&n>=20)||(m===5&&n<=20)) return "taurus";
  if((m===5&&n>=21)||(m===6&&n<=20)) return "gemini";
  if((m===6&&n>=21)||(m===7&&n<=22)) return "cancer";
  if((m===7&&n>=23)||(m===8&&n<=22)) return "leo";
  if((m===8&&n>=23)||(m===9&&n<=22)) return "virgo";
  if((m===9&&n>=23)||(m===10&&n<=22)) return "libra";
  if((m===10&&n>=23)||(m===11&&n<=21)) return "scorpio";
  if((m===11&&n>=22)||(m===12&&n<=21)) return "sagittarius";
  if((m===12&&n>=22)||(m===1&&n<=19)) return "capricorn";
  if((m===1&&n>=20)||(m===2&&n<=18)) return "aquarius";
  return "pisces";
}

function calcMoon(ds) {
  // Approximate: reference new moon Jan 6 2000 in Capricorn
  const ref = new Date("2000-01-06T18:14:00");
  const tgt = new Date(ds + "T12:00:00");
  const days = (tgt - ref) / 86400000;
  const list = ["capricorn","aquarius","pisces","aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius"];
  const raw = ((days % 27.3) / 27.3) * 12;
  const idx = Math.floor(((raw % 12) + 12) % 12);
  return list[idx];
}

function calcAsc(ts) {
  if (!ts) return null;
  const [h, m] = ts.split(":").map(Number);
  const hour = h + (m || 0) / 60;
  // Simplified ~2hrs per sign; location-dependent in reality
  const list = ["cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces","aries","taurus","gemini"];
  return list[Math.floor(hour / 2) % 12];
}

// ─── SIGN DATA (QUANTUMELODIC SYSTEM) ────────────────────────────────────────
const SIGNS = {
  aries:       { n:"Aries",       sym:"♈", key:"C",   mode:"Phrygian",        bpm:144, el:"Fire",  q:"Cardinal", d:"Ignition Protocol",  ins:"Brass",            c:"#C04040", h:["Unison","Perfect Fifth","Octave"],                 t:"A Cardinal Fire signature — initiating, direct, primal. Your harmonic center is a tonic C driven by urgency and forward motion. The Phrygian mode descends from the root by a half step: a frequency that confronts before it resolves." },
  taurus:      { n:"Taurus",      sym:"♉", key:"D♭",  mode:"Lydian",          bpm:72,  el:"Earth", q:"Fixed",    d:"Resonance Field",     ins:"Piano",            c:"#5C8A3C", h:["Major Third","Perfect Fifth","Major Seventh"],    t:"A Fixed Earth signature — patient, sensory, enduring. The Lydian mode lifts stable ground with a raised fourth that opens the horizon into warmth and longing. Beauty that insists on being felt." },
  gemini:      { n:"Gemini",      sym:"♊", key:"D",   mode:"Mixolydian",      bpm:126, el:"Air",   q:"Mutable",  d:"Dual Transmission",   ins:"Strings",          c:"#B89030", h:["Major Second","Tritone","Minor Seventh"],         t:"A Mutable Air signature — quick, adaptive, bifurcated. The Mixolydian bends the seventh, creating restless optimism that reaches for resolution and always finds another path forward instead." },
  cancer:      { n:"Cancer",      sym:"♋", key:"E♭",  mode:"Dorian",          bpm:84,  el:"Water", q:"Cardinal", d:"Tidal Memory",        ins:"Woodwinds",        c:"#4080B0", h:["Minor Third","Perfect Fifth","Minor Seventh"],    t:"A Cardinal Water signature — receptive, recursive, protective. The Dorian mode holds both the melancholy of minor and a raised sixth that offers unexpected light at the depth of the tide." },
  leo:         { n:"Leo",         sym:"♌", key:"E",   mode:"Ionian",          bpm:116, el:"Fire",  q:"Fixed",    d:"Solar Signature",     ins:"Full Orchestra",   c:"#C07820", h:["Major Third","Perfect Fifth","Major Seventh"],    t:"A Fixed Fire signature — radiant, sovereign, theatrical. The major scale in tonic E claims its authority completely. No borrowed tones. No shadow. Pure assertion." },
  virgo:       { n:"Virgo",       sym:"♍", key:"F",   mode:"Aeolian",         bpm:96,  el:"Earth", q:"Mutable",  d:"Harmonic Analysis",   ins:"Chamber Ensemble", c:"#7A9050", h:["Minor Second","Perfect Fourth","Minor Sixth"],    t:"A Mutable Earth signature — precise, discerning, functional. The natural minor grounds the system while leaving space for iterative refinement. Form is always in service of meaning." },
  libra:       { n:"Libra",       sym:"♎", key:"F♯",  mode:"Lydian",          bpm:100, el:"Air",   q:"Cardinal", d:"Symmetry Protocol",   ins:"Harp",             c:"#8050B0", h:["Major Third","Tritone","Major Sixth"],            t:"A Cardinal Air signature — balanced, relational, aesthetic. The Lydian's sharpened fourth holds exquisite tension between resolution and beauty. An art form that is itself the message." },
  scorpio:     { n:"Scorpio",     sym:"♏", key:"G",   mode:"Phrygian",        bpm:88,  el:"Water", q:"Fixed",    d:"Deep Frequency",      ins:"Cello",            c:"#903030", h:["Minor Second","Tritone","Minor Seventh"],         t:"A Fixed Water signature — intense, penetrating, transformative. The Phrygian descends from root by a half step — a signature of irreversible depth. What enters this frequency does not leave unchanged." },
  sagittarius: { n:"Sagittarius", sym:"♐", key:"A♭",  mode:"Mixolydian",      bpm:138, el:"Fire",  q:"Mutable",  d:"Expansion Wave",      ins:"Brass Ensemble",   c:"#7040A0", h:["Major Third","Perfect Fifth","Minor Seventh"],   t:"A Mutable Fire signature — expansive, philosophical, propulsive. The Mixolydian's flatted seventh keeps the horizon permanently open. There is always one more territory to cross." },
  capricorn:   { n:"Capricorn",   sym:"♑", key:"A",   mode:"Dorian",          bpm:76,  el:"Earth", q:"Cardinal", d:"Structural Logic",    ins:"Bass + Strings",   c:"#407878", h:["Minor Third","Perfect Fifth","Major Seventh"],   t:"A Cardinal Earth signature — disciplined, structural, long-horizon. The Dorian builds upward with patience. Its raised sixth is a reward visible only to those willing to complete the climb." },
  aquarius:    { n:"Aquarius",    sym:"♒", key:"B♭",  mode:"Lydian Dominant", bpm:108, el:"Air",   q:"Fixed",    d:"Signal Architecture", ins:"Synthesizer",      c:"#3050B0", h:["Major Second","Tritone","Minor Seventh"],         t:"A Fixed Air signature — innovative, systemic, detached. The Lydian Dominant fuses a raised fourth with a flatted seventh — future and friction arriving simultaneously in the same signal." },
  pisces:      { n:"Pisces",      sym:"♓", key:"B",   mode:"Dorian ♭2",       bpm:62,  el:"Water", q:"Mutable",  d:"Dissolution Field",   ins:"Strings + Choir",  c:"#506090", h:["Minor Second","Perfect Fourth","Minor Seventh"], t:"A Mutable Water signature — permeable, devotional, liminal. The Dorian ♭2 dissolves the boundary between self and tone. A frequency that remembers more than it knows." },
};

// ─── INTRO SEQUENCE ───────────────────────────────────────────────────────────
const FRAMES = [
  { t:"Some people make brands.",          ms:400,   s:"phrase" },
  { t:"Some make music.",                  ms:1500,  s:"phrase" },
  { t:"Some make systems.",                ms:2600,  s:"phrase" },
  { t:"I make translations.",              ms:3900,  s:"gold" },
  { t:"RULE",                              ms:5400,  s:"rule" },
  { t:"Between data and meaning.",         ms:6000,  s:"bridge" },
  { t:"Sound and identity.",               ms:7100,  s:"bridge" },
  { t:"Strategy and experience.",          ms:8200,  s:"bridge" },
  { t:"MICHAEL ANTICOLI",                  ms:9800,  s:"name" },
  { t:"Interdisciplinary Strategist · Composer · Creative Technologist", ms:10600, s:"sub" },
];

function Intro({ onDone }) {
  const [seen, setSeen] = useState([]);
  const [fading, setFading] = useState(false);
  const tids = useRef([]);
  const fired = useRef(false);

  const finish = () => {
    if (fired.current) return;
    fired.current = true;
    tids.current.forEach(clearTimeout);
    setFading(true);
    tids.current.push(setTimeout(onDone, 850));
  };

  useEffect(() => {
    FRAMES.forEach((_, i) => {
      tids.current.push(setTimeout(() => setSeen(p => [...p, i]), FRAMES[i].ms));
    });
    tids.current.push(setTimeout(() => setFading(true), 12800));
    tids.current.push(setTimeout(onDone, 13700));
    return () => tids.current.forEach(clearTimeout);
  }, []);

  return (
    <div
      onClick={finish}
      style={{
        position:"fixed", inset:0, zIndex:999,
        background:"#080808", cursor:"pointer",
        display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center",
        padding:"2rem", overflow:"hidden",
        opacity: fading ? 0 : 1, transition:"opacity 0.85s ease",
      }}
    >
      <div style={{ maxWidth:520, width:"100%" }}>
        {FRAMES.map((f, i) => {
          if (!seen.includes(i)) return null;

          if (f.s === "rule") return (
            <div key={i} className="up"
              style={{ width:36, height:1, background:"rgba(184,146,74,0.5)", margin:"2.2rem 0" }} />
          );
          if (f.s === "phrase") return (
            <p key={i} className="up" style={{
              ...co, fontSize:"clamp(1.35rem,3.5vw,1.95rem)",
              fontWeight:300, fontStyle:"italic",
              color:"rgba(245,240,232,0.82)", marginBottom:"0.45rem",
              letterSpacing:"0.005em", lineHeight:1.45,
            }}>{f.t}</p>
          );
          if (f.s === "gold") return (
            <p key={i} className="up" style={{
              ...co, fontSize:"clamp(1.35rem,3.5vw,1.95rem)",
              fontWeight:400, color:"#B8924A", lineHeight:1.45,
            }}>{f.t}</p>
          );
          if (f.s === "bridge") return (
            <p key={i} className="up" style={{
              ...ka, fontSize:"clamp(0.68rem,1.8vw,0.82rem)", fontWeight:300,
              color:"rgba(245,240,232,0.38)", letterSpacing:"0.13em",
              textTransform:"uppercase", marginBottom:"0.3rem",
            }}>{f.t}</p>
          );
          if (f.s === "name") return (
            <h1 key={i} className="up" style={{
              ...ba, fontSize:"clamp(2.5rem,9vw,5.2rem)",
              fontWeight:900, color:"#F5F0E8",
              letterSpacing:"0.03em", textTransform:"uppercase",
              lineHeight:0.92, marginTop:"2.2rem",
            }}>{f.t}</h1>
          );
          if (f.s === "sub") return (
            <p key={i} className="up" style={{
              ...ka, fontSize:"clamp(0.6rem,1.4vw,0.72rem)",
              color:"#B8924A", letterSpacing:"0.18em",
              textTransform:"uppercase", fontWeight:300, marginTop:"0.7rem",
            }}>{f.t}</p>
          );
          return null;
        })}
      </div>

      <p style={{
        position:"absolute", bottom:"1.5rem", ...ka,
        fontSize:"0.6rem", letterSpacing:"0.18em",
        textTransform:"uppercase", color:"rgba(245,240,232,0.18)",
      }}>tap to skip</p>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
function Nav() {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const fn = () => setPast(window.scrollY > 56);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const link = (label, href) => (
    <a key={label} href={href}
      style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.18em", textTransform:"uppercase", color:"rgba(245,240,232,0.42)", transition:"color .3s" }}
      onMouseEnter={e=>e.currentTarget.style.color="#B8924A"}
      onMouseLeave={e=>e.currentTarget.style.color="rgba(245,240,232,0.42)"}
    >{label}</a>
  );

  return (
    <nav style={{
      position:"fixed", top:0, left:0, right:0, zIndex:100,
      padding:"1.2rem 2rem",
      display:"flex", justifyContent:"space-between", alignItems:"center",
      background: past ? "rgba(8,8,8,0.93)" : "transparent",
      backdropFilter: past ? "blur(14px)" : "none",
      borderBottom: past ? "1px solid rgba(184,146,74,0.1)" : "none",
      transition:"all 0.4s",
    }}>
      <span style={{ ...ba, fontSize:"0.85rem", fontWeight:700, letterSpacing:"0.24em", textTransform:"uppercase", color:"#F5F0E8" }}>MA</span>
      <div style={{ display:"flex", gap:"2rem" }}>
        {link("Work","#work")}
        {link("Hire","mailto:michaelanticoli@gmail.com")}
        {link("World","#world")}
      </div>
    </nav>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function Hero() {
  return (
    <section style={{ padding:"clamp(7rem,16vw,11rem) 2rem clamp(3rem,6vw,5rem)", maxWidth:980, margin:"0 auto" }}>
      <div style={{ width:44, height:1, background:"#B8924A", marginBottom:"2.5rem" }} />

      <h1 style={{
        ...ba, fontSize:"clamp(3.8rem,14vw,9rem)",
        fontWeight:900, lineHeight:0.87, letterSpacing:"-0.01em",
        color:"#F5F0E8", textTransform:"uppercase", marginBottom:"2.5rem",
      }}>
        Michael<br/>Anticoli
      </h1>

      <div style={{ maxWidth:460, borderLeft:"1px solid rgba(184,146,74,0.32)", paddingLeft:"1.5rem" }}>
        <p style={{
          ...co, fontSize:"clamp(1.1rem,2.4vw,1.4rem)", fontStyle:"italic",
          fontWeight:300, color:"rgba(245,240,232,0.65)", lineHeight:1.65, marginBottom:"1rem",
        }}>
          I have spent the past several years building an interconnected body of work across strategy, sound, symbolism, and technology.
        </p>
        <p style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.2em", textTransform:"uppercase", color:"#B8924A", fontWeight:400 }}>
          Interdisciplinary Strategist · Composer · Creative Technologist
        </p>
      </div>
    </section>
  );
}

// ─── VERIFIED QUANTUMELODIC + ELEVENLABS SONG ENGINE ──────────────────────────
function Engine() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [loc, setLoc] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState("");

  const run = async () => {
    if (!date || loading) return;
    setLoading(true); setShow(false); setResult(null); setError("");
    setPhase("Calculating natal chart…");
    try {
      const response = await fetch("/.netlify/functions/generate-quantumelodic-song", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ birthDate: date, birthTime: time, birthLocation: loc })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Song generation failed.");
      if (!data.receipt?.quantumelodicEngineUsed || !data.receipt?.elevenLabsUsed || !data.audioUrl) {
        throw new Error("Verification failed: missing Quantumelodic or ElevenLabs receipt.");
      }
      setPhase("Received verified audio.");
      setResult(data);
      setTimeout(() => setShow(true), 80);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const music = result?.music;
  const chart = result?.chart;
  const receipt = result?.receipt;
  const sd = music?.sunSignKey ? SIGNS[music.sunSignKey] : null;
  const accent = sd?.c || "#B8924A";

  const BtnStyle = {
    background:"transparent",
    border:`1px solid ${date && !loading ? "#B8924A" : "rgba(184,146,74,0.28)"}`,
    color: date && !loading ? "#B8924A" : "rgba(184,146,74,0.32)",
    ...ba, fontSize:"0.68rem", fontWeight:600,
    letterSpacing:"0.26em", textTransform:"uppercase",
    padding:"0.9rem 2.5rem", cursor: date && !loading ? "pointer" : "default",
    transition:"all 0.3s",
  };

  return (
    <section style={{ padding:"clamp(3rem,8vw,6rem) 2rem", borderTop:"1px solid rgba(184,146,74,0.1)" }}>
      <div style={{ maxWidth:760, margin:"0 auto" }}>
        <p style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"#B8924A", marginBottom:"0.75rem" }}>
          Quantumelodic Engine · ElevenLabs Verified
        </p>
        <h2 style={{ ...co, fontSize:"clamp(1.8rem,4.5vw,2.8rem)", fontWeight:300, fontStyle:"italic", color:"#F5F0E8", lineHeight:1.2, marginBottom:"1rem" }}>
          Generate your birth chart as a song.
        </h2>
        <p style={{ ...ka, fontSize:"0.84rem", color:"rgba(245,240,232,0.44)", lineHeight:1.8, maxWidth:520, marginBottom:"3rem" }}>
          Enter birth data. The backend runs the Quantumelodic translation engine, compiles a structured music prompt, calls ElevenLabs, and returns a verification receipt with the audio.
        </p>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))", gap:"2rem 3rem", marginBottom:"2.5rem" }}>
          {[
            { label:"Birth Date *", type:"date",  val:date, set:setDate, extra:{ max: new Date().toISOString().split("T")[0] } },
            { label:"Birth Time",   type:"time",  val:time, set:setTime },
            { label:"Birth City",   type:"text",  val:loc,  set:setLoc, extra:{ placeholder:"Los Angeles, CA" } },
          ].map(({ label, type, val, set, extra={} }) => (
            <div key={label}>
              <label style={{ ...ka, display:"block", fontSize:"0.58rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"rgba(245,240,232,0.32)", marginBottom:"0.5rem" }}>{label}</label>
              <input type={type} value={val} onChange={e => set(e.target.value)} {...extra} />
            </div>
          ))}
        </div>

        <button onClick={run} disabled={!date || loading} style={BtnStyle}
          onMouseEnter={e=>{ if(date&&!loading){ e.currentTarget.style.background="#B8924A"; e.currentTarget.style.color="#080808"; } }}
          onMouseLeave={e=>{ e.currentTarget.style.background="transparent"; e.currentTarget.style.color=date&&!loading?"#B8924A":"rgba(184,146,74,0.32)"; }}>
          {loading ? "Generating Song…" : "Generate Verified Song"}
        </button>

        {loading && <p className="up" style={{ ...ka, marginTop:"1.2rem", color:"rgba(245,240,232,0.48)", fontSize:"0.78rem", letterSpacing:"0.08em" }}>{phase || "Working…"}</p>}
        {error && <p className="up" style={{ ...ka, marginTop:"1.2rem", color:"#d98b6f", fontSize:"0.82rem", lineHeight:1.6 }}>Generation stopped: {error}</p>}

        {show && result && music && (
          <div className="up" style={{ marginTop:"3rem", border:"1px solid rgba(184,146,74,0.16)", background:"rgba(184,146,74,0.022)", position:"relative", overflow:"hidden" }}>
            <div style={{ height:2, background:`linear-gradient(90deg,${accent} 0%,transparent 100%)` }} />
            <div style={{ padding:"clamp(1.5rem,4vw,2.2rem)" }}>
              <div style={{ display:"flex", justifyContent:"space-between", gap:"1.5rem", flexWrap:"wrap", marginBottom:"1.4rem" }}>
                <div>
                  <p style={{ ...ka, fontSize:"0.56rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"#B8924A", marginBottom:"0.55rem" }}>Verified Generated Song</p>
                  <h3 style={{ ...ba, fontSize:"clamp(2rem,6vw,3.5rem)", fontWeight:900, color:"#F5F0E8", lineHeight:1 }}>{music.key} · {music.mode}</h3>
                  <p style={{ ...ka, fontSize:"0.78rem", color:"rgba(245,240,232,0.42)", marginTop:"0.4rem" }}>{music.bpm} BPM · {music.instruments?.join(" + ")}</p>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{ ...ka, fontSize:"0.55rem", letterSpacing:"0.18em", textTransform:"uppercase", color:"rgba(245,240,232,0.28)", marginBottom:"0.4rem" }}>Chart</p>
                  <p style={{ ...ka, fontSize:"0.8rem", color:"rgba(245,240,232,0.62)", lineHeight:1.7 }}>Sun {chart?.sun}<br/>Moon {chart?.moon || "—"}<br/>Asc {chart?.ascendant || "—"}</p>
                </div>
              </div>

              <audio controls src={result.audioUrl} style={{ width:"100%", margin:"0.4rem 0 1.6rem" }} />

              <div style={{ borderTop:"1px solid rgba(184,146,74,0.08)", paddingTop:"1.4rem", marginBottom:"1.4rem" }}>
                <p style={{ ...ka, fontSize:"0.57rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"rgba(245,240,232,0.25)", marginBottom:"0.65rem" }}>Harmonic Signature</p>
                <div style={{ display:"flex", gap:"0.5rem", flexWrap:"wrap" }}>
                  {music.harmonicSignature?.map(h => <span key={h} style={{ ...ka, fontSize:"0.72rem", color:"rgba(245,240,232,0.52)", padding:"0.22rem 0.7rem", border:"1px solid rgba(184,146,74,0.16)" }}>{h}</span>)}
                </div>
              </div>

              <p style={{ ...co, fontSize:"1.05rem", fontStyle:"italic", fontWeight:300, color:"rgba(245,240,232,0.72)", lineHeight:1.78, marginBottom:"1.4rem" }}>{music.reading}</p>

              <details style={{ borderTop:"1px solid rgba(184,146,74,0.08)", paddingTop:"1.1rem" }}>
                <summary style={{ ...ka, cursor:"pointer", fontSize:"0.62rem", letterSpacing:"0.18em", textTransform:"uppercase", color:"#B8924A" }}>Verification Receipt</summary>
                <pre style={{ whiteSpace:"pre-wrap", marginTop:"1rem", color:"rgba(245,240,232,0.46)", fontSize:"0.68rem", lineHeight:1.6, fontFamily:"monospace" }}>{JSON.stringify(receipt, null, 2)}</pre>
              </details>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── THREE PATHS ──────────────────────────────────────────────────────────────
const PATHS = [
  { id:"hire",    label:"Hire Michael",      sub:"Work · Collaboration · Strategy", arrow:"→", href:"mailto:michaelanticoli@gmail.com", cta:"Start a Conversation", desc:"Brand strategy, creative technology, experience design, AI systems, writing, product thinking, and select hospitality and operational opportunities." },
  { id:"explore", label:"Explore the Work",  sub:"Projects · Case Studies · Systems", arrow:"↓", href:"#work", cta:"Enter the Portfolio",     desc:"MOONtuner, Quantumelodics, Cultivarot, Digital Smudging, strategic portfolio, Astro-Harmonic engine." },
  { id:"world",   label:"Enter the World",   sub:"Art · Music · Writing",           arrow:"↗", href:"#world", cta:"Begin Exploring",          desc:"Everything Is Singing, Spotify catalog, Sonic Tarot, compositions, experiments, and writings." },
];

function Paths() {
  const [hov, setHov] = useState(null);
  return (
    <section id="work" style={{ padding:"clamp(3rem,8vw,6rem) 2rem", borderTop:"1px solid rgba(184,146,74,0.1)" }}>
      <div style={{ maxWidth:980, margin:"0 auto" }}>
        <p style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"#B8924A", marginBottom:"2.5rem" }}>
          One front door. Multiple rooms.
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:"1px", background:"rgba(184,146,74,0.1)" }}>
          {PATHS.map(p => (
            <div key={p.id}
              onMouseEnter={() => setHov(p.id)}
              onMouseLeave={() => setHov(null)}
              style={{
                background: hov === p.id ? "rgba(184,146,74,0.045)" : "#080808",
                padding:"clamp(1.8rem,4vw,2.5rem)", transition:"background 0.3s", cursor:"pointer",
              }}
            >
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"1.2rem" }}>
                <div>
                  <h3 style={{ ...co, fontSize:"1.75rem", fontWeight:400, color:"#F5F0E8", lineHeight:1, marginBottom:"0.3rem" }}>{p.label}</h3>
                  <p style={{ ...ka, fontSize:"0.57rem", letterSpacing:"0.16em", textTransform:"uppercase", color:"rgba(245,240,232,0.28)" }}>{p.sub}</p>
                </div>
                <span style={{ fontSize:"1.3rem", fontFamily:"monospace", color: hov===p.id ? "#B8924A" : "rgba(184,146,74,0.28)", transition:"color 0.3s" }}>{p.arrow}</span>
              </div>
              <p style={{ ...ka, fontSize:"0.8rem", color:"rgba(245,240,232,0.4)", lineHeight:1.8, marginBottom:"2rem" }}>{p.desc}</p>
              <a href={p.href} style={{ ...ba, fontSize:"0.63rem", letterSpacing:"0.2em", textTransform:"uppercase", color:"#B8924A", fontWeight:600, borderBottom:"1px solid rgba(184,146,74,0.32)", paddingBottom:2 }}>{p.cta}</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── WORLD SECTION ────────────────────────────────────────────────────────────
const WORLD = [
  { label:"Everything Is Singing", sub:"Book · Moontuner Press, 2026", href:"https://amazon.com", note:"Available on Amazon" },
  { label:"MOONtuner",             sub:"System · Lunar Method",        href:"https://moontuner.xyz", note:"moontuner.xyz" },
  { label:"Quantumelodics",        sub:"Theory · Creative Universe",   href:"https://quantumelodies.com", note:"quantumelodies.com" },
  { label:"Cultivarot",            sub:"Tarot · Harmonic Frequencies", href:"https://cultivarot.xyz", note:"cultivarot.xyz" },
  { label:"Spotify Catalog",       sub:"Music · 2019–Present",        href:"https://open.spotify.com", note:"Open in Spotify" },
  { label:"Strategic Portfolio",   sub:"Brand · CP+B · Diageo",       href:"#", note:"By request" },
];

function World() {
  const [hov, setHov] = useState(null);
  return (
    <section id="world" style={{ padding:"clamp(3rem,8vw,6rem) 2rem", borderTop:"1px solid rgba(184,146,74,0.1)" }}>
      <div style={{ maxWidth:980, margin:"0 auto" }}>
        <p style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.22em", textTransform:"uppercase", color:"#B8924A", marginBottom:"2.5rem" }}>
          The Ecosystem
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:"1px", background:"rgba(184,146,74,0.1)" }}>
          {WORLD.map((w,i) => (
            <a key={i} href={w.href}
              onMouseEnter={() => setHov(i)}
              onMouseLeave={() => setHov(null)}
              style={{
                display:"block", padding:"1.8rem",
                background: hov===i ? "rgba(184,146,74,0.04)" : "#080808",
                transition:"background 0.3s", textDecoration:"none",
              }}
            >
              <div style={{ ...ba, fontSize:"0.55rem", letterSpacing:"0.18em", textTransform:"uppercase", color:"rgba(245,240,232,0.28)", marginBottom:"0.4rem" }}>{w.sub}</div>
              <h3 style={{ ...co, fontSize:"1.5rem", fontWeight:400, color: hov===i ? "#F5F0E8" : "rgba(245,240,232,0.78)", marginBottom:"1.2rem", transition:"color 0.3s" }}>{w.label}</h3>
              <p style={{ ...ka, fontSize:"0.63rem", letterSpacing:"0.1em", color: hov===i ? "#B8924A" : "rgba(184,146,74,0.45)", transition:"color 0.3s" }}>{w.note} →</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer style={{
      padding:"2.5rem 2rem", borderTop:"1px solid rgba(184,146,74,0.1)",
      display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"1rem",
    }}>
      <p style={{ ...ba, fontSize:"0.62rem", letterSpacing:"0.2em", textTransform:"uppercase", color:"rgba(245,240,232,0.22)" }}>
        Michael Anticoli · Los Angeles · {new Date().getFullYear()}
      </p>
      <div style={{ display:"flex", gap:"1.5rem", flexWrap:"wrap" }}>
        {[["michaelanticoli@gmail.com","mailto:michaelanticoli@gmail.com"],["moontuner.xyz","https://moontuner.xyz"],["973.349.8750","tel:9733498750"]].map(([l,h]) => (
          <a key={l} href={h}
            style={{ ...ka, fontSize:"0.6rem", letterSpacing:"0.08em", color:"rgba(245,240,232,0.25)", transition:"color .3s" }}
            onMouseEnter={e=>e.currentTarget.style.color="#B8924A"}
            onMouseLeave={e=>e.currentTarget.style.color="rgba(245,240,232,0.25)"}
          >{l}</a>
        ))}
      </div>
    </footer>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [ready, setReady] = useState(false);
  return (
    <div style={{ background:"#080808", minHeight:"100vh", color:"#F5F0E8" }}>
      {!ready && <Intro onDone={() => setReady(true)} />}
      {ready && (
        <div className="slow-in">
          <Nav />
          <div style={{ paddingTop:60 }}>
            <Hero />
            <Engine />
            <Paths />
            <World />
            <Footer />
          </div>
        </div>
      )}
    </div>
  );
}
