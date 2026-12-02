"use strict";
/* Instagram stats via the official Instagram API (free). Data comes straight from Instagram to this device;
   only numbers are cached on the device (no photos are stored anywhere). */
const Stats = (() => {
  const GRAPH = "https://graph.instagram.com";
  const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const DAY_LONG = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const BUCKETS = [
    { k:"Early morning", s:"5–9 am",  test:h => h>=5 && h<9 },
    { k:"Late morning",  s:"9–12",    test:h => h>=9 && h<12 },
    { k:"Afternoon",     s:"12–5 pm", test:h => h>=12 && h<17 },
    { k:"Evening",       s:"5–9 pm",  test:h => h>=17 && h<21 },
    { k:"Night",         s:"9 pm–5",  test:h => h>=21 || h<5 }
  ];
  const nf = new Intl.NumberFormat("en-IN");
  const fmt = n => n==null || isNaN(n) ? "–" : (n>=10000 ? (n/1000).toFixed(n>=100000?0:1)+"k" : nf.format(Math.round(n)));
  const pct = x => x==null || !isFinite(x) ? "–" : (x*100).toFixed(1)+"%";
  const esc = s => String(s??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let data = null, sortBy = "time", loading = false;

  /* ---------- API ---------- */
  const token = () => store.get("igToken","").trim();
  const ver = () => store.get("igVersion", DEFAULT_IG_VERSION).trim() || DEFAULT_IG_VERSION;
  async function api(path, params={}){
    const q = new URLSearchParams({ ...params, access_token: token() });
    let r;
    try { r = await fetch(`${GRAPH}/${ver()}/${path}?${q}`); }
    catch(e){ throw new Error("No internet, or Instagram could not be reached."); }
    const j = await r.json().catch(()=>({}));
    if (!r.ok || j.error) { const e = new Error(j.error?.message || ("HTTP "+r.status)); e.code = j.error?.code; throw e; }
    return j;
  }
  async function maybeRefreshToken(){
    const saved = parseInt(store.get("igTokenSavedAt","0"),10) || 0;
    if (Date.now() - saved < 6*86400000) return;          // renew about once a week
    try{
      const r = await fetch(`${GRAPH}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token())}`);
      const j = await r.json();
      if (j.access_token){
        store.set("igToken", j.access_token); store.set("igTokenSavedAt", String(Date.now()));
        if (j.expires_in) store.set("igTokenExpires", String(Date.now() + j.expires_in*1000));
      }
    }catch(e){ console.warn("token refresh failed", e); }
  }
  const valueOf = d => {
    if (d.total_value && d.total_value.value!=null) return d.total_value.value;
    if (Array.isArray(d.values)) return d.values.reduce((s,v)=>s+(typeof v.value==="number"?v.value:0),0);
    return null;
  };
  // Ask for several metrics at once; if Instagram rejects one (they rename metrics often), ask one by one.
  async function insights(path, metrics, extra={}){
    const out = {};
    try{
      const j = await api(path, { metric: metrics.join(","), ...extra });
      (j.data||[]).forEach(d => out[d.name] = valueOf(d));
      return out;
    }catch(e){
      if (e.code === 190) throw e;                          // bad/expired token
      await Promise.all(metrics.map(async m => {
        try{ const j = await api(path, { metric:m, ...extra }); (j.data||[]).forEach(d => out[d.name] = valueOf(d)); }catch(_){}
      }));
      return out;
    }
  }
  async function pool(items, n, fn){
    const res = new Array(items.length); let i = 0;
    await Promise.all(Array.from({length:n}, async () => { while (i < items.length){ const k = i++; res[k] = await fn(items[k]); } }));
    return res;
  }

  async function fetchAll(){
    await maybeRefreshToken();
    const profile = await api("me", { fields:"user_id,username,name,profile_picture_url,followers_count,follows_count,media_count" });
    let media = [], next = null, page = 0;
    do {
      const j = next ? await (await fetch(next)).json() : await api("me/media", { fields:"id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count", limit:"50" });
      media = media.concat(j.data||[]); next = j.paging?.next; page++;
    } while (next && page < 2);
    await pool(media, 5, async m => {
      m.ins = await insights(`${m.id}/insights`, ["reach","likes","comments","saved","shares","views","total_interactions"]);
    });
    const until = Math.floor(Date.now()/1000), since = until - 28*86400;
    const account = await insights("me/insights",
      ["reach","views","accounts_engaged","total_interactions","likes","comments","shares","saves","profile_links_taps"],
      { period:"day", metric_type:"total_value", since:String(since), until:String(until) });
    return { profile, media, account, fetchedAt: Date.now() };
  }

  /* ---------- Demo data (so you can see the screen before connecting) ---------- */
  function demoData(){
    const media = []; const now = Date.now(); let seed = 7;
    const rnd = () => (seed = (seed*9301+49297)%233280)/233280;
    const caps = ["ధనుర్మాసం – రోజుకో ముగ్గు 🪔 #dhanurmasam #muggulu #ముగ్గులు #telugumuggulu #freehandrangoli",
      "శుక్రవారం – లక్ష్మీదేవికి స్వాగతం 🪔 #muggulu #ముగ్గులు #fridayrangoli #telugumuggulu #rangoli",
      "ఇంటి ముంగిట ముగ్గు ✨ #muggulu #rangoli #kolam #telugumuggulu #linerangoli",
      "కార్తీక మాసం ముగ్గు 🪔 #karthikamasam #muggulu #ముగ్గులు #rangoli #telugumuggulu"];
    for (let i=0;i<24;i++){
      const t = new Date(now - i*2.3*86400000); t.setHours([6,7,8,11,18,20][Math.floor(rnd()*6)], 10);
      const fri = t.getDay()===5, morning = t.getHours()<9;
      const reach = Math.round((120 + rnd()*260) * (fri?1.7:1) * (morning?1.3:1) * (i<6?1.4:1));
      const likes = Math.round(reach*(0.08+rnd()*0.06)), comments = Math.round(rnd()*6), saved = Math.round(rnd()*8), shares = Math.round(rnd()*5);
      media.push({ id:"d"+i, caption:caps[i%caps.length], media_type: i%7===3 ? "VIDEO":"IMAGE", media_product_type: i%7===3 ? "REELS":"FEED",
        media_url:"icon-192.png", thumbnail_url:"icon-192.png", permalink:"#", timestamp:t.toISOString(), like_count:likes, comments_count:comments,
        ins:{ reach: i%7===3 ? reach*2.4|0 : reach, likes, comments, saved, shares, views: reach*1.6|0, total_interactions: likes+comments+saved+shares } });
    }
    return { demo:true, profile:{ username:"amma_muggulu (demo)", followers_count:312, media_count:24, profile_picture_url:"icon-192.png" },
      media, account:{ reach:4210, views:9870, accounts_engaged:388, total_interactions:702, likes:601, comments:48, shares:21, saves:32, profile_links_taps:4 },
      fetchedAt: Date.now() };
  }

  /* ---------- Analysis ---------- */
  function analyse(d){
    const posts = d.media.map(m => {
      const i = m.ins||{}, reach = i.reach ?? null;
      const likes = i.likes ?? m.like_count ?? 0, comments = i.comments ?? m.comments_count ?? 0;
      const saved = i.saved ?? 0, shares = i.shares ?? 0;
      const inter = i.total_interactions ?? (likes+comments+saved+shares);
      const t = new Date(m.timestamp);
      const tags = ((m.caption||"").match(/#[\p{L}\p{M}\p{N}_]+/gu)||[]).map(s=>s.toLowerCase());
      return { ...m, t, reach, likes, comments, saved, shares, inter, views:i.views ?? null,
        eng: reach ? inter/reach : null, tags, reel: m.media_type==="VIDEO" || m.media_product_type==="REELS",
        fest: festivalsOn(iso(t)).map(f=>f.en) };
    }).sort((a,b)=>a.t-b.t);
    const withReach = posts.filter(p => p.reach!=null);
    const avg = a => a.length ? a.reduce((s,v)=>s+v,0)/a.length : null;
    const avgReach = avg(withReach.map(p=>p.reach));
    const byDay = DAY_NAMES.map((n,k) => { const ps = withReach.filter(p=>p.t.getDay()===k); return { label:n, long:DAY_LONG[k], n:ps.length, v:avg(ps.map(p=>p.reach)) }; });
    const byTime = BUCKETS.map(b => { const ps = withReach.filter(p=>b.test(p.t.getHours())); return { label:b.k, sub:b.s, n:ps.length, v:avg(ps.map(p=>p.reach)) }; });
    const tagMap = {};
    withReach.forEach(p => p.tags.forEach(t => (tagMap[t] = tagMap[t]||[]).push(p.reach)));
    const tagStats = Object.entries(tagMap).filter(([,v])=>v.length>=2).map(([t,v])=>({ tag:t, n:v.length, v:avg(v) })).sort((a,b)=>b.v-a.v);
    return { posts, withReach, avgReach, byDay, byTime, tagStats };
  }

  function buildTips(d, a){
    const tips = [], P = a.posts, R = a.withReach;
    const now = Date.now(), last14 = P.filter(p => now - p.t < 14*86400000).length;
    if (!P.length) return ["No posts yet. Post the first muggu from the 📤 tab!"];
    if (last14 < 4) tips.push(`<b>Post more often.</b> Only ${last14} post${last14===1?"":"s"} in the last 2 weeks. Pages grow faster with 4–5 posts a week. Dhanurmasam (mid-December to Sankranti) is peak muggulu season, so try one a day then.`);
    else tips.push(`<b>Good rhythm:</b> ${last14} posts in the last 2 weeks. Keep it steady; regular posting matters more than any single post.`);
    if (R.length >= 6){
      const best = a.byDay.filter(x=>x.n>=2).sort((x,y)=>y.v-x.v)[0];
      if (best && best.v > a.avgReach*1.15) tips.push(`<b>${best.long} works best:</b> posts on ${best.long} reach ${(best.v/a.avgReach).toFixed(1)}× more accounts than average. Save the special designs for ${best.long}.`);
      const bt = a.byTime.filter(x=>x.n>=2).sort((x,y)=>y.v-x.v)[0];
      if (bt && bt.v > a.avgReach*1.1) tips.push(`<b>Best time: ${bt.label.toLowerCase()} (${bt.sub}).</b> Posts at that time reach ${(bt.v/a.avgReach).toFixed(1)}× the average.`);
      const top = [...R].sort((x,y)=>y.reach-x.reach)[0];
      tips.push(`<b>Top post:</b> ${top.t.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}, reached ${fmt(top.reach)} accounts${top.fest.length?` (${top.fest.join(", ")})`:""}. Make more designs like that one.`);
    }
    const reels = R.filter(p=>p.reel), photos = R.filter(p=>!p.reel);
    if (!reels.length) tips.push(`<b>Try a Reel.</b> All posts so far are photos. Instagram shows Reels to many more people who don't follow you yet. Record 10–15 seconds of Amma drawing the muggu, or a slow pan over the finished design.`);
    else if (photos.length && reels.length>=2){
      const rr = reels.reduce((s,p)=>s+p.reach,0)/reels.length, pr = photos.reduce((s,p)=>s+p.reach,0)/photos.length;
      if (rr > pr*1.2) tips.push(`<b>Reels win:</b> Reels reach ${(rr/pr).toFixed(1)}× more accounts than photos. Make one Reel for every few photos.`);
    }
    const festP = R.filter(p=>p.fest.length), normP = R.filter(p=>!p.fest.length);
    if (festP.length>=2 && normP.length>=2){
      const f = festP.reduce((s,p)=>s+p.reach,0)/festP.length, n = normP.reduce((s,p)=>s+p.reach,0)/normP.length;
      if (f > n*1.15) tips.push(`<b>Festivals boost reach ${(f/n).toFixed(1)}×.</b> On festival days, post early in the morning, when people are searching for muggu ideas.`);
    }
    if (a.tagStats.length>=3){
      const good = a.tagStats.slice(0,3).map(t=>t.tag).join(" "), bad = a.tagStats[a.tagStats.length-1];
      tips.push(`<b>Hashtags:</b> ${esc(good)} come with the highest reach. The app now picks these automatically.${bad.v < a.avgReach*0.8 ? ` ${esc(bad.tag)} does poorly; consider dropping it.` : ""}`);
    }
    const avgCom = P.reduce((s,p)=>s+p.comments,0)/P.length;
    if (avgCom < 2) tips.push(`<b>Get more comments:</b> end captions with a question (the app now does this) and reply to every comment within the first hour. Instagram shows posts with conversations to more people.`);
    const ss = R.reduce((s,p)=>s+p.saved+p.shares,0) / Math.max(1, R.reduce((s,p)=>s+p.reach,0));
    if (R.length && ss < 0.02) tips.push(`<b>Ask for saves and shares:</b> add a line like “ఈ ముగ్గు సేవ్ చేసుకోండి 📌 పండగకి పనికొస్తుంది”. Saves and shares count more than likes for reaching new people.`);
    tips.push(`<b>Use Stories:</b> share each new post to your Story, and ask Amma to share it from her personal account too. Friends and family are the first audience.`);
    return tips;
  }

  /* ---------- Charts (inline SVG) ---------- */
  function barChart(el, items, opts={}){
    const W = 520, H = opts.h || 170, padL = 34, padB = 24, padT = 18, n = items.length;
    const max = Math.max(1, ...items.map(i=>i.v||0));
    const nice = (()=>{ const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max/p)*p; })();
    const bw = (W-padL)/n, barW = Math.max(4, Math.min(42, bw-2));
    const y = v => padT + (H-padT-padB)*(1 - v/nice);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label||"")}">`;
    [0, .5, 1].forEach(f => { const yy = y(nice*f); s += `<line class="grid" x1="${padL}" x2="${W}" y1="${yy}" y2="${yy}"/><text class="axis" x="${padL-6}" y="${yy+4}" text-anchor="end">${fmt(nice*f)}</text>`; });
    const bestIdx = items.reduce((b,i,k)=> (i.v||0) > (items[b].v||0) ? k : b, 0);
    items.forEach((it,k) => {
      const x = padL + k*bw + (bw-barW)/2, v = it.v||0, top = y(v), base = y(0), h = Math.max(0, base-top), r = Math.min(4, h, barW/2);
      if (v > 0) s += `<path class="bar" data-k="${k}" d="M${x},${base} V${top+r} Q${x},${top} ${x+r},${top} H${x+barW-r} Q${x+barW},${top} ${x+barW},${top+r} V${base} Z"/>`;
      s += `<rect data-k="${k}" x="${padL+k*bw}" y="${padT}" width="${bw}" height="${H-padT-padB}" fill="transparent"/>`;
      if (opts.xLabels !== false && (n<=8 || k%Math.ceil(n/8)===0)) s += `<text class="axis" x="${x+barW/2}" y="${H-6}" text-anchor="middle">${esc(it.label)}</text>`;
      if (k===bestIdx && v>0) s += `<text class="val" x="${x+barW/2}" y="${top-5}" text-anchor="middle">${fmt(v)}</text>`;
    });
    s += `</svg>`;
    el.innerHTML = s;
    const tip = $("tip"), svg = el.querySelector("svg");
    const showTip = (e) => {
      const k = e.target.getAttribute && e.target.getAttribute("data-k"); if (k==null) return;
      svg.querySelectorAll(".bar").forEach(b => b.classList.toggle("on", b.getAttribute("data-k")===k));
      tip.innerHTML = opts.tip(items[+k]); tip.classList.remove("hidden");
      const px = (e.clientX ?? 0), py = (e.clientY ?? 0);
      tip.style.left = Math.min(window.innerWidth - 250, Math.max(8, px - 60)) + "px"; tip.style.top = (py - 70) + "px";
    };
    svg.addEventListener("pointermove", showTip); svg.addEventListener("pointerdown", showTip);
    svg.addEventListener("pointerleave", () => { tip.classList.add("hidden"); svg.querySelectorAll(".bar").forEach(b=>b.classList.remove("on")); });
  }

  /* ---------- Render ---------- */
  function tile(k, v, d, up){ return `<div class="tile"><div class="v">${v}</div><div class="k">${k}</div>${d?`<div class="d${up?" up":""}">${d}</div>`:""}</div>`; }

  function followerDelta(cnt){
    if (cnt==null) return "";
    let hist = {}; try{ hist = JSON.parse(store.get("followerHist","{}")); }catch(e){}
    const today = iso(new Date());
    if (!data.demo){ hist[today] = cnt; store.set("followerHist", JSON.stringify(hist)); }
    const past = Object.keys(hist).filter(k => dayDiff(k, today) >= 7).sort().pop();
    if (!past) return "";
    const diff = cnt - hist[past];
    return `${diff>=0?"+":""}${diff} since ${new Date(past+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`;
  }

  function render(){
    const d = data, a = analyse(d), pr = d.profile;
    $("pPic").src = pr.profile_picture_url || "icon-192.png";
    $("pName").textContent = "@" + (pr.username||"");
    $("pUpdated").textContent = (d.demo ? "Sample data · " : "") + "Updated " + new Date(d.fetchedAt).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
    const fd = followerDelta(pr.followers_count);
    $("topTiles").innerHTML =
      tile("Followers", fmt(pr.followers_count), fd, fd.startsWith("+")) +
      tile("Posts", fmt(pr.media_count)) +
      tile("Avg reach / post", fmt(a.avgReach)) +
      tile("Avg likes / post", fmt(a.posts.length ? a.posts.reduce((s,p)=>s+p.likes,0)/a.posts.length : null)) +
      tile("Engagement rate", pct(a.withReach.length ? a.withReach.reduce((s,p)=>s+p.inter,0)/a.withReach.reduce((s,p)=>s+p.reach,0) : null), "interactions ÷ reach") +
      tile("Saves + shares", fmt(a.posts.reduce((s,p)=>s+p.saved+p.shares,0)));
    const ac = d.account||{};
    $("accTiles").innerHTML =
      tile("Accounts reached", fmt(ac.reach)) + tile("Views", fmt(ac.views)) + tile("Accounts engaged", fmt(ac.accounts_engaged)) +
      tile("Interactions", fmt(ac.total_interactions)) + tile("Shares", fmt(ac.shares)) + tile("Saves", fmt(ac.saves));
    $("accNote").textContent = Object.values(ac).every(v=>v==null) ? "Instagram did not return account-level numbers (it needs a Professional account; some numbers appear only after 100 followers)." : "";

    const tips = buildTips(d, a);
    $("tips").innerHTML = tips.map(t=>`<li>${t}</li>`).join("");
    store.set("bestTags", JSON.stringify(a.tagStats.filter(t=>t.v > (a.avgReach||0)).slice(0,3).map(t=>t.tag)));

    const recent = a.withReach.slice(-30);
    if (recent.length) barChart($("chartPosts"), recent.map(p => ({ label: p.t.toLocaleDateString("en-IN",{day:"numeric",month:"short"}), v:p.reach, p })), {
      label:"Reach per post", tip: it => `<b>${it.label}</b>${it.p.reel?" · Reel":""}<br>Reach ${fmt(it.v)} · ❤️ ${fmt(it.p.likes)} · 💬 ${fmt(it.p.comments)}<br>📌 ${fmt(it.p.saved)} · ↗️ ${fmt(it.p.shares)}` });
    else $("chartPosts").innerHTML = `<div class="empty">No reach data yet.</div>`;
    const order = [1,2,3,4,5,6,0];
    barChart($("chartDays"), order.map(k=>a.byDay[k]), { h:150, label:"Average reach by weekday",
      tip: it => `<b>${it.long}</b><br>${it.n ? `Avg reach ${fmt(it.v)} · ${it.n} post${it.n>1?"s":""}` : "No posts yet"}` });
    barChart($("chartTimes"), a.byTime.map(b=>({ ...b, name:b.label, label:b.sub })), { h:150, label:"Average reach by time of day",
      tip: it => `<b>${esc(it.name)}</b> (${it.sub})<br>${it.n ? `Avg reach ${fmt(it.v)} · ${it.n} post${it.n>1?"s":""}` : "No posts yet"}` });

    $("tagTable").innerHTML = a.tagStats.length ? `<table class="tag"><thead><tr><th>Hashtag</th><th class="n">Posts</th><th class="n">Avg reach</th><th class="n">vs avg</th></tr></thead><tbody>${
      a.tagStats.slice(0,12).map(t=>`<tr><td>${esc(t.tag)}</td><td class="n">${t.n}</td><td class="n">${fmt(t.v)}</td><td class="n">${a.avgReach?(Math.round((t.v/a.avgReach-1)*100)||0)+"%":"–"}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Needs a few more posts with hashtags.</div>`;
    renderPosts(a);
    show_("statsBody");
  }

  function renderPosts(a){
    const ps = [...a.posts];
    if (sortBy==="time") ps.sort((x,y)=>y.t-x.t);
    if (sortBy==="reach") ps.sort((x,y)=>(y.reach||0)-(x.reach||0));
    if (sortBy==="eng") ps.sort((x,y)=>(y.eng||0)-(x.eng||0));
    $("postList").innerHTML = ps.slice(0,50).map(p => `
      <a class="post" href="${esc(p.permalink)}" target="_blank" rel="noopener">
        <img loading="lazy" src="${esc(p.thumbnail_url || p.media_url || "icon-192.png")}" alt="" onerror="this.style.visibility='hidden'">
        <div style="min-width:0;flex:1">
          <div class="cap">${esc((p.caption||"").split("\n")[0] || "(no caption)")}</div>
          <div class="meta">${p.t.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})} · ${p.t.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}${p.reel?" · 🎬 Reel":""}${p.fest.length?" · 🪔 "+esc(p.fest.join(", ")):""}</div>
          <div class="meta nums"><span>👁 <b>${fmt(p.reach)}</b></span><span>❤️ <b>${fmt(p.likes)}</b></span><span>💬 <b>${fmt(p.comments)}</b></span><span>📌 <b>${fmt(p.saved)}</b></span><span>↗️ <b>${fmt(p.shares)}</b></span><span>${pct(p.eng)}</span></div>
        </div>
      </a>`).join("");
  }

  function show_(id){ ["statsEmpty","statsBody","statsLoading","statsError"].forEach(x => $(x).classList.toggle("hidden", x!==id)); }

  async function load(force){
    if (loading) return;
    if (!token()){ data = null; show_("statsEmpty"); return; }
    const cache = store.get("statsCache","");
    if (!force && cache){
      try{ data = JSON.parse(cache); render(); if (Date.now()-data.fetchedAt < 30*60000) return; }catch(e){}
    }
    loading = true;
    if (!data) show_("statsLoading");
    $("btnRefresh").textContent = "⏳";
    try{
      data = await fetchAll();
      store.set("statsCache", JSON.stringify({ ...data, media: data.media.map(m => ({...m, media_url: m.media_type==="VIDEO" ? undefined : m.media_url })) }));
      render();
    }catch(e){
      console.error(e);
      const msg = e.code===190 ? "The Instagram token has expired or is wrong. Make a new one (see SETUP.md) or open a fresh setup link from another device."
        : /cors|fetch|internet/i.test(e.message) ? "Could not reach Instagram. Check the internet connection and try again."
        : "Instagram said: " + e.message;
      if (data) toast(msg, 5000); else { $("statsError").innerHTML = `⚠️ ${esc(msg)}<div class="row" style="margin-top:12px"><button class="small" onclick="Stats.reload()">Try again</button></div>`; show_("statsError"); }
    }finally{ loading = false; $("btnRefresh").textContent = "🔄"; }
  }

  async function aiTips(){
    if (!store.get("apiKey","")){ toast("Add a free Gemini key in ⚙️ Settings first"); return; }
    if (!data) return;
    const a = analyse(data);
    const summary = {
      followers: data.profile.followers_count, posts: a.posts.length, avgReach: a.avgReach,
      byWeekday: a.byDay.map(d=>({day:d.long, posts:d.n, avgReach:d.v&&Math.round(d.v)})),
      byTime: a.byTime.map(b=>({time:b.label, posts:b.n, avgReach:b.v&&Math.round(b.v)})),
      topHashtags: a.tagStats.slice(0,8), last28days: data.account,
      recentPosts: a.posts.slice(-15).map(p=>({ date:iso(p.t), hour:p.t.getHours(), reel:p.reel, reach:p.reach, likes:p.likes, comments:p.comments, saves:p.saved, shares:p.shares, festival:p.fest.join(","), caption:(p.caption||"").slice(0,120) }))
    };
    $("aiTips").innerHTML = '<span class="spinner"></span>Thinking…';
    try{
      const o = await geminiJSON([{ text:
`You are a friendly social media coach for a small Instagram page where a Telugu mother posts her muggulu (rangoli) photos. Her son manages it.
Here are the page's real numbers as JSON: ${JSON.stringify(summary)}
Give 5 specific, practical suggestions to grow reach and followers, based on these numbers and on Telugu festival timing (Dhanurmasam, Sankranti, Karthika masam, Ugadi and so on). Keep each under 40 words, in simple English. Mention numbers from the data where useful.
Return JSON only: {"tips":["...","..."]}` }]);
      $("aiTips").textContent = (o?.tips||[]).map((t,i)=>`${i+1}. ${t}`).join("\n\n") || "No suggestions came back.";
    }catch(e){ $("aiTips").textContent = "Gemini could not answer: " + e.message; }
  }

  /* ---------- Wire ---------- */
  $("btnRefresh").onclick = () => load(true);
  $("btnDemo").onclick = () => { data = demoData(); render(); };
  $("btnAiTips").onclick = aiTips;
  document.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => {
    sortBy = b.dataset.sort;
    document.querySelectorAll("[data-sort]").forEach(x => x.setAttribute("aria-pressed", x===b ? "true":"false"));
    if (data) renderPosts(analyse(data));
  });
  return {
    show(){ if (data && data.demo) return; load(false); },
    refreshToken: maybeRefreshToken,
    reload(){ load(true); },
    onSettingsChanged(){ data = null; if (!$("tabStats").classList.contains("hidden")) load(false); }
  };
})();
