// Loading sites, entities, markers, effects, combat hits, death and warping.
import './render.js'; // load order: see README, "Code layout"
import {$,V3,PI,rnd,fmt,mul,hash,G} from './util.js';
import {RES,SYS,ROM,HACKREQ,secCol,sites,CLS,BAL,PAINT,insPay} from './data.js';
import {S,save,refreshStats,addCargo,gainXP} from './save.js';
import {ambushChance} from './economy.js';
import {sfx} from './audio.js';
import {scene,cam,glowTex,glow,skySys,setSky,streaks,TRG,trMat,beam,sbeam,bub,ringTex,FXK,emit,burst,pTick,pClear,flashObj,M,part,shipMesh,droneMesh,rockMesh,makePlanet,stationMesh,gateMesh,denMesh,derelictMesh,canMesh,baseMesh} from './render.js';
import {refreshButtons} from './actions.js';
import {ctxTick,closeSheet} from './ui.js';
import {mEvent} from './missions.js';
import {toast} from './tutorial.js';
import * as THREE from 'three';
import {vibe} from './native.js';
import {repKill,spawnMaw,mawWin} from './story.js';
/* ---------- world ---------- */
export const world=new THREE.Group();scene.add(world);
export let ents=[],fx=[],mis=[],target=null;G.firing=false;G.mining=false;G.auto=null;G.warp=null;export let dead=false;G.docked=false;G.started=false;G.sheet=null;G.hacking=null;export let curSite=null,planetCol=null;G.fovT=62;
export const P={scram:null,pos:new V3(),vel:new V3(),yaw:0,roll:0,boost:0,lastHit:0,cd:{fire:0,boost:0,salvo:0,over:0},side:1};

G.camYaw=0;G.camP=.3;G.camD=24;G.lastDrag=0;export let shipObj=null;
export const tv=new V3(),tv2=new V3(),tv3=new V3(),tv4=new V3(),tv5=new V3(),UP=new V3(0,1,0);G.trailT=0;G.mineT=0;
export const now=()=>performance.now()/1000;
export function setShip(){if(shipObj){scene.remove(shipObj);disp(shipObj)}const s=S.ships[S.cur],pt=PAINT[s.p||0]||PAINT[0];shipObj=shipMesh(s.c,s.t,false,pt.a,pt.h);scene.add(shipObj)}
export function disp(o){o.traverse(n=>{if(n.geometry&&!n.geometry.userData.keep)n.geometry.dispose();for(const m of n.material?[].concat(n.material):[]){if(m.userData.keep)continue;if(m.map&&m.map!==glowTex&&m.map!==ringTex)m.map.dispose();m.dispose()}})}
export let EV=null;
export function clearWorld(){EV=null;for(const e of ents)e.el&&e.el.remove();ents=[];fx=[];mis=[];pClear();for(const c of[...world.children]){world.remove(c);disp(c)}planetCol=null}
export function reg(e){e.obj.userData.e=e;if(!e.obj.parent)world.add(e.obj);ents.push(e);mark(e);return e}
export function removeEnt(e){const i=ents.indexOf(e);if(i<0)return;ents.splice(i,1);world.remove(e.obj);disp(e.obj);e.el&&e.el.remove();if(target===e)select(null);if(G.auto&&G.auto.e===e)G.auto=null}
export function addEnemy(pos,th,pas,role='raider'){const drone=th===0,Q=BAL.roles[role]||BAL.roles.raider,boss=role==='boss',sc={heavy:1.35,boss:2,interceptor:.85,hauler:1.9,sovereign:3.4}[role]||1,sov=role==='sovereign';
 const g=drone?droneMesh():shipMesh(role==='hauler'?'miner':boss||sov||role==='heavy'||(th>=3&&role==='raider')?'war':'scout',Math.min(5,th+1+(boss||sov?1:0)),true,{disruptor:0xb46bff,interceptor:0xffa030,boss:0xff2050,hauler:0xffc65a,sovereign:0xff2a5a}[role]);
 if(!drone&&role==='disruptor')part(g,new THREE.TorusGeometry(3.2,.16,6,28),M(0xb46bff,1),0,0,0,PI/2);
 if(!drone)g.scale.multiplyScalar(sc);g.position.copy(pos);
 const E=BAL.enemy,hp=(drone?E.hpDrone:E.hp+E.hpTh*th)*Q.hp,nm=drone?'Rogue drone':sov?Q.n:role==='raider'?['','Raider','Raider gunship','Corsair','Hollow reaver'][th]:['','Raider','Raider','Corsair','Hollow'][th]+' '+Q.n;
 const en=reg({k:'enemy',obj:g,r:4*sc,n:nm,role,hp,max:hp,dmg:(drone?E.dmgDrone:E.dmg+E.dmgTh*th)*Q.dmg,rng:(drone?40:E.rng+th*E.rngTh)*Q.rng,spd:(drone?20:E.spd+th*E.spdTh)*Q.spd,cdm:Q.cd,cd:1+rnd(),vel:new V3(),agg:false,pas,th,drone,side:rnd()<.5?-1:1});
 if(sov){part(g,new THREE.TorusGeometry(3.6,.2,6,36),M(0xff2a5a,1),0,0,0,PI/2);en.cg=glow(0xff2a5a,1,.9);en.cg.position.set(0,0,3.4);en.cg.visible=false;g.add(en.cg)}return en}
export function rollEvent(site,sy){const E=BAL.events;if(rnd()>=E.chance)return;const pool=site.t==='belt'?['meteor','derelict']:site.t==='planet'||site.t==='gate'?(sy.th?['derelict','convoy']:['derelict']):[];if(pool.length)startEvent(pool[rnd()*pool.length|0],sy)}
export function startEvent(ev,sy){const E=BAL.events;
 if(ev==='derelict'){const d=derelictMesh();d.scale.setScalar(.6);d.position.set(-130,20,250);world.add(d);for(let i=0;i<2;i++){const c=canMesh();c.position.set(-130+(i?22:-22),18,215);reg({k:'can',obj:c,r:2,i:-1,n:'Drifting relic can'})}
  toast(`Event: a wandering derelict is drifting through. Its relic cans can be hacked`+(HACKREQ[sy.th]?` with Hacking ${HACKREQ[sy.th]}.`:'.'))}
 else if(ev==='meteor'){const ore=sy.ores[sy.ores.length-1];for(let i=0;i<E.meteorRocks;i++){const a=rnd()*PI*2,d=60+rnd()*120,rad=3+rnd()*4,max=Math.round(rad*30*(1+sy.th*.25)),m=rockMesh(rad,ore,hash('met'+i+Date.now()));m.position.set(Math.sin(a)*d,(rnd()-.5)*20,Math.cos(a)*d+60);
   reg({k:'rock',obj:m,r:rad,r0:rad,ore,amt:max,max,i:-1,n:RES[ore][0],spin:(rnd()-.5)*.4})}
  EV={t:'meteor',left:E.meteorTime,next:2,met:[]};toast(`Event: meteor shower! Fresh ${RES[ore][0]}-rich rocks fell into the field, but watch for falling debris.`)}
 else{const h=addEnemy(new V3(-220,0,300),sy.th,true,'hauler');h.life=E.convoyTime;for(let i=0;i<2;i++)addEnemy(new V3(-220+(i?-18:18),6,300+(i?-25:25)),sy.th,true,'raider').esc=h;
  sfx('alarm');toast(`Event: a raider convoy is passing through. Its hauler carries rich cargo and jumps out in ${E.convoyTime} s.`)}}
export function eventTick(dt){if(!EV||EV.t!=='meteor')return;const E=BAL.events;EV.left-=dt;EV.next-=dt;
 if(EV.next<=0&&EV.left>0){EV.next=E.meteorEvery*(.6+rnd()*.8);const tg=new V3(P.pos.x+(rnd()-.5)*90,P.pos.y,P.pos.z+(rnd()-.5)*90),p=new V3(tg.x+(rnd()-.5)*200,tg.y+240,tg.z+(rnd()-.5)*200);EV.met.push({p,v:tg.sub(p).normalize().multiplyScalar(130),life:4,hit:false})}
 for(let i=EV.met.length-1;i>=0;i--){const m=EV.met[i];m.p.addScaledVector(m.v,dt);m.life-=dt;emit(m.p.x,m.p.y,m.p.z,(rnd()-.5)*2,(rnd()-.5)*2,(rnd()-.5)*2,.7,0xff9a50,2.6,.4,.9,1);
  if(!m.hit&&m.p.distanceTo(P.pos)<9){m.hit=true;hurt(E.meteorDmg+E.meteorDmgTh*SYS[S.sys].th,m.p);boom(m.p,.8)}if(m.life<=0)EV.met.splice(i,1)}
 if(EV.left<=0&&!EV.met.length){EV=null;toast('The meteor shower has passed')}}
// the hauler ignores you and runs for its jump point; escorts stay near it until they spot you
export function haulerTick(e,dt){e.life-=dt;tv3.set(1,0,.2).normalize().multiplyScalar(e.spd*(e.agg?1.6:1));e.vel.lerp(tv3,1-Math.exp(-1.2*dt));e.obj.position.addScaledVector(e.vel,dt);e.obj.rotation.y=Math.atan2(e.vel.x,e.vel.z);
 for(const s of e.obj.userData.gl||[])if(rnd()<dt*20*FXK()){s.getWorldPosition(tv5);emit(tv5.x,tv5.y,tv5.z,0,0,0,.6,0xffc65a,2.4,.3,.5,0)}
 if(e.life<=0){const g=gPop(0xffc65a,30);g.position.copy(e.obj.position);world.add(g);fx.push({o:g,t:0,d:.6,s:30,k:'bm'});removeEnt(e);sfx('warp',.5);toast('The convoy hauler jumped out with its cargo')}}
export function home(){return S.base?S.base.site:'0:1'}
export function spawnBase(){const old=ents.find(e=>e.k==='base');if(old)removeEnt(old);if(!S.base||S.base.site!==S.site)return;const b=baseMesh();b.position.set(50,0,120);reg({k:'base',obj:b,r:24,n:'Your base'})}

export function loadSite(id,amb){
 clearWorld();let[si,ii]=id.split(':').map(Number);if(!SYS[si]||!sites(si)[ii]){si=0;ii=1;id='0:1'}
 const sy=SYS[si],site=sites(si)[ii],r=mul(hash(id)),t=Date.now();
 if(si!==skySys)setSky(si);
 S.site=id;S.sys=si;curSite=site;P.scram=null;sbeam.visible=false;$('#scr').hidden=true;P.pos.set(0,0,0);P.vel.set(0,0,0);P.yaw=0;G.camYaw=0;select(null);G.firing=G.mining=false;G.auto=null;
 const st=S.st[id]||(S.st[id]={});
 if(amb){curSite={t:'ambush',n:'Ambush in deep space',id:'amb',dest:site};const p=makePlanet(hash(si+':p0'),420);p.position.set(-1100,-260,1900);world.add(p);
  const mx=BAL.ambMix[sy.th],n=mx.length;mx.forEach((role,k)=>{const a=k/n*PI*2+rnd();addEnemy(new V3(Math.sin(a)*(70+rnd()*60),(rnd()-.5)*20,Math.cos(a)*(70+rnd()*60)),sy.th,false,role).agg=true})
  $('#sysN').textContent=sy.n;const sc=$('#sec');sc.textContent=sy.sec.toFixed(1);sc.style.background=secCol(sy.sec);$('#siteN').textContent=curSite.n;ctxTick();save();return}
 if(site.t!=='planet'){const p=makePlanet(hash(si+':p0'),420);p.position.set(-1100,-260,1900);world.add(p)}
 if(site.t==='gate'){const g=gateMesh(sy.star);g.position.set(0,0,150);reg({k:'gate',obj:g,r:40,n:'Jump gate'})}
 else if(site.t==='station'){const s=stationMesh();s.position.set(0,-6,140);reg({k:'dock',obj:s,r:36,n:'Haven station'})}
 else if(site.t==='trade'){const s=stationMesh(0xffc65a);s.position.set(0,-6,140);reg({k:'dock',obj:s,r:36,n:site.n})}
 else if(site.t==='planet'){const p=makePlanet(hash(si+':p'+site.pi),280);p.position.set(-170,-90,720);world.add(p);planetCol={c:p.position,r:285};
  const mo=makePlanet(hash(si+':m'+site.pi),40);mo.position.set(330,90,980);world.add(mo);spawnBase()}
 else if(site.t==='belt'){const n=12+Math.floor(r()*8),fresh=!st.rocks||t-(st.at||0)>BAL.respawn.belt;if(fresh){st.rocks=[];st.at=t}const L=[];
  for(let i=0;i<n;i++){const a=r()*PI*2,d=45+r()*210,ore=sy.ores[Math.floor(r()*sy.ores.length)],rad=2.5+r()*6,max=Math.round(rad*22*(1+sy.th*.25));if(fresh)st.rocks[i]=max;
   L.push({pos:new V3(Math.sin(a)*d,(r()-.5)*24,Math.cos(a)*d+70),ore,rad,max,i})}
  for(const q of L){const amt=st.rocks[q.i];if(!(amt>0))continue;const m=rockMesh(q.rad,q.ore,hash(id+q.i));m.position.copy(q.pos);const sc=.35+.65*amt/q.max;m.scale.setScalar(q.rad*sc);
   reg({k:'rock',obj:m,r:q.rad*sc,r0:q.rad,ore:q.ore,amt,max:q.max,i:q.i,n:RES[q.ore][0],spin:(r()-.5)*.3})}
  if(sy.th>=1&&rnd()<.2+sy.th*.12){for(let k=0;k<1+(sy.th>=3);k++)addEnemy(new V3((rnd()-.5)*200,0,260+rnd()*60),sy.th,true,'interceptor');toast('Interceptors on scan. They hunt miners.')}}
 else if(site.t==='pirate'){const d=denMesh();d.position.set(0,0,280);world.add(d);
  if(st.cl&&t-st.cl<BAL.respawn.den)toast(`The ${site.n.toLowerCase()} is quiet. Hostiles regroup in ${Math.ceil((BAL.respawn.den-(t-st.cl))/1000)}s`);
  else for(const role of BAL.denMix[sy.th])addEnemy(role==='boss'?new V3(0,0,250):new V3((r()-.5)*140,(r()-.5)*20,200+r()*90),sy.th,false,role)}
 else if(site.t==='relic'){const d=derelictMesh();d.position.set(20,-10,200);world.add(d);
  if(!st.cans||t-(st.ct||0)>BAL.respawn.relic){st.cans=[0,0,0,0];st.ct=t}
  for(let i=0;i<4;i++){const a=r()*PI*2,dd=40+r()*50,pos=new V3(Math.sin(a)*dd+20,(r()-.5)*16,Math.cos(a)*dd+170);if(st.cans[i])continue;const c=canMesh();c.position.copy(pos);reg({k:'can',obj:c,r:2,i,n:'Relic can'})}
  if(sy.th>=2&&st.cans.some(x=>!x))for(let k=0;k<sy.th-1;k++)addEnemy(new V3((rnd()-.5)*80,0,240),sy.th,true)}
 else if(site.t==='maw'){const d=derelictMesh();d.scale.setScalar(2.4);d.position.set(30,-40,470);world.add(d);const v=glow(0xff2a5a,520,.35);v.position.set(30,-20,560);world.add(v);spawnMaw(r)}
 $('#sysN').textContent=sy.n;const sc=$('#sec');sc.textContent=sy.sec.toFixed(1);sc.style.background=secCol(sy.sec);$('#siteN').textContent=site.n;
 if(!amb)rollEvent(site,sy);
 ctxTick();save()}

/* ---------- markers & targeting ---------- */
export function mark(e){const d=document.createElement('div');d.className='mk '+e.k;d.innerHTML='<i></i><span></span>'+(e.k==='enemy'?'<b><u></u></b>':'');
 if(e.k==='rock')d.style.setProperty('--c',RES[e.ore][1]);d.addEventListener('pointerdown',ev=>{ev.stopPropagation();select(e)});$('#marks').append(d);e.el=d;e.lab=d.querySelector('span');e.hpU=d.querySelector('u')}
export function select(e){if(target&&target.el)target.el.classList.remove('tg');target=e;if(e&&e.el)e.el.classList.add('tg');$('#tgt').style.display=e?'block':'none'}
export function nearest(k,max){let b=null,bd=max;for(const e of ents)if(e.k===k){const d=P.pos.distanceTo(e.obj.position);if(d<bd){bd=d;b=e}}return b}
export let mkF=0;
export function updMarks(){const w=innerWidth,h=innerHeight,F=mkF++;let n=0;
 for(const e of ents){n++;if(!e.el)continue;const d=P.pos.distanceTo(e.obj.position);let show=!(e.k==='rock'&&d>90&&e!==target);
  if(show){tv.copy(e.obj.position).project(cam);if(tv.z>1||Math.abs(tv.x)>1.1||Math.abs(tv.y)>1.1)show=false}
  if(!show){if(!e.el.hidden)e.el.hidden=true;continue}
  e.el.hidden=false;e.el.style.transform=`translate3d(${(tv.x+1)/2*w}px,${(1-tv.y)/2*h}px,0)`;
  if((F+n)%8===0&&(d<700||e===target||!e.lab.textContent)){const s=(e.k==='rock'?`${e.n} ${fmt(e.amt)}`:e.n)+` · ${Math.round(d)} m`;if(s!==e.lab.textContent)e.lab.textContent=s}
  if(e.hpU){const wv=Math.round(e.hp/e.max*100);if(wv!==e.hpW){e.hpW=wv;e.hpU.style.width=wv+'%'}}}}

/* ---------- fx ---------- */
export const POOL={tr:[],bm:[],rg:[],ch:[]};
export function gPop(c,sz){const g=POOL.bm.pop()||glow(0xffffff,1);g.material.color.set(c);g.material.opacity=1;g.scale.setScalar(sz);return g}
export function tracer(a,b,col){const m=POOL.tr.pop()||new THREE.Mesh(TRG);m.material=trMat(col);m.position.copy(a);world.add(m);fx.push({o:m,a:a.clone(),b:b.clone(),t:0,d:.16,k:'tr'})}
export const CHG=new THREE.TetrahedronGeometry(.7);CHG.userData.keep=1;export const CHM=[M(0x3a3f47),M(0xff7a30,.9)];for(const m of CHM)m.userData.keep=1;
// rc: an ore colour, for a rock breaking up instead of a ship exploding
export function boom(p,s,rc){sfx('boom',p,s);for(const[c,k]of[[rc||0xff8a3a,1],[0xffffff,.5]]){const g=gPop(c,s*4*k);g.position.copy(p);world.add(g);fx.push({o:g,t:0,d:.75,s:s*4*k,k:'bm'})}
 const q=FXK();burst(p.x,p.y,p.z,Math.round(24*s*q),16*s,rc||0xffb060,.5+.3*s,1.3*s,.15,2);burst(p.x,p.y,p.z,Math.round(10*s*q),5*s,rc||0x9a7a60,1.3+.4*s,2.2*s,5*s,1.4,.3);
 if(s<1.4||rc)return;const r=POOL.rg.pop()||new THREE.Sprite(new THREE.SpriteMaterial({map:ringTex,color:0xffc890,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));r.material.opacity=1;r.position.copy(p);r.scale.setScalar(s*3);world.add(r);fx.push({o:r,t:0,d:.6,s:s*3,k:'rg'});
 for(let k=0;k<Math.round(7*s*q);k++){const m=POOL.ch.pop()||new THREE.Mesh(CHG);m.material=CHM[k%3?0:1];m.rotation.set(0,0,0);m.position.copy(p);m.scale.setScalar(.5+rnd()*s*.5);world.add(m);const u=rnd()*2-1,t=rnd()*PI*2,w=Math.sqrt(1-u*u),v=(10+rnd()*16)*s/1.5;
  fx.push({o:m,t:0,d:1.2+rnd()*.8,k:'ch',v:new V3(w*Math.cos(t)*v,u*v,w*Math.sin(t)*v),sp:new V3(rnd()*8,rnd()*8,rnd()*8),s0:m.scale.x})}}
export function beamTo(p){tv.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).multiplyScalar(2.5).add(P.pos);tv2.copy(p).sub(tv);const L=tv2.length();beam.position.copy(tv).addScaledVector(tv2,.5);beam.scale.set(1,L,1);beam.quaternion.setFromUnitVectors(UP,tv2.normalize());beam.visible=true}
export function runFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.d;
  if(k>=1){world.remove(f.o);(POOL[f.k]||[]).length<80&&POOL[f.k]&&POOL[f.k].push(f.o);fx.splice(i,1);continue}
  if(f.k==='tr'){f.o.position.lerpVectors(f.a,f.b,k);f.o.lookAt(f.b)}
  else if(f.k==='ch'){const o=f.o.position;f.v.multiplyScalar(Math.exp(-.7*dt));o.addScaledVector(f.v,dt);f.o.rotation.x+=f.sp.x*dt;f.o.rotation.y+=f.sp.y*dt;f.o.scale.setScalar(f.s0*(k>.7?(1-k)/.3:1));if(rnd()<.5*FXK())emit(o.x,o.y,o.z,0,0,0,.4,0xff8a40,.9,.1,.7,0)}
  else{f.o.scale.setScalar(f.s*(1+k*(f.k==='rg'?7:2.5)));f.o.material.opacity=1-k}}
 pTick(dt)}
export const hitEl=$('#hit');export let hitT=0;
export function hitFxP(from,sh){const r=4.6*shipObj.scale.x;tv5.copy(from||P.pos).sub(P.pos);if(tv5.lengthSq()<1e-6)tv5.set(0,0,1);tv5.normalize();
 if(sh){bub.material.opacity=.2;bub.rotation.set(rnd()*6,rnd()*6,0);burst(P.pos.x+tv5.x*r,P.pos.y+tv5.y*r,P.pos.z+tv5.z*r,Math.round(7*FXK()),9,0x7ff6ff,.3,.9,.1,4)}
 else{flashObj(shipObj);burst(P.pos.x+tv5.x*2,P.pos.y+tv5.y*2,P.pos.z+tv5.z*2,Math.round(12*FXK()),16,0xff9a40,.45,1,.15,3)}}
export function hurt(d,from){if(dead||!G.started)return;P.lastHit=now();S.hp.s-=d;hitFxP(from,S.hp.s>=0);vibe(S.hp.s>=0?'light':'medium');if(S.hp.s<0){S.hp.h+=S.hp.s;S.hp.s=0;hitEl.style.opacity=.8;clearTimeout(hitT);hitT=setTimeout(()=>hitEl.style.opacity=0,180)}{const tt=performance.now();if(tt-G.lastHs>120){G.lastHs=tt;sfx(S.hp.s>0?'shield':'hull')}}if(S.hp.h<=0)die()}
export function hitE(e,d){if(!ents.includes(e))return;e.hp-=d;flashObj(e.obj);{const o=e.obj.position;tv5.copy(P.pos).sub(o).normalize().multiplyScalar(e.r*.6).add(o);burst(tv5.x,tv5.y,tv5.z,Math.round(7*FXK()),18,0xffb060,.35,.9,.1,3)}for(const o of ents)if(o.k==='enemy'&&o.obj.position.distanceTo(e.obj.position)<220)o.agg=true;if(e.hp<=0)kill(e)}
export function kill(e){if(e.role==='sovereign'){boom(e.obj.position,4);vibe('heavy');removeEnt(e);S.stats.kills++;mawWin();return}
 boom(e.obj.position,e.th>=3?2.2:1.5);vibe('heavy');removeEnt(e);repKill(e);const L=BAL.loot,lm=(BAL.roles[e.role]||{}).loot||1,s=Math.round((L.sal+e.th*L.salTh)*(.7+rnd()*.6)*lm);const got=addCargo('sal',s),bty=(L.bounty+e.th*L.bountyTh)*lm;if(e.role==='boss'){const rl=addCargo('rel',2+e.th);if(rl)toast(`The warlord's hold had ${rl} Relic data`)}
 if(e.role==='hauler'){const os=SYS[S.sys].ores,ore=os[os.length-1],n=addCargo(ore,BAL.events.haulOre+BAL.events.haulOreTh*e.th),rl=addCargo('rel',1+e.th);toast(`Convoy hauler cracked open: +${fmt(n)} ${RES[ore][0]}`+(rl?`, +${rl} Relic data`:''))}S.cr+=bty;gainXP((BAL.xp.kill+e.th*BAL.xp.killTh)*lm);S.stats.kills++;
 toast(`${e.n} destroyed · +${bty} cr bounty`+(got?` · +${fmt(got)} Salvage`:''));
 if(curSite.t==='ambush'&&!ents.some(x=>x.k==='enemy')){const n=addCargo('sal',5+e.th*5);gainXP(BAL.xp.den);toast(`Ambush beaten · +${fmt(n)} Salvage. Warp on when ready.`)}
 if(curSite.t==='pirate'&&!ents.some(x=>x.k==='enemy')){S.st[S.site].cl=Date.now();mEvent('clear');const ore=SYS[S.sys].ores[0],n=addCargo(ore,L.denOre+e.th*L.denOreTh);toast(`Den cleared · +${fmt(n)} ${RES[ore][0]} from the stash`);gainXP(BAL.xp.den)}save()}
export function die(){dead=true;vibe('heavy');G.warp=null;G.firing=G.mining=false;G.auto=null;boom(P.pos,3);shipObj.visible=false;S.cargo={};
 const lost=S.ships.splice(S.cur,1)[0],nm=`${CLS[lost.c].n} ${ROM[lost.t-1]}`;let pay=0;if(lost.ins){pay=insPay(lost);S.cr+=pay}
 let i=S.ships.findIndex(x=>x.c==='miner'&&x.t===1);if(i<0){S.ships.push({c:'miner',t:1});i=S.ships.length-1}S.cur=i;S.hp={h:0,s:0};
 $('#deadM').textContent=`${nm} destroyed. `+(lost.ins?`Insurance paid ${fmt(pay)} cr.`:'It was uninsured, so the hull is gone.')+' Cargo lost. You will respawn in a Burrow I.';save();
 $('#dead').classList.add('open');$('#spool').style.display='none';streaks.material.opacity=0;G.fovT=62;refreshButtons();
 setTimeout(()=>{dead=false;$('#dead').classList.remove('open');S.hp=null;refreshStats();setShip();loadSite(home());toast('Respawned in a Burrow I at '+(S.base?'your base':'Haven station'))},3600)}

/* ---------- warp & jump ---------- */
export function go(site,jumpSys){if(G.warp||dead)return;if(P.scram){closeSheet();sfx('fail');toast('Warp scrambled! Kill the disruptor or get out of its range.');return}closeSheet();const jump=jumpSys!==undefined&&jumpSys!==S.sys;
 if(!jump&&curSite&&site===curSite.id){toast('You are already here');return}const dis=curSite&&curSite.t==='ambush';
 G.warp={to:site,jump,t:0,sp:(jump?BAL.travel.jump:BAL.travel.warp)*(1-BAL.travel.nav*S.sk.navigation)*(dis?BAL.travel.disrupted:1),done:false,amb:!dis&&rnd()<ambushChance(jump?jumpSys:S.sys)};G.firing=G.mining=false;G.auto=null;refreshButtons();
 const dn=jump?SYS[jumpSys].n:sites(S.sys).find(x=>x.id===site).n;$('#spT').textContent=(dis?'Drive disrupted, slow spool · ':'')+(jump?'Jump drive spooling · ':'Warping to ')+dn;$('#spool').style.display='block';sfx('warp',G.warp.sp)}
export function flash(){const f=$('#fade');f.style.transition='none';f.style.opacity=G.warp.jump?.9:.45;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .8s';f.style.opacity=0}))}
