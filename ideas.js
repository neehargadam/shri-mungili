"use strict";
/* Inspiration: what to draw today/tomorrow. Free sources only: built-in themes + search links (YouTube, Google Images,
   Pinterest) + optional Gemini text idea + her own best posts from Stats. */
const Ideas = (() => {
  // Theme library. q = search words that work well on YouTube / Google
  const T = {
    padmam:   { em:"🪷", te:"పద్మం ముగ్గు",           en:"Lotus muggu",            q:"lotus muggulu with dots" },
    deepam:   { em:"🪔", te:"దీపం ముగ్గు",            en:"Deepam (lamp) muggu",    q:"deepam muggulu" },
    padalu:   { em:"👣", te:"లక్ష్మీ పాదాలు",          en:"Lakshmi padalu",         q:"lakshmi padalu muggu" },
    kalasam:  { em:"🏺", te:"కలశం ముగ్గు",            en:"Kalasam muggu",          q:"kalasam muggulu" },
    chukkalu: { em:"⚪", te:"చుక్కల ముగ్గు",          en:"Chukkala muggu",         q:"chukkala muggulu easy" },
    melikalu: { em:"➰", te:"మెలికల ముగ్గు",          en:"Melikala (sikku) muggu", q:"melikala muggulu" },
    gobbemma: { em:"🌼", te:"గొబ్బెమ్మల ముగ్గు",       en:"Gobbemmala muggu",       q:"gobbemmala muggulu" },
    galipatam:{ em:"🪁", te:"గాలిపటాల ముగ్గు",         en:"Kites muggu",            q:"sankranti kites muggulu" },
    kunda:    { em:"🍯", te:"పొంగలి కుండ ముగ్గు",       en:"Pongal pot muggu",       q:"sankranti pongal pot muggulu" },
    cheraku:  { em:"🎋", te:"చెరకు గడల ముగ్గు",        en:"Sugarcane muggu",        q:"sankranti sugarcane rangoli" },
    ratham:   { em:"🛕", te:"రథం ముగ్గు",             en:"Ratham muggu",           q:"kanuma ratham muggu" },
    bhogi:    { em:"🔥", te:"భోగి మంట ముగ్గు",         en:"Bhogi fire muggu",       q:"bhogi muggulu" },
    rangula:  { em:"🌈", te:"రంగుల ముగ్గు",            en:"Colour muggu",           q:"rangula muggulu" },
    mamidi:   { em:"🌿", te:"మామిడి తోరణం ముగ్గు",      en:"Mango leaf toranam",     q:"ugadi muggulu mango leaves" },
    vinayaka: { em:"🐘", te:"వినాయకుడి ముగ్గు",        en:"Vinayaka muggu",         q:"vinayaka chavithi muggulu" },
    shankham: { em:"🐚", te:"శంఖు చక్రాల ముగ్గు",       en:"Shankha chakra muggu",   q:"shanku chakra muggulu" },
    namam:    { em:"🙏", te:"నామాల ముగ్గు",            en:"Tirunamam muggu",        q:"govinda namalu muggu" },
    lingam:   { em:"🔱", te:"శివలింగం ముగ్గు",          en:"Shivalingam muggu",      q:"shivalingam muggulu karthika" },
    suryudu:  { em:"☀️", te:"సూర్యుడి ముగ్గు",          en:"Surya muggu",            q:"surya ratham muggu" },
    nemali:   { em:"🦚", te:"నెమలి ముగ్గు",            en:"Peacock muggu",          q:"peacock muggulu with dots" },
    puvvulu:  { em:"🌸", te:"పువ్వుల ముగ్గు",          en:"Flower muggu",           q:"flower muggulu freehand" },
    hamsa:    { em:"🦢", te:"హంసల ముగ్గు",             en:"Swan muggu",             q:"hamsa muggulu" },
    chilaka:  { em:"🦜", te:"చిలకల ముగ్గు",            en:"Parrot muggu",           q:"parrot muggulu" },
    ramabanam:{ em:"🏹", te:"శ్రీరామ ముగ్గు",           en:"Sri Rama muggu",         q:"sri rama navami muggulu" }
  };
  const BY_FESTIVAL = [
    [/dhanur/i,      ["gobbemma","chukkalu","melikalu","rangula"]],
    [/bhogi/i,       ["bhogi","gobbemma","rangula"]],
    [/sankranti/i,   ["kunda","galipatam","cheraku","rangula"]],
    [/kanuma/i,      ["ratham","rangula"]],
    [/karthika/i,    ["deepam","lingam","padmam"]],
    [/deepavali/i,   ["deepam","rangula","padmam"]],
    [/ugadi/i,       ["mamidi","kalasam","rangula"]],
    [/rama/i,        ["ramabanam","kalasam"]],
    [/varalakshmi/i, ["kalasam","padmam","padalu"]],
    [/vinayaka/i,    ["vinayaka","puvvulu"]],
    [/new year/i,    ["rangula","puvvulu","nemali"]]
  ];
  const BY_WEEKDAY = [
    ["suryudu","puvvulu"],          // Sun
    ["lingam","melikalu"],          // Mon
    ["chukkalu","chilaka"],         // Tue
    ["puvvulu","hamsa"],            // Wed
    ["padmam","melikalu"],          // Thu
    ["padalu","padmam","kalasam"],  // Fri – Lakshmi
    ["shankham","namam"]            // Sat – Venkateswara
  ];
  const EVERYDAY = ["puvvulu","nemali","chukkalu","melikalu","hamsa","chilaka","padmam"];

  let day = new Date().getHours() >= 15 ? 1 : 0;   // after 3 pm, plan for tomorrow
  let shuffleSeed = 0;

  function ctxFor(offset){
    const d = new Date(); d.setDate(d.getDate()+offset);
    const di = iso(d);
    return { d, di, wd: WEEKDAYS[d.getDay()], fests: festivalsOn(di) };
  }
  function pickThemes(c){
    const keys = [];
    const add = k => { if (T[k] && !keys.includes(k)) keys.push(k); };
    c.fests.filter(f=>!f.range).forEach(f => BY_FESTIVAL.forEach(([re,ks]) => re.test(f.en) && ks.forEach(add)));
    c.fests.filter(f=>f.range).forEach(f => BY_FESTIVAL.forEach(([re,ks]) => re.test(f.en) && ks.slice(0,2).forEach(add)));
    BY_WEEKDAY[c.d.getDay()].forEach(add);
    const extra = EVERYDAY.slice(); for (let i=0;i<shuffleSeed;i++) extra.push(extra.shift());
    extra.forEach(add);
    return keys.slice(0, 5);
  }
  const links = t => {
    const q = encodeURIComponent(t.q);
    return `<div class="row" style="gap:6px;margin-top:8px">
      <a class="small linkbtn" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">▶️ వీడియో</a>
      <a class="small linkbtn" href="https://www.google.com/search?tbm=isch&q=${q}" target="_blank" rel="noopener">🖼️ ఫోటోలు</a>
      <a class="small linkbtn" href="https://in.pinterest.com/search/pins/?q=${q}" target="_blank" rel="noopener">📌 Pinterest</a>
    </div>`;
  };

  function render(){
    const c = ctxFor(day);
    document.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.day===day ? "true":"false"));
    const occ = [`<b>${c.wd.te}</b>`, ...c.fests.map(f => (f.range?"🪔 ":"🎉 ")+f.te)].join(" · ");
    $("ideaWhen").innerHTML = `${day ? "రేపు" : "ఈరోజు"} ${occ}`;
    $("ideaList").innerHTML = pickThemes(c).map(k => { const t = T[k];
      return `<div class="idea"><div class="ih"><span class="iem">${t.em}</span><div><div class="it">${t.te}</div><div class="hint" style="margin:0">${t.en}</div></div></div>${links(t)}</div>`;
    }).join("");
    renderBest();
  }

  function renderBest(){
    let cache = null; try { cache = JSON.parse(store.get("statsCache","")); } catch(e){}
    const box = $("ideaBest");
    if (!cache || !cache.media || !cache.media.length){ box.classList.add("hidden"); return; }
    const top = cache.media.filter(m => m.ins && m.ins.reach!=null).sort((a,b)=>b.ins.reach-a.ins.reach).slice(0,4);
    if (!top.length){ box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    $("ideaBestList").innerHTML = top.map(m => `<a href="${esc_(m.permalink)}" target="_blank" rel="noopener" class="bestpic">
        <img src="${esc_(m.thumbnail_url||m.media_url||"icon-192.png")}" alt="" loading="lazy" onerror="this.src='icon-192.png'">
        <span>👁 ${m.ins.reach}</span></a>`).join("");
  }
  const esc_ = s => String(s??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  async function aiIdea(){
    if (!store.get("apiKey","")){ toast("⚙️ Settings లో Gemini key పెట్టండి"); return; }
    const c = ctxFor(day), out = $("ideaAi");
    out.innerHTML = '<span class="spinner"></span>ఆలోచిస్తున్నాం…';
    const occasion = c.fests.map(f=>f.en).join(", ") || "no festival";
    try{
      const o = await geminiJSON([{ text:
`Suggest ONE muggulu (Telugu rangoli) design for a mother to draw at her doorstep on ${c.di}, a ${c.wd.en}. Occasion: ${occasion}.
Pick something traditional but fresh, fitting the occasion or the weekday's deity. Be practical: dot grid size (like 15-8 or 9-1 chukkalu) or freehand, colours, and simple steps.
Write everything in simple Telugu script. Return JSON only:
{"name":"design name","grid":"dot grid or freehand","colours":"colours to use","steps":["step 1","step 2","step 3","step 4"],"search":"3-5 English words to search YouTube for a similar design"}` }]);
      if (!o || !o.name) throw new Error("empty");
      const q = encodeURIComponent(o.search || (o.name+" muggu"));
      out.innerHTML = `<div class="it">✨ ${esc_(o.name)}</div>
        <div class="hint" style="font-size:.9rem;color:var(--ink)">⚪ ${esc_(o.grid||"")}<br>🎨 ${esc_(o.colours||"")}</div>
        <ol style="margin:8px 0;padding-left:20px;line-height:1.6">${(o.steps||[]).map(s=>`<li>${esc_(s)}</li>`).join("")}</ol>
        <a class="small linkbtn" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">▶️ ఇలాంటి వీడియో చూడండి</a>`;
    }catch(e){ out.textContent = "ఇప్పుడు ఐడియా రాలేదు. మళ్ళీ ప్రయత్నించండి. (" + e.message + ")"; }
  }

  document.querySelectorAll("[data-day]").forEach(b => b.onclick = () => { day = +b.dataset.day; $("ideaAi").innerHTML = ""; render(); });
  $("ideaMore").onclick = () => { shuffleSeed++; render(); };
  $("ideaAiBtn").onclick = aiIdea;
  return { show: render };
})();
