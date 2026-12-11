// The relic breach minigame.
import './actions.js'; // load order: see README, "Code layout"
import {$,rnd,fmt,G} from './util.js';
import {RES,SYS,THREAT,BAL} from './data.js';
import {S,save,ST,addCargo,gainXP} from './save.js';
import {sfx} from './audio.js';
import {removeEnt} from './world.js';
import {refreshButtons} from './actions.js';
import {mEvent} from './missions.js';
/* ---------- hacking minigame ---------- */
export const md=(a,b)=>Math.abs(a%5-b%5)+Math.abs((a/5|0)-(b/5|0));
export const nb=i=>{const x=i%5,y=i/5|0,o=[];if(x)o.push(i-1);if(x<4)o.push(i+1);if(y)o.push(i-5);if(y<4)o.push(i+5);return o};
// readings point at the nearest core signal: the real core, or a decoy that has not been probed yet
export const hDist=(H,i)=>H.decoys.reduce((d,c)=>H.cells[c].r?d:Math.min(d,md(i,c)),md(i,H.core));
export function startHack(e){const th=SYS[S.sys].th,Q=BAL.hack,L=S.sk.hacking;G.firing=G.mining=false;G.auto=null;const cells=Array.from({length:25},()=>({t:'e',r:0}));
 const edge=[];for(let i=0;i<25;i++){const x=i%5,y=i/5|0;if(!x||!y||x===4||y===4)edge.push(i)}
 const s0=edge[rnd()*edge.length|0];let core;do core=rnd()*25|0;while(md(core,s0)<4);cells[core].t='core';
 const free=()=>{let i;do i=rnd()*25|0;while(i===s0||cells[i].t!=='e');return i};
 const decoys=[];for(let k=0;k<Q.decoy[th];k++){let i,n=0;do i=free();while(md(i,core)<3&&++n<40);cells[i].t='dc';decoys.push(i)}
 for(let k=0;k<4+th;k++)cells[free()].t='fw';for(let k=0;k<2;k++)cells[free()].t='cache';cells[s0].r=1;
 const nz=Q.noise[th]*(L>=4?Q.filter:1);cells.forEach((c,i)=>{if(i!==s0&&(c.t==='e'||c.t==='cache')&&rnd()<nz)c.nz=1});
 if(L>=2){const f=cells.map((c,i)=>c.t==='fw'?i:-1).filter(i=>i>=0);const i=f[rnd()*f.length|0];cells[i].r=1;cells[i].tr=1}
 const max=10+2*L+ST.hack+Q.integTh*th,tl=Q.timer[th]?Q.timer[th]+(L>=5?Q.ghostTime:0):0,sp=Q.spread[th]?Q.spread[th]+(L>=5?Q.ghostSpread:0):0;
 G.hacking={e,cells,core,decoys,th,integ:max,max,bonus:0,end:0,pr:0,sp,tl,msg:'Tap a glowing cell next to an open one. Each probe costs 1 integrity; firewalls cost more.'+(tl?' The relay is tracing you, so be quick.':'')};
 $('#hack').classList.add('open');rHack();refreshButtons()}
export function avail(i){const H=G.hacking,c=H.cells[i];if(c.r)return false;return nb(i).some(j=>{const n=H.cells[j];return n.r&&!n.tr})}
export function hHead(){const H=G.hacking;$('#hI').innerHTML=THREAT[H.th]+' security'+(H.tl||H.tl0?` · <b class="${H.tl<=10?'warn':''}">Trace ${Math.ceil(H.tl)} s</b>`:'')}
export function rHack(){const H=G.hacking,Q=BAL.hack;$('#hBar u').style.width=Math.max(0,H.integ/H.max*100)+'%';$('#hBar span').textContent=`Integrity ${Math.max(0,H.integ)} / ${H.max}`;H.tl0=H.tl0||H.tl;hHead();
 $('#hg').innerHTML=H.cells.map((c,i)=>{if(c.r){const d=c.nz?'?':hDist(H,i),cl=(c.t==='e'?'o':c.t)+(c.nz&&c.t!=='fw'?' nz':'');const tx=c.t==='fw'?'FW':c.t==='core'?'Core':c.t==='dc'?'Decoy':c.t==='cache'?'+'+d:d;return`<button class="${cl}" data-i="${i}" disabled>${tx}</button>`}
  const a=!H.end&&avail(i);return`<button class="${(a?'a':'')+(c.sp?' spr':'')}" data-i="${i}" ${a?'':'disabled'} aria-label="${c.sp?'Probe spreading firewall':'Probe cell'}">${c.sp?'FW':''}</button>`}).join('');
 const th=H.th;$('#hF').textContent='Numbers show steps to the core.'+(Q.noise[th]?' ? means a scrambled reading.':'')+(H.decoys.length?' Decoy cores fake a signal.':'')+(H.sp?' Firewalls spread as you probe.':'');
 $('#hint').textContent=H.msg;$('#hX').textContent=H.end?'Continue':'Disconnect'}
export function hSpread(H){const c=H.cells.map((c,i)=>i).filter(i=>{const c=H.cells[i];return!c.r&&c.t==='e'&&nb(i).some(j=>H.cells[j].t==='fw')});if(!c.length)return false;const i=c[rnd()*c.length|0];H.cells[i].t='fw';H.cells[i].sp=1;return true}
export function hLose(H,m){H.end=2;H.msg=m;doneCan(H.e)}
$('#hg').addEventListener('click',ev=>{const b=ev.target.closest('[data-i]');const H=G.hacking;if(!b||!H||H.end)return;const i=+b.dataset.i;if(!avail(i))return;const c=H.cells[i],Q=BAL.hack;c.r=1;H.integ--;H.pr++;
 if(c.t==='fw'){H.integ-=2+H.th;H.msg=`Firewall hit: −${3+H.th} integrity.`}else if(c.t==='dc'){H.integ-=Q.decoyCost;H.msg=`Decoy core: −${Q.decoyCost+1} integrity. Its false signal is gone, so the readings now point at the real core.`}
 else if(c.t==='cache'){H.bonus+=1+H.th;H.msg=`Data cache found: +${1+H.th} relic data on success.`}else if(c.t==='core'){H.end=1}else H.msg=c.nz?'Scrambled reading. This cell gives no distance.':`${hDist(H,i)} steps from the core.`;
 if(H.end===1){const th=H.th,rel=2+th*2+H.bonus,ore=SYS[S.sys].ores[rnd()*SYS[S.sys].ores.length|0],oa=Math.round(10+rnd()*20*(1+th));const gr=addCargo('rel',rel),go2=addCargo(ore,oa);gainXP(BAL.xp.hack+BAL.xp.hackTh*th);S.stats.hacks++;mEvent('relic');
  let m=`Core breached. +${fmt(gr)} Relic data, +${fmt(go2)} ${RES[ore][0]}.`;if(rnd()<BAL.xp.hackSPChance){S.sp++;m+=' A fragment taught you a skill point.'}H.msg=m;doneCan(H.e)}
 else if(H.integ<=0)hLose(H,'Integrity lost. The can’s cache burned out.');
 else if(H.sp&&H.pr%H.sp===0&&hSpread(H))H.msg+=' A firewall spread.';
 sfx(H.end===1?'win':H.end===2?'fail':c.t==='fw'||c.t==='dc'?'fw':c.t==='cache'?'cache':'probe');rHack()});
export function hTick(dt){const H=G.hacking;if(!H||H.end||!H.tl)return;const a=Math.ceil(H.tl);H.tl=Math.max(0,H.tl-dt);const b=Math.ceil(H.tl);
 if(!H.tl){hLose(H,'Trace complete. The relay locked you out and the can’s cache burned out.');sfx('fail');rHack()}else if(a!==b){if(b<=10)sfx('probe');hHead()}}
export function doneCan(e){const st=S.st[S.site];if(st&&st.cans&&e.i>=0)st.cans[e.i]=1;removeEnt(e);save()}
$('#hX').addEventListener('click',()=>{$('#hack').classList.remove('open');G.hacking=null;refreshButtons()});
