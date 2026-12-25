// 실시간 함께 달리기와 공동 순위표: 구글 로그인(Firebase Auth) + Realtime Database
// 다른 사람에게서 받은 값은 믿지 않고 모두 걸러 쓴다
const Net=(()=>{
  const S={ready:false,ok:false,me:null,peers:new Map(),state:{}},cbs=[],desk=window.desktop;let auth,dbx,user=null,room=store0('asan-room')||'open',my=null,off=[],t=0,pend=0,joined='',conn=false,cfg=window.FIREBASE_CONFIG||{},err='',busy=false,capOk=false;
  function store0(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}}
  const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):d,str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').trim().slice(0,n):'';
  const clean=p=>({on:p.v===1&&p.l===1,n:str(p.n,8)||'러너',w:p.w==='m'?'m':'f',c:COURSES.some(c=>c.id===p.c)?p.c:'10k',st:['lobby','run','fin'].includes(p.st)?p.st:'lobby',r:str(p.r,24),s:num(p.s,-50,9000),x:num(p.x,-5,5),vel:num(p.vel,0,24),f:num(p.f,0,3600),e:num(p.e,0,1e9),g:p.g&&typeof p.g==='object'?{id:str(p.g.id,24),c:str(p.g.c,6),left:num(p.g.left,0,12)}:null});
  const change=()=>cbs.forEach(f=>f());
  const leave=()=>{off.forEach(f=>f());off=[];if(my){FB.onDisconnect(my).cancel().catch(()=>{});FB.remove(my).catch(()=>{})}my=null;joined='';S.peers.clear();S.ok=false};
  const join=()=>{if(!user||!dbx||S.state.l!==1){if(joined)leave();return}if(joined===room)return;leave();joined=room;S.me=user.uid;const base='rooms/'+room;my=FB.ref(dbx,base+'/'+user.uid);const L=FB.ref(dbx,base),put=s=>{if(s.key===user.uid)return;const v=s.val();if(!v||typeof v!=='object')return;if(S.peers.size>=30&&!S.peers.has(s.key))return;S.peers.set(s.key,{p:clean(v),at:performance.now()});change()};
    off=[FB.onChildAdded(L,put,e=>{err='방에 들어가지 못했습니다';S.ok=false;change()}),FB.onChildChanged(L,put),FB.onChildRemoved(L,s=>{S.peers.delete(s.key);change()}),FB.onValue(FB.ref(dbx,'.info/connected'),s=>{conn=s.val()===true;S.ok=conn&&!!my;if(conn&&my){FB.onDisconnect(my).remove();push()}change()})]};
  const push=()=>{pend=0;t=performance.now();if(!my||!conn)return;const v={};for(const k in S.state)if(S.state[k]!==null&&S.state[k]!==undefined)v[k]=S.state[k];FB.set(my,v).catch(()=>{})};
  const init=async()=>{try{if(!cfg.apiKey||!cfg.databaseURL||!window.FB){S.ready=true;change();return}const app=FB.initializeApp(cfg);auth=FB.getAuth(app);dbx=FB.getDatabase(app);if(cfg.authEmulator)FB.connectAuthEmulator(auth,cfg.authEmulator,{disableWarnings:true});FB.onAuthStateChanged(auth,u=>{if(user&&!u)leave();user=u;S.ready=true;join();change()})}catch(e){console.error(e);err='서버 설정을 확인해 주세요';S.ready=true;change()}};
  const login=async()=>{if(!auth||busy)return;busy=true;err='';change();try{if(window.Capacitor?.isNativePlatform?.()){const P=Capacitor.Plugins.SocialLogin;if(!capOk){await P.initialize({google:{webClientId:cfg.googleWebClientId,iOSClientId:cfg.googleIosClientId||undefined,iOSServerClientId:cfg.googleWebClientId}});capOk=true}
      const r=await P.login({provider:'google',options:{}}),tk=r?.result?.idToken;if(!tk)throw Error('token');await FB.signInWithCredential(auth,FB.GoogleAuthProvider.credential(tk))}
    else if(desk?.googleLogin){const r=await desk.googleLogin();if(r?.error)throw Error(r.error);await FB.signInWithCredential(auth,FB.GoogleAuthProvider.credential(r.idToken))}else await FB.signInWithPopup(auth,new FB.GoogleAuthProvider())}catch(e){err=/closed|cancel/i.test(e.code||e.message)?'':'로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요'}busy=false;change()};
  addEventListener('beforeunload',()=>{if(my)FB.remove(my)});
  return{S,init,rooms:true,auth:()=>!auth?'none':busy?'busy':user?'in':'out',userName:()=>str(user?.displayName||'',8),login,logout:async()=>{leave();if(auth)await FB.signOut(auth);change()},
    async erase(){if(!user)return;for(const c of COURSES)await FB.remove(FB.ref(dbx,'ranks/'+c.id+'/'+user.uid));leave();try{await FB.deleteUser(user)}catch{await FB.signOut(auth)}},
    room:()=>room,setRoom(v){room=str(v,12).replace(/[.#$\[\]\/\s]/g,'')||'open';store0('asan-room',room);join();change()},
    hint:()=>err||(!auth?'온라인 서버가 아직 연결되지 않은 버전입니다. 혼자 달리기는 그대로 즐길 수 있습니다':!user?'구글 계정으로 로그인하면 친구와 실시간으로 달릴 수 있습니다':!S.ok?'서버에 연결하는 중입니다':S.peers.size?`이 방에 ${[...S.peers.values()].filter(q=>q.p.on).length+1}명이 모였습니다`:'같은 방 이름을 적은 친구를 기다리는 중입니다'),
    noBoard:'순위표를 보려면 구글 계정으로 로그인해 주세요.',upFail:'올리지 못했습니다. 로그인과 인터넷 연결을 확인해 주세요.',
    onChange:f=>cbs.push(f),
    set(p,now){const l=S.state.l;Object.assign(S.state,p);if(S.state.l!==l||(S.state.l===1&&!joined))join();if(!my)return;const w=150-(performance.now()-t);if(now||w<=0){clearTimeout(pend);push()}else if(!pend)pend=setTimeout(push,w)},
    others:()=>[...S.peers].filter(([,q])=>q.p.on).map(([id,q])=>({id,...q})),
    hasBoard:()=>!!user,
    async load(c){const s=await FB.get(FB.query(FB.ref(dbx,'ranks/'+c),FB.orderByChild('t'),FB.limitToFirst(50))),o=[];s.forEach(d=>{const v=d.val()||{};o.push({id:d.key,n:str(v.n,8)||'러너',[c]:num(v.t,0,1e6)})});return o},
    async save(n,c,sec){const ref=FB.ref(dbx,'ranks/'+c+'/'+user.uid),o=(await FB.get(ref)).val(),t=Math.round(sec*10)/10;await FB.set(ref,{n,t:o&&o.t<t?o.t:t,at:FB.serverTimestamp()})},
    uid:async()=>user?.uid||null}})();
