// netlify/functions/generate-quantumelodic-song.js
// Quantumelodic + ElevenLabs verified song endpoint.
// Put your key in Netlify env vars as ELEVENLABS_API_KEY. Never paste it into React.

const SIGNS = {
  aries:       { n:"Aries",       key:"C",  mode:"Phrygian",        bpm:144, el:"Fire",  q:"Cardinal", d:"Ignition Protocol",  ins:["brass", "taiko-like percussion", "analog bass"], h:["C","D♭","E","G","B♭"], reading:"Cardinal Fire: direct, kinetic, initiating. A tonic C field with Phrygian friction and forward thrust." },
  taurus:      { n:"Taurus",      key:"D♭", mode:"Lydian",          bpm:72,  el:"Earth", q:"Fixed",    d:"Resonance Field",     ins:["felt piano", "warm cello", "soft analog pad"], h:["D♭","F","G","A♭","C"], reading:"Fixed Earth: patient, sensory, enduring. Lydian stability with a raised fourth that opens the horizon." },
  gemini:      { n:"Gemini",      key:"D",  mode:"Mixolydian",      bpm:126, el:"Air",   q:"Mutable",  d:"Dual Transmission",   ins:["pizzicato strings", "marimba", "light synth arps"], h:["D","E","F♯","A","C"], reading:"Mutable Air: quick, adaptive, bifurcated. Mixolydian motion that keeps finding another path forward." },
  cancer:      { n:"Cancer",      key:"E♭", mode:"Dorian",          bpm:84,  el:"Water", q:"Cardinal", d:"Tidal Memory",        ins:["woodwinds", "felt piano", "low strings"], h:["E♭","G♭","B♭","C","D♭"], reading:"Cardinal Water: receptive, recursive, protective. Minor depth with a raised sixth that lets light in." },
  leo:         { n:"Leo",         key:"E",  mode:"Ionian",          bpm:116, el:"Fire",  q:"Fixed",    d:"Solar Signature",     ins:["full strings", "brass swells", "bright piano"], h:["E","F♯","G♯","B","D♯"], reading:"Fixed Fire: radiant, sovereign, theatrical. Major-scale clarity with no apology." },
  virgo:       { n:"Virgo",       key:"F",  mode:"Aeolian",         bpm:96,  el:"Earth", q:"Mutable",  d:"Harmonic Analysis",   ins:["chamber strings", "muted piano", "clean mallets"], h:["F","G","A♭","C","D♭"], reading:"Mutable Earth: precise, discerning, functional. Natural minor shaped by craft and refinement." },
  libra:       { n:"Libra",       key:"F♯", mode:"Lydian",          bpm:100, el:"Air",   q:"Cardinal", d:"Symmetry Protocol",   ins:["harp", "glass pads", "legato strings"], h:["F♯","A♯","C","C♯","D♯"], reading:"Cardinal Air: balanced, relational, aesthetic. Lydian tension held as beauty." },
  scorpio:     { n:"Scorpio",     key:"G",  mode:"Phrygian",        bpm:88,  el:"Water", q:"Fixed",    d:"Deep Frequency",      ins:["cello", "sub bass", "dark granular synth"], h:["G","A♭","B♭","D♭","F"], reading:"Fixed Water: intense, penetrating, transformative. Phrygian descent into irreversible depth." },
  sagittarius: { n:"Sagittarius", key:"A♭", mode:"Mixolydian",      bpm:138, el:"Fire",  q:"Mutable",  d:"Expansion Wave",      ins:["brass ensemble", "driving percussion", "wide synth lead"], h:["A♭","C","E♭","F","G♭"], reading:"Mutable Fire: expansive, philosophical, propulsive. Mixolydian keeps the horizon open." },
  capricorn:   { n:"Capricorn",   key:"A",  mode:"Dorian",          bpm:76,  el:"Earth", q:"Cardinal", d:"Structural Logic",    ins:["double bass", "low strings", "prepared piano"], h:["A","C","E","F♯","G♯"], reading:"Cardinal Earth: disciplined, structural, long-horizon. Dorian ascent built one stone at a time." },
  aquarius:    { n:"Aquarius",    key:"B♭", mode:"Lydian Dominant", bpm:108, el:"Air",   q:"Fixed",    d:"Signal Architecture", ins:["modular synth", "electric piano", "processed choir"], h:["B♭","C","E","F","A♭"], reading:"Fixed Air: innovative, systemic, detached. Future and friction in the same signal." },
  pisces:      { n:"Pisces",      key:"B",  mode:"Dorian flat 2",   bpm:62,  el:"Water", q:"Mutable",  d:"Dissolution Field",   ins:["choir", "slow strings", "shimmering pads"], h:["B","C","E","F♯","A"], reading:"Mutable Water: permeable, devotional, liminal. A frequency that remembers more than it knows." },
};

function calcSun(ds) {
  const d = new Date(ds + "T12:00:00Z");
  const m = d.getUTCMonth() + 1, n = d.getUTCDate();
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
  const ref = new Date("2000-01-06T18:14:00Z");
  const tgt = new Date(ds + "T12:00:00Z");
  const days = (tgt - ref) / 86400000;
  const list = ["capricorn","aquarius","pisces","aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius"];
  const raw = ((days % 27.3) / 27.3) * 12;
  return list[Math.floor(((raw % 12) + 12) % 12)];
}
function calcAsc(ts) {
  if (!ts) return null;
  const [h, m] = ts.split(":").map(Number);
  const hour = h + (m || 0) / 60;
  const list = ["cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces","aries","taurus","gemini"];
  return list[Math.floor(hour / 2) % 12];
}
function seededVariation(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}
function compilePrompt({ birthDate, birthTime, birthLocation, sunKey, moonKey, ascKey }) {
  const sun = SIGNS[sunKey], moon = SIGNS[moonKey], asc = ascKey ? SIGNS[ascKey] : null;
  const v = seededVariation(`${birthDate}|${birthTime}|${birthLocation}|${sunKey}|${moonKey}|${ascKey}`);
  const textures = ["intimate cinematic", "ritual-pop instrumental", "ambient orchestral", "minimal electronic chamber", "celestial neo-classical"];
  const arcs = ["slow emergence into lift", "pulse-first opening into luminous release", "quiet motif that blooms into harmony", "textural beginning with a clear melodic answer", "grounded bass movement with shimmering upper tones"];
  return `Create a 45-second ${textures[v % textures.length]} instrumental song. Quantumelodic source: Sun in ${sun.n}, Moon in ${moon.n}${asc ? `, Ascendant in ${asc.n}` : ""}. Musical center: ${sun.key} ${sun.mode}, ${sun.bpm} BPM. Use ${sun.ins.join(", ")} with secondary lunar color from ${moon.ins[0]}. Harmonic palette: ${sun.h.join(", ")}. Emotional arc: ${arcs[v % arcs.length]}. The piece should feel ${sun.d}: ${sun.reading} Avoid vocals, avoid generic stock music, make it melodic, specific, polished, and complete.`;
}

exports.handler = async function(event) {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: JSON.stringify({ success:false, error:"POST only" }) };
  try {
    const { birthDate, birthTime = "", birthLocation = "" } = JSON.parse(event.body || "{}");
    if (!birthDate) return { statusCode: 400, body: JSON.stringify({ success:false, error:"Birth date is required." }) };
    if (!process.env.ELEVENLABS_API_KEY) return { statusCode: 500, body: JSON.stringify({ success:false, error:"Missing ELEVENLABS_API_KEY environment variable." }) };

    const sunKey = calcSun(birthDate);
    const moonKey = calcMoon(birthDate);
    const ascKey = calcAsc(birthTime);
    const sun = SIGNS[sunKey];
    const prompt = compilePrompt({ birthDate, birthTime, birthLocation, sunKey, moonKey, ascKey });

    // ElevenLabs music endpoint names can change. If your ElevenLabs dashboard shows a newer music endpoint,
    // update this URL and response parsing only; the Quantumelodic contract can stay the same.
    const eleven = await fetch("https://api.elevenlabs.io/v1/music", {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg,application/json"
      },
      body: JSON.stringify({ prompt, duration_seconds: 45 })
    });

    const contentType = eleven.headers.get("content-type") || "";
    const requestId = eleven.headers.get("request-id") || eleven.headers.get("x-request-id") || `local-${Date.now()}`;
    if (!eleven.ok) {
      const detail = contentType.includes("json") ? await eleven.json() : await eleven.text();
      return { statusCode: 502, body: JSON.stringify({ success:false, error:"ElevenLabs generation failed.", detail }) };
    }

    let audioUrl = null;
    if (contentType.includes("application/json")) {
      const payload = await eleven.json();
      audioUrl = payload.audio_url || payload.audioUrl || payload.url;
    } else {
      const audioBuffer = Buffer.from(await eleven.arrayBuffer());
      audioUrl = `data:audio/mpeg;base64,${audioBuffer.toString("base64")}`;
    }
    if (!audioUrl) return { statusCode: 502, body: JSON.stringify({ success:false, error:"ElevenLabs returned no audio URL or audio data." }) };

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: true,
        audioUrl,
        receipt: {
          quantumelodicEngineUsed: true,
          quantumelodicEngineVersion: "landing-v1.0-tight",
          elevenLabsUsed: true,
          elevenLabsEndpoint: "https://api.elevenlabs.io/v1/music",
          requestId,
          generatedAt: new Date().toISOString()
        },
        chart: { sun: SIGNS[sunKey].n, moon: SIGNS[moonKey].n, ascendant: ascKey ? SIGNS[ascKey].n : null },
        music: {
          sunSignKey: sunKey,
          key: sun.key,
          mode: sun.mode,
          bpm: sun.bpm,
          instruments: sun.ins,
          harmonicSignature: sun.h,
          reading: sun.reading,
          prompt
        }
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ success:false, error:err.message || "Server error" }) };
  }
};
