// Small helpers and the shared runtime state object G.
// Runtime state that several modules change. ES module imports are read-only, so these live on one object:
// flight (firing, mining, auto, warp, docked, started, sheet, hacking), camera (camYaw, camP, camD, lastDrag, fovT),
// effect timers (trailT, mineT) and sound (lastHs). Each is first set in the module that owns it.
export const G={};
if(!window.THREE){document.querySelector('.in p').textContent='The 3D engine could not load. Check your connection and reopen the page.';throw new Error('THREE missing')}
export const $=s=>document.querySelector(s),V3=THREE.Vector3,PI=Math.PI,rnd=Math.random;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
export const angD=(a,b)=>{let d=b-a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d};
export const fmt=n=>Math.floor(n).toLocaleString();
export function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
