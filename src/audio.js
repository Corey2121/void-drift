// Synthesized sound effects and the generative music.
import './economy.js'; // load order: see README, "Code layout"
import {rnd,clamp,G} from './util.js';
import {SYS} from './data.js';
import {PR,S} from './save.js';
import {ents,dead,P} from './world.js';
/* ---------- sound (synthesized with Web Audio) ---------- */
export let AMB=null,AC=null,MG=null,NB=null,eng=null,hum=null,muted=false;G.lastHs=0;try{muted=localStorage.getItem('voiddrift.mute')==='1'}catch(e){}
export const setMuted=v=>{muted=v};
export function loopNode(type,f,cut){const o=AC.createOscillator();o.type=type;o.frequency.value=f;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut;const g=AC.createGain();g.gain.value=0;o.connect(fl);fl.connect(g);g.connect(MG);o.start();return{o,fl,g}}
export function aInit(){if(AC)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{AC=new C()}catch(e){return}
 MG=AC.createGain();MG.gain.value=muted?0:.55;const comp=AC.createDynamicsCompressor();MG.connect(comp);comp.connect(AC.destination);
 NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=300;const ag=AMB=AC.createGain();ag.gain.value=PR.music>0?.02:.05;lp.connect(ag);ag.connect(MG);
 for(const f of[55,82.5,110.3]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;const g=AC.createGain();g.gain.value=.3;const l=AC.createOscillator();l.frequency.value=.05+rnd()*.1;const lg=AC.createGain();lg.gain.value=.25;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(lp);o.start();l.start()}
 eng=loopNode('sawtooth',38,180);hum=loopNode('square',140,900)}
export function tone(type,f0,f1,dur,vol,dl=0){if(!AC||muted)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.05)}
export function noise(dur,vol,f0,f1,type='lowpass',dl=0){if(!AC||muted)return;const t=AC.currentTime+dl,n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=NB;n.loop=true;f.type=type;f.Q.value=type==='bandpass'?2:.7;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f);f.connect(g);g.connect(MG);n.start(t);n.stop(t+dur+.05)}
export const att=p=>p?clamp(1-P.pos.distanceTo(p)/450,.08,1):1;
export const SFX={
 shot:()=>{tone('square',900,240,.09,.07);noise(.06,.08,5000,1500,'highpass')},
 eshot:p=>tone('sawtooth',340,110,.14,.07*att(p)),
 boom:(p,s)=>{const v=att(p);noise(.5+s*.3,.45*v,1400,60);tone('sine',110,28,.6,.35*v)},
 shield:()=>noise(.12,.16,2600,900,'bandpass'),
 hull:()=>{noise(.2,.3,900,120);tone('square',90,50,.15,.12)},
 warp:d=>{tone('sawtooth',50,520,d,.06);noise(d,.1,200,4000,'bandpass')},
 arrive:j=>{noise(j?1.2:.7,j?.4:.25,5000,120);tone('sine',j?240:180,40,j?1:.6,.25)},
 ui:()=>tone('sine',700,700,.05,.05),
 coin:()=>{tone('triangle',988,988,.07,.12);tone('triangle',1480,1480,.16,.1,.06)},
 skill:()=>[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.18,.1,i*.08)),
 probe:()=>tone('square',1250,1250,.04,.04),
 fw:()=>{tone('sawtooth',220,70,.3,.14);noise(.2,.12,1500,300,'bandpass')},
 cache:()=>tone('sine',880,1320,.12,.1),
 win:()=>[392,523,659,784,1047].forEach((f,i)=>tone('square',f,f,.14,.05,i*.07)),
 fail:()=>[400,300,200].forEach((f,i)=>tone('sawtooth',f,f*.9,.2,.08,i*.12)),
 missile:()=>{noise(.7,.18,600,3200,'bandpass');tone('sawtooth',200,700,.4,.04)},
 boost:()=>{noise(.8,.2,200,1800);tone('sine',80,240,.6,.12)},
 over:()=>{tone('sine',300,1100,.45,.12);tone('sine',450,1650,.45,.06,.05)},
 alarm:()=>[0,.3,.6].forEach(d=>{tone('square',880,880,.12,.07,d);tone('square',620,620,.12,.07,d+.14)}),
 dock:()=>{tone('sine',240,90,.35,.18);noise(.25,.15,800,100,'lowpass',.15)}};
export function sfx(n,...a){if(AC&&!muted)SFX[n](...a)}
/* ---------- music: a slow generative score that darkens with system danger, plus a combat layer ---------- */
// per threat level: key (MIDI), four chords [root offset, intervals], pad filter cutoff, chance of a pluck per eighth note
export const MOODS=[
 {key:50,prog:[[0,[0,4,7,11]],[9,[0,3,7,10]],[5,[0,4,7,11]],[7,[0,2,7,9]]],cut:1500,arp:.5},
 {key:50,prog:[[0,[0,4,7,14]],[7,[0,4,7,11]],[9,[0,3,7,10]],[5,[0,4,9,14]]],cut:1300,arp:.42},
 {key:45,prog:[[0,[0,3,7,10]],[8,[0,4,7,11]],[3,[0,4,7,9]],[10,[0,4,7,14]]],cut:1050,arp:.32},
 {key:43,prog:[[0,[0,3,7,10]],[1,[0,4,7,11]],[8,[0,4,7]],[7,[0,3,7,8]]],cut:820,arp:.24},
 {key:41,prog:[[0,[0,3,6,10]],[1,[0,4,7]],[6,[0,3,6]],[0,[0,1,7]]],cut:640,arp:.16}];
export const BEAT=60/72/2,MZ={MU:null,next:0,step:0,mood:0,ci:0,combat:0},mf=n=>440*Math.pow(2,(n-69)/12),musVol=()=>PR.music*.8;
export function mInit(){if(!AC||MZ.MU)return;MZ.MU=AC.createGain();MZ.MU.gain.value=musVol();MZ.MU.connect(MG);
 MZ.lp=AC.createBiquadFilter();MZ.lp.type='lowpass';MZ.lp.frequency.value=1200;MZ.lp.Q.value=.5;MZ.lp.connect(MZ.MU);
 const lfo=AC.createOscillator();lfo.frequency.value=.035;const lg=AC.createGain();lg.gain.value=260;lfo.connect(lg);lg.connect(MZ.lp.frequency);lfo.start();
 MZ.dl=AC.createDelay(2);MZ.dl.delayTime.value=BEAT*3;const fb=AC.createGain();fb.gain.value=.36;const dw=AC.createGain();dw.gain.value=.45;MZ.dl.connect(fb);fb.connect(MZ.dl);MZ.dl.connect(dw);dw.connect(MZ.MU);
 MZ.MC=AC.createGain();MZ.MC.gain.value=0;MZ.MC.connect(MZ.MU);MZ.next=AC.currentTime+.3;setInterval(mTick,200)}
export function mTick(){if(!AC||AC.state!=='running')return;const t=AC.currentTime;if(MZ.next<t)MZ.next=t+.05;while(MZ.next<t+.6){mStep(MZ.step++,MZ.next);MZ.next+=BEAT}}
export function mStep(st,t){const play=!muted&&PR.music>0;
 if(st%32===0){MZ.mood=G.started?SYS[S.sys].th:0;MZ.ci=(st>>5)%4;if(play)mChord(t)}
 if(!play)return;const M_=MOODS[MZ.mood],ch=M_.prog[MZ.ci];
 if(rnd()<M_.arp*(st%2?.5:1)){const iv=ch[1][rnd()*ch[1].length|0];mPluck(mf(M_.key+24+ch[0]+iv+(rnd()<.3?12:0)),t)}
 if(MZ.combat>.01){const r=M_.key+ch[0];if(st%8===0||st%8===3||st%8===6)mKick(t);if(st%2)mHat(t);mOst(mf(r+12+(st%4===2?7:0)),t,M_.cut)}}
export function mOsc(type,f,t,end,dest,g0,att,rel,det=0){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;o.detune.value=det;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(g0,t+att);g.gain.setValueAtTime(g0,end);g.gain.linearRampToValueAtTime(0,end+rel);o.connect(g);g.connect(dest);o.start(t);o.stop(end+rel+.05)}
export function mChord(t){const M_=MOODS[MZ.mood],ch=M_.prog[MZ.ci],end=t+32*BEAT,r=M_.key+ch[0];MZ.lp.frequency.setTargetAtTime(M_.cut,t,3);
 ch[1].forEach((iv,i)=>mOsc('sawtooth',mf(r+12+iv),t,end,MZ.lp,.028,4,4,i%2?6:-6));mOsc('sawtooth',mf(r+12),t,end,MZ.lp,.02,4,4,11);
 mOsc('sine',mf(r-12),t,end,MZ.MU,.11,3,4);mOsc('triangle',mf(r),t,end,MZ.lp,.04,4,4)}
export function mPluck(f,t){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);o.connect(g);g.connect(MZ.MU);g.connect(MZ.dl);o.start(t);o.stop(t+1.7)}
export function mKick(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.22);g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(MZ.MC);o.start(t);o.stop(t+.32)}
export function mHat(t){const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=NB;f.type='highpass';f.frequency.value=6500;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.06);n.connect(f);f.connect(g);g.connect(MZ.MC);n.start(t,rnd()*.5);n.stop(t+.08)}
export function mOst(fr,t,cut){const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=fr;f.type='lowpass';f.frequency.setValueAtTime(cut*1.6,t);f.frequency.exponentialRampToValueAtTime(160,t+.2);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(f);f.connect(g);g.connect(MZ.MC);o.start(t);o.stop(t+.25)}
// fades the combat layer in while hostiles are on you
export function mCombat(){if(!MZ.MU)return;const on=G.started&&!dead&&ents.some(e=>e.k==='enemy'&&e.agg&&P.pos.distanceTo(e.obj.position)<600);MZ.combat=on?1:Math.max(0,MZ.combat-.04);MZ.MC.gain.setTargetAtTime(on?.9:0,AC.currentTime,on?1.2:3)}
