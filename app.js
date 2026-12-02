"use strict";
/* ============ Storage (safe in private mode) ============ */
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v===null ? d : v; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} }
};
const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_IG_VERSION = "v23.0";
const $ = id => document.getElementById(id);

/* ============ Festival calendar (editable in Settings) ============ */
const DEFAULT_FESTIVALS = `# Dec 2026 – Dec 2027. Check lines marked (verify) against a Telugu panchangam.
2026-11-10..2026-12-08 | కార్తీక మాసం | Karthika Masam | #karthikamasam (verify)
2026-12-16..2027-01-13 | ధనుర్మాసం | Dhanurmasam | #dhanurmasam
2027-01-01 | నూతన సంవత్సరం | New Year | #newyearrangoli
2027-01-13 | భోగి | Bhogi | #bhogi
2027-01-14 | మకర సంక్రాంతి | Makara Sankranti | #sankranti
2027-01-15 | కనుమ | Kanuma | #kanuma
2027-04-07 | ఉగాది | Ugadi | #ugadi
2027-04-15 | శ్రీ రామ నవమి | Sri Rama Navami | #sriramanavami (verify)
2027-08-13 | వరలక్ష్మీ వ్రతం | Varalakshmi Vratham | #varalakshmivratham (verify)
2027-09-04 | వినాయక చవితి | Vinayaka Chavithi | #vinayakachavithi
2027-10-29 | దీపావళి | Deepavali | #deepavali (verify)
2027-10-30..2027-11-28 | కార్తీక మాసం | Karthika Masam | #karthikamasam (verify)
2027-12-16..2028-01-13 | ధనుర్మాసం | Dhanurmasam | #dhanurmasam`;

function parseFestivals(text){
  const out = [];
  for (let line of text.split("\n")){
    line = line.trim();
    if (!line || line.startsWith("#")) continue;
    const p = line.split("|").map(s => s.trim());
    if (p.length < 3) continue;
    const [s, e] = p[0].split("..");
    const tags = (p[3]||"").split(/\s+/).filter(t => t.startsWith("#"));
    out.push({ start:s, end:e||s, te:p[1], en:p[2], tags, range:!!e });
  }
  return out;
}
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dayDiff = (a,b) => Math.round((new Date(b+"T00:00") - new Date(a+"T00:00"))/86400000);
function festivalsOn(dateIso){
  return parseFestivals(store.get("festivals", DEFAULT_FESTIVALS)).filter(f => f.start <= dateIso && dateIso <= f.end);
}

/* ============ Weekday blessings ============ */
const WEEKDAYS = [
  { te:"ఆదివారం", en:"Sunday",    line:"ఆదివారం – సూర్య భగవానుడికి నమస్కారం ☀️", tags:["#sundayrangoli"] },
  { te:"సోమవారం", en:"Monday",    line:"సోమవారం – ఓం నమః శివాయ 🔱",            tags:["#mondayrangoli","#omnamahshivaya"] },
  { te:"మంగళవారం", en:"Tuesday",  line:"మంగళవారం – జై హనుమాన్ 🙏",              tags:["#tuesdayrangoli","#jaihanuman"] },
  { te:"బుధవారం", en:"Wednesday", line:"బుధవారం – ఓం గం గణపతయే నమః 🙏",         tags:["#wednesdayrangoli"] },
  { te:"గురువారం", en:"Thursday", line:"గురువారం – గురు కృప సదా మనపై ఉండాలి 🙏", tags:["#thursdayrangoli"] },
  { te:"శుక్రవారం", en:"Friday",  line:"శుక్రవారం – లక్ష్మీదేవికి స్వాగతం 🪔",   tags:["#fridayrangoli","#lakshmidevi"] },
  { te:"శనివారం", en:"Saturday",  line:"శనివారం – ఓం నమో వేంకటేశాయ 🙏",         tags:["#saturdayrangoli","#govinda"] }
];

/* ============ Caption templates ============ */
const TE_LINES = [
  "ఇంటి ముంగిట ముగ్గు… ఇంటికి లక్ష్మీ కళ ✨",
  "ప్రతి ఉదయం ఒక కొత్త ముగ్గు, ఒక కొత్త ఆశ 🌅",
  "ముగ్గు వేసిన వాకిలి, నవ్వుతున్న లోగిలి 🌸",
  "తెల్లవారుజామున వాకిట్లో విరిసిన పువ్వు 🌼",
  "మన సంప్రదాయం, మన ముగ్గు 🪔",
  "చేతి నుంచి జాలువారిన చిన్న కళ 🤍",
  "ముగ్గుతో మొదలయ్యే ప్రతి రోజు శుభమే 🙏"
];
const EN_LINES = [
  "A little art at the doorstep to welcome the day.",
  "Every morning, a new pattern and a new prayer.",
  "Swirls, petals and a lot of love.",
  "Tradition, drawn by hand.",
  "Where every day begins with a muggu."
];
const QUESTIONS = [
  "ఈ ముగ్గు ఎలా ఉంది? కామెంట్ లో చెప్పండి 💬",
  "మీకు నచ్చితే ❤️ పెట్టండి, మీ వాళ్ళకి షేర్ చేయండి 🙏",
  "మీ ఇంటి ముందు ఈ ముగ్గు వేస్తారా? 💬"
];
const STYLE = {
  line:     { en:"Freehand white-line muggu: petals, swirls and vines.", tags:["#freehandrangoli","#linerangoli","#whiterangoli","#simplemuggulu"] },
  colorful: { en:"A burst of colours at our doorstep.",                  tags:["#colorfulrangoli","#rangulamuggulu","#rangoliart"] }
};
const CORE_TAGS = ["#muggulu","#ముగ్గులు","#telugumuggulu"];
const BASE_TAGS = ["#rangoli","#muggu","#ముగ్గు","#kolam","#rangolidesign","#teluguculture","#telugutraditions","#తెలుగు","#doorsteprangoli"];

const pick = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);

/* ============ Today's context ============ */
function getContext(){
  const now = new Date(), today = iso(now);
  const fests = parseFestivals(store.get("festivals", DEFAULT_FESTIVALS));
  return {
    now, today, weekday: WEEKDAYS[now.getDay()],
    todayDays: fests.filter(f => !f.range && f.start === today),
    periods:   fests.filter(f => f.range && f.start <= today && today <= f.end),
    upcoming:  fests.filter(f => !f.range && dayDiff(today, f.start) > 0 && dayDiff(today, f.start) <= 3)
                    .map(f => ({...f, inDays: dayDiff(today, f.start)}))
  };
}
function renderToday(){
  const c = getContext(), bits = [`ఈరోజు <b>${c.weekday.te}</b>`];
  c.todayDays.forEach(f => bits.push(`🎉 <b>${f.te}</b>`));
  c.periods.forEach(f => bits.push(`🪔 ${f.te}`));
  c.upcoming.forEach(f => bits.push(`⏳ ${f.inDays} రోజుల్లో ${f.te}`));
  $("today").innerHTML = bits.join(" · ");
}

/* ============ Captions ============ */
function offlineCaption(ctx, style){
  const lines = [];
  ctx.todayDays.forEach(f => lines.push(`🎉 ${f.te} శుభాకాంక్షలు! | Happy ${f.en}!`));
  if (!ctx.todayDays.length) ctx.upcoming.forEach(f => lines.push(`⏳ ఇంకా ${f.inDays} రోజుల్లో ${f.te}! | ${f.en} is ${f.inDays===1?"tomorrow":"in "+f.inDays+" days"}!`));
  ctx.periods.forEach(f => lines.push(`🪔 ${f.te} – రోజుకో ముగ్గు | ${f.en} muggulu`));
  lines.push(pick(TE_LINES), ctx.weekday.line, "", `${STYLE[style].en} ${pick(EN_LINES)}`, "", pick(QUESTIONS));
  return { text: lines.join("\n"), tags: [] };
}

function buildTags(ctx, style, aiTags){
  const max = Math.max(1, Math.min(30, parseInt(store.get("maxTags","5"),10) || 5));
  const tags = [];
  const add = t => { t = (t||"").trim(); if (!t) return; if (!t.startsWith("#")) t = "#"+t;
    t = t.replace(/[^\p{L}\p{M}\p{N}_#]/gu,"");
    if (t.length>1 && !tags.some(x=>x.toLowerCase()===t.toLowerCase())) tags.push(t); };
  // priority order: your own tags → today's festival → core → tags that performed best in Stats → AI → style → weekday → general
  store.get("extraTags","").split(/[\s,]+/).forEach(add);
  ctx.todayDays.forEach(f => f.tags.forEach(add));
  ctx.periods.forEach(f => f.tags.slice(0,1).forEach(add));
  CORE_TAGS.forEach(add);
  try { JSON.parse(store.get("bestTags","[]")).slice(0,2).forEach(add); } catch(e){}
  (aiTags||[]).forEach(add);
  if (ctx.periods.some(f=>/dhanur/i.test(f.en)) || ctx.todayDays.some(f=>/bhogi|sankranti|kanuma/i.test(f.en))) add("#sankranthimuggulu");
  shuffle(STYLE[style].tags).forEach(add);
  ctx.weekday.tags.forEach(add);
  shuffle(BASE_TAGS).forEach(add);
  return tags.slice(0, max);
}

async function geminiJSON(parts, timeoutMs=30000){
  const key = store.get("apiKey","").trim(); if (!key) return null;
  const model = store.get("model", DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const ctrl = new AbortController(); const t = setTimeout(()=>ctrl.abort(), timeoutMs);
  try{
    const r = await fetch(url, { method:"POST", signal:ctrl.signal, headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ contents:[{ parts }], generationConfig:{ responseMimeType:"application/json", temperature:1.0 } }) });
    if (!r.ok) throw new Error("Gemini HTTP "+r.status);
    const j = await r.json();
    const txt = j?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "";
    return JSON.parse(txt.replace(/^```json|```$/g,"").trim());
  } finally { clearTimeout(t); }
}

async function geminiCaption(b64, ctx){
  const occasion = [
    ...ctx.todayDays.map(f=>`Today is ${f.en} (${f.te}).`),
    ...ctx.periods.map(f=>`We are in ${f.en} (${f.te}).`),
    ...ctx.upcoming.map(f=>`${f.en} (${f.te}) is in ${f.inDays} day(s).`)
  ].join(" ") || "No festival today.";
  const prompt = `You write Instagram captions for a Telugu mother's muggulu (rangoli) page.
Look carefully at the photo and mention what is special about THIS design (motifs, symmetry, colours, chukkalu/dots or freehand lines, the surface).
Context: date ${ctx.today}, ${ctx.weekday.en} (${ctx.weekday.te}). ${occasion}
Write warm, devotional, simple lines. Mention the festival, or the weekday's deity (Sun-Surya, Mon-Shiva, Tue-Hanuman, Wed-Ganapati, Thu-Guru, Fri-Lakshmi, Sat-Venkateswara) where it fits naturally.
End the Telugu part with a short friendly question that invites comments.
Return JSON only:
{"telugu":"2-3 short lines in Telugu script with 1-3 emojis, ending with a question",
 "english":"1-2 short lines in English describing this design",
 "hashtags":["6 to 8 specific hashtags for this design and occasion, mixing Telugu script (like #ముగ్గులు) and English (like #telugumuggulu)"]}`;
  const o = await geminiJSON([{ inline_data:{ mime_type:"image/jpeg", data:b64 } }, { text: prompt }]);
  if (!o || !o.telugu) return null;
  const head = ctx.todayDays.map(f => `🎉 ${f.te} శుభాకాంక్షలు!`);
  return { text: [...head, o.telugu.trim(), "", (o.english||"").trim()].join("\n").trim(), tags: o.hashtags||[] };
}

/* ============ Post flow ============ */
const cur = { original:null, bitmap:null, file:null, b64:"", style:"line", strength:1, origUrl:"", enhUrl:"" };

function toast(msg, ms=2600){ const t=$("toast"); t.textContent=msg; t.classList.remove("hidden");
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.add("hidden"), ms); }

async function render(){
  const enh = await Enhance.process(cur.original, { strength: cur.strength, bitmap: cur.bitmap });
  const raw = cur.strength ? await Enhance.process(cur.original, { strength: 0, bitmap: cur.bitmap }) : enh;
  cur.bitmap = enh.bitmap; cur.style = enh.style;
  cur.file = await Enhance.toFile(enh.canvas, `muggu-${iso(new Date())}.jpg`);
  if (cur.enhUrl) URL.revokeObjectURL(cur.enhUrl);
  if (cur.origUrl) URL.revokeObjectURL(cur.origUrl);
  cur.enhUrl = URL.createObjectURL(cur.file);
  cur.origUrl = raw === enh ? cur.enhUrl : URL.createObjectURL(await Enhance.toFile(raw.canvas, "o.jpg"));
  $("preview").src = cur.enhUrl;
  $("badge").classList.toggle("hidden", !cur.strength);
  return enh.canvas;
}

async function onFile(e){
  const f = e.target.files && e.target.files[0]; e.target.value = "";
  if (!f) return;
  try{
    cur.original = f; cur.bitmap = null;
    $("status").innerHTML = '<span class="spinner"></span>ఫోటో మెరుగుపరుస్తున్నాం…';
    showSection("postSection"); updatePostButton();
    const canvas = await render();
    cur.b64 = Enhance.smallB64(canvas);
    window.scrollTo({ top:0, behavior:"smooth" });
    generate();
  }catch(err){ console.error(err); toast("ఫోటో తెరవలేకపోయాం. మళ్ళీ ప్రయత్నించండి."); restart(); }
}

async function generate(){
  const ctx = getContext();
  $("status").innerHTML = '<span class="spinner"></span>క్యాప్షన్ తయారవుతోంది…';
  $("btnPost").disabled = true;
  let res = null, usedAI = false;
  try{ res = await geminiCaption(cur.b64, ctx); usedAI = !!res; }catch(e){ console.warn("Gemini failed:", e); }
  if (!res) res = offlineCaption(ctx, cur.style);
  const handle = store.get("pageName","@shri.mungili").trim();
  const tags = buildTags(ctx, cur.style, res.tags);
  $("caption").value = res.text + (handle ? `\n\n✍️ ${handle.startsWith("@")?handle:"@"+handle}` : "") + "\n\n" + tags.join(" ");
  $("status").textContent = usedAI ? "✨ AI క్యాప్షన్ (Gemini). మార్చుకోవచ్చు." : "📝 క్యాప్షన్ సిద్ధం. మార్చుకోవచ్చు.";
  $("btnPost").disabled = false;
}

function showSection(id){
  ["pickSection","postSection","busySection","doneSection","failSection"].forEach(x => $(x).classList.toggle("hidden", x!==id));
  window.scrollTo({ top:0 });
}
function restart(){ showSection("pickSection"); }
const autoReady = () => !!(store.get("igToken","").trim() && store.get("imgbbKey","").trim());
function updatePostButton(){
  const h = store.get("pageName","@shri.mungili").trim() || "Instagram";
  $("postLabel").innerHTML = autoReady()
    ? `${h.startsWith("@")?h:"@"+h} లో పోస్ట్ చేయండి<small>One tap, posts directly with the caption</small>`
    : `Instagram లో పెట్టండి<small>Post to Instagram (Share menu)</small>`;
  $("shareSteps").classList.toggle("hidden", autoReady());
}

async function copyText(t){
  try{ await navigator.clipboard.writeText(t); return true; }catch(e){
    const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select();
    let ok=false; try{ ok=document.execCommand("copy"); }catch(_){} ta.remove(); return ok; }
}

/* ============ Automatic posting (Instagram API) ============ */
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function igCall(method, path, params={}){
  const ver = store.get("igVersion", DEFAULT_IG_VERSION).trim() || DEFAULT_IG_VERSION;
  const body = new URLSearchParams({ ...params, access_token: store.get("igToken","").trim() });
  const url = `https://graph.instagram.com/${ver}/${path}`;
  let r;
  try { r = method==="GET" ? await fetch(url+"?"+body) : await fetch(url, { method:"POST", body }); }
  catch(e){ throw new Error("Instagram ని చేరలేకపోయాం. ఇంటర్నెట్ చూడండి. (Could not reach Instagram)"); }
  const j = await r.json().catch(()=>({}));
  if (!r.ok || j.error){
    const e = j.error || {};
    if (e.code === 190) throw new Error("Instagram token expired. Ask Neehar to update it in ⚙️ Settings.");
    throw new Error(e.error_user_msg || e.message || ("Instagram error " + r.status));
  }
  return j;
}
async function uploadTemp(file){
  // ImgBB keeps the photo for 10 minutes only (expiration=600), just long enough for Instagram to fetch it.
  const fd = new FormData(); fd.append("image", file);
  let r;
  try { r = await fetch(`https://api.imgbb.com/1/upload?expiration=600&key=${encodeURIComponent(store.get("imgbbKey","").trim())}`, { method:"POST", body:fd }); }
  catch(e){ throw new Error("ఫోటో పంపలేకపోయాం. ఇంటర్నెట్ చూడండి. (Photo upload failed)"); }
  const j = await r.json().catch(()=>({}));
  if (!j.success || !j.data?.url) throw new Error("Photo upload failed: " + (j.error?.message || ("HTTP "+r.status)));
  return j.data.url;
}
async function autoPost(){
  const caption = $("caption").value.trim();
  showSection("busySection");
  const step = t => $("busyText").textContent = t;
  try{
    if (typeof Stats !== "undefined" && Stats.refreshToken) await Stats.refreshToken();
    step("1/3 · ఫోటో పంపిస్తున్నాం…");
    const imageUrl = await uploadTemp(cur.file);
    let uid = store.get("igUserId","");
    if (!uid){
      const me = await igCall("GET", "me", { fields:"user_id,username" });
      uid = me.user_id || me.id; store.set("igUserId", uid); store.set("igUsername", me.username||"");
    }
    step("2/3 · Instagram కి ఇస్తున్నాం…");
    const box = await igCall("POST", `${uid}/media`, { image_url:imageUrl, caption });
    for (let i=0; i<20; i++){
      const st = await igCall("GET", box.id, { fields:"status_code" });
      if (st.status_code === "FINISHED") break;
      if (st.status_code === "ERROR" || st.status_code === "EXPIRED") throw new Error("Instagram could not process the photo (" + st.status_code + ")");
      await sleep(2000);
    }
    step("3/3 · పోస్ట్ చేస్తున్నాం…");
    const pub = await igCall("POST", `${uid}/media_publish`, { creation_id: box.id });
    let link = "https://www.instagram.com/" + (store.get("igUsername","") || store.get("pageName","shri.mungili").replace(/^@/,"")) + "/";
    try { const m = await igCall("GET", pub.id, { fields:"permalink" }); if (m.permalink) link = m.permalink; } catch(e){}
    store.del("statsCache");
    $("doneImg").src = cur.enhUrl;
    $("doneLink").href = link;
    $("doneWho").textContent = "@" + (store.get("igUsername","") || store.get("pageName","shri.mungili").replace(/^@/,"")) + " లో పోస్ట్ అయింది";
    showSection("doneSection");
  }catch(e){
    console.error(e);
    $("failMsg").textContent = e.message;
    showSection("failSection");
  }
}

async function post(){
  if (autoReady()) return autoPost();
  const copied = await copyText($("caption").value);
  const data = { files:[cur.file] };
  if (navigator.canShare && navigator.canShare(data)){
    toast(copied ? "✅ క్యాప్షన్ కాపీ అయింది. Instagram లో Paste చేయండి" : "క్యాప్షన్ కాపీ కాలేదు, చేతితో కాపీ చేయండి", 4000);
    try{ await navigator.share(data); }catch(e){ if (e.name!=="AbortError") toast("Share పని చేయలేదు: "+e.message); }
  } else {
    // laptops without a share sheet: download the photo, caption is on the clipboard
    const a=document.createElement("a"); a.href=URL.createObjectURL(cur.file); a.download=cur.file.name; a.click();
    toast("Photo downloaded and caption copied. Upload it at instagram.com → Create.", 5000);
  }
}

/* hold the photo to compare with the original */
function bindCompare(){
  const img = $("preview");
  const show = () => { if (cur.strength) img.src = cur.origUrl; };
  const hide = () => { img.src = cur.enhUrl; };
  img.addEventListener("pointerdown", show);
  ["pointerup","pointerleave","pointercancel"].forEach(ev => img.addEventListener(ev, hide));
  img.addEventListener("contextmenu", e => e.preventDefault());
}

function bindSeg(attr, key){
  document.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener("click", async () => {
    document.querySelectorAll(`[data-${attr}]`).forEach(x => x.setAttribute("aria-pressed", x===b ? "true":"false"));
    cur[key] = parseFloat(b.dataset[attr]);
    if (cur.original){ $("status").innerHTML = '<span class="spinner"></span>…'; await render(); $("status").textContent = ""; }
  }));
}

/* ============ Settings + setup link ============ */
const SETTING_KEYS = ["pageName","igToken","imgbbKey","igVersion","apiKey","model","maxTags","extraTags"];
function openSettings(){
  $("pageName").value = store.get("pageName","@shri.mungili");
  $("igToken").value = store.get("igToken","");
  $("imgbbKey").value = store.get("imgbbKey","");
  $("igVersion").value = store.get("igVersion", DEFAULT_IG_VERSION);
  $("apiKey").value = store.get("apiKey","");
  $("model").value = store.get("model", DEFAULT_MODEL);
  $("maxTags").value = store.get("maxTags","5");
  $("extraTags").value = store.get("extraTags","");
  $("festivals").value = store.get("festivals", DEFAULT_FESTIVALS);
  const exp = parseInt(store.get("igTokenExpires","0"),10);
  if (exp) $("tokenInfo").textContent = `Token valid until ${new Date(exp).toLocaleDateString()}. The app renews it every week while you use it.`;
  $("settings").showModal();
}
function saveSettings(){
  const oldTok = store.get("igToken","");
  store.set("pageName", $("pageName").value.trim());
  store.set("igToken", $("igToken").value.trim());
  store.set("imgbbKey", $("imgbbKey").value.trim());
  store.set("igVersion", $("igVersion").value.trim() || DEFAULT_IG_VERSION);
  store.set("apiKey", $("apiKey").value.trim());
  store.set("model", $("model").value.trim() || DEFAULT_MODEL);
  store.set("maxTags", String(parseInt($("maxTags").value,10) || 5));
  store.set("extraTags", $("extraTags").value.trim());
  store.set("festivals", $("festivals").value);
  if (oldTok !== store.get("igToken","")){ store.set("igTokenSavedAt", String(Date.now())); ["igTokenExpires","statsCache","igUserId","igUsername"].forEach(k => store.del(k)); }
  updatePostButton();
  $("settings").close(); renderToday(); toast("Saved ✅");
  if (typeof Stats !== "undefined") Stats.onSettingsChanged();
}
async function copySetupLink(){
  const data = {}; SETTING_KEYS.forEach(k => data[k] = store.get(k,""));
  data.festivals = store.get("festivals", "");
  const enc = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  const link = location.origin + location.pathname + "#setup=" + enc;
  toast(await copyText(link) ? "🔗 Setup link copied. Open it on the other device." : "Could not copy the link");
}
function importSetupFromHash(){
  const m = location.hash.match(/^#setup=(.+)$/); if (!m) return;
  try{
    const data = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    SETTING_KEYS.forEach(k => { if (data[k]) store.set(k, data[k]); });
    if (data.festivals) store.set("festivals", data.festivals);
    if (data.igToken){ store.set("igTokenSavedAt", String(Date.now())); ["statsCache","igUserId","igUsername"].forEach(k => store.del(k)); }
    toast("✅ This device is set up");
  }catch(e){ toast("Setup link is broken. Copy it again."); }
  history.replaceState(null, "", location.pathname);   // remove the token from the address bar
}

/* ============ Tabs ============ */
function showTab(id){
  document.querySelectorAll("nav.tabs [data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab===id ? "true":"false"));
  ["tabPost","tabIdeas","tabStats"].forEach(t => $(t).classList.toggle("hidden", t!==id));
  store.set("lastTab", id);
  if (id==="tabStats" && typeof Stats !== "undefined") Stats.show();
  if (id==="tabIdeas" && typeof Ideas !== "undefined") Ideas.show();
}

/* ============ Wire up ============ */
importSetupFromHash();
$("btnCamera").onclick = () => $("fileCamera").click();
$("btnGallery").onclick = () => $("fileGallery").click();
$("fileCamera").onchange = onFile;
$("fileGallery").onchange = onFile;
$("btnAnother").onclick = generate;
$("btnRestart").onclick = restart;
$("btnPost").onclick = post;
$("openSettings").onclick = openSettings;
$("saveSettings").onclick = saveSettings;
$("closeSettings").onclick = () => $("settings").close();
$("copySetup").onclick = copySetupLink;
$("resetFest").onclick = () => { $("festivals").value = DEFAULT_FESTIVALS; };
document.querySelectorAll("nav.tabs [data-tab]").forEach(b => b.onclick = () => showTab(b.dataset.tab));
bindSeg("strength","strength"); bindCompare();
$("btnDoneNew").onclick = restart;
$("btnRetry").onclick = autoPost;
$("btnFailBack").onclick = () => showSection("postSection");
renderToday();
window.addEventListener("DOMContentLoaded", () => showTab(store.get("lastTab","tabPost")));
