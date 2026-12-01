import { createClient } from "@supabase/supabase-js";
import { makeNexus } from "./nexus-api.js";
import "./style.css";

const $ = (s, root=document) => root.querySelector(s);
const app = $("#app");
const state = { sb:null, nx:null, stars:[], galaxies:[], selected:null, replies:[], planets:[], universeRAF:null, systemRAF:null, universe3D:null, user:null, authSub:null, lang:(navigator.language||"en").toLowerCase().startsWith("ar")?"ar":"en", unsub:null, scene:"universe", query:"" };
const copy = {
 en:{tag:"A LIVING UNIVERSE",title:"Every voice becomes a star.",sub:"Leave a thought in the universe. Discover what others have left behind.",explore:"Explore universe",create:"Create a star",search:"Search the universe",stars:"Stars",replies:"Replies",planets:"Planets",galaxies:"Galaxies",latest:"Latest signals",empty:"The universe is quiet. Be the first to leave a star.",nickname:"Your name",starTitle:"Star title (optional)",message:"Write what you want the universe to remember…",launch:"Launch star",cancel:"Cancel",back:"Back to universe",send:"Send reply",replyPlaceholder:"Add a thoughtful reply…",noReplies:"No replies yet. Start the conversation.",createPlanet:"Create a private planet",planetName:"Planet name",planetNote:"Private note",passcode:"Passcode (at least 6 characters)",open:"Open galaxy",report:"Report",archive:"Archive star",edit:"Edit",save:"Save changes",close:"Close",unlock:"Unlock planet",private:"Private planet",passcodeAsk:"Enter planet passcode",owner:"Owner controls",restore:"Restore",access:"My access",export:"Export access tokens",import:"Import access tokens",copied:"Access tokens exported as JSON.",connecting:"Connecting to NEXUS…",config:"Connect your Supabase project",url:"Supabase project URL",key:"Publishable key",connect:"Connect",connected:"Connected",offline:"Could not connect. Check URL, key, and database policies.",loading:"Loading the universe…",searchResults:"Search results",nothing:"No matching signals.",created:"Your star is now part of NEXUS.",planetCreated:"Private planet created. Save your access token.",error:"Something went wrong",reply:"Reply",planet:"Planet",name:"Name",reason:"Reason for report",submit:"Submit report",deleted:"Delete reply",hide:"Hide reply",show:"Show reply",restoreStar:"Restore star",stats:"Universe signals",lang:"العربية"},
 ar:{tag:"كونٌ حيّ",title:"كل صوت يتحوّل إلى نجم.",sub:"اترك فكرة في الكون، واكتشف ما تركه الآخرون.",explore:"استكشف الكون",create:"أنشئ نجمًا",search:"ابحث في الكون",stars:"النجوم",replies:"الردود",planets:"الكواكب",galaxies:"المجرات",latest:"أحدث الإشارات",empty:"الكون هادئ الآن. كن أول من يترك نجمًا.",nickname:"اسمك",starTitle:"عنوان النجم (اختياري)",message:"اكتب ما تريد للكون أن يتذكّره…",launch:"أطلق النجم",cancel:"إلغاء",back:"العودة إلى الكون",send:"إرسال الرد",replyPlaceholder:"أضف ردًا ذا معنى…",noReplies:"لا توجد ردود بعد. ابدأ الحوار.",createPlanet:"إنشاء كوكب خاص",planetName:"اسم الكوكب",planetNote:"ملاحظة خاصة",passcode:"رمز المرور (6 أحرف على الأقل)",open:"افتح المجرة",report:"إبلاغ",archive:"أرشفة النجم",edit:"تعديل",save:"حفظ التغييرات",close:"إغلاق",unlock:"فتح الكوكب",private:"كوكب خاص",passcodeAsk:"أدخل رمز مرور الكوكب",owner:"أدوات المالك",restore:"استعادة",access:"صلاحياتي",export:"تصدير رموز الوصول",import:"استيراد رموز الوصول",copied:"تم تصدير رموز الوصول بصيغة JSON.",connecting:"جارٍ الاتصال بـ NEXUS…",config:"اربط مشروع Supabase",url:"رابط مشروع Supabase",key:"المفتاح العام",connect:"اتصال",connected:"متصل",offline:"تعذّر الاتصال. تحقق من الرابط والمفتاح وسياسات قاعدة البيانات.",loading:"جارٍ تحميل الكون…",searchResults:"نتائج البحث",nothing:"لا توجد إشارات مطابقة.",created:"أصبح نجمك الآن جزءًا من NEXUS.",planetCreated:"أُنشئ الكوكب الخاص. احتفظ برمز الوصول.",error:"حدث خطأ",reply:"رد",planet:"كوكب",name:"الاسم",reason:"سبب الإبلاغ",submit:"إرسال البلاغ",deleted:"حذف الرد",hide:"إخفاء الرد",show:"إظهار الرد",restoreStar:"استعادة النجم",stats:"إشارات الكون",lang:"English"}
};
const t=k=>copy[state.lang][k]||k;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=d=>new Date(d).toLocaleString(state.lang==="ar"?"ar-DZ":undefined,{dateStyle:"medium",timeStyle:"short"});
const config=()=>({url:import.meta.env.VITE_SUPABASE_URL||localStorage.getItem("nx-url")||"",key:import.meta.env.VITE_SUPABASE_ANON_KEY||localStorage.getItem("nx-key")||""});
function setLang(l){state.lang=l;document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";render();}
function shell(content){app.innerHTML=`<header class="top"><a class="brand" href="#" data-action="home"><span class="brandmark">✳</span><span>NEXUS<small>THE LIVING UNIVERSE</small></span></a><nav><button class="navlink" data-action="home">${t("explore")}</button><button class="navlink" data-action="contributions-open">${state.lang==="ar"?"إسهاماتي":"My contributions"}</button><button class="navlink" data-action="access">${t("access")}</button><button class="navlink" data-action="${state.user?"logout":"google-login"}">${state.user?(state.lang==="ar"?"خروج":"Sign out"):(state.lang==="ar"?"دخول Google":"Google sign in")}</button><button class="lang" data-action="lang">${t("lang")}</button></nav></header>${content}<footer><span>NEXUS · ${t("tag")}</span><span>Ideas are stars. Connections are galaxies.</span></footer><nav class="cosmic-dock" aria-label="Cosmic tools"><button data-action="random-tour"><i>✧</i><span>${state.lang==="ar"?"جولة عشوائية":"Random tour"}</span></button><button data-action="saved-open"><i>⌑</i><span>${state.lang==="ar"?"المحفوظات":"Saved"}</span></button><button data-action="guide-open"><i>⌘</i><span>${state.lang==="ar"?"الدليل":"Guide"}</span></button><button data-action="about-open"><i>◉</i><span>${state.lang==="ar"?"حول":"About"}</span></button><button data-action="zoom-in" aria-label="Zoom in">＋</button><button data-action="zoom-out" aria-label="Zoom out">−</button><button data-action="camera-reset" aria-label="Reset camera">↺</button></nav>`;}
function connectScreen(){const c=config();shell(`<main class="connect"><div class="eyebrow">${t("tag")}</div><h1>${t("config")}</h1><p>${t("sub")}</p><form id="connect-form" class="panel form"><label>${t("url")}<input name="url" required placeholder="https://your-project.supabase.co" value="${esc(c.url)}"></label><label>${t("key")}<input name="key" required placeholder="sb_publishable_…" value="${esc(c.key)}"></label><button class="primary">${t("connect")}</button><small>Use only the publishable key. Never place a secret/service_role key in the browser.</small></form></main>`);}
async function init(){const c=config();if(!c.url||!c.key){connectScreen();return;}try{state.sb=createClient(c.url.replace(/\/rest\/v1\/?$/,"").replace(/\/$/,""),c.key);state.nx=makeNexus(state.sb);const session=await state.sb.auth.getSession();state.user=session.data?.session?.user||null;state.authSub=state.sb.auth.onAuthStateChange((_event,session)=>{state.user=session?.user||null;render();});await refresh();state.unsub=state.nx.subscribe(()=>refresh());render();}catch(e){connectScreen();toast(t("offline"));}}
async function refresh(){if(!state.nx)return;try{const [stats,stars,metadata,galaxies]=await Promise.all([
 state.nx.stats(),
 state.sb.from("stars").select("id,nickname,title,content,seed,created_at,updated_at").eq("status","active").order("created_at",{ascending:false}).limit(120),
 state.sb.from("star_metadata").select("star_id,galaxy_id,spectral_type,glow_count,galaxies(name_ar,name_en,symbol,tint_color)"),
 state.nx.galaxies()
]);
if(stars.error)throw stars.error;if(metadata.error)throw metadata.error;if(galaxies.error)throw galaxies.error;
state.stats=stats||{};state.galaxies=galaxies.data||[];
const metaById=new Map((metadata.data||[]).map(x=>[x.star_id,x]));
state.stars=(stars.data||[]).map(s=>({...s,metadata:metaById.get(s.id)||null}));if(state.selected)await loadGalaxy(state.selected.id,false);if(state.scene==="universe")render();}catch(e){console.error(e);toast(e.message||t("offline"));}}
async function loadGalaxy(id,draw=true){const g=await state.nx.galaxy(id);if(!g.star)throw new Error("This star is no longer public.");state.selected={...g.star,metadata:g.metadata,discussion:g.discussion};state.replies=g.replies;state.planets=g.planets;history.replaceState(null,"",`${location.pathname}?star=${encodeURIComponent(id)}`);if(draw)renderGalaxy();}
function render(){if(!state.nx){connectScreen();return;}shell(`<main class="hero"><div class="hero-copy"><div class="eyebrow"><span class="pulse"></span>${t("tag")}</div><h1>${t("title")}</h1><p>${t("sub")}</p><div class="hero-actions"><button class="primary" data-action="create">${t("create")}</button><button class="secondary" data-action="focus">${t("explore")}</button></div><div class="stats">${stat("stars",state.stats?.stars)}${stat("replies",state.stats?.replies)}${stat("planets",state.stats?.planets)}${stat("galaxies",state.stats?.galaxies)}</div></div><div class="universe-stage"><canvas id="universe"></canvas><div class="stage-caption">A universe shaped by human voices</div></div></main><section class="content" id="signals"><div class="section-head"><div><div class="eyebrow">${t("latest")}</div><h2>${t("stats")}</h2></div><div class="searchbox"><input id="search" placeholder="${t("search")}" value="${esc(state.query)}"><button data-action="search">⌕</button></div></div><div id="signal-grid" class="signal-grid">${state.stars.length?state.stars.map(starCard).join(""):`<div class="empty">${t("empty")}</div>`}</div></section>`);mountInteractiveUniverse();}
function stat(k,v){return `<div><strong>${Number(v||0).toLocaleString()}</strong><span>${t(k)}</span></div>`;}
function starCard(s,i){const color=s.metadata?.galaxies?.tint_color||"#dce5ff";const galaxy=state.lang==="ar"?(s.metadata?.galaxies?.name_ar||"مجرة الأصل"):(s.metadata?.galaxies?.name_en||"Nexus Origin");return `<button class="star-card" data-star="${esc(s.id)}" style="--delay:${i%12*-.3}s;--star-color:${esc(color)}"><span class="star-dot"></span><span class="card-title">${esc(s.title||"Untitled signal")}</span><span class="card-body">${esc(s.content.slice(0,150))}</span><span class="card-meta">${esc(s.nickname)} · ${fmt(s.created_at)} · ${esc(galaxy)} · ✧ ${Number(s.metadata?.glow_count||0)}</span></button>`;}
function drawUniverse(){
 const c=$("#universe");if(!c)return;
 if(state.universeRAF)cancelAnimationFrame(state.universeRAF);
 const ctx=c.getContext("2d");if(!ctx)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 let seed=260927;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const field=Array.from({length:680},()=>({x:rand()*w,y:rand()*h,r:.25+rand()*.9,a:.16+rand()*.55,p:rand()*6.28}));
 const galaxy=Array.from({length:1550},()=>{const arm=Math.floor(rand()*4),radius=Math.pow(rand(),.68),angle=arm*Math.PI/2+radius*5.7+(rand()-.5)*.7;return{r:radius,angle,size:.35+rand()*1.25,hue:rand(),z:rand()};});
 const systems=[{x:w*.17,y:h*.25,s:.48},{x:w*.82,y:h*.72,s:.62},{x:w*.77,y:h*.2,s:.38}];
 const pointer={x:0,y:0};const move=e=>{const r=c.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width-.5;pointer.y=(e.clientY-r.top)/r.height-.5;};
 c.addEventListener("pointermove",move,{passive:true});
 const leave=()=>{pointer.x=0;pointer.y=0;};c.addEventListener("pointerleave",leave,{passive:true});
 const start=performance.now();let shootAt=start+2500+rand()*3000,shoot=null;
 const frame=now=>{
  if(!c.isConnected){c.removeEventListener("pointermove",move);c.removeEventListener("pointerleave",leave);return;}
  const t=reduced?0:(now-start)/1000,ox=pointer.x*12,oy=pointer.y*9,cx=w*.5+ox,cy=h*.49+oy,scale=Math.min(w,h)*.43;
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.7);bg.addColorStop(0,"rgba(111,91,220,.18)");bg.addColorStop(.38,"rgba(70,92,180,.1)");bg.addColorStop(1,"rgba(5,9,24,0)");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(const p of field){const tw=.55+.45*Math.sin(t*(.5+p.r)+p.p);ctx.beginPath();ctx.arc(p.x+ox*.12,p.y+oy*.12,p.r,0,Math.PI*2);ctx.fillStyle="rgba(211,224,255,"+(p.a*tw)+")";ctx.fill();}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.018);
  // Soft galactic disk and luminous central bulge.
  const disk=ctx.createRadialGradient(0,0,2,0,0,scale*1.12);disk.addColorStop(0,"rgba(255,241,210,.48)");disk.addColorStop(.08,"rgba(255,207,157,.3)");disk.addColorStop(.28,"rgba(157,139,255,.17)");disk.addColorStop(.62,"rgba(95,128,229,.07)");disk.addColorStop(1,"rgba(70,100,220,0)");ctx.fillStyle=disk;ctx.beginPath();ctx.ellipse(0,0,scale*1.14,scale*.49,0,0,Math.PI*2);ctx.fill();
  for(let arm=0;arm<4;arm++){
   ctx.beginPath();
   for(let j=0;j<=100;j++){const r=j/100,ang=arm*Math.PI/2+r*5.7+t*.035,x=Math.cos(ang)*r*scale,y=Math.sin(ang)*r*scale*.43;if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
   ctx.strokeStyle="rgba(155,173,255,.12)";ctx.lineWidth=scale*.075;ctx.lineCap="round";ctx.stroke();
  }
  for(const p of galaxy){const ang=p.angle+t*.035,x=Math.cos(ang)*p.r*scale,y=Math.sin(ang)*p.r*scale*.43;const alpha=(.22+p.z*.65)*(1-p.r*.35);ctx.beginPath();ctx.arc(x,y,p.size*(.8+.2*Math.sin(t*1.4+p.angle)),0,Math.PI*2);ctx.fillStyle=p.hue>.82?"rgba(255,218,190,"+alpha+")":"rgba(202,213,255,"+alpha+")";ctx.fill();}
  const core=ctx.createRadialGradient(0,0,0,0,0,scale*.19);core.addColorStop(0,"rgba(255,255,238,.98)");core.addColorStop(.12,"rgba(255,220,174,.78)");core.addColorStop(.42,"rgba(255,177,145,.18)");core.addColorStop(1,"rgba(255,177,145,0)");ctx.fillStyle=core;ctx.beginPath();ctx.arc(0,0,scale*.19,0,Math.PI*2);ctx.fill();
  ctx.restore();
  // Distant solar systems: tiny suns with orbiting planets, distinct from the galaxy disk.
  systems.forEach((s,i)=>{const x=s.x+ox*.35,y=s.y+oy*.35,r=15*s.s;for(let k=0;k<3;k++){const rr=r*(1.1+k*.72);ctx.beginPath();ctx.ellipse(x,y,rr*1.45,rr*.58,-.28,0,Math.PI*2);ctx.strokeStyle="rgba(178,194,255,.17)";ctx.lineWidth=.7;ctx.stroke();const q=t*(.34/(k+1))+(i+k)*1.8,px=x+Math.cos(q)*rr*1.45,py=y+Math.sin(q)*rr*.58;ctx.beginPath();ctx.arc(px,py,1.1+k*.38,0,Math.PI*2);ctx.fillStyle=["#9edcf4","#d8c7ff","#e8d4b1"][k];ctx.fill();}const g=ctx.createRadialGradient(x,y,0,x,y,r*2.8);g.addColorStop(0,"rgba(255,239,197,.95)");g.addColorStop(.22,"rgba(255,192,133,.35)");g.addColorStop(1,"rgba(255,192,133,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff1d5";ctx.beginPath();ctx.arc(x,y,2.2*s.s,0,Math.PI*2);ctx.fill();});
  if(!reduced&&now>shootAt&&!shoot){shoot={x:rand()*w*.65,y:rand()*h*.45,v:7+rand()*4,life:0};shootAt=now+3500+rand()*5000;}
  if(shoot){shoot.x+=shoot.v;shoot.y+=shoot.v*.42;shoot.life++;const alpha=Math.max(0,1-shoot.life/35),g=ctx.createLinearGradient(shoot.x-70,shoot.y-30,shoot.x,shoot.y);g.addColorStop(0,"rgba(190,210,255,0)");g.addColorStop(1,"rgba(230,240,255,"+alpha+")");ctx.strokeStyle=g;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(shoot.x-70,shoot.y-30);ctx.lineTo(shoot.x,shoot.y);ctx.stroke();if(shoot.life>35)shoot=null;}
  if(!reduced)state.universeRAF=requestAnimationFrame(frame);
 };
 frame(performance.now());
}
function drawSolarSystem(){
 const c=$("#solar-system");if(!c)return;
 if(state.systemRAF)cancelAnimationFrame(state.systemRAF);
 const ctx=c.getContext("2d");if(!ctx)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 const planets=[{r:3.2,c:"#9d9ba5",speed:1.3},{r:5,c:"#d7ad83",speed:.82},{r:5.5,c:"#75a9db",speed:.62},{r:4.2,c:"#d77b62",speed:.48},{r:10,c:"#d6b58e",speed:.25},{r:8.5,c:"#d8c49d",speed:.19},{r:7,c:"#91c9ce",speed:.14},{r:6.5,c:"#7796d0",speed:.11}];
 const start=performance.now(),cx=w*.5,cy=h*.52,max=Math.min(w*.43,h*.42);
 const frame=now=>{if(!c.isConnected)return;const time=reduced?0:(now-start)/1000;ctx.clearRect(0,0,w,h);
 const neb=ctx.createRadialGradient(cx,cy,0,cx,cy,max*1.7);neb.addColorStop(0,"rgba(80,91,177,.18)");neb.addColorStop(1,"rgba(8,13,29,0)");ctx.fillStyle=neb;ctx.fillRect(0,0,w,h);
 for(let i=0;i<115;i++){const x=(i*97.13)%w,y=(i*53.71)%h;ctx.fillStyle="rgba(214,225,255,"+(.2+(i%5)*.1)+")";ctx.fillRect(x,y,1,1);}
 planets.forEach((p,i)=>{const radius=max*(.12+i*.105),angle=time*p.speed+(i*1.13);ctx.beginPath();ctx.ellipse(cx,cy,radius,radius*.38,-.12,0,Math.PI*2);ctx.strokeStyle="rgba(185,199,255,.22)";ctx.lineWidth=1;ctx.stroke();const x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius*.38;
 if(i===5){ctx.beginPath();ctx.ellipse(x,y,p.r*1.8,p.r*.65,.25,0,Math.PI*2);ctx.strokeStyle="rgba(225,209,174,.65)";ctx.lineWidth=2;ctx.stroke();}
 const shade=ctx.createRadialGradient(x-p.r*.35,y-p.r*.4,0,x,y,p.r*1.4);shade.addColorStop(0,"#fff");shade.addColorStop(.25,p.c);shade.addColorStop(1,"#11182c");ctx.fillStyle=shade;ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();});
 const sun=ctx.createRadialGradient(cx,cy,1,cx,cy,31);sun.addColorStop(0,"#fff8d9");sun.addColorStop(.18,"#ffe0a1");sun.addColorStop(.45,"rgba(255,175,91,.45)");sun.addColorStop(1,"rgba(255,154,81,0)");ctx.fillStyle=sun;ctx.beginPath();ctx.arc(cx,cy,31,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff5d5";ctx.beginPath();ctx.arc(cx,cy,7,0,Math.PI*2);ctx.fill();
 if(!reduced)state.systemRAF=requestAnimationFrame(frame);
 };frame(performance.now());
}
function renderGalaxy(){state.universe3D?.dispose();state.universe3D=null;const s=state.selected;shell(`<main class="detail"><button class="back" data-action="home">← ${t("back")}</button><div class="galaxy-head"><div class="planet-orb"></div><div><div class="eyebrow">GALAXY · ${esc(s.metadata?.galaxies?.name_en||s.metadata?.galaxies?.name_ar||"NEXUS ORIGIN")} · ${esc(s.id)}</div><h1>${esc(s.title||"Untitled signal")}</h1><p>${esc(s.content)}</p><small>${esc(s.nickname)} · ${fmt(s.created_at)}</small></div></div><section class="solar-system-panel"><div class="system-heading"><div class="eyebrow">SOLAR SYSTEM · ORBITAL VIEW</div><span>8 PLANETS · LIVE MODEL</span></div><canvas id="solar-system" aria-label="Animated model of a solar system with a central sun and eight orbiting planets"></canvas><p class="system-note">A living orbital model. Your private planets and conversations are listed below.</p></section><div class="detail-actions"><button class="secondary" data-action="reply-open">${t("reply")}</button><button class="secondary" data-action="planet-open">${t("createPlanet")}</button><button class="quiet" data-action="report-star">${t("report")}</button><button class="quiet" data-action="glow-toggle">${state.lang==="ar"?"أضف وهجًا":"Add a glow"} · ${Number(s.metadata?.glow_count||0)}</button><button class="quiet" data-action="bookmark-toggle">${isBookmarked(s.id)?(state.lang==="ar"?"إزالة الحفظ":"Saved ✓"):(state.lang==="ar"?"حفظ النجم":"Save star")}</button><button class="quiet" data-action="share-star">${state.lang==="ar"?"مشاركة الرابط":"Share link"}</button><button class="quiet" data-action="export-card">${state.lang==="ar"?"تصدير بطاقة":"Export card"}</button>${state.nx.tok.get("star",s.id)?`<button class="quiet" data-action="edit-star">${t("edit")}</button><button class="quiet danger" data-action="archive">${t("archive")}</button>`:""}</div><section class="detail-section"><h2>${t("replies")} <span>${state.replies.length}</span></h2><div class="reply-list">${state.replies.map(r=>`<article class="reply"><div><b>${esc(r.nickname)}</b><small>${fmt(r.created_at)}</small></div><p>${esc(r.content)}</p><div class="reply-tools">${state.nx.tok.get("reply",r.id)||state.nx.tok.get("star",s.id)?`<button data-reply="${esc(r.id)}" data-status="deleted">${t("deleted")}</button><button data-reply="${esc(r.id)}" data-status="${r.status==="hidden"?"active":"hidden"}">${r.status==="hidden"?t("show"):t("hide")}</button>`:""}<button data-action="report-reply" data-id="${esc(r.id)}">${t("report")}</button></div></article>`).join("")||`<div class="empty">${t("noReplies")}</div>`}</div></section><section class="detail-section"><h2>${t("planets")} <span>${state.planets.length}</span></h2><div class="planet-list">${state.planets.map(p=>`<button class="planet-card" data-planet="${esc(p.id)}"><span class="mini-orb"></span><b>${esc(p.name)}</b><small>${esc(p.nickname)}</small><span>↗</span></button>`).join("")||`<div class="empty">No planets discovered yet.</div>`}</div></section></main>`);drawSolarSystem();}
function modal(title,body){const old=$("#modal");if(old)old.remove();app.insertAdjacentHTML("beforeend",`<div class="modal-backdrop" id="modal"><section class="modal"><button class="modal-x" data-action="modal-close">×</button><div class="eyebrow">NEXUS</div><h2>${title}</h2>${body}</section></div>`);}
function field(label,name,placeholder,required=true,kind="text"){return `<label>${label}<input name="${name}" type="${kind}" placeholder="${placeholder}" ${required?"required":""}></label>`;}
function createStarModal(){modal(t("create"),`<form id="star-form" class="form">${field(t("nickname"),"nickname","MZ NEXUS")}${field(t("starTitle"),"title","A thought beyond time",false)}<label>${t("message")}<textarea name="content" required maxlength="10000"></textarea></label><button class="primary">${t("launch")}</button></form>`);}
function replyModal(){modal(t("reply"),`<form id="reply-form" class="form">${field(t("nickname"),"nickname","Anonymous")}<label>${t("replyPlaceholder")}<textarea name="content" maxlength="4000" required></textarea></label><button class="primary">${t("send")}</button></form>`);}
function planetModal(){modal(t("createPlanet"),`<form id="planet-form" class="form">${field(t("nickname"),"nickname","Anonymous")}${field(t("planetName"),"name","A hidden world")}<label>${t("planetNote")}<textarea name="note" maxlength="10000" required></textarea></label>${field(t("passcode"),"passcode","At least 6 characters",true,"password")}<button class="primary">${t("createPlanet")}</button></form>`);}
function toast(msg){let el=document.createElement("div");el.className="toast";el.textContent=msg;document.body.append(el);setTimeout(()=>el.remove(),4200);}
function getForm(form){return Object.fromEntries(new FormData(typeof form==="string"?$(form):form).entries());}
async function showPlanet(id){const p=state.planets.find(x=>x.id===id);if(!p)return;const owner=state.nx.tok.get("planet-owner",id);if(owner){const d=await state.nx.getPlanet(id);planetView(id,d);return;}modal(t("private"),`<form id="unlock-form" class="form">${field(t("passcodeAsk"),"passcode","••••••",true,"password")}<button class="primary">${t("unlock")}</button></form>`);$("#unlock-form").dataset.id=id;}
function planetView(id,d){modal(esc(d.name),`<div class="private-note">${esc(d.note)}</div><div class="eyebrow">${d.role==="owner"?t("owner"):"MEMBER ACCESS"}</div><div class="reply-list">${(d.replies||[]).map(r=>`<article class="reply"><b>${esc(r.nickname)}</b><p>${esc(r.content)}</p></article>`).join("")}</div><form id="planet-reply-form" class="form"><input type="hidden" name="id" value="${esc(id)}">${field(t("nickname"),"nickname","Anonymous")}<textarea name="content" placeholder="${t("replyPlaceholder")}" required></textarea><button class="primary">${t("send")}</button></form>`);}
async function accessModal(){const tokens=JSON.parse(localStorage.getItem("nexus:tokens:v1")||"{}");const count=Object.keys(tokens).length;modal(t("access"),`<p>${count} saved access credentials in this browser.</p><button class="secondary" data-action="export">${t("export")}</button><label class="file-label">${t("import")}<input type="file" id="import-tokens" accept="application/json"></label><p class="hint">Tokens are stored only in this browser. Lost tokens cannot be recovered.</p>`);}
app.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;try{if(b.dataset.action==="home"){state.scene="universe";state.selected=null;history.replaceState(null,"",location.pathname);render();}if(b.dataset.action==="create")createStarModal();if(b.dataset.action==="focus")$("#signals")?.scrollIntoView({behavior:"smooth"});if(b.dataset.action==="lang")setLang(state.lang==="ar"?"en":"ar");if(b.dataset.action==="access")accessModal();if(b.dataset.action==="modal-close")$("#modal")?.remove();if(b.dataset.action==="reply-open")replyModal();if(b.dataset.action==="planet-open")planetModal();if(b.dataset.action==="search")doSearch();if(b.dataset.action==="archive"){if(confirm("Archive this star and its galaxy?")){await state.nx.archiveStar(state.selected.id);state.selected=null;await refresh();toast("Galaxy archived.");}}if(b.dataset.action==="edit-star"){const s=state.selected;modal(t("edit"),`<form id="edit-form" class="form"><input name="title" value="${esc(s.title||"")}" placeholder="${t("starTitle")}"><textarea name="content" required>${esc(s.content)}</textarea><button class="primary">${t("save")}</button></form>`);}if(b.dataset.action==="report-star")reportModal("star",state.selected.id);if(b.dataset.action==="report-reply")reportModal("reply",b.dataset.id);if(b.dataset.action==="export"){const blob=new Blob([JSON.stringify(JSON.parse(localStorage.getItem("nexus:tokens:v1")||"{}"),null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="nexus-access-tokens.json";a.click();URL.revokeObjectURL(a.href);toast(t("copied"));}if(b.dataset.action==="revoke"){await state.nx.revokePlanetAccess(b.dataset.id,state.nx.tok.get("planet-owner",b.dataset.id));toast("Sessions revoked.");}if(b.dataset.star){await loadGalaxy(b.dataset.star);state.scene="galaxy";}if(b.dataset.planet)await showPlanet(b.dataset.planet);if(b.dataset.reply){await state.nx.setReplyStatus(b.dataset.reply,state.selected.id,b.dataset.status);await loadGalaxy(state.selected.id);renderGalaxy();} }catch(err){console.error(err);toast(err.message||t("error"));}});
app.addEventListener("submit",async e=>{e.preventDefault();try{const id=e.target.getAttribute("id");const d=getForm(e.target);if(id==="connect-form"){localStorage.setItem("nx-url",d.url.trim().replace(/\/rest\/v1\/?$/,""));localStorage.setItem("nx-key",d.key.trim());state.nx=null;await init();return;}if(id==="star-form"){const r=await state.nx.createStar(d.nickname,d.title,d.content);$("#modal").remove();toast(t("created")+" Save your owner token in My Access.");await refresh();await loadGalaxy(r.id);state.scene="galaxy";renderGalaxy();}if(id==="reply-form"){await state.nx.createReply(state.selected.id,d.nickname,d.content);$("#modal").remove();await loadGalaxy(state.selected.id);renderGalaxy();}if(id==="planet-form"){const r=await state.nx.createPlanet(state.selected.id,d.nickname,d.name,d.note,d.passcode);$("#modal").remove();toast(t("planetCreated")+" ID: "+r.id);await loadGalaxy(state.selected.id);renderGalaxy();}if(id==="edit-form"){await state.nx.editStar(state.selected.id,d.title,d.content,state.selected.updated_at);$("#modal").remove();await refresh();await loadGalaxy(state.selected.id);renderGalaxy();}if(id==="unlock-form"){const r=await state.nx.unlockPlanet(e.target.dataset.id,d.passcode);if(!r.ok)throw new Error("Invalid passcode");const p=state.planets.find(x=>x.id===e.target.dataset.id);const data=await state.nx.getPlanet(e.target.dataset.id);$("#modal").remove();planetView(e.target.dataset.id,data);}if(id==="planet-reply-form"){await state.nx.addPlanetReply(d.id,d.nickname,d.content);const data=await state.nx.getPlanet(d.id);planetView(d.id,data);}if(id==="report-form"){await state.nx.report(d.nickname,d.type,d.target,d.reason);$("#modal").remove();toast("Report submitted.");}}catch(err){console.error(err);toast(err.message||t("error"));}});
function reportModal(type,id){modal(t("report"),`<form id="report-form" class="form"><input type="hidden" name="type" value="${type}"><input type="hidden" name="target" value="${esc(id)}">${field(t("nickname"),"nickname","Anonymous",false)}<label>${t("reason")}<textarea name="reason" required maxlength="500"></textarea></label><button class="primary">${t("submit")}</button></form>`);}
async function doSearch(){const q=$("#search")?.value.trim();if(!q)return;state.query=q;try{const r=await state.nx.search(q);const items=(r.stars||[]).map(s=>`<button class="star-card" data-star="${esc(s.id)}"><span class="star-dot"></span><span class="card-title">${esc(s.title||"Untitled signal")}</span><span class="card-body">${esc(s.snippet)}</span><span class="card-meta">${esc(s.nickname)}</span></button>`);$("#signal-grid").innerHTML=items.join("")||`<div class="empty">${t("nothing")}</div>`;}catch(e){toast(e.message);}}
app.addEventListener("change",async e=>{if(e.target.id==="import-tokens"){try{const obj=JSON.parse(await e.target.files[0].text());if(!obj||typeof obj!=="object"||Array.isArray(obj))throw new Error("Invalid token file");const current=JSON.parse(localStorage.getItem("nexus:tokens:v1")||"{}");localStorage.setItem("nexus:tokens:v1",JSON.stringify({...current,...obj}));toast("Access tokens imported.");$("#modal").remove();}catch(err){toast(err.message);}}});
window.addEventListener("resize",()=>{drawUniverse();drawSolarSystem();});

const BOOKMARKS_KEY="nexus:bookmarks:v1";
function readBookmarks(){try{return JSON.parse(localStorage.getItem(BOOKMARKS_KEY)||"[]").filter(x=>typeof x==="string");}catch{return [];}}
function isBookmarked(id){return readBookmarks().includes(id);}
function toggleBookmark(id){const current=readBookmarks();const next=current.includes(id)?current.filter(x=>x!==id):[...current,id];localStorage.setItem(BOOKMARKS_KEY,JSON.stringify(next));return next.includes(id);}
async function mountInteractiveUniverse(){
 const canvas=$("#universe");if(!canvas)return;
 state.universe3D?.dispose();state.universe3D=null;
 try{
  const {mountUniverse}=await import("./universe-3d.js");
  if(!canvas.isConnected)return;
  state.universe3D=mountUniverse(canvas,state.stars,id=>openStar(id));
 }catch(error){console.error("3D universe unavailable; using 2D fallback",error);if(canvas.isConnected)drawUniverse();}
}
async function openStar(id){await loadGalaxy(id);state.scene="galaxy";renderGalaxy();}
async function openDeepLink(){
 const id=new URLSearchParams(location.search).get("star");if(!id||!state.nx)return;
 try{await openStar(id);}catch(error){console.warn("Deep link could not be opened",error);history.replaceState(null,"",location.pathname);}
}
async function randomTour(){
 try{
  if(!state.stars.length)throw new Error(state.lang==="ar"?"لا توجد نجوم عامة متاحة بعد.":"No public stars are available yet.");
  const key="nexus:visited:v1";
  let visited=[];try{visited=JSON.parse(localStorage.getItem(key)||"[]");}catch{}
  let candidates=state.stars.filter(s=>!visited.includes(s.id));
  if(!candidates.length){visited=[];candidates=state.stars;}
  const chosen=candidates[Math.floor(Math.random()*candidates.length)];
  visited.push(chosen.id);localStorage.setItem(key,JSON.stringify(visited.slice(-500)));
  await openStar(chosen.id);
 }catch(error){toast(error.message||t("error"));}
}
function savedModal(){
 const ids=readBookmarks(),items=ids.map(id=>state.stars.find(s=>s.id===id)).filter(Boolean);
 const list=items.map(s=>'<button class="saved-item" data-star="'+esc(s.id)+'"><span class="star-dot"></span><span><b>'+esc(s.title||"Untitled signal")+'</b><small>'+esc(s.nickname)+' · '+fmt(s.created_at)+'</small></span><span>↗</span></button>').join("");
 modal(state.lang==="ar"?"النجوم المحفوظة":"Saved stars",items.length?'<div class="saved-list">'+list+'</div>':'<p class="hint">'+(state.lang==="ar"?"لم تحفظ أي نجم بعد.":"You have not saved any stars yet.")+'</p>');
}
function guideModal(){
 const ar=state.lang==="ar";
 const steps=[
  ["01 · "+(ar?"استكشف":"Explore"),ar?"حرّك المشهد بالسحب، واستخدم عجلة الفأرة للتكبير والتصغير. اختر النجوم المضيئة لفتح تفاصيلها.":"Drag to orbit, scroll to zoom, and select a luminous star to inspect it."],
  ["02 · "+(ar?"اترك نجمًا":"Create a star"),ar?"أنشئ منشورًا جديدًا من زر إنشاء نجم. احتفظ برمز المالك الذي يظهر لك.":"Create a new post from Create a star. Keep the owner token provided after publishing."],
  ["03 · "+(ar?"ابدأ حوارًا":"Start a conversation"),ar?"أضف ردودًا وكواكب خاصة، ويمكنك فتح الكوكب الخاص برمز المرور.":"Reply to stars and create passcode-protected private planets."],
  ["04 · "+(ar?"احفظ وشارك":"Save and share"),ar?"احفظ النجوم في هذا المتصفح، أو شارك رابط النجم مباشرة.":"Bookmark stars in this browser or share a direct star link."]
 ];
 const html=steps.map(s=>'<article><b>'+s[0]+'</b><p>'+s[1]+'</p></article>').join("");
 modal(ar?"دليل استكشاف NEXUS":"NEXUS field guide",'<div class="guide-steps">'+html+'</div>');
}
function aboutModal(){
 const ar=state.lang==="ar";
 const description=ar?"NEXUS فضاء رقمي تتحول فيه الأفكار إلى نجوم، والحوارات إلى عوالم تدور حولها. صُمّم الكون ليكون مساحة للاستكشاف والتأمل والتواصل.":"NEXUS is a digital cosmos where ideas become stars and conversations form worlds around them. It is designed as a space for exploration, reflection, and connection.";
 modal(ar?"عن NEXUS":"About NEXUS",'<p class="about-copy">'+description+'</p><div class="about-meta"><span>THE LIVING UNIVERSE</span><span>WHERE WORDS MEET THE STARS</span></div>');
}
app.addEventListener("click",async event=>{
 const button=event.target.closest("button[data-action]");if(!button)return;
 const action=button.dataset.action;
 if(action==="random-tour"){await randomTour();}
 if(action==="saved-open"){savedModal();}
 if(action==="guide-open"){guideModal();}
 if(action==="about-open"){aboutModal();}
 if(action==="export-card"&&state.selected){exportStarCard(state.selected);}if(action==="share-star"&&state.selected){const url=location.origin+location.pathname+"?star="+encodeURIComponent(state.selected.id);try{await navigator.clipboard.writeText(url);toast(state.lang==="ar"?"نُسخ رابط النجم.":"Star link copied.");}catch{toast(url);}}
 if(action==="glow-toggle"&&state.selected){
  if(!state.user)throw new Error(state.lang==="ar"?"سجّل الدخول لإضافة وهج.":"Sign in to add a glow.");
  const result=await state.nx.toggleGlow(state.selected.id);
  toast((state.lang==="ar"?"عدد الأوهجة: ":"Glow count: ")+result.glow_count);
  await refresh();await loadGalaxy(state.selected.id);renderGalaxy();
 }
 if(action==="bookmark-toggle"&&state.selected){
  const saved=toggleBookmark(state.selected.id);toast(saved?(state.lang==="ar"?"أُضيف النجم إلى المحفوظات.":"Star saved on this device."):(state.lang==="ar"?"أُزيل النجم من المحفوظات.":"Star removed from saved."));
  renderGalaxy();
 }
 if(action==="zoom-in")state.universe3D?.zoomIn();
 if(action==="zoom-out")state.universe3D?.zoomOut();
 if(action==="camera-reset")state.universe3D?.reset();
});
app.addEventListener("input",event=>{
 if(event.target.id!=="search")return;
 const query=event.target.value.trim().toLocaleLowerCase();
 const filtered=query?state.stars.filter(s=>[s.title,s.content,s.nickname].some(v=>String(v||"").toLocaleLowerCase().includes(query))):state.stars;
 const grid=$("#signal-grid");if(grid)grid.innerHTML=filtered.length?filtered.map(starCard).join(""):'<div class="empty">'+t("nothing")+'</div>';
});
app.addEventListener("keydown",event=>{
 if(event.target.id==="search"&&event.key==="Enter"){event.preventDefault();doSearch();}
});


async function renderContributions(){
 state.scene="contributions";
 const starIds=new Set(state.nx.tok.all("star").map(([id])=>id));
 const replyCount=state.nx.tok.all("reply").length;
 const active=state.stars.filter(s=>starIds.has(s.id));
 let archived={stars:[],planets:[]};
 try{archived=await state.nx.archived();}catch(error){console.warn("Could not load archived contributions",error);}
 const activeHtml=active.map(s=>'<button class="saved-item" data-star="'+esc(s.id)+'"><span class="star-dot"></span><span><b>'+esc(s.title||"Untitled signal")+'</b><small>'+esc(s.nickname)+' · '+fmt(s.created_at)+'</small></span><span>↗</span></button>').join("");
 const archivedHtml=(archived.stars||[]).map(s=>'<article class="saved-item"><span class="star-dot"></span><span><b>'+esc(s.title||"Archived star")+'</b><small>'+esc(s.nickname||"")+' · '+fmt(s.archived_at)+'</small></span><button class="quiet" data-action="restore-star" data-id="'+esc(s.id)+'">'+(state.lang==="ar"?"استعادة":"Restore")+'</button></article>').join("");
 const ar=state.lang==="ar";
 shell('<main class="detail contributions-page"><button class="back" data-action="home">← '+t("back")+'</button><div class="eyebrow">NEXUS · '+(ar?"مساحتك":"YOUR SPACE")+'</div><h1>'+(ar?"إسهاماتي":"My contributions")+'</h1><div class="contribution-stats"><div><strong>'+active.length+'</strong><span>'+(ar?"نجوم نشطة":"Active stars")+'</span></div><div><strong>'+replyCount+'</strong><span>'+(ar?"ردود محفوظة محليًا":"Replies tracked here")+'</span></div><div><strong>'+(archived.stars||[]).length+'</strong><span>'+(ar?"نجوم مؤرشفة":"Archived stars")+'</span></div></div><section class="detail-section"><h2>'+(ar?"نجومي":"My stars")+'</h2><div class="saved-list">'+(activeHtml||'<div class="empty">'+(ar?"لا توجد نجوم مرتبطة برموز الملكية في هذا المتصفح.":"No owned stars are linked to access tokens in this browser.")+'</div>')+'</div></section><section class="detail-section"><h2>'+(ar?"الأرشيف":"Archive")+'</h2><div class="saved-list">'+(archivedHtml||'<div class="empty">'+(ar?"لا توجد نجوم مؤرشفة.":"No archived stars.")+'</div>')+'</div></section><p class="hint">'+(ar?"تُحفظ رموز الملكية في هذا المتصفح. تصديرها من «صلاحياتي» ضروري قبل تغيير الجهاز أو المتصفح.":"Ownership tokens are stored in this browser. Export them from My Access before changing devices or browsers.")+'</p></main>');
}

app.addEventListener("click",async event=>{
 const button=event.target.closest("button[data-action]");if(!button)return;
 const action=button.dataset.action;
 if(action==="google-login"){
  try{const {error}=await state.sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});if(error)throw error;}
  catch(error){toast(error.message||"Google sign-in is not configured yet.");}
 }
 if(action==="logout"){const {error}=await state.sb.auth.signOut();if(error)toast(error.message);else{state.user=null;render();}}
 if(action==="contributions-open"){await renderContributions();}
 if(action==="restore-star"){
  try{await state.nx.restoreStar(button.dataset.id);toast(state.lang==="ar"?"تمت استعادة النجم.":"Star restored.");await refresh();await renderContributions();}
  catch(error){toast(error.message||t("error"));}
 }
});


function exportStarCard(star){
 const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=630;
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const bg=ctx.createLinearGradient(0,0,1200,630);bg.addColorStop(0,"#080d1b");bg.addColorStop(.55,"#171d3b");bg.addColorStop(1,"#090b17");
 ctx.fillStyle=bg;ctx.fillRect(0,0,1200,630);
 const rand=seededCard(star.id);
 for(let i=0;i<240;i++){const x=rand()*1200,y=rand()*630,r=.5+rand()*1.6;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="rgba(220,230,255,"+(.16+rand()*.65)+")";ctx.fill();}
 const glow=ctx.createRadialGradient(890,290,4,890,290,245);glow.addColorStop(0,"rgba(255,244,215,.98)");glow.addColorStop(.12,"rgba(191,184,255,.7)");glow.addColorStop(.4,"rgba(132,123,235,.2)");glow.addColorStop(1,"rgba(132,123,235,0)");
 ctx.fillStyle=glow;ctx.fillRect(610,10,590,590);
 ctx.beginPath();ctx.arc(890,290,35,0,Math.PI*2);ctx.fillStyle="#fff5db";ctx.shadowColor="#b5b4ff";ctx.shadowBlur=45;ctx.fill();ctx.shadowBlur=0;
 ctx.strokeStyle="rgba(199,205,255,.35)";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(890,290,120,38,-.25,0,Math.PI*2);ctx.stroke();
 ctx.textAlign=state.lang==="ar"?"right":"left";ctx.direction=state.lang==="ar"?"rtl":"ltr";
 const x=state.lang==="ar"?1090:110;
 ctx.fillStyle="#aeb8ff";ctx.font="600 18px Arial";ctx.fillText("NEXUS  /  THE LIVING UNIVERSE",x,92);
 ctx.fillStyle="#f2f4ff";ctx.font="600 48px Arial";
 const title=String(star.title||"Untitled signal").slice(0,52);ctx.fillText(title,x,205,660);
 ctx.fillStyle="#c0c9e2";ctx.font="24px Arial";
 const author=(state.lang==="ar"?"بواسطة ":"BY ")+String(star.nickname||"Anonymous").slice(0,40);ctx.fillText(author,x,270);
 ctx.fillStyle="#8f9ab8";ctx.font="17px Arial";ctx.fillText("STAR ID  ·  "+star.id,x,320);
 ctx.fillText(fmt(star.created_at),x,355);
 ctx.fillStyle="rgba(208,216,245,.58)";ctx.fillRect(110,515,980,1);
 ctx.fillStyle="#8e9abb";ctx.font="15px Arial";ctx.fillText("WHERE WORDS MEET THE STARS",x,555);
 const link=document.createElement("a");link.download="nexus-star-"+star.id+".png";link.href=canvas.toDataURL("image/png");link.click();
}
function seededCard(value){let seed=0;for(let i=0;i<String(value).length;i++)seed=(Math.imul(seed^String(value).charCodeAt(i),16777619))>>>0;return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
init().then(openDeepLink);
