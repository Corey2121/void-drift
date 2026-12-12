// The per-frame simulation, HUD, camera and render loop.
import './input.js'; // load order: see README, "Code layout"
import {$,PI,rnd,clamp,lerp,angD,fmt,G} from './util.js';
import {RES,SYS,BAL,HR,CDMAX} from './data.js';
import {PR,S,ST,used,addCargo,gainXP} from './save.js';
import {AC,eng,hum,muted,sfx,mCombat} from './audio.js';
import {R,scene,cam,sunDir,fpsTick,sky,sunG,sunC,DN,dp,dg,SN,sp,sg,streaks,beam,sbeam,bub,pts,FXK,emit,flashTick} from './render.js';
import {world,ents,mis,target,dead,curSite,planetCol,P,shipObj,tv,tv2,tv3,tv4,tv5,UP,now,disp,removeEnt,eventTick,haulerTick,loadSite,select,nearest,updMarks,tracer,boom,beamTo,runFx,hurt,hitE,flash} from './world.js';
import {refreshButtons} from './actions.js';
import {startHack,hTick} from './hack.js';
import {ctxTick} from './ui.js';
import {tutTick,toast} from './tutorial.js';
import {sovTick} from './story.js';
import {joy,K} from './input.js';
/* ---------- simulation ---------- */
export function update(dt){const T=now();
 for(const k in P.cd)P.cd[k]=Math.max(0,P.cd[k]-dt);P.boost=Math.max(0,P.boost-dt);
 const kx=(K.d||K.ArrowRight?1:0)-(K.a||K.ArrowLeft?1:0),ky=(K.s||K.ArrowDown?1:0)-(K.w||K.ArrowUp?1:0);
 const jx=clamp(joy.x+kx,-1,1),jy=clamp(joy.y+ky,-1,1),mag=Math.min(1,Math.hypot(jx,jy));
 let dir=null,thr=0;
 if(G.warp&&!G.warp.done){dir=tv2.set(Math.sin(P.yaw),0,Math.cos(P.yaw));const k=G.warp.t/G.warp.sp;thr=.4+k*k*k*6}
 else if(mag>.12){G.auto=null;const fx=Math.sin(G.camYaw),fz=Math.cos(G.camYaw);dir=tv2.set(-fx*jy-fz*jx,0,-fz*jy+fx*jx).normalize();thr=mag}
 else if(G.auto){if(!ents.includes(G.auto.e))G.auto=null;else{const d=tv2.copy(G.auto.e.obj.position).sub(P.pos),L=d.length();if(L<=G.auto.r){const a=G.auto;G.auto=null;if(a.then==='hack')startHack(a.e)}else{dir=d.normalize();thr=clamp((L-G.auto.r)/25,.25,1)}}}
 tv3.set(0,0,0);if(dir)tv3.copy(dir).multiplyScalar(ST.spd*(P.boost>0?2.1:1)*(P.scram?BAL.roles.disruptor.slow:1)*thr);
 P.vel.lerp(tv3,1-Math.exp(-(G.warp?1.4:2.4)*dt));P.pos.addScaledVector(P.vel,dt);
 const py=P.yaw;if(dir&&(dir.x||dir.z))P.yaw+=angD(P.yaw,Math.atan2(dir.x,dir.z))*Math.min(1,dt*3.5);
 P.roll=lerp(P.roll,clamp(-angD(py,P.yaw)/Math.max(dt,1e-3)*.35,-.6,.6),Math.min(1,dt*4));
 if(thr>.1&&(G.warp||PR.cam==='follow'&&performance.now()-G.lastDrag>1500))G.camYaw+=angD(G.camYaw,P.yaw)*Math.min(1,dt*(G.warp?2:.9));
 // collisions and bounds
 for(const e of ents)if(e.k==='rock'||e.k==='dock'||e.k==='base'){const d=tv.copy(P.pos).sub(e.obj.position),L=d.length(),mn=e.r+3;if(L<mn&&L>0)P.pos.addScaledVector(d,(mn-L)/L)}
 if(planetCol){const d=tv.copy(P.pos).sub(planetCol.c),L=d.length();if(L<planetCol.r)P.pos.addScaledVector(d,(planetCol.r-L)/L)}
 if(P.pos.length()>950&&!G.warp){P.pos.multiplyScalar(950/P.pos.length());toast('Edge of the site. Warp from the Map to travel further.')}
 if(T-P.lastHit>BAL.shield.delay)S.hp.s=Math.min(ST.sh,S.hp.s+ST.sh*ST.regen*dt);
 // enemies
 let scr=null;
 eventTick(dt);
 for(const e of [...ents]){if(e.k!=='enemy')continue;if(e.role==='hauler'){haulerTick(e,dt);continue}if(e.esc&&!e.agg&&ents.includes(e.esc)){tv3.copy(e.esc.obj.position).sub(e.obj.position);if(tv3.length()>30)e.obj.position.addScaledVector(tv3.normalize(),e.esc.spd*1.2*dt)}const o=e.obj.position,to=tv.copy(P.pos).sub(o),d=to.length();
  if(!e.agg&&(d<(e.pas?140:280)||e.role==='interceptor'&&G.mining&&d<BAL.roles.interceptor.hunt))e.agg=true;
  if(e.agg&&e.role==='disruptor'&&d<=e.rng&&!dead)scr=e;if(e.role==='sovereign'&&e.agg&&!dead){sovTick(e,d,dt);if(dead)return}tv3.set(0,0,0);
  if(e.agg&&!dead){to.divideScalar(d||1);if(d>e.rng*.75)tv3.copy(to).multiplyScalar(e.spd);else tv3.set(to.z,0,-to.x).multiplyScalar(e.spd*.7*e.side).addScaledVector(to,(d-e.rng*.55)*.25);
   e.cd-=dt;if(d<e.rng&&e.cd<=0){e.cd=(BAL.enemy.cdMin+rnd()*BAL.enemy.cdVar)*e.cdm;const hit=rnd()<(P.boost>0?BAL.enemy.accBoost:BAL.enemy.acc);tracer(o,hit?P.pos:tv4.copy(P.pos).add(tv2.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(12)),0xff5a46);sfx('eshot',o);if(hit)hurt(e.dmg*(.8+rnd()*.4),o);if(dead)return}}
  e.vel.lerp(tv3,1-Math.exp(-1.6*dt));o.addScaledVector(e.vel,dt);if(e.obj.userData.gl&&e.vel.lengthSq()>9&&rnd()<dt*22*FXK())for(const s of e.obj.userData.gl){s.getWorldPosition(tv5);emit(tv5.x,tv5.y,tv5.z,0,0,0,.5,0xff6040,1.6*e.obj.scale.x,.2,.5,0)}const f=e.agg?to:e.vel;if(f.x||f.z)e.obj.rotation.y=Math.atan2(f.x,f.z);if(e.drone)e.obj.rotation.x+=dt*1.5}
 if(scr&&!P.scram){sfx('alarm');toast('Warp scrambled! Kill the disruptor or get out of its range.')}P.scram=scr;$('#scr').hidden=!scr;
 if(scr){sbeam.visible=true;tv.copy(scr.obj.position);tv2.copy(P.pos).sub(tv);const L=tv2.length();sbeam.position.copy(tv).addScaledVector(tv2,.5);sbeam.scale.set(1,L,1);sbeam.quaternion.setFromUnitVectors(UP,tv2.normalize())}else sbeam.visible=false;
 if(scr&&G.warp&&!G.warp.done){G.warp=null;$('#spool').style.display='none';streaks.material.opacity=0;G.fovT=62;toast('Warp cancelled: drive scrambled')}
 // guns
 if(G.firing){if(!target||target.k!=='enemy'||!ents.includes(target)){const n=nearest('enemy',700);if(n)select(n);else{G.firing=false;refreshButtons()}}
  if(G.firing&&target){const d=P.pos.distanceTo(target.obj.position);if(d<=ST.rng){if(P.cd.fire<=0){P.cd.fire=BAL.gun.interval;P.side*=-1;tv4.set(Math.cos(P.yaw)*P.side*1.4,.3,-Math.sin(P.yaw)*P.side*1.4).add(P.pos);tracer(tv4,target.obj.position,0x7ff6ff);sfx('shot');hitE(target,ST.dmg*(.85+rnd()*.3))}}else if(!G.auto&&mag<.12)G.auto={e:target,r:ST.rng*.8}}}
 // mining
 beam.visible=false;
 if(G.mining){if(!target||target.k!=='rock'||!ents.includes(target)){const n=nearest('rock',500);if(n)select(n);else{G.mining=false;refreshButtons()}}
  if(G.mining&&target){const d=P.pos.distanceTo(target.obj.position)-target.r;
   if(target.ore==='vst'&&S.sk.mining<3&&!ST.deep){G.mining=false;toast('Voidstone needs Mining 3 for the deep core laser, or a Deep core drill');refreshButtons()}
   else if(d<=ST.mrng){const got=addCargo(target.ore,Math.min(ST.mine*dt,target.amt));
    if(got<=0){G.mining=false;toast('Cargo hold full. Dock to unload.');refreshButtons()}
    else{target.amt-=got;const st=S.st[S.site];if(st.rocks&&target.i>=0)st.rocks[target.i]=target.amt;S.stats.ore+=got;gainXP(got*BAL.xp.ore);beam.material.color.set(RES[target.ore][1]);beamTo(target.obj.position);
     G.mineT+=dt*26*FXK();while(G.mineT>=1){G.mineT--;const o=target.obj.position,r=target.r;tv5.copy(P.pos).sub(o).normalize();emit(o.x+tv5.x*r+(rnd()-.5)*r*.6,o.y+tv5.y*r+(rnd()-.5)*r*.6,o.z+tv5.z*r+(rnd()-.5)*r*.6,tv5.x*4+(rnd()-.5)*7,tv5.y*4+(rnd()-.5)*7,tv5.z*4+(rnd()-.5)*7,.5+rnd()*.5,RES[target.ore][1],.9,.25,.9,1.2)}
     const sc=.35+.65*target.amt/target.max;target.obj.scale.setScalar(target.r0*sc);target.r=target.r0*sc;
     if(target.amt<=.01){toast(`${target.n} asteroid depleted`);boom(target.obj.position,1.2,RES[target.ore][1]);removeEnt(target)}}}
   else if(!G.auto&&mag<.12)G.auto={e:target,r:ST.mrng*.6}}}
 // missiles
 for(let i=mis.length-1;i>=0;i--){const m=mis[i];m.life-=dt;let gone=m.life<=0;
  if(!gone&&ents.includes(m.tg)){const d=tv.copy(m.tg.obj.position).sub(m.o.position),L=d.length();if(L<3){hitE(m.tg,m.dmg);boom(m.o.position,.9);gone=true}else m.v.lerp(d.normalize().multiplyScalar(95),Math.min(1,dt*3))}
  m.o.position.addScaledVector(m.v,dt);if(gone){world.remove(m.o);disp(m.o);mis.splice(i,1)}}
 // spinning scenery
 for(const e of ents){if(e.spin)e.obj.rotation.y+=e.spin*dt;if(e.k==='dock'||e.k==='base')e.obj.rotation.y+=dt*.04}
 // warp
 if(G.warp){G.warp.t+=dt;if(!G.warp.done){const k=Math.min(1,G.warp.t/G.warp.sp);$('#spU').style.width=k*100+'%';G.fovT=62+34*k*k;streaks.material.opacity=k*k*.9;
   if(k>=1){const w=G.warp;w.done=true;w.t=0;flash();sfx('arrive',w.jump);loadSite(w.to,w.amb);P.vel.set(0,0,ST.spd*(w.amb?1:4));if(w.amb){sfx('alarm');toast('Warp disrupted! Raiders pulled you out short of '+curSite.dest.n);toast('Fight, or warp out. A disrupted drive spools slower.')}else toast('Arrived at '+curSite.n+(w.jump?', '+SYS[S.sys].n:''));$('#spT').textContent='Dropping out of warp'}}
  else{const k=Math.min(1,G.warp.t/1);G.fovT=96-34*k;streaks.material.opacity=(1-k)*.9;if(k>=1){G.warp=null;$('#spool').style.display='none';G.fovT=62;ctxTick()}}}}
export let crS=null;
export const hEl={},hq=id=>hEl[id]||(hEl[id]=$(id)),hv=new Map();
export const setT=(el,v)=>{if(hv.get(el)!==v){hv.set(el,v);el.textContent=v}},setW=(el,v)=>{v=Math.round(v*10)/10;if(hv.get(el)!==v){hv.set(el,v);el.style.width=v+'%'}};
export function hud(){if(crS!==S.cr){crS=S.cr;hq('#crN').textContent=fmt(S.cr)+' cr'}const sb=hq('#bS'),hb=hq('#bH'),cb=hq('#bC'),u=used();
 setW(sb.firstChild,S.hp.s/ST.sh*100);setW(hb.firstChild,Math.max(0,S.hp.h)/ST.hull*100);setW(cb.firstChild,Math.min(100,u/ST.cargo*100));
 setT(sb.lastChild,`Shield ${Math.ceil(S.hp.s)}`);setT(hb.lastChild,`Hull ${Math.max(0,Math.ceil(S.hp.h))}`);setT(cb.lastChild,`Cargo ${fmt(u)} / ${fmt(ST.cargo)}`);
 for(const k in CDMAX){const el=hq('#a'+k[0].toUpperCase()+k.slice(1)),v=Math.round(P.cd[k]/(k==='boost'?ST.boostCd:k==='salvo'?ST.salvoCd:CDMAX[k])*100)/100;if(hv.get(el)!==v){hv.set(el,v);el.style.setProperty('--cd',v)}}
 if(target){const d=P.pos.distanceTo(target.obj.position),rg=target.k==='enemy'?ST.rng:target.k==='rock'?ST.mrng+target.r:target.k==='can'?HR:0,far=rg>0&&d>rg,tI=hq('#tI');target.el&&target.el.classList.toggle('far',far);tI.classList.toggle('far',far);setT(hq('#tN'),target.n);setT(tI,(target.k==='rock'?`${fmt(target.amt)} ore left`:target.k==='enemy'?`Hull ${Math.max(0,Math.ceil(target.hp))} / ${target.max}`:target.k==='can'?'Hack within 26 m':target.k==='gate'?'Open Map to jump':'Docking available')+` · ${Math.round(d)} m`+(far?' · out of range':''))}}
export function updCam(){const tx=P.pos.x,ty=P.pos.y+1.6,tz=P.pos.z,cp=Math.cos(G.camP);
 cam.position.set(tx-Math.sin(G.camYaw)*cp*G.camD,ty+Math.sin(G.camP)*G.camD,tz-Math.cos(G.camYaw)*cp*G.camD);cam.lookAt(tx+Math.sin(G.camYaw)*8,ty+2,tz+Math.cos(G.camYaw)*8);
 sky.position.copy(cam.position);sunG.position.copy(cam.position).addScaledVector(sunDir,2800);sunC.position.copy(sunG.position);
 if(Math.abs(cam.fov-G.fovT)>.05){cam.fov=lerp(cam.fov,G.fovT,.15);cam.updateProjectionMatrix()}}
export let last=performance.now(),ctxT=0;
export function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;fpsTick(raw);
 if(G.started&&!G.sheet&&!G.hacking&&!G.paused&&!G.pz&&!G.story&&!dead)update(dt);else if(!G.started)G.camYaw+=dt*.07;
 runFx(dt);hTick(dt);
 shipObj.position.copy(P.pos);shipObj.rotation.set(0,P.yaw,P.roll);const th=Math.min(1,P.vel.length()/Math.max(1,ST.spd));for(const s of shipObj.userData.gl)s.scale.setScalar(1.4+th*2.4+(P.boost>0?2:0));
 if(G.started&&!dead&&!G.sheet&&!G.hacking&&th>.08){G.trailT+=dt*30*FXK();while(G.trailT>=1){G.trailT--;for(const s of shipObj.userData.gl){s.getWorldPosition(tv5);emit(tv5.x,tv5.y,tv5.z,(rnd()-.5)*.6,(rnd()-.5)*.6,(rnd()-.5)*.6,.45+rnd()*.25,P.boost>0?0xffd08a:0x7fe8ff,(.45+th*.45)*shipObj.scale.x,.1,.22,1.5)}}}
 bub.position.copy(P.pos);bub.scale.setScalar(4.6*shipObj.scale.x);bub.material.opacity*=Math.exp(-7*dt);bub.visible=bub.material.opacity>.01&&shipObj.visible;bub.rotation.y+=dt*.6;
 flashTick(shipObj,dt);for(const e of ents)if(e.obj.userData.fl>0)flashTick(e.obj,dt);pts.material.uniforms.sc.value=R.domElement.height/(2*Math.tan(cam.fov*PI/360));
 for(let i=0;i<DN*3;i++){const c=i%3,p=c===0?P.pos.x:c===1?P.pos.y:P.pos.z,d=dp[i]-p;if(d>100)dp[i]-=200;else if(d<-100)dp[i]+=200}dg.attributes.position.needsUpdate=true;
 if(streaks.material.opacity>0){for(let i=0;i<SN;i++){let z=sp[i*6+2]+dt*700;if(z>0)z-=320;sp[i*6+2]=z;sp[i*6+5]=z-16}sg.attributes.position.needsUpdate=true}
 for(const c of world.children)if(c.userData.spin&&c.userData.spin!==c)c.userData.spin.rotation.y+=dt*.01;
 if(AC){const t=AC.currentTime,live=G.started&&!G.sheet&&!G.hacking&&!dead&&!muted;eng.g.gain.setTargetAtTime(live?.02+th*.06:0,t,.15);eng.o.frequency.setTargetAtTime(38+th*30+(P.boost>0?25:0),t,.2);eng.fl.frequency.setTargetAtTime(160+th*400,t,.2);hum.g.gain.setTargetAtTime(live&&beam.visible?.05:0,t,.05);hum.o.frequency.setTargetAtTime(140+Math.sin(t*9)*12,t,.05)}
 updCam();updMarks();hud();if((ctxT+=dt)>.3){ctxT=0;ctxTick();tutTick();mCombat()}R.render(scene,cam)}
