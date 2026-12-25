// 직접 작곡해 구운 음원 네 겹을 동시에 돌리며 상황에 따라 섞는다
// beat 비트·저음·장구 / air 가야금·대금·패드 / neo 공장 신시사이저 / rise 승부처 / crowd 관중
const Snd=(()=>{
  const FILES={beat:'m_beat.mp3',air:'m_air.mp3',neo:'m_neo.mp3',rise:'m_rise.mp3',crowd:'crowd.mp3'},LOOP=Math.round(128*60/122*44100)/44100;
  let ac,master,lp,mus,fxb,dly,on=true,raw={},buf={},src={},g={},want=null,ready=false,state='home',mode=0,inten=0,cr=0,nz,foot=0,tm={n:0,t:0},vm=1,vf=1;
  for(const k in FILES)raw[k]=fetch(FILES[k]).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null);
  const sc=[0,3,5,7,10,12,15,17,19,22,24],f=n=>220*Math.pow(2,n/12);
  const init=()=>{if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
    master=ac.createGain();master.gain.value=on?1:0;const c=ac.createDynamicsCompressor();c.threshold.value=-9;c.ratio.value=5;c.attack.value=.004;c.release.value=.16;master.connect(c).connect(ac.destination);
    lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=18000;lp.Q.value=.5;mus=ac.createGain();mus.gain.value=.95;mus.connect(lp).connect(master);
    fxb=ac.createGain();fxb.gain.value=.8*vf;fxb.connect(master);dly=ac.createDelay(1);dly.delayTime.value=.3689;const fb=ac.createGain(),dg=ac.createGain(),df=ac.createBiquadFilter();fb.gain.value=.34;dg.gain.value=.3;df.type='lowpass';df.frequency.value=3200;dly.connect(df).connect(fb).connect(dly);df.connect(dg).connect(fxb);
    nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    for(const k in FILES){g[k]=ac.createGain();g[k].gain.value=0;g[k].connect(k==='crowd'?master:mus)}
    Promise.all(Object.keys(FILES).map(async k=>{const a=await raw[k];if(a)await new Promise(ok=>ac.decodeAudioData(a,b=>{buf[k]=b;ok()},()=>ok()))})).then(()=>{ready=true;play(0)})};
  const play=delay=>{if(!ready)return;const t=ac.currentTime+.05+delay;for(const k in src)try{src[k].stop(t)}catch{}src={};for(const k in buf){const s=ac.createBufferSource();s.buffer=buf[k];s.loop=true;s.loopStart=.12;s.loopEnd=.12+(k==='crowd'?8:LOOP);s.connect(g[k]);s.start(t,.12);src[k]=s}};
  const to=(p,v,s)=>p.setTargetAtTime(v,ac.currentTime,s);
  const tone=(t,hz,len,v,type='sine',hz2,wet=0)=>{const o=ac.createOscillator(),q=ac.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);if(hz2)o.frequency.exponentialRampToValueAtTime(hz2,t+len);q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(v,t+.004);q.gain.exponentialRampToValueAtTime(.0006,t+len);o.connect(q).connect(fxb);if(wet){const w=ac.createGain();w.gain.value=wet;q.connect(w).connect(dly)}o.start(t);o.stop(t+len+.03)};
  const bell=(t,n,v)=>{const h=f(n);tone(t,h,.9,v,'sine',0,.8);tone(t,h*2.76,.28,v*.28);tone(t,h*5.4,.09,v*.14)};
  const noise=(t,len,v,hz,type='bandpass',q=.8,at=.003)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;b.type=type;b.frequency.value=hz;b.Q.value=q;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+at);a.gain.exponentialRampToValueAtTime(.0006,t+len);s.connect(b).connect(a).connect(fxb);s.start(t,Math.random()*.5);s.stop(t+len+.05)};
  return{vol(m,f){vm=m;vf=f;if(ac)to(fxb.gain,.8*f,.05)},init,tick(){this.update(mode,inten,cr)},level(){return{state,ac:ac?.state,ready,g:Object.fromEntries(Object.entries(g).map(([k,v])=>[k,+v.gain.value.toFixed(2)]))}},tap(){const a=ac.createAnalyser();a.fftSize=8192;master.connect(a);return a},start(){init();state='count'},home(){state='home'},end(){state='end'},stop(){state='pause'},resume(s){state=s==='count'?'count':'run'},mute(v){on=!v;if(ac)to(master.gain,on?1:0,.05)},
    // 매 장면 섞기: 유산/제조 구간, 전력 질주, 순위 다툼
    update(m,i,c){if(!ac||ac.state!=='running'||!ready)return;mode+=(m-mode)*.02;inten+=(i-inten)*.03;cr=c;const M={home:[.0,1,0,0,1],count:[0,.75,0,0,.8],run:[1,1-mode*.62,mode*1.15,inten,1],pause:[.5,.8,mode*.6,0,.45],fin:[.9,1,0,.9,1],end:[.32,.95,0,0,.85]}[state]||[0,0,0,0,0];
      to(g.beat.gain,M[0],.25);to(g.air.gain,M[1],.5);to(g.neo.gain,M[2],.5);to(g.rise.gain,M[3],.3);to(mus.gain,M[4]*.95*vm,.3);to(lp.frequency,state==='pause'?520:state==='end'?5200:18000,.18);to(g.crowd.gain,state==='pause'?0:(state==='end'?.12:c)*vf,state==='end'?1.2:.25)},
    step(p,v){if(!ac||ac.state!=='running')return;const k=Math.floor(p/Math.PI);if(k!==foot){foot=k;const t=ac.currentTime;noise(t,.075,.055*v,k%2?250:300,'lowpass',.6);noise(t+.012,.05,.022*v,1700)}},
    fx(k){if(!ac||ac.state!=='running')return;const t=ac.currentTime;
      if(k==='data'){tm=t-tm.t<.7?{n:Math.min(tm.n+1,9),t}:{n:0,t};bell(t,sc[tm.n]+12,.085)}
      if(k==='five'){noise(t,.07,.5,1500,'bandpass',.7);noise(t+.006,.05,.3,2600)}
      if(k==='jump')[0,2,4].forEach((n,i)=>bell(t+i*.055,sc[n+3]+12,.07));if(k==='ok')[0,3,7,12].forEach((n,i)=>bell(t+i*.08,n+12,.09));
      if(k==='water'){[0,1,2,3].forEach(i=>tone(t+i*.055+Math.random()*.02,420+i*150,.09,.11,'sine',820+i*220,.2));noise(t,.3,.09,3200,'highpass',.5,.05)}
      if(k==='beep'){tone(t,440,.5,.2,'sine',0,.4);tone(t,880,.22,.07)}
      if(k==='gun'){noise(t,.5,.8,1800,'lowpass',.4,.001);noise(t,.09,.6,3800,'highpass',.4,.001);tone(t,180,.2,.5,'sine',48);play(.0);state='run'}
      if(k==='warn'){bell(t,7,.09);bell(t+.14,12,.09)}
      if(k==='fin'){state='fin';noise(t,1.4,.25,5200,'highpass',.4,.01);tone(t,110,1.4,.35,'sine',41);[0,3,7,12,15,19,24].forEach((n,i)=>bell(t+i*.09,n,.11))}}}})();
