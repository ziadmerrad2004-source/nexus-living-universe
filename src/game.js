import * as THREE from "three";
import { enhancePlanet } from "./planet-realism.js";
import "./game.css";

const root = document.querySelector("#game-root");
const SAVE_KEY = "nexus:living-universe:prototype:v1";
const initial = {
  name:"Nexus Prime", level:1, population:1200, health:100, shield:100,
  resources:{metals:420,energy:680,crystals:95,gas:240,rare:12,dark:0},
  buildings:{command:1,mine:1,reactor:1,research:0,defense:1,trade:0},
  research:{engineering:0,energy:0,physics:0,defense:0,exploration:0},
  discovered:1, lastTick:Date.now(), log:["Homeworld established in a protected frontier sector."]
};
let save;
try { save = {...initial,...JSON.parse(localStorage.getItem(SAVE_KEY)||"{}")}; save.resources={...initial.resources,...save.resources}; save.buildings={...initial.buildings,...save.buildings}; save.research={...initial.research,...save.research}; }
catch { save=structuredClone(initial); }
const fmt = n => Math.floor(n).toLocaleString();
const cost = {mine:{metals:90,energy:35},reactor:{metals:110,crystals:10},research:{metals:140,crystals:35},defense:{metals:160,energy:75},trade:{metals:180,crystals:25}};
const labels = {metals:"Metals",energy:"Energy",crystals:"Crystals",gas:"Gas",rare:"Rare elements",dark:"Dark matter"};
let view="planet", selectedSystem=0, panel="overview", renderer, scene, camera, world, planet, clouds, stars, raf, drag=false, lastX=0,lastY=0, pointerMoved=false, zoom=7.2;
const log = message => { save.log.unshift(message); save.log=save.log.slice(0,8); persist(); };
function persist(){save.lastTick=Date.now();localStorage.setItem(SAVE_KEY,JSON.stringify(save));}
function accrue(){
 const now=Date.now(), elapsed=Math.min((now-(save.lastTick||now))/1000,86400), factor=elapsed/60;
 save.resources.metals+=factor*(1.1+save.buildings.mine*.75);
 save.resources.energy+=factor*(2+save.buildings.reactor*1.5);
 save.resources.crystals+=factor*(.12+save.buildings.research*.22);
 save.resources.gas+=factor*.35;
 save.lastTick=now; persist(); updateHud();
}
function safeText(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function shell(){
 root.innerHTML=`
 <header class="game-top">
   <a class="game-brand" href="/"><span class="brand-symbol">✳</span><span>NEXUS <small>THE LIVING UNIVERSE</small></span></a>
   <div class="top-center"><span class="live-dot"></span> UNIVERSE ONLINE <span class="top-separator">/</span> SECTOR 07 · SOL SYSTEM</div>
   <div class="top-right"><button class="icon-btn" data-action="notifications" aria-label="Notifications">◌</button><div class="commander"><span class="avatar">MZ</span><span><b>COMMANDER</b><small>LEVEL 01</small></span></div><a class="exit-link" href="/">EXIT ↗</a></div>
 </header>
 <main class="game-layout">
  <aside class="left-rail">
   <div class="rail-label">COMMAND</div>
   <button class="rail-item active" data-view="planet"><span>◉</span><b>Planet</b></button>
   <button class="rail-item" data-view="galaxy"><span>✧</span><b>Galaxy</b></button>
   <button class="rail-item" data-panel="territory"><span>⌖</span><b>Territory</b></button>
   <div class="rail-divider"></div>
   <div class="rail-label">MANAGEMENT</div>
   <button class="rail-item" data-panel="build"><span>▦</span><b>Build</b></button>
   <button class="rail-item" data-panel="research"><span>⌘</span><b>Research</b></button>
   <button class="rail-item" data-panel="economy"><span>◈</span><b>Economy</b></button>
   <button class="rail-item" data-panel="military"><span>⛨</span><b>Defense</b></button>
   <div class="rail-bottom"><div class="safe-badge"><span>◆</span> SAFE ZONE</div><small>HOMEWORLD PROTECTED</small></div>
  </aside>
  <section class="game-main">
   <div class="world-head"><div><div class="eyebrow"><span class="live-dot"></span> PLANETARY COMMAND / HOMEWORLD</div><h1 id="planet-title">NEXUS PRIME <span class="planet-status">● STABLE</span></h1><p id="world-subtitle">A young world. An unwritten history.</p></div><div class="world-actions"><button class="outline-btn" data-action="planet-info">PLANET DATA ↗</button><button class="primary-btn" data-view="galaxy">OPEN GALAXY <span>↗</span></button></div></div>
   <div class="scene-wrap"><div id="three-scene" aria-label="Interactive three dimensional planet rendering"></div><div class="scene-vignette"></div>
    <div class="scene-tag"><span class="live-dot"></span><span id="scene-mode">PLANETARY ORBIT</span><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>
    <div class="planet-label"><span class="label-line"></span><div><b id="planet-label-name">NEXUS PRIME</b><small>CLASS M · TERRAN</small></div></div>
    <div class="scene-controls"><button data-action="zoom-in" aria-label="Zoom in">＋</button><button data-action="zoom-out" aria-label="Zoom out">−</button><button data-action="reset-camera" aria-label="Reset camera">⌖</button></div>
    <div class="orbit-readout"><span>ROTATION</span><b>23H 56M</b><span>ORBITAL PERIOD</span><b>365.2 DAYS</b></div>
   </div>
   <div class="resource-strip" id="resource-strip"></div>
   <div class="lower-grid">
    <section class="data-panel" id="main-panel"></section>
    <aside class="data-panel activity-panel"><div class="panel-heading"><div><span class="eyebrow">UNIVERSE FEED</span><h2>Recent activity</h2></div><span class="feed-live">LIVE</span></div><div id="activity-list"></div></aside>
   </div>
  </section>
  <aside class="right-rail">
   <div class="right-card commander-card"><span class="eyebrow">PLANETARY STATUS</span><div class="status-row"><span>Development</span><b id="level-value">LEVEL 01</b></div><div class="meter"><i id="level-meter" style="width:18%"></i></div><div class="status-row"><span>Planet integrity</span><b id="health-value">100%</b></div><div class="meter"><i id="health-meter" style="width:100%"></i></div><div class="status-row"><span>Shield integrity</span><b id="shield-value">100%</b></div><div class="meter shield-meter"><i id="shield-meter" style="width:100%"></i></div></div>
   <div class="right-card"><div class="panel-heading"><div><span class="eyebrow">COLONY</span><h2>Population</h2></div><span class="population-icon">♙</span></div><div class="big-number" id="population-value">1,200</div><div class="muted">Settlers · Growing steadily</div><div class="mini-stats"><div><small>HOUSING</small><b>2,400</b></div><div><small>HAPPINESS</small><b>86%</b></div></div></div>
   <div class="right-card"><div class="panel-heading"><div><span class="eyebrow">SYSTEM STATUS</span><h2>Orbital network</h2></div><span class="network-icon">⌁</span></div><div class="system-line"><span class="status-dot"></span> Orbital grid operational</div><div class="system-line"><span class="status-dot"></span> Planetary shield online</div><div class="system-line"><span class="status-dot"></span> No hostile contacts</div></div>
   <div class="right-card mission-card"><span class="eyebrow">FIRST DIRECTIVE</span><h3>Build your foundation.</h3><p>Upgrade your mining facility and begin shaping your homeworld.</p><button class="primary-btn full" data-panel="build">VIEW CONSTRUCTION ↗</button></div>
  </aside>
 </main>
 <div id="modal-root"></div>
 <div class="game-toast" id="toast"></div>`;
 renderPanel();updateHud();renderActivity();initThree();bind();
}
function makeTexture(kind){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d");
 const base=x.createLinearGradient(0,0,0,512);
 if(kind==="planet"){base.addColorStop(0,"#174e67");base.addColorStop(.48,"#277e87");base.addColorStop(1,"#102b48");}
 else {base.addColorStop(0,"#d4a77a");base.addColorStop(1,"#503a48");}
 x.fillStyle=base;x.fillRect(0,0,1024,512);
 let seed=kind==="planet"?71821:318;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<95;i++){
  const cx=rand()*1024,cy=rand()*512,rx=18+rand()*100,ry=10+rand()*48;
  x.beginPath();for(let j=0;j<22;j++){const a=j/22*Math.PI*2,r=.72+rand()*.55,px=cx+Math.cos(a)*rx*r,py=cy+Math.sin(a)*ry*r;if(j===0)x.moveTo(px,py);else x.lineTo(px,py);}x.closePath();
  x.fillStyle=kind==="planet"?["#4c806b","#a0a36e","#315d50","#7e9674"][Math.floor(rand()*4)]:"rgba(230,198,153,.55)";x.fill();
 }
 for(let i=0;i<1200;i++){x.fillStyle=kind==="planet"?"rgba(210,230,190,.06)":"rgba(255,230,190,.07)";x.fillRect(rand()*1024,rand()*512,1+rand()*3,1+rand()*2);}
 return new THREE.CanvasTexture(c);
}
function cloudTexture(){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d");x.clearRect(0,0,1024,512);
 let seed=9901;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<240;i++){const xx=rand()*1024,yy=rand()*512,r=4+rand()*28;x.fillStyle="rgba(245,250,255,"+(.025+rand()*.11)+")";x.beginPath();x.ellipse(xx,yy,r*1.8,r,rand()*3,0,Math.PI*2);x.fill();}
 return new THREE.CanvasTexture(c);
}
function initThree(){
 const host=document.querySelector("#three-scene");if(!host)return;
 try{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(host.clientWidth,host.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,host.clientWidth/host.clientHeight,.1,500);camera.position.set(0,.15,zoom);
  world=new THREE.Group();scene.add(world);
  const ambient=new THREE.HemisphereLight(0x9dbbff,0x07101e,1.2);scene.add(ambient);
  const sun=new THREE.DirectionalLight(0xffe3c0,3.2);sun.position.set(-5,3,6);scene.add(sun);
  const geo=new THREE.SphereGeometry(2,96,96);
  const mat=new THREE.MeshStandardMaterial({map:makeTexture("planet"),roughness:.88,metalness:.02});
  planet=new THREE.Mesh(geo,mat);world.add(planet);
  clouds=new THREE.Mesh(new THREE.SphereGeometry(2.025,96,96),new THREE.MeshStandardMaterial({map:cloudTexture(),transparent:true,opacity:.42,depthWrite:false}));world.add(clouds);
  enhancePlanet(planet,clouds);
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(2.09,72,72),new THREE.ShaderMaterial({vertexShader:`varying vec3 vNormal;varying vec3 vView;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying vec3 vNormal;varying vec3 vView;void main(){float f=pow(1.-max(dot(normalize(vNormal),normalize(vView)),0.),3.2);gl_FragColor=vec4(.19,.56,.95,f*.68);}`,blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false}));world.add(atmo);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.27,32,32),new THREE.MeshStandardMaterial({color:0x9297a4,roughness:1}));moon.position.set(3.3,.1,-.5);world.add(moon);world.userData.moon=moon;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.8,.006,8,180),new THREE.MeshBasicMaterial({color:0x9baee0,transparent:true,opacity:.2}));ring.rotation.x=1.27;world.add(ring);
  const count=4200,pos=new Float32Array(count*3);for(let i=0;i<count;i++){const r=35+Math.random()*100,a=Math.random()*Math.PI*2,z=(Math.random()-.5)*65;pos[i*3]=Math.cos(a)*r;pos[i*3+1]=z;pos[i*3+2]=Math.sin(a)*r;}
  const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(pos,3));stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xdce7ff,size:.16,transparent:true,opacity:.8,sizeAttenuation:true}));scene.add(stars);
  onResize();animate();
  renderer.domElement.addEventListener("pointerdown",e=>{drag=true;pointerMoved=false;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;if(Math.abs(dx)+Math.abs(dy)>2)pointerMoved=true;world.rotation.y+=dx*.006;world.rotation.x=Math.max(-.5,Math.min(.5,world.rotation.x+dy*.003));lastX=e.clientX;lastY=e.clientY;});
  renderer.domElement.addEventListener("pointerup",()=>drag=false);
  renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(4.4,Math.min(12,zoom+e.deltaY*.006));camera.position.z=zoom;},{passive:false});
 }catch(err){console.error(err);host.innerHTML='<div class="webgl-fallback"><div class="fallback-planet"></div><b>3D rendering unavailable</b><span>Enable WebGL or use a supported browser.</span></div>';}
}
function animate(){
 raf=requestAnimationFrame(animate);if(planet&&!drag){planet.rotation.y+=.0009;clouds.rotation.y+=.00125;world.userData.moon.position.applyAxisAngle(new THREE.Vector3(0,1,0),.0018);}const sg=world?.userData.systemGroup;if(sg?.visible){sg.children.forEach(o=>{if(o.userData?.orbit){const a=performance.now()*.00012*o.userData.speed+o.userData.phase;o.position.set(Math.cos(a)*o.userData.orbit,Math.sin(a*.7)*.12,Math.sin(a)*o.userData.orbit);}});}
 if(stars)stars.rotation.y-=.000025;
 if(renderer&&scene&&camera)renderer.render(scene,camera);
}
function onResize(){const host=document.querySelector("#three-scene");if(!host||!renderer)return;const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
function destroyThree(){if(raf)cancelAnimationFrame(raf);if(renderer){renderer.dispose();renderer.domElement.remove();}renderer=null;}
function updateHud(){
 const r=save.resources;document.querySelector("#resource-strip").innerHTML=Object.entries(labels).map(([k,l])=>`<div class="resource"><span class="resource-glyph ${k}">${({metals:"⬡",energy:"ϟ",crystals:"◇",gas:"◌",rare:"✧",dark:"◈"})[k]}</span><span><small>${l}</small><b>${fmt(r[k])}</b><em>+${({metals:(1.1+save.buildings.mine*.75).toFixed(1),energy:(2+save.buildings.reactor*1.5).toFixed(1),crystals:(.12+save.buildings.research*.22).toFixed(1),gas:".35",rare:"0",dark:"0"})[k]}/min</em></span></div>`).join("");
 document.querySelector("#level-value").textContent="LEVEL "+String(save.level).padStart(2,"0");document.querySelector("#level-meter").style.width=Math.min(100,18+save.level*9)+"%";
 document.querySelector("#health-value").textContent=save.health+"%";document.querySelector("#health-meter").style.width=save.health+"%";document.querySelector("#shield-value").textContent=save.shield+"%";document.querySelector("#shield-meter").style.width=save.shield+"%";document.querySelector("#population-value").textContent=fmt(save.population);
}
function renderActivity(){const el=document.querySelector("#activity-list");if(el)el.innerHTML=save.log.map((x,i)=>`<div class="activity-item"><span class="activity-marker">${i===0?"✦":"·"}</span><p>${safeText(x)}<small>${i===0?"JUST NOW":(i+1)*7+" MIN AGO"}</small></p></div>`).join("");}
function renderPanel(){
 const el=document.querySelector("#main-panel");if(!el)return;
 const heading=(eyebrow,title,sub="")=>`<div class="panel-heading"><div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2>${sub?`<p class="panel-sub">${sub}</p>`:""}</div></div>`;
 if(panel==="overview"){el.innerHTML=heading("HOMEWORLD OVERVIEW","Planetary infrastructure","Your first steps toward a thriving civilization.")+`<div class="building-grid">${buildingCard("command","Command Center","Planetary administration and control.")}${buildingCard("mine","Mining Facility","Extracts metals from the planetary crust.")}${buildingCard("reactor","Energy Plant","Generates power for your colony.")}${buildingCard("defense","Defense Grid","Protects the homeworld from hostile actions.")}</div>`;}
 if(panel==="build"){el.innerHTML=heading("CONSTRUCTION","Build infrastructure","Select a facility to expand your homeworld.")+`<div class="building-grid">${buildingCard("mine","Mining Facility","+0.75 metals / min")}${buildingCard("reactor","Energy Plant","+1.5 energy / min")}${buildingCard("research","Research Lab","Unlocks scientific progress")}${buildingCard("defense","Defense Grid","Improves planetary shielding")}${buildingCard("trade","Trade Hub","Enables interstellar commerce")}</div>`;}
 if(panel==="research"){el.innerHTML=heading("SCIENTIFIC DIVISION","Technology tree","Research persists across sessions.")+`<div class="tech-list">${Object.entries({engineering:"Engineering",energy:"Energy systems",physics:"Quantum physics",defense:"Planetary defense",exploration:"Deep-space exploration"}).map(([k,n])=>`<div class="tech-row"><div><b>${n}</b><small>Research level ${save.research[k]}</small></div><button class="small-action" data-research="${k}">RESEARCH · 35 CR</button></div>`).join("")}</div>`;}
 if(panel==="economy"){el.innerHTML=heading("RESOURCE EXCHANGE","Galactic economy","A player-driven economy. No real-money power purchases.")+`<div class="economy-note"><b>Local market preview</b><p>Trading opens after a Trade Hub is constructed. Resources are currently generated by your planetary infrastructure.</p></div><button class="primary-btn" data-panel="build">CONSTRUCT TRADE HUB ↗</button>`;}
 if(panel==="military"){el.innerHTML=heading("PLANETARY DEFENSE","Homeworld security","Your starting planet is protected by Safe Zone rules.")+`<div class="defense-summary"><div><small>SHIELD INTEGRITY</small><b>${save.shield}%</b></div><div><small>THREAT LEVEL</small><b class="green-text">NONE</b></div></div><p class="panel-sub">Advanced weapons and open warfare are unavailable inside protected territories.</p>`;}
 if(panel==="territory"){el.innerHTML=heading("TERRITORIAL CONTROL","Protected frontier","Your homeworld is secured. Discover neighboring systems to expand.")+`<div class="territory-card"><span class="safe-badge">◆ SAFE ZONE</span><h3>Sol · Frontier Sector</h3><p>One homeworld registered. ${save.discovered} system discovered.</p><button class="primary-btn" data-view="galaxy">EXPLORE THE GALAXY ↗</button></div>`;}
}
function buildingCard(key,name,desc){
 const level=save.buildings[key]||0,prices=cost[key]||{},can=Object.entries(prices).every(([k,v])=>save.resources[k]>=v);
 return `<article class="building-card"><div class="building-icon">${({command:"⌘",mine:"⬡",reactor:"ϟ",research:"⌬",defense:"⛨",trade:"⇄"})[key]}</div><div class="building-info"><b>${name}</b><small>LEVEL ${level}</small><p>${desc}</p></div><button class="small-action" data-build="${key}" ${can?"":"disabled"}>${level?"UPGRADE":"BUILD"} ${prices.metals||0} M</button></article>`;
}
function build(key){
 const prices=cost[key];if(!prices)return;
 for(const [k,v] of Object.entries(prices)){if(save.resources[k]<v){notify("Insufficient "+labels[k]+".");return;}}
 for(const [k,v] of Object.entries(prices))save.resources[k]-=v;
 save.buildings[key]=(save.buildings[key]||0)+1;save.level=Math.max(1,Math.floor((Object.values(save.buildings).reduce((a,b)=>a+b,0)-3)/2)+1);
 log((key[0].toUpperCase()+key.slice(1))+" upgraded to level "+save.buildings[key]+".");notify("Construction completed.");renderPanel();renderActivity();updateHud();
}
function research(key){
 if(save.resources.crystals<35||save.resources.energy<80){notify("Research requires 35 crystals and 80 energy.");return;}
 save.resources.crystals-=35;save.resources.energy-=80;save.research[key]++;log(key+" research advanced to level "+save.research[key]+".");notify("Research completed.");renderPanel();renderActivity();updateHud();
}
function galaxyView(){
 view="galaxy";document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view==="galaxy"));document.querySelector("#scene-mode").textContent="GALACTIC NAVIGATION";document.querySelector("#planet-title").innerHTML='SOL SYSTEM <span class="planet-status">● MAPPED</span>';document.querySelector("#world-subtitle").textContent="Nine celestial bodies. One protected homeworld.";
 document.querySelector("#planet-label-name").textContent="SOL SYSTEM";document.querySelector(".planet-label small").textContent="SECTOR 07 · FRONTIER";document.querySelector("#main-panel").innerHTML=`<div class="panel-heading"><div><span class="eyebrow">STAR SYSTEM / 07</span><h2>Sol system</h2><p class="panel-sub">Select a world to inspect its planetary profile.</p></div></div><div class="system-worlds">${["Nexus Prime","Vesper","Aurelia","Cinder","Thalassa","Orion","Erebus"].map((n,i)=>`<button class="world-choice ${i===0?"selected":""}" data-world="${i}"><span class="world-dot dot-${i}"></span><span><b>${n}</b><small>${i===0?"HOMEWORLD · OWNED":"UNEXPLORED · UNKNOWN"}</small></span><span>↗</span></button>`).join("")}</div>`;
 if(world){planet.visible=false;clouds.visible=false;world.userData.moon.visible=false;world.children.filter(o=>o.isMesh&&o!==planet&&o!==clouds&&o!==world.userData.moon).forEach(o=>o.visible=false);world.userData.systemGroup?.traverse(o=>o.visible=true);if(!world.userData.systemGroup){const group=new THREE.Group();world.add(group);const sun=new THREE.Mesh(new THREE.SphereGeometry(.55,48,48),new THREE.MeshBasicMaterial({color:0xffd99a}));group.add(sun);const glow=new THREE.Mesh(new THREE.SphereGeometry(.9,32,32),new THREE.MeshBasicMaterial({color:0xffb86b,transparent:true,opacity:.12}));group.add(glow);const colors=[0x9ba6b2,0xc58e68,0x438caa,0x9d5647,0xd0b28b,0xb6a28d,0x7a9fa8];for(let i=0;i<7;i++){const radius=1.4+i*.62,ball=new THREE.Mesh(new THREE.SphereGeometry(.1+(i%3)*.045,24,24),new THREE.MeshStandardMaterial({color:colors[i],roughness:.8}));ball.userData={orbit:radius,speed:.22/(i+1),phase:i*1.3};group.add(ball);const orbit=new THREE.Mesh(new THREE.TorusGeometry(radius,.003,6,140),new THREE.MeshBasicMaterial({color:0x9caed7,transparent:true,opacity:.17}));orbit.rotation.x=1.25;group.add(orbit);}world.userData.systemGroup=group;}world.userData.systemGroup.visible=true;camera.position.set(0,1.1,12);}
}
function selectWorld(i){
 if(i===0){planetView();return;}
 selectedSystem=i;const names=["Nexus Prime","Vesper","Aurelia","Cinder","Thalassa","Orion","Erebus"];document.querySelector("#planet-title").innerHTML=names[i]+' <span class="planet-status">● UNEXPLORED</span>';document.querySelector("#planet-label-name").textContent=names[i].toUpperCase();document.querySelector("#world-subtitle").textContent="Uncharted world · Survey data unavailable";document.querySelector("#main-panel").innerHTML=`<div class="panel-heading"><div><span class="eyebrow">EXPLORATION TARGET</span><h2>${names[i]}</h2><p class="panel-sub">This world has not been surveyed or claimed.</p></div></div><div class="territory-card"><span class="safe-badge">UNKNOWN TERRITORY</span><p>Send an expedition to reveal planetary conditions and resource deposits.</p><button class="primary-btn" data-action="explore">SEND EXPEDITION · 60 ENERGY</button></div>`;notify("Target selected: "+names[i]);}
function planetView(){
 view="planet";document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view==="planet"));document.querySelector("#scene-mode").textContent="PLANETARY ORBIT";document.querySelector("#planet-title").innerHTML=safeText(save.name.toUpperCase())+' <span class="planet-status">● STABLE</span>';document.querySelector("#world-subtitle").textContent="A young world. An unwritten history.";document.querySelector("#planet-label-name").textContent=save.name.toUpperCase();document.querySelector(".planet-label small").textContent="CLASS M · TERRAN";document.querySelector("#main-panel").innerHTML="";if(world){world.children.forEach(o=>{if(o!==world.userData.systemGroup)o.visible=true;});if(world.userData.systemGroup)world.userData.systemGroup.visible=false;camera.position.set(0,.15,zoom);}panel="overview";renderPanel();}
function explore(){
 if(save.resources.energy<60){notify("Insufficient energy.");return;}save.resources.energy-=60;save.discovered++;log("Expedition launched. New planetary survey data received.");notify("Expedition successful. New world discovered.");renderActivity();updateHud();planetView();galaxyView();
}
function notify(msg){const el=document.querySelector("#toast");if(!el)return;el.textContent=msg;el.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove("show"),2600);}
function bind(){
 root.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.view){if(b.dataset.view==="galaxy")galaxyView();else planetView();}
  if(b.dataset.panel){panel=b.dataset.panel;renderPanel();document.querySelectorAll(".rail-item").forEach(x=>x.classList.toggle("active",x.dataset.panel===panel));}
  if(b.dataset.build)build(b.dataset.build);if(b.dataset.research)research(b.dataset.research);if(b.dataset.world!==undefined)selectWorld(Number(b.dataset.world));
  if(b.dataset.action==="zoom-in"){zoom=Math.max(4.4,zoom-.7);camera.position.z=zoom;}if(b.dataset.action==="zoom-out"){zoom=Math.min(12,zoom+.7);camera.position.z=zoom;}
  if(b.dataset.action==="reset-camera"){world.rotation.set(0,0,0);zoom=7.2;camera.position.set(0,.15,zoom);}
  if(b.dataset.action==="explore")explore();
  if(b.dataset.action==="planet-info")notify("Planet class: M · Gravity: 1.02G · Atmosphere: breathable · Biosphere: stable");
  if(b.dataset.action==="notifications")notify("No new galactic signals.");
 });
}
function updateClock(){const el=document.querySelector(".top-center");if(el)el.innerHTML='<span class="live-dot"></span> UNIVERSE ONLINE <span class="top-separator">/</span> '+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+' · SECTOR 07';}
shell();accrue();setInterval(accrue,15000);setInterval(updateClock,30000);window.addEventListener("resize",onResize);