/* KTXK 91.5 site script: schedule data, persistent live player,
   per-page rendering, and pjax navigation (so the stream keeps playing
   while browsing between pages).

   Loaded once per real page load; pjax swaps only <main>, the nav, and
   page-specific stylesheets, so everything here stays alive. */

/* ---------------------------------------------------------------
   Weekly schedule. The editable grid lives in js/schedule-data.js
   (WEEKLY_SCHEDULE, human-readable times) — see SCHEDULE.md.
   Here it is compiled to SCHED: {0..6: [[minutesFromMidnight, show]]}.
   One data source: drives the header "Now:" meta, the home tuner and
   today list, the program guide, and show-detail air times.
----------------------------------------------------------------*/
const DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const SCHED=(function(){
  const parseTime=t=>{
    const m=String(t).trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
    if(!m) return null;
    let h=(+m[1])%12; if(m[3]==="pm") h+=12;
    return h*60+(+(m[2]||0));
  };
  const out={};
  DAYS.forEach((name,i)=>{
    out[i]=((typeof WEEKLY_SCHEDULE!=="undefined"&&WEEKLY_SCHEDULE[name])||[])
      .map(([t,show])=>{
        const mins=parseTime(t);
        if(mins===null) console.error(`SCHEDULE ERROR: bad time "${t}" (${name}, "${show}") in js/schedule-data.js — use e.g. "6:30 pm"`);
        return [mins===null?0:mins,show];
      })
      .sort((a,b)=>a[0]-b[0]);
    if(!out[i].length) console.error(`SCHEDULE ERROR: no entries for ${name} in js/schedule-data.js`);
  });
  return out;
})();
const fmt=m=>{m=((m%1440)+1440)%1440;let h=Math.floor(m/60),mm=String(m%60).padStart(2,"0");const ap=h<12?"am":"pm";h=h%12;if(h===0)h=12;return `${h}:${mm} ${ap}`;};

function nowState(){
  const d=new Date(), day=d.getDay(), mins=d.getHours()*60+d.getMinutes();
  const list=SCHED[day];
  let idx=0;
  for(let i=0;i<list.length;i++){ if(list[i][0]<=mins) idx=i; }
  const cur=list[idx];
  const curEnd = (idx+1<list.length)? list[idx+1][0] : 1440;
  let next;
  if(idx+1<list.length){ next=list[idx+1]; }
  else { next=SCHED[(day+1)%7][0]; }
  return {day,curTitle:cur[1],curStart:cur[0],curEnd,nextTitle:next[1]};
}

/* genre lookups shared by the program guide and shows pages */
const GENRE = {
  "1A from WAMU":"news","All Things Considered":"news","Marketplace":"news","Morning Edition":"news",
  "On Point":"news","Science Friday":"news","Texas Standard":"news","The Daily":"news",
  "Weekend Edition":"news","Weekend Edition: Saturday":"news","The Public Radio News Hour":"news",
  "Beethoven Network":"classical","California Symphony":"classical","Chicago Symphony Orchestra":"classical",
  "Classical Guitar Alive":"classical","New York Philharmonic This Week":"classical","Performance Today":"classical",
  "San Francisco Symphony":"classical","Sunday Baroque":"classical","Symphonycast":"classical",
  "Thistle and Shamrock":"classical","With Heart and Voice":"classical",
  "Adventures in Jazz with Frank Miller":"jazz","American Standards by the Sea":"jazz",
  "Big Band Bash":"jazz","Swingin' Down the Lane":"jazz",
  "A Way With Words":"lifestyle","BETA with Doug Gordon":"lifestyle","Listening to America":"lifestyle",
  "Live Wire":"lifestyle","Milk Street Radio":"lifestyle","The Apple Seed":"lifestyle",
  "The People's Pharmacy":"lifestyle","The Splendid Table":"lifestyle","Wait Wait… Don't Tell Me!":"lifestyle",
  "You Bet Your Garden":"lifestyle","Zorba Paster On Your Health":"lifestyle",
  "Old Time Radio Theatre":"oldtime","Imagination Theatre":"oldtime"
};
const GENRE_VAR = {classical:"--g-classical",jazz:"--g-jazz",news:"--g-news",lifestyle:"--g-lifestyle",oldtime:"--g-oldtime"};
const GENRE_LABEL = {classical:"Classical", jazz:"Jazz", news:"News", lifestyle:"Lifestyle & Entertainment"};

/* ---------------------------------------------------------------
   Show directory. `sched` lists the names each show appears under
   in SCHED when they differ from the display title.
----------------------------------------------------------------*/
const SHOWS = [
  {slug:"1a-from-wamu", title:"1A from WAMU", genre:"news", img:"1A-from-WAMU-and-NPR.png",
   desc:"1A takes a deep and unflinching look at America, bringing context and insight to stories unfolding across the country and the world. Hosted from WAMU in Washington, the show convenes conversations about the most important issues of our time.",
   sched:["1A from WAMU"],
   links:[["Visit Website","https://the1a.org/"],["Get Podcasts","https://the1a.org/podcasts/1a-podcast/"]]},
  {slug:"a-way-with-words", title:"A Way With Words", genre:"lifestyle", img:"A-Way-With-Words.png",
   desc:"A Way With Words is a lively public radio show about language — how we use it, how it evolves, and why it fascinates us. Hosted by Martha Barnette and Grant Barrett, each episode features listener questions, quirky word histories, regional expressions, and stories behind everyday phrases.",
   sched:["A Way With Words"],
   links:[["Visit Website","https://waywordradio.org/"],["Episode Archive Online","https://waywordradio.org/category/episodes/"]]},
  {slug:"adventures-in-jazz", title:"Adventures in Jazz with Frank Miller", genre:"jazz", img:"Adventures-in-Jazz-with-Frank-Miller-scaled.png",
   desc:"KTXK music director Frank Miller hosts an afternoon of jazz spanning the tradition — from classic sessions to modern voices — locally produced right here in Texarkana.",
   sched:["Adventures in Jazz with Frank Miller"]},
  {slug:"all-things-considered", title:"All Things Considered", genre:"news", img:"All-Things-Considered.png",
   desc:"NPR's flagship afternoon newsmagazine delivers the biggest stories of the day, thoughtful commentaries, insightful features, and acclaimed arts and culture coverage.",
   sched:["All Things Considered"],
   links:[["Visit Website","https://www.wbur.org/radio/programs/all-things-considered"]]},
  {slug:"american-standards-by-the-sea", title:"American Standards by the Sea", genre:"jazz", img:"American-Standards-by-the-Sea.png",
   desc:"A celebration of the Great American Songbook — the standards, the singers, and the stories behind the songs that defined American popular music.",
   sched:["American Standards by the Sea"],
   links:[["Visit Website","https://legendsradio.com/american-standards-by-the-sea/"],["Listen Live","https://streamdb5web.securenetsystems.net/cirrusencore/WLML"]]},
  {slug:"beta-with-doug-gordon", title:"BETA with Doug Gordon", genre:"lifestyle", img:"BETA-with-Doug-Gordon.jpg",
   desc:"BETA is a smart, playful look at pop culture — conversations with the creators of film, television, music, comedy, and books, hosted by Doug Gordon.",
   sched:[],
   links:[["Visit Website","https://www.wpr.org/shows/beta"]]},
  {slug:"beethoven-network", title:"Beethoven Network", genre:"classical", img:"Beethoven-Network.png",
   desc:"Overnight classical music with engaging host commentary — the Beethoven Network keeps great music on the air through the night, every night.",
   sched:["Beethoven Network"],
   links:[["Visit Website","https://radionetwork.wfmt.com/programs/beethoven-network/"]]},
  {slug:"big-band-bash", title:"Big Band Bash with Frank Miller", genre:"jazz", img:"Big-Band-Bash-with-Frank-Miller.jpg",
   desc:"Frank Miller hosts a Saturday-night salute to the big band era — swing, dance bands, and the orchestras that made the 1930s and '40s roar.",
   sched:["Big Band Bash"]},
  {slug:"california-symphony", title:"California Symphony", genre:"classical", img:"California-Symphony.png",
   desc:"Concert performances from the California Symphony under music director Donato Cabrera, showcasing symphonic favorites and adventurous new American works.",
   sched:["California Symphony"],
   links:[["Visit Website","https://www.californiasymphony.org/off-stage/radio/"]]},
  {slug:"chicago-symphony", title:"Chicago Symphony Orchestra", genre:"classical", img:"Chicago-Symphony.jpg",
   desc:"Full-length concert broadcasts from one of the world's great orchestras, recorded live at Symphony Center in Chicago.",
   sched:["Chicago Symphony Orchestra"],
   links:[["Visit Website","https://cso.org/"]]},
  {slug:"classical-guitar-alive", title:"Classical Guitar Alive", genre:"classical", img:"Classical-Guitar-Alive.png",
   desc:"Classical Guitar Alive celebrates the guitar in classical music with performances, interviews, and recordings from around the world.",
   sched:["Classical Guitar Alive"],
   links:[["Visit Website","https://www.guitaralive.org/"],["Listening Archive","https://exchange.prx.org/series/31235-classical-guitar-alive"]]},
  {slug:"imagination-theatre", title:"Imagination Theatre", genre:"lifestyle", img:"Imagination-Theatre.png",
   desc:"Original radio drama in the classic style — mysteries, adventures, and the continuing cases of Sherlock Holmes and Harry Nile, produced by Jim French Productions.",
   sched:["Imagination Theatre"],
   links:[["Visit Website","https://harrynile.com/"]]},
  {slug:"listening-to-america", title:"Listening to America", genre:"lifestyle", img:"Listening-to-America.jpg",
   desc:"Clay Jenkinson explores American history, ideas, and the humanities — thoughtful conversation about what the American experiment means today.",
   sched:["Listening to America"],
   links:[["Visit Website","https://ltamerica.org/"]]},
  {slug:"live-wire", title:"Live Wire", genre:"lifestyle", img:"Live-Wire.jpg",
   desc:"Live Wire is a fully charged hour of live radio — conversations, comedy, and music recorded in front of an audience with host Luke Burbank.",
   sched:["Live Wire"],
   links:[["Visit Website","https://www.livewireradio.org/"],["Listening Archive Online","https://www.livewireradio.org/episodes"]]},
  {slug:"marketplace", title:"Marketplace", genre:"news", img:"Marketplace.png",
   desc:"Marketplace, from American Public Media, is the most widely heard program on business and the economy — explaining the day's economic news in plain language.",
   sched:["Marketplace"],
   links:[["Visit Website","https://www.marketplace.org/"]]},
  {slug:"milk-street-radio", title:"Milk Street Radio", genre:"lifestyle", img:"Milk-Street-Radio.png",
   desc:"Christopher Kimball's Milk Street Radio travels the world to find bold flavors and new techniques — food journalism, cooking science, and kitchen questions answered.",
   sched:["Milk Street Radio"],
   links:[["Visit Website","https://www.177milkstreet.com/radio"]]},
  {slug:"morning-edition", title:"Morning Edition", genre:"news", img:"Morning-Edition.png",
   desc:"NPR's Morning Edition brings the day's top stories, analysis, and features to start your morning informed — news you can trust, every weekday.",
   sched:["Morning Edition"],
   links:[["Visit Website","https://www.npr.org/programs/morning-edition/"]]},
  {slug:"new-york-philharmonic", title:"New York Philharmonic", genre:"classical", img:"New-York-Philharmonic.jpg",
   desc:"The New York Philharmonic This Week presents concert performances from America's oldest symphony orchestra, recorded at David Geffen Hall and beyond.",
   sched:["New York Philharmonic This Week"],
   links:[["Visit Website","https://www.nyphil.org/"],["Listening Archive Online","https://archives.nyphil.org/performancehistory/#program"]]},
  {slug:"old-time-radio-theatre", title:"Old Time Radio Theatre", genre:"lifestyle", img:"Old-Time-Radio-Theatre-scaled.png",
   desc:"A KTXK signature: the golden age of radio, every night. Comedy, drama, suspense, and variety from the classic era of American broadcasting.",
   sched:["Old Time Radio Theatre"]},
  {slug:"on-point", title:"On Point", genre:"news", img:"On-Point.jpg",
   desc:"On Point unpacks one big story with depth and nuance — smart conversation with newsmakers, experts, and listeners, from WBUR and NPR.",
   sched:["On Point"],
   links:[["Visit Website","https://www.wbur.org/radio/programs/onpoint"],["Listening Archive Online","https://www.wbur.org/radio/programs/onpoint/archive"]]},
  {slug:"performance-today", title:"Performance Today", genre:"classical", img:"Performance-Today.png",
   desc:"America's most popular classical music program brings you live concert recordings from around the world, hosted with warmth and insight.",
   sched:["Performance Today"],
   links:[["Visit Website","https://www.apmdistribution.org/performance-today"],["Listening Archive Online","https://www.yourclassical.org/performance-today/episodes"]]},
  {slug:"san-francisco-symphony", title:"San Francisco Symphony", genre:"classical", img:"San-Franscisco-Symphony.jpg",
   desc:"Concert broadcasts from the San Francisco Symphony — orchestral masterworks and new music from Davies Symphony Hall.",
   sched:["San Francisco Symphony"],
   links:[["Visit Website","https://www.sfsymphony.org/"],["Listening Archive Online","https://www.sfsymphony.org/About-SFS/SFS-Media"]]},
  {slug:"science-friday", title:"Science Friday", genre:"news", img:"SciFri.png",
   desc:"Science Friday is public radio's source for news and entertaining stories about science, technology, and the natural world, hosted by Ira Flatow.",
   sched:["Science Friday"],
   links:[["Visit Website","https://www.sciencefriday.com/"],["Listening Archive Online","https://www.sciencefriday.com/episodes/"]]},
  {slug:"sunday-baroque", title:"Sunday Baroque", genre:"classical", img:"sunday-baroque.jpg",
   desc:"Sunday Baroque celebrates the music of the baroque era and beyond — beloved and lesser-known gems to ease you into Sunday, hosted by Suzanne Bona.",
   sched:["Sunday Baroque"],
   links:[["Visit Website","https://sundaybaroque.org/"],["Recent Episodes","https://sundaybaroque.org/most-recent-playlist/playlist-archives/"]]},
  {slug:"swingin-down-the-lane", title:"Swingin' Down the Lane with David Miller", genre:"jazz", img:"Swingin-Down-the-Lane-with-David-Miller.png",
   desc:"David Miller spins vintage swing and sweet bands — an early-Saturday stroll through the dance-band era.",
   sched:["Swingin' Down the Lane"],
   links:[["Visit Website","https://www.swingindownthelane.com/"],["Listening Archive Online","https://www.swingindownthelane.com/programs"]]},
  {slug:"symphonycast", title:"SymphonyCast with Steve Seel", genre:"classical", img:"SymphonyCast-with-Steve-Seel.jpg",
   desc:"SymphonyCast presents full-length concerts from the world's great orchestras and festivals, hosted by Steve Seel.",
   sched:["Symphonycast"],
   links:[["Visit Website","https://www.yourclassical.org/symphonycast"]]},
  {slug:"texas-standard", title:"Texas Standard", genre:"news", img:"Texas-Standard.png",
   desc:"The Texas Standard is the national daily news show of Texas — stories that matter to Texans, from politics and energy to culture and the border.",
   sched:["Texas Standard"],
   links:[["Visit Website","https://www.texasstandard.org/"],["Story Archive Online","https://www.texasstandard.org/all-stories/"]]},
  {slug:"the-apple-seed", title:"The Apple Seed", genre:"lifestyle", img:"The-Apple-Seed.jpg",
   desc:"The Apple Seed is an hour of storytelling — tellers and tales from around the world, celebrating the spoken story in all its forms.",
   sched:["The Apple Seed"],
   links:[["Visit Website","https://www.byuradio.org/the-apple-seed"],["Episodes Archive","https://www.byuradio.org/the-apple-seed/episodes/"]]},
  {slug:"the-daily", title:"The Daily", genre:"news", img:"The-Daily.png",
   desc:"The Daily, from The New York Times, tells the biggest story of the day in twenty minutes — original reporting and interviews, five days a week.",
   sched:["The Daily"],
   links:[["Visit Website","https://www.nytimes.com/column/the-daily"]]},
  {slug:"the-peoples-pharmacy", title:"The People's Pharmacy", genre:"lifestyle", img:"The-Peoples-Pharmacy.png",
   desc:"Joe and Terry Graedon empower listeners to take charge of their health — practical conversations about medicine, home remedies, and the science of healing.",
   sched:["The People's Pharmacy"],
   links:[["Visit Website","https://www.peoplespharmacy.com/"],["Episodes Archive","https://www.peoplespharmacy.com/podcasts"]]},
  {slug:"the-splendid-table", title:"The Splendid Table", genre:"lifestyle", img:"The-Splendid-Table.png",
   desc:"The Splendid Table is public radio's culinary culture show — cooking, food science, and the way food connects us, from APM Studios.",
   sched:["The Splendid Table"],
   links:[["Visit Website","https://www.splendidtable.org/"],["Episodes Archive","https://www.splendidtable.org/episodes"]]},
  {slug:"thistle-and-shamrock", title:"Thistle and Shamrock", genre:"classical", img:"Thistle-and-Shamrock.png",
   desc:"Fiona Ritchie's Thistle &amp; Shamrock explores Celtic music — traditional and contemporary sounds from Scotland, Ireland, and beyond.",
   sched:["Thistle and Shamrock"],
   links:[["Visit Website","https://www.thistleradio.com/"],["Listening Archive Online","https://www.thistleradio.com/new-radio-playlists"]]},
  {slug:"wait-wait-dont-tell-me", title:"Wait Wait… Don't Tell Me!", genre:"lifestyle", img:"Wait-Wait-Dont-Tell-Me.png",
   desc:"NPR's weekly news quiz — a fast, funny hour of questions, bluffs, and limericks about the week's news, with celebrity guests and listener contestants.",
   sched:["Wait Wait… Don't Tell Me!"],
   links:[["Visit Website","https://www.npr.org/programs/wait-wait-dont-tell-me/"],["Episodes Archive","https://www.npr.org/podcasts/344098539/wait-wait-don-t-tell-me"]]},
  {slug:"weekend-edition-sunday", title:"Weekend Edition Sunday", genre:"news", img:"Weekend-Edition-Sunday.png",
   desc:"NPR's Sunday-morning newsmagazine — a relaxed pace for the week's news, plus conversation, puzzles, and stories you won't hear anywhere else.",
   sched:["Weekend Edition","Weekend Edition: Saturday"],
   links:[["Visit Website","https://www.npr.org/programs/weekend-edition-sunday/"]]},
  {slug:"with-heart-and-voice", title:"With Heart and Voice", genre:"classical", img:"With-Heart-and-Voice.png",
   desc:"With Heart and Voice presents the finest in sacred choral and organ music, drawn from centuries of tradition — a peaceful hour for Sunday morning.",
   sched:["With Heart and Voice"],
   links:[["Visit Website","https://www.wxxiclassical.org/show/with-heart-and-voice"]]},
  {slug:"you-bet-your-garden", title:"You Bet Your Garden", genre:"lifestyle", img:"You-Bet-Your-Garden.png",
   desc:"Mike McGrath answers listeners' garden questions with chemical-free advice and plenty of laughs — everything you need to grow, naturally.",
   sched:["You Bet Your Garden"],
   links:[["Visit Website","https://whyy.org/programs/you-bet-your-garden/"]]},
  {slug:"zorba-paster-on-your-health", title:"Zorba Paster On Your Health", genre:"lifestyle", img:"Zorba-Paster-On-Your-Health.jpg",
   desc:"Dr. Zorba Paster takes calls and shares practical, good-humored advice for living a longer, healthier, happier life.",
   sched:["Zorba Paster On Your Health"],
   links:[["Visit Website","https://www.wpr.org/shows/zorba-paster-your-health"]]}
];

/* ---------------------------------------------------------------
   Persistent live player. The <audio id="stream"> element in the
   initial document survives pjax navigation, so playback continues
   while browsing the site.
----------------------------------------------------------------*/
/* The station streams MP3, which plays everywhere — but if the encoder
   is ever pointed at a codec a visitor's browser can't play (e.g. Ogg,
   which Safari rejects), Play opens the TuneIn stream page instead of
   failing silently. Keep this in sync with the <source type> above. */
const TUNEIN_URL="https://tunein.com/radio/KTXK-915-s35818/";
function browserCanPlayStream(){
  const a=document.getElementById("stream");
  const srcEl=a&&a.querySelector("source");
  if(!a||!srcEl) return true;
  return a.canPlayType(srcEl.getAttribute("type")||"")!=="";
}
const player = {
  playing:false,
  el(){ return document.getElementById("stream"); },
  toggle(){
    const a=this.el(); if(!a) return;
    if(this.playing){ a.pause(); this.playing=false; syncPlayButtons(); return; }
    if(!browserCanPlayStream()){ window.open(TUNEIN_URL,"_blank","noopener"); return; }
    a.play().catch(()=>{}); this.playing=true;
    syncPlayButtons();
  },
  play(){
    const a=this.el(); if(!a) return;
    if(!browserCanPlayStream()){ window.open(TUNEIN_URL,"_blank","noopener"); return; }
    a.play().catch(()=>{}); this.playing=true;
    syncPlayButtons();
  }
};
function syncPlayButtons(){
  ["miniPlay","heroPlay","tunerPlay"].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    if(!el.dataset.label) el.dataset.label=el.textContent;
    el.textContent = player.playing
      ? (id==="miniPlay" ? "⏸" : "⏸  "+el.dataset.label.replace(/^[▶⏸]\s*/,""))
      : el.dataset.label;
  });
}
document.addEventListener("click",e=>{
  if(e.target.closest("#miniPlay,#heroPlay,#tunerPlay")){ player.toggle(); return; }
  const band=e.target.closest("#bandPlay");
  if(band){ e.preventDefault(); player.toggle(); return; }
  if(e.target.closest("#detailPlay")){ player.play(); return; }
  if(e.target.closest("#themeToggle")){
    const dark=document.documentElement.dataset.theme==="dark";
    applyTheme(dark?"light":"dark");
  }
});

/* ---------------------------------------------------------------
   Stream status. The Icecast server sends CORS headers, so we can
   probe the stream URL directly: a quick GET (aborted as soon as
   headers arrive) tells us whether the stream is really up. The
   LIVE badge flips to OFFLINE when it isn't. The audio element's
   own error event catches mid-playback failures.
----------------------------------------------------------------*/
let streamUp=true;
function setStreamUp(up){
  streamUp=up;
  document.querySelectorAll(".live").forEach(b=>{
    b.classList.toggle("offline",!up);
    b.innerHTML='<span class="dot"></span>'+(up?"LIVE":"OFFLINE");
  });
}
async function checkStream(){
  if(player.playing){ setStreamUp(true); return; } // audibly up — skip the probe
  const a=player.el();
  const srcEl=a&&a.querySelector("source");
  if(!srcEl) return;
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),8000);
  try{
    const res=await fetch(srcEl.src,{cache:"no-store",signal:ctrl.signal});
    setStreamUp(res.ok);
  }catch(e){
    setStreamUp(false);
  }finally{
    clearTimeout(timer);
    ctrl.abort(); // stop downloading the stream body
  }
}
(function(){
  const a=document.getElementById("stream");
  if(!a) return;
  a.addEventListener("error",()=>{
    if(player.playing){ player.playing=false; syncPlayButtons(); }
    setStreamUp(false);
  });
  a.addEventListener("playing",()=>setStreamUp(true));
})();
checkStream();
setInterval(checkStream,60000);

/* ---------------------------------------------------------------
   Light/dark theme. The current theme is set on <html data-theme>
   by a small inline script in each page's <head> (avoids a flash),
   and persisted in localStorage.
----------------------------------------------------------------*/
function applyTheme(t){
  document.documentElement.dataset.theme=t;
  try{ localStorage.setItem("ktxk-theme",t); }catch(e){}
  syncThemeToggle();
}
function syncThemeToggle(){
  const b=document.getElementById("themeToggle"); if(!b) return;
  b.textContent = document.documentElement.dataset.theme==="dark" ? "☀ Light" : "☾ Dark";
}

/* ---------------------------------------------------------------
   Per-page rendering
----------------------------------------------------------------*/
function updateMiniMeta(){
  const el=document.getElementById("miniMeta");
  if(el) el.textContent=`Now: ${nowState().curTitle}`;
}

/* on-air card (home tuner + about fact card) and home today list */
function renderNow(){
  const s=nowState();
  const set=(id,v)=>{ const el=document.getElementById(id); if(el) el.textContent=v; };
  set("nowTitle",s.curTitle);
  set("nowTime",`${fmt(s.curStart)} – ${fmt(s.curEnd)}`);
  set("nextTitle",s.nextTitle);
  set("todayName",DAYS[s.day].toUpperCase());

  const todayList=document.getElementById("todayList");
  if(todayList){
    const list=SCHED[s.day];
    const d=new Date(), mins=d.getHours()*60+d.getMinutes();
    let curIdx=0; for(let i=0;i<list.length;i++){if(list[i][0]<=mins)curIdx=i;}
    const start=Math.max(0,curIdx), rows=list.slice(start,start+6);
    todayList.innerHTML=rows.map((r,i)=>{
      const end=(start+i+1<list.length)?list[start+i+1][0]:1440;
      const isNow=(start+i)===curIdx;
      return `<div class="slot ${isNow?'is-now':''}">
        <span class="t">${fmt(r[0])} – ${fmt(end)}</span>
        <span class="nm">${r[1]}</span>
        ${isNow?'<span class="nowtag">ON NOW</span>':'<span></span>'}
      </div>`;
    }).join("");
  }
}

/* program guide page */
function renderScheduleDays(){
  if(!document.querySelector(".daytabs")) return;
  const s=nowState();
  const d=new Date(), mins=d.getHours()*60+d.getMinutes();
  for(let day=0;day<7;day++){
    const target=document.getElementById(`day-${day}`);
    if(!target) continue;
    const list=SCHED[day];
    target.innerHTML=list.map((r,i)=>{
      const end=(i+1<list.length)?list[i+1][0]:1440;
      const isNow=(day===s.day)&&r[0]<=mins&&mins<end;
      const colorVar=GENRE_VAR[GENRE[r[1]]||"news"];
      return `<div class="slot ${isNow?'is-now':''}">
        <span class="bar" style="background:var(${colorVar})"></span>
        <span class="t">${fmt(r[0])} – ${fmt(end)}</span>
        <span class="nm">${r[1]}</span>
        ${isNow?'<span class="nowtag">ON NOW</span>':'<span></span>'}
      </div>`;
    }).join("");
  }
}
function initSchedulePage(){
  const tabs=document.querySelectorAll(".daytabs button");
  if(!tabs.length) return;
  renderScheduleDays();
  const panels=document.querySelectorAll(".day-panel");
  function showDay(idx){
    tabs.forEach(b=>b.classList.toggle("active", Number(b.dataset.day)===idx));
    panels.forEach(p=>p.classList.toggle("active", Number(p.dataset.day)===idx));
  }
  tabs.forEach(b=>b.addEventListener("click", ()=>showDay(Number(b.dataset.day))));
  showDay(nowState().day);
}

/* shows page: grid, filters, search, hash-routed detail view */
function airTimesHTML(show){
  const times=[];
  for(let day=0;day<7;day++){
    const list=SCHED[day];
    for(let i=0;i<list.length;i++){
      if(show.sched.includes(list[i][1])){
        const end=(i+1<list.length)?list[i+1][0]:1440;
        times.push({day,start:list[i][0],end});
      }
    }
  }
  if(!times.length) return "<p class='no-times'>Check the <a href='/ktxk-demo-26/schedule'>program guide</a> for air times.</p>";
  const byDay={};
  times.forEach(t=>{ (byDay[t.day]=byDay[t.day]||[]).push(`${fmt(t.start)}–${fmt(t.end)}`); });
  return Object.keys(byDay).map(d=>`<div class="airtime"><b>${DAYS[d]}s</b>, ${byDay[d].join(" · ")}</div>`).join("");
}
function cardHTML(s){
  return `<a class="showcard" data-genre="${s.genre}" href="#show/${s.slug}">
    <img class="art" src="/ktxk-demo-26/images/shows/${s.img}" alt="${s.title} show art" loading="lazy">
    <div class="meta">
      <span class="genre"><i style="background:var(--g-${s.genre})"></i>${GENRE_LABEL[s.genre]}</span>
      <h3>${s.title}</h3>
    </div>
  </a>`;
}
let currentFilter="all";
function applyFilter(genre){
  const search=document.getElementById("showsearch");
  const q=search?search.value.trim().toLowerCase():"";
  document.querySelectorAll("#showgrid .showcard").forEach(c=>{
    const genreOk = genre==="all" || c.dataset.genre===genre;
    const textOk = !q || c.querySelector("h3").textContent.toLowerCase().includes(q);
    c.classList.toggle("hidden", !(genreOk && textOk));
  });
  document.querySelectorAll(".filters button").forEach(b=>{
    b.classList.toggle("active", b.dataset.genre===genre);
  });
}
function showDetail(slug){
  const grid=document.getElementById("gridView"), detail=document.getElementById("detailView");
  if(!grid||!detail) return;
  const s=SHOWS.find(x=>x.slug===slug);
  if(!s){ grid.hidden=false; detail.hidden=true; return; }
  const related=SHOWS.filter(x=>x.genre===s.genre && x.slug!==s.slug).slice(0,4);
  document.getElementById("detailWrap").innerHTML=`
    <a class="backlink mono" href="#">← All shows</a>
    <p class="eyebrow" style="margin-top:22px"><i class="gdot" style="background:var(--g-${s.genre})"></i>${GENRE_LABEL[s.genre]}</p>
    <h1>${s.title}</h1>
    <div class="detail-grid">
      <div>
        <img class="detail-art" src="/ktxk-demo-26/images/shows/${s.img}" alt="${s.title} show art">
        ${(s.links||[]).length?`<div class="detail-links">${s.links.map((l,i)=>
          `<a class="dbtn${i?' ghost':''}" href="${l[1]}" target="_blank" rel="noopener">${l[0]} ↗</a>`).join("")}</div>`:""}
      </div>
      <div>
        <p class="detail-desc">${s.desc}</p>
        <div class="onair-card">
          <div>
            <div class="lbl mono">Hear it on air</div>
            ${airTimesHTML(s)}
            <div class="guide-note">on 91.5 FM · <a href="/ktxk-demo-26/schedule">Full program guide</a></div>
          </div>
          <button class="btn btn-listen" id="detailPlay">▶ &nbsp;Listen Live</button>
        </div>
      </div>
    </div>
    ${related.length?`
    <div class="sec-head" style="margin-top:56px">
      <h2>More ${GENRE_LABEL[s.genre]}</h2>
      <a class="seelink" href="#${s.genre}">See all →</a>
    </div>
    <div class="showgrid">${related.map(cardHTML).join("")}</div>`:""}
  `;
  grid.hidden=true; detail.hidden=false;
  window.scrollTo(0,0);
}
function routeShows(){
  if(!document.getElementById("showgrid")) return;
  const hash=window.location.hash.replace("#","");
  if(hash.startsWith("show/")){ showDetail(hash.slice(5)); return; }
  document.getElementById("gridView").hidden=false;
  document.getElementById("detailView").hidden=true;
  currentFilter = GENRE_LABEL[hash] ? hash : "all";
  applyFilter(currentFilter);
}
function initShowsPage(){
  const grid=document.getElementById("showgrid");
  if(!grid) return;
  grid.innerHTML=SHOWS.map(cardHTML).join("");
  document.querySelectorAll(".filters button").forEach(b=>{
    const g=b.dataset.genre;
    const n=(g==="all")?SHOWS.length:SHOWS.filter(s=>s.genre===g).length;
    const count=b.querySelector(".count"); if(count) count.textContent=n;
    b.addEventListener("click", ()=>{
      currentFilter=g;
      history.replaceState(null,"",g==="all"?location.pathname:"#"+g);
      applyFilter(currentFilter);
    });
  });
  const search=document.getElementById("showsearch");
  if(search) search.addEventListener("input", ()=>applyFilter(currentFilter));
  routeShows();
}
window.addEventListener("hashchange", routeShows);

/* ---------------------------------------------------------------
   pjax navigation: intercept internal links, fetch the page, swap
   <main> + nav + page CSS + title. The document (and the playing
   audio stream) stays alive.
----------------------------------------------------------------*/
const normPath=p=>p.replace(/\/+$/,"")||"/";
let currentPath=normPath(location.pathname);

async function pjaxLoad(url, push){
  let doc;
  try{
    const res=await fetch(url.pathname);
    if(!res.ok) throw new Error(res.status);
    doc=new DOMParser().parseFromString(await res.text(),"text/html");
  }catch(err){ window.location.href=url.href; return; }

  document.title=doc.title;

  // swap page-specific stylesheets (everything under css/ except style.css);
  // ignore ?v= suffixes and any hosting base path (e.g. GitHub Pages subpath)
  const isPageCss=l=>{
    const h=(l.getAttribute("href")||"").split("?")[0];
    return h.includes("/css/") && !h.endsWith("style.css");
  };
  const oldLinks=[...document.querySelectorAll("link[rel=stylesheet]")].filter(isPageCss);
  const newLinks=[...doc.querySelectorAll("link[rel=stylesheet]")].filter(isPageCss).map(l=>{
    const n=document.createElement("link");
    n.rel="stylesheet"; n.href=l.getAttribute("href");
    document.head.appendChild(n);
    return n;
  });
  await Promise.all(newLinks.map(l=>new Promise(r=>{l.onload=r;l.onerror=r;})));
  oldLinks.forEach(l=>l.remove());

  const nav=document.querySelector("nav.main"), newNav=doc.querySelector("nav.main");
  if(nav&&newNav) nav.innerHTML=newNav.innerHTML;
  document.getElementById("main").innerHTML=doc.getElementById("main").innerHTML;

  if(push) history.pushState(null,"",url.pathname+url.hash);
  currentPath=normPath(url.pathname);
  initPage();

  if(url.hash && /^#[A-Za-z][\w-]*$/.test(url.hash)){
    const target=document.querySelector(url.hash);
    if(target){ target.scrollIntoView(); return; }
  }
  window.scrollTo(0,0);
}

document.addEventListener("click",e=>{
  const a=e.target.closest("a");
  if(!a || !a.getAttribute("href")) return;
  if(a.origin!==location.origin || a.target || a.hasAttribute("download")) return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0) return;
  const url=new URL(a.href);
  if(normPath(url.pathname)===currentPath) return; // same page: hash nav, let it be
  e.preventDefault();
  pjaxLoad(url,true);
});

window.addEventListener("popstate",()=>{
  if(normPath(location.pathname)!==currentPath){
    pjaxLoad(new URL(location.href),false);
  }
});

/* ---------------------------------------------------------------
   init + shared 30s refresh tick
----------------------------------------------------------------*/
/* warn about schedule show names the site doesn't recognize (typo guard) */
(function(){
  const known=new Set(Object.keys(GENRE));
  SHOWS.forEach(s=>s.sched.forEach(n=>known.add(n)));
  const unknown=new Set();
  Object.values(SCHED).forEach(list=>list.forEach(([,show])=>{ if(!known.has(show)) unknown.add(show); }));
  unknown.forEach(n=>console.warn(`SCHEDULE WARNING: "${n}" in js/schedule-data.js is not a known show name — it will display but won't be color-coded or linked to a show page. Check SCHEDULE.md.`));
})();

function initPage(){
  syncThemeToggle();
  syncPlayButtons();
  updateMiniMeta();
  renderNow();
  initSchedulePage();
  initShowsPage();
}
initPage();
setInterval(()=>{ updateMiniMeta(); renderNow(); renderScheduleDays(); },30000);
