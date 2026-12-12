// Three.js renderer, sky, particles and ship, planet and station models.
import './audio.js'; // load order: see README, "Code layout"
import {$,PI,rnd,lerp,mul,hash,G} from './util.js';
import {RES,SYS,CLS,HULLC} from './data.js';
import {PR,savePrefs,S} from './save.js';
import {dead} from './world.js';
import * as THREE from 'three';
/* ---------- three.js setup ---------- */
export const gl=$('#gl'),R=new THREE.WebGLRenderer({canvas:gl,antialias:PR.aa!==false,powerPreference:'high-performance'});
// graphics detail: pixel ratio and dust count. Auto mode steps down when the frame rate stays low, and remembers it for next launch
export const dpr=devicePixelRatio||1,QL=[{n:'High',pr:Math.min(dpr,2),dust:500},{n:'Medium',pr:Math.min(dpr,1.5),dust:340},{n:'Low',pr:Math.min(dpr,1),dust:200},{n:'Lowest',pr:Math.min(dpr,.75),dust:110}];
export let qLvl=PR.gfx==='high'?0:PR.gfx==='low'?3:Math.max(0,(PR.ql|0)-1),fpsT=0,fpsN=0,fpsBad=0,fpsLast=0;
R.setPixelRatio(QL[qLvl].pr);
export const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.5,7000);scene.add(cam);
scene.add(new THREE.HemisphereLight(0x9fb4d8,0x1a1420,.6),new THREE.AmbientLight(0x303848,.55));
export const sun=new THREE.DirectionalLight(0xffffff,1.4);sun.position.set(-.55,.45,.7);scene.add(sun);export const sunDir=sun.position.clone().normalize();
export function applyQ(l){qLvl=l;R.setPixelRatio(QL[l].pr);dg.setDrawRange(0,QL[l].dust);resize()}
export function fpsTick(raw){if(PR.gfx!=='auto'||!G.started||G.sheet||G.hacking||dead||document.hidden||raw>.5)return;fpsT+=raw;fpsN++;if(fpsT<3)return;
 const fps=fpsN/fpsT;fpsLast=fps;fpsT=fpsN=0;if(fps<45)fpsBad++;else fpsBad=0;
 if(fpsBad>=2&&qLvl<3){fpsBad=0;applyQ(qLvl+1);PR.ql=Math.max(PR.ql|0,qLvl);if(qLvl===3)PR.aa=false;savePrefs()}}
export function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
export const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
export const glow=(col,s,op=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:col,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:op}));m.scale.setScalar(s);return m};
export const sky=new THREE.Mesh(new THREE.SphereGeometry(3200,48,24),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false}));scene.add(sky);
export const sunG=glow(0xffffff,1100),sunC=glow(0xffffff,260);scene.add(sunG,sunC);
export function skyTex(sy){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),r=mul(hash(sy.n));
 const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#020309');g.addColorStop(.5,'#060a16');g.addColorStop(1,'#020309');x.fillStyle=g;x.fillRect(0,0,1024,512);
 for(let i=0;i<46;i++){const px=r()*1024,py=140+r()*232,rad=50+r()*170,gg=x.createRadialGradient(px,py,0,px,py,rad);x.globalAlpha=.18+r()*.2;gg.addColorStop(0,sy.neb[i%2]);gg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gg;x.fillRect(px-rad,py-rad,rad*2,rad*2)}
 x.globalAlpha=1;for(let i=0;i<1600;i++){x.fillStyle=`rgba(255,255,255,${.2+r()*.75})`;const s=r()<.05?1.8:.9;x.fillRect(r()*1024,r()*512,s,s)}
 return new THREE.CanvasTexture(c)}
export let skySys=-1;
export function setSky(si){const sy=SYS[si];if(sky.material.map)sky.material.map.dispose();sky.material.map=skyTex(sy);sky.material.needsUpdate=true;sun.color.setHex(sy.star);sunG.material.color.setHex(sy.star);skySys=si}
// space dust for a sense of speed
export const DN=500,dp=new Float32Array(DN*3);for(let i=0;i<DN*3;i++)dp[i]=(rnd()-.5)*200;
export const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
dg.setDrawRange(0,QL[qLvl].dust);scene.add(new THREE.Points(dg,new THREE.PointsMaterial({color:0xa8d4f0,size:.35,transparent:true,opacity:.7,depthWrite:false})));
// warp streaks, carried by the camera
export const SN=180,sp=new Float32Array(SN*6);for(let i=0;i<SN;i++){const a=rnd()*PI*2,r=5+rnd()*40,z=-rnd()*320;sp.set([Math.cos(a)*r,Math.sin(a)*r,z,Math.cos(a)*r,Math.sin(a)*r,z-16],i*6)}
export const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
export const streaks=new THREE.LineSegments(sg,new THREE.LineBasicMaterial({color:0xd8f0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));cam.add(streaks);
// shared fx parts
export const TRG=new THREE.BoxGeometry(.22,.22,4);TRG.userData.keep=1;
export const trM={};export const trMat=c=>{if(!trM[c]){trM[c]=new THREE.MeshBasicMaterial({color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});trM[c].userData.keep=1}return trM[c]};
export const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,1,6,1,true),new THREE.MeshBasicMaterial({color:0xffe0a0,blending:THREE.AdditiveBlending,transparent:true,opacity:.85,depthWrite:false}));beam.visible=false;scene.add(beam);
export const sbeam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1,6,1,true),new THREE.MeshBasicMaterial({color:0xb46bff,blending:THREE.AdditiveBlending,transparent:true,opacity:.7,depthWrite:false}));sbeam.visible=false;scene.add(sbeam);
export const bub=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0x5ef0d2,wireframe:true,blending:THREE.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}));bub.visible=false;scene.add(bub);
export const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,40,64,64,62);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
/* ---------- particles: one pooled point cloud for engine trails, sparks, mining debris and smoke ---------- */
export const PN=1200,pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*4),pSz=new Float32Array(PN),pVel=new Float32Array(PN*3),pL=new Float32Array(PN),pM=new Float32Array(PN),pS=new Float32Array(PN*2),pA=new Float32Array(PN),pD=new Float32Array(PN);export let pI=0,pN=0;
export const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('col',new THREE.BufferAttribute(pCol,4));pGeo.setAttribute('size',new THREE.BufferAttribute(pSz,1));
export const pts=new THREE.Points(pGeo,new THREE.ShaderMaterial({uniforms:{map:{value:glowTex},sc:{value:500}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'attribute vec4 col;attribute float size;varying vec4 vC;uniform float sc;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,size*sc/max(.5,-mv.z));gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb*vC.a*texture2D(map,gl_PointCoord).a,1.);}'}));
pts.frustumCulled=false;scene.add(pts);
export const pc=new THREE.Color(),WHITE=new THREE.Color(1,1,1),FXK=()=>PR.fx==='low'?.4:1;
export function emit(x,y,z,vx,vy,vz,life,col,s0,s1,a=1,drag=1){const i=pI;pI=(pI+1)%PN;pc.set(col);pPos[i*3]=x;pPos[i*3+1]=y;pPos[i*3+2]=z;pVel[i*3]=vx;pVel[i*3+1]=vy;pVel[i*3+2]=vz;pL[i]=pM[i]=life;pCol[i*4]=pc.r;pCol[i*4+1]=pc.g;pCol[i*4+2]=pc.b;pS[i*2]=s0;pS[i*2+1]=s1;pA[i]=a;pD[i]=drag;pN=1}
export function burst(x,y,z,n,spd,col,life,s0,s1,drag,a=1){for(let k=0;k<n;k++){const u=rnd()*2-1,t=rnd()*PI*2,r=Math.sqrt(1-u*u),v=spd*(.35+rnd()*.65);emit(x,y,z,r*Math.cos(t)*v,u*v,r*Math.sin(t)*v,life*(.6+rnd()*.6),col,s0,s1,a,drag)}}
export function pTick(dt){if(!pN)return;let alive=0;for(let i=0;i<PN;i++){if(pL[i]<=0){if(pSz[i]){pSz[i]=0;pCol[i*4+3]=0}continue}alive++;pL[i]-=dt;const k=Math.min(1,Math.max(0,1-pL[i]/pM[i])),f=Math.exp(-pD[i]*dt);
  for(let j=0;j<3;j++){pVel[i*3+j]*=f;pPos[i*3+j]+=pVel[i*3+j]*dt}pSz[i]=pL[i]>0?pS[i*2]+(pS[i*2+1]-pS[i*2])*k:0;pCol[i*4+3]=pA[i]*(1-k)}
 pGeo.attributes.position.needsUpdate=pGeo.attributes.col.needsUpdate=pGeo.attributes.size.needsUpdate=true;if(!alive)pN=0}
export const pClear=()=>{pL.fill(0);pN=1};
// a brief white-hot flash on a ship's materials when it takes a hit
export function flashObj(o,k=1){const u=o.userData;if(!u.mats){u.mats=[];o.traverse(n=>{const m=n.isMesh&&n.material;if(m&&m.emissive&&!u.mats.includes(m)){u.mats.push(m);m.userData.e0=m.emissive.getHex();m.userData.i0=m.emissiveIntensity}})}u.fl=u.flM=.14*k}
export function flashTick(o,dt){const u=o.userData;if(!(u.fl>0))return;u.fl=Math.max(0,u.fl-dt);const k=u.fl/u.flM;for(const m of u.mats){m.emissive.setHex(m.userData.e0).lerp(WHITE,k);m.emissiveIntensity=lerp(m.userData.i0,1.1,k)}}

/* ---------- models ---------- */
export const M=(c,e=0,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:.55,roughness:.5,flatShading:true,emissive:e?c:0,emissiveIntensity:e},o));
export function part(g,geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m}
export const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(a,b,h,s)=>new THREE.CylinderGeometry(a,b,h,s),Co=(r,h,s)=>new THREE.ConeGeometry(r,h,s);
export function shipMesh(c,t,en,ac,hc){const g=new THREE.Group(),acc=ac||(en?0xff3b30:CLS[c].col),H=M(en?0x4a3c40:hc||HULLC[t-1]),A=M(acc,.8),D=M(0x252b33),gp=[];c=CLS[c].m||c;
 if(c==='miner'){part(g,B(2.6,1.5,4),H,0,0,0);part(g,Cy(.8,1.3,1.8,6),H,0,0,2.8,PI/2);part(g,B(1.2,.6,1.2),A,0,.95,.6);
  for(const s of[-1,1]){part(g,Cy(.6,.6,3.8,8),D,s*1.9,-.2,-.3,PI/2);part(g,B(.25,.25,2.6),A,s*1.31,.45,.4);gp.push([s*1.9,-.2,-2.3])}}
 else if(c==='scout'){part(g,Co(.8,5,6),H,0,0,.7,PI/2);part(g,Cy(.5,.7,1.4,6),D,0,0,-1.9,PI/2);part(g,new THREE.SphereGeometry(.42,10,8),A,0,.42,1);
  for(const s of[-1,1]){part(g,B(2.8,.12,1.3),H,s*1.5,0,-.9,0,-s*.45);part(g,B(.18,.5,1.2),A,s*2.7,.2,-1.5)}gp.push([0,0,-2.7])}
 else{part(g,B(1.7,1.1,5.4),H,0,0,0);part(g,Co(.85,2.2,4),H,0,0,3.8,PI/2,0,PI/4);part(g,B(1,.5,1.4),A,0,.75,.6);
  for(const s of[-1,1]){part(g,B(3.2,.25,2.4),H,s*2.2,0,-.9);part(g,Cy(.18,.18,3.2,6),D,s*1.3,.25,2.2,PI/2);part(g,B(.3,.6,2.4),A,s*3.8,.1,-.9);gp.push([s*.55,0,-2.9])}}
 if(t>=3)part(g,B(.15,1.3,1.8),A,0,1,-1.2);
 if(t>=4)for(const s of[-1,1])part(g,B(.2,.2,3),A,s*1.1,-.7,.6);
 if(t>=5)part(g,new THREE.TorusGeometry(2.4,.12,6,28),A,0,0,-1.8);
 g.userData.gl=gp.map(p=>{const s=glow(en?0xff5040:0x7fe8ff,2.4);s.position.set(p[0],p[1],p[2]);g.add(s);return s});
 g.scale.setScalar(1+.08*(t-1));g.rotation.order='YXZ';return g}
export function droneMesh(){const g=new THREE.Group();part(g,new THREE.OctahedronGeometry(1.6),M(0x5a3036,.15),0,0,0);for(const a of[0,1,2,3])part(g,Co(.3,1.6,4),M(0xff3b30,.9),Math.cos(a*PI/2)*1.6,0,Math.sin(a*PI/2)*1.6,0,0,-PI/2+0).rotation.set(0,-a*PI/2,-PI/2);g.add(glow(0xff4030,5,.8));return g}
export function rockMesh(rad,ore,seed){const geo=new THREE.IcosahedronGeometry(1,1),p=geo.attributes.position,k=(seed%1000)/100;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.28*Math.sin(x*3.1+k+y*1.7)*Math.cos(z*2.3+x*.7+k)+.12*Math.sin(y*5+z*4+k);p.setXYZ(i,x*f,y*f*.85,z*f)}
 geo.computeVertexNormals();const col=new THREE.Color(0x6a625a).lerp(new THREE.Color(RES[ore][1]),.42);
 const m=new THREE.Mesh(geo,M(col.getHex(),0,{metalness:.2,roughness:.85,emissive:RES[ore][1],emissiveIntensity:.12}));m.scale.setScalar(rad);m.rotation.set(seed%7,seed%5,0);return m}
export const PAL=[['#c9875a','#7a4a2e','#efc79a'],['#3f78b5','#1f3f6a','#bfe0ff'],['#6f8f52','#3d5a32','#d9caa0'],['#aeb6c6','#68728a','#f1f4ff'],['#b0442e','#4a1612','#ffab70'],['#8c6ab8','#3e2f70','#dccaff']];
export function makePlanet(seed,rad){const r=mul(seed),p=PAL[Math.floor(r()*PAL.length)],c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle=p[0];x.fillRect(0,0,512,256);
 for(let i=0;i<26;i++){const y=r()*256,h=4+r()*26;x.globalAlpha=.25+r()*.4;x.fillStyle=p[i%3];x.beginPath();x.moveTo(0,y);for(let X=0;X<=512;X+=16)x.lineTo(X,y+Math.sin(X/40.74+i)*h*.4);for(let X=512;X>=0;X-=16)x.lineTo(X,y+h+Math.sin(X/40.74+i*2)*h*.4);x.fill()}
 for(let i=0;i<60;i++){x.globalAlpha=.15+r()*.25;x.fillStyle=p[1+(i%2)];x.beginPath();x.ellipse(r()*512,r()*256,4+r()*30,2+r()*12,0,0,7);x.fill()}
 const g=new THREE.Group(),m=new THREE.Mesh(new THREE.SphereGeometry(rad,48,32),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:1,metalness:0}));
 m.rotation.z=.3;g.add(m);const a=glow(p[2],rad*2.7,.45);g.add(a);g.userData.spin=m;return g}
export function stationMesh(ac=0x5ef0d2){const g=new THREE.Group(),H=M(0xa9b3bf),A=M(ac,.9),D=M(0x2a3038);
 part(g,new THREE.TorusGeometry(34,3,8,40),H,0,0,0,PI/2);part(g,Cy(6,8,26,10),H,0,0,0);part(g,Cy(2,2,40,6),D,0,-24,0);
 for(let i=0;i<4;i++)part(g,B(1.6,1.6,68),D,0,0,0,0,i*PI/4);part(g,new THREE.TorusGeometry(34,.5,4,40),A,0,1.8,0,PI/2);
 for(let i=0;i<8;i++){const s=glow(ac,6);s.position.set(Math.cos(i*PI/4)*34,3,Math.sin(i*PI/4)*34);g.add(s)}g.userData.spin=g;return g}
export function gateMesh(col){const g=new THREE.Group();part(g,new THREE.TorusGeometry(40,3.4,8,48),M(0x8f99a6),0,0,0);
 const d=new THREE.Mesh(new THREE.CircleGeometry(37,48),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));g.add(d);g.userData.disc=d;
 for(let i=0;i<6;i++){part(g,B(5,8,7),M(0x4a525c),Math.cos(i*PI/3)*42,Math.sin(i*PI/3)*42,0,0,0,i*PI/3);const s=glow(col,9);s.position.set(Math.cos(i*PI/3)*44,Math.sin(i*PI/3)*44,3);g.add(s)}return g}
export function denMesh(){const g=new THREE.Group(),D=M(0x3a3236),A=M(0xff3b30,.9);part(g,new THREE.DodecahedronGeometry(16,0),D,0,0,0);
 for(let i=0;i<9;i++){const a=i*2.4,b=(i%3-1)*.7;const s=part(g,Co(3,26,5),D,Math.cos(a)*14,b*14,Math.sin(a)*14);s.lookAt(Math.cos(a)*40,b*40,Math.sin(a)*40);s.rotateX(PI/2)}
 for(let i=0;i<5;i++){const s=glow(0xff3b30,10);s.position.set((rnd()-.5)*30,(rnd()-.5)*20,(rnd()-.5)*30);g.add(s)}part(g,new THREE.TorusGeometry(22,.6,4,30),A,0,0,0,PI/2);return g}
export function derelictMesh(){const g=new THREE.Group(),D=M(0x4a4f56,0,{roughness:.9}),A=M(0x4fffc4,.6);
 part(g,new THREE.TorusGeometry(30,4,6,24,PI*1.3),D,0,0,0,.4,.2,0);part(g,B(14,10,40),D,8,-4,0,.2,.6,.1);part(g,B(6,6,22),D,-20,8,10,.9,.1,.5);part(g,Cy(3,5,30,6),D,12,10,-12,1,0,.6);
 for(let i=0;i<4;i++){const s=glow(0x4fffc4,7,.7);s.position.set((rnd()-.5)*40,(rnd()-.5)*20,(rnd()-.5)*30);g.add(s)}part(g,B(.6,.6,30),A,0,-6,-6,.3,.4,0);return g}
export function canMesh(){const g=new THREE.Group();part(g,Cy(1.2,1.2,2.6,8),M(0x4a5560),0,0,0);part(g,new THREE.TorusGeometry(1.3,.18,4,16),M(0x4fffc4,1),0,0,0,PI/2);g.add(glow(0x4fffc4,7,.75));return g}
export function baseMesh(){const g=new THREE.Group(),m=S.base.m,H=M(0x9aa4b0),A=M(0x5ef0d2,.9),D=M(0x2a3038);
 part(g,Cy(14,16,6,8),H,0,0,0);part(g,new THREE.SphereGeometry(9,16,8,0,PI*2,0,PI/2),M(0x6e8094,0,{metalness:.3}),0,3,0);part(g,new THREE.TorusGeometry(22,1.2,6,32),A,0,0,0,PI/2);
 for(let i=0;i<4;i++)part(g,B(1.2,1.2,44),D,0,0,0,0,i*PI/4);part(g,Cy(.4,.4,6+m.hub*4,4),D,0,10+m.hub*2,0);
 const tip=glow(0x5ef0d2,4+m.hub);tip.position.y=13+m.hub*4;g.add(tip);
 for(let i=0;i<m.ref;i++){const a=i/5*PI*2+.3;part(g,Cy(2,2.6,10+i*2,6),M(0xb08a5a),Math.cos(a)*30,2+i,Math.sin(a)*30)}
 if(m.yard)for(let i=0;i<=m.yard;i++){part(g,B(1,14,1),H,-38,0,-12+i*24/m.yard);part(g,B(1,14,1),H,-50,0,-12+i*24/m.yard)}
 if(m.yard){part(g,B(13,1,26),D,-44,7,0);part(g,B(13,1,26),D,-44,-7,0)}
 if(m.lab){part(g,new THREE.SphereGeometry(3+m.lab*.8,12,8,0,PI*2,0,PI/2),M(0xdfe8f0),0,9,-34,-PI/2.6);part(g,Cy(.5,.8,8,5),D,0,4,-34)}
 for(let i=0;i<m.def;i++){const a=i/5*PI*2+1;part(g,B(2.6,1.6,2.6),D,Math.cos(a)*22,2.2,Math.sin(a)*22);part(g,Cy(.3,.3,3,5),A,Math.cos(a)*22,3,Math.sin(a)*22+1.6,PI/2)}
 return g}
