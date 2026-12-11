// Touch, mouse and keyboard input.
import './tutorial.js'; // load order: see README, "Code layout"
import {$,clamp,G} from './util.js';
import {gl,cam} from './render.js';
import {ents,select} from './world.js';
import {act} from './actions.js';
import {openSheet,closeSheet} from './ui.js';
import * as THREE from 'three';
/* ---------- input ---------- */
export const joy={x:0,y:0},K={},stick=$('#stick'),knob=stick.querySelector('i');export let jid=null;
export function jmv(e){const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}joy.x=x;joy.y=y;knob.style.transform=`translate(${x*40}px,${y*40}px)`}
stick.addEventListener('pointerdown',e=>{jid=e.pointerId;stick.setPointerCapture(jid);jmv(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===jid)jmv(e)});
export const jend=e=>{if(e.pointerId===jid){jid=null;joy.x=joy.y=0;knob.style.transform=''}};stick.addEventListener('pointerup',jend);stick.addEventListener('pointercancel',jend);
document.querySelectorAll('.ab').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();act(b.dataset.a)}));
export const ptr=new Map(),ray=new THREE.Raycaster();export let pinch=0;
gl.addEventListener('pointerdown',e=>{gl.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now()});pinch=0});
gl.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;
 if(ptr.size===2){const[a,b]=[...ptr.values()];const d0=Math.hypot(a.x-b.x,a.y-b.y);p.x=e.clientX;p.y=e.clientY;const d1=Math.hypot(a.x-b.x,a.y-b.y);if(d0>0)G.camD=clamp(G.camD*d0/d1,12,70);pinch=1;return}
 G.camYaw-=(e.clientX-p.x)*.006;G.camP=clamp(G.camP+(e.clientY-p.y)*.005,-.5,1.2);p.x=e.clientX;p.y=e.clientY;G.lastDrag=performance.now()});
export const pend=e=>{const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(!p||pinch||e.type==='pointercancel')return;if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<10&&performance.now()-p.t<350&&G.started)pick(e.clientX,e.clientY)};
gl.addEventListener('pointerup',pend);gl.addEventListener('pointercancel',pend);
gl.addEventListener('wheel',e=>{e.preventDefault();G.camD=clamp(G.camD*(1+Math.sign(e.deltaY)*.1),12,70)},{passive:false});
export function pick(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:-(y/innerHeight)*2+1},cam);const hit=ray.intersectObjects(ents.map(e=>e.obj),true).find(h=>!h.object.isSprite);if(!hit)return;let o=hit.object;while(o&&!o.userData.e)o=o.parent;if(o)select(o.userData.e)}
addEventListener('keydown',e=>{K[e.key.length===1?e.key.toLowerCase():e.key]=1;if(e.repeat)return;const m={' ':'fire',f:'mine',h:'hack',shift:'boost',Shift:'boost',q:'salvo',e:'over'}[e.key.length===1?e.key.toLowerCase():e.key];if(m&&!G.sheet&&!G.hacking){e.preventDefault();act(m)}if(e.key==='Escape'){if(G.hacking)$('#hX').click();else closeSheet()}if(e.key==='m'&&!G.hacking)G.sheet==='map'?closeSheet():openSheet('map')});
addEventListener('keyup',e=>{K[e.key.length===1?e.key.toLowerCase():e.key]=0});
addEventListener('blur',()=>{for(const k in K)K[k]=0});
