{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const PACE=16,FAST=21,EASY=13,NR=23,DR=touch?(HI?340:270):400,NEAR=62;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
let ren;try{ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch{$('load').textContent='이 브라우저에서는 3D 화면을 열 수 없습니다. 하드웨어 가속을 켜거나 다른 브라우저로 열어 주세요.';throw 0}
// 화질: 일반 모니터에서도 1.5배로 그려 줄여 보여주고, 느린 기기에서만 단계적으로 낮춘다
const hq=()=>store.get('asan-ax-q')==='high';let dpr=touch?Math.min(devicePixelRatio||1,hq()?3:HI?2.25:2):clamp(devicePixelRatio||1,1.5,2);ren.setPixelRatio(dpr);
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.16;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.2,1100),W=new THREE.Group();scene.add(W);
scene.fog=new THREE.Fog('#fff',DR*.42,DR*1.02);
const hemi=new THREE.HemisphereLight('#fff','#888',1),sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?(HI?3072:2048):4096);
Object.assign(sun.shadow.camera,{left:-34,right:34,top:52,bottom:-30,near:1,far:130});sun.shadow.bias=-.0012;sun.shadow.normalBias=.11;sun.position.set(-31,36,-20);sun.target.position.set(0,0,-20);scene.add(hemi,sun,sun.target);

// 하늘
const skyU={top:{value:C('#48f')},hor:{value:C('#fff')},night:{value:0},sun:{value:C('#fff')},uT:windT,cov:{value:.5}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKYF}));sky.renderOrder=-10;scene.add(sky);
// 산 능선
const hills=[0,1].map(k=>{const s=new THREE.Shape(),n=420;s.moveTo(-460,-120);for(let i=0;i<=n;i++){const x=-460+920*i/n;const e=i/6;s.lineTo(x,(k?6:20)+Math.sin(e*.31+k*2)*(k?7:13)+Math.sin(e*.83+k)*(k?4:7)+Math.sin(e*2.1)*2+Math.sin(e*5.3+k)*.8+(R()-.5)*(k?1.5:.7))}s.lineTo(460,-120);const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({fog:false}));m.position.set(0,k?-14:-14,k?-300:-380);m.renderOrder=-9+k;scene.add(m);return m});
// 땅과 도로(잔무늬 질감 포함)
function grain(n,a,b,blade){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#e6e6e6';x.fillRect(0,0,512,512);for(let i=0;i<n;i++){const v=Math.floor(rr(a,b));x.fillStyle=`rgb(${v},${v},${v})`;const s=rr(1,3.2);blade?x.fillRect(R()*512,R()*512,s*.7,s*3.2):x.fillRect(R()*512,R()*512,s,s)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ren.capabilities.getMaxAnisotropy();return t}
const LEN=DR+40,tex=[];let groundM,roadM,walkM;const strips=[];
const surf=(w,sz,o,rep=1)=>{for(const k of['map','normalMap'])if(o[k]){o[k].wrapS=o[k].wrapT=THREE.RepeatWrapping;o[k].repeat.set(w/sz,LEN/sz);tex.push([o[k],sz])}return bend(new THREE.MeshStandardMaterial(o))};
function surfaces(){roadM=surf(10.4,5.2,{map:TX.road,normalMap:TX.road_n,normalScale:new THREE.Vector2(.9,.9),roughness:.88,envMapIntensity:.8});
  {const f=roadM.onBeforeCompile;roadM.onBeforeCompile=q=>{f(q);q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float mc=texture2D(map,vMapUv*.11+.37).g*.6+texture2D(map,vMapUv.yx*.037).g*.4,wt=exp(-pow((abs(abs(vMapUv.x-1.)-.46)-.16)*11.,2.));diffuseColor.rgb*=mix(1.,.62+mc*1.5,.7)*(1.-wt*.13);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness-wt*.2-(1.-mc)*.12;')};roadM.customProgramCacheKey=()=>'road2'}
  walkM=surf(2.6,2.6,{map:(()=>{const t=grain(3000,200,245),x=t.image.getContext('2d');for(let r=0;r<4;r++)for(let c=-1;c<5;c++){const v=R();x.fillStyle=v<.5?`rgba(60,40,30,${v*.28})`:`rgba(255,250,240,${(v-.5)*.3})`;x.fillRect(c*128+(r%2)*64,r*128,128,128);x.strokeStyle='#8f8a84';x.lineWidth=4;x.strokeRect(c*128+(r%2)*64,r*128,128,128)}return t})(),roughness:.85});
  groundM=surf(500,6,{map:TX.gr,roughness:.95,envMapIntensity:.6});groundM.userData.mix={value:0};const f=groundM.onBeforeCompile;groundM.onBeforeCompile=q=>{f(q);q.uniforms.uG2={value:TX.gk};q.uniforms.uMix=groundM.userData.mix;q.fragmentShader='uniform sampler2D uG2;uniform float uMix;\n'+q.fragmentShader.replace('#include <map_fragment>',`vec3 a=texture2D(map,vMapUv).rgb,b=texture2D(map,vMapUv.yx*.27+.3).rgb;vec3 g=a*b*2.3;float lm=smoothstep(.30,.62,b.g*.9+a.g*.15-.02);vec3 lf=texture2D(uG2,vMapUv*1.7).rgb;diffuseColor.rgb=mix(diffuseColor.rgb*g,lf*.95*(.75+.5*b.g),uMix*mix(.55,1.,lm));`)};groundM.customProgramCacheKey=()=>'ground';
  strips.forEach((o,i)=>o.material=[groundM,roadM,walkM,walkM][i]);tiles.forEach(o=>o.material=matFlat)}
{const strip=(w,x,y)=>{const g=new THREE.PlaneGeometry(w,LEN,w>50?50:4,130);g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g);strips.push(o);o.position.set(x,y,28-LEN/2);o.receiveShadow=true;o.frustumCulled=false;scene.add(o)};
strip(500,0,-.08);strip(10.4,0,0);strip(2.6,-6.6,.12);strip(2.6,6.6,.12)}
const NT=Math.ceil(DR/20)+2,tileG=P('tile',0,k=>{for(let z=-8;z<=8;z+=5)k.add(Bx(.13,.02,2.4),'#f7f4e9',0,.02,z,{g:.15});for(const s of[-1,1]){k.add(Bx(.12,.02,20),'#f7f4e9',s*4.6,.02,0,{g:.15});for(let z=-9;z<10;z+=2)k.add(Bx(.26,.24,1.92),'#c9c6bd',s*5.32,.1,z,{j:.1})}k.add(Bx(.1,.02,20),'#2a7de0',-1.6,.022,0,{g:.3})}),tiles=[...Array(NT)].map(()=>{const o=mesh(tileG,matFlat,false);scene.add(o);return o});

// 떠다니는 입자(낙엽·김·빛) 와 터지는 입자
const Q=new THREE.Object3D(),amb=new THREE.InstancedMesh(new THREE.CircleGeometry(.17,7,.4,2.34),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,opacity:.95}),touch&&!HI?110:190);amb.frustumCulled=false;scene.add(amb);
const aP=[...Array(amb.count)].map(()=>({x:rr(-20,20),y:rr(0,13),z:rr(-70,8),s:rr(.6,1.5),r:R()*6}));
const bst=new THREE.InstancedMesh(Pl(.17,.11),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),260);bst.frustumCulled=false;scene.add(bst);
const bP=[...Array(260)].map(()=>({l:0}));let bi=0;for(let i=0;i<260;i++)bst.setColorAt(i,C('#fff'));
const burst=(x,y,z,c,n=9)=>{const col=C(c);for(let i=0;i<n;i++){const p=bP[bi];Object.assign(p,{x,y,z,vx:(Math.random()-.5)*8,vy:Math.random()*7,vz:(Math.random()-.5)*8-4,l:G0.state==='fin'?1.8:.6});bst.setColorAt(bi,col);bi=(bi+1)%260}bst.instanceColor.needsUpdate=true};
// 하늘을 구워 반사와 간접광으로 쓴다
const pm=new THREE.PMREMGenerator(ren),envS=new THREE.Scene();let envT=null,envK='',envW=0;envS.add(new THREE.Mesh(sky.geometry,sky.material));
function env(dt){envW-=dt;const k=Math.round(G0.dist/18);if(k===envK||envW>0)return;envK=k;envW=.7;const n=pm.fromScene(envS,.02,1,900);if(envT)envT.dispose();envT=n;scene.environment=n.texture}
const fx=HI&&ren.capabilities.isWebGL2&&(ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'))?makePost(ren):null;let fxOn=true;if(fx)fx.sun=skyU.sun.value;const draw=()=>fx&&fxOn?fx.render(scene,cam,U.night.value):ren.render(scene,cam);
const steamM=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<26;i++){const X=64+rr(-26,26),Y=64+rr(-26,26),q=rr(14,34),g=x.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,'#ffffff22');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128)}return bend(new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.55,depthWrite:false}))})();
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#2fb4ff26');g.addColorStop(1,'#2fb4ff00');x.fillStyle=g;x.fillRect(0,0,64,64);return bend(new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}))})();

// ---------- 러너 ----------
let me,pack=[],kit=[],who=store.get('asan-ax-who')||'f';const mine={};
const pk=(k,ch,x)=>({ch,kind:k,...x});
const PE={top:'#2c4fb0',trim:'#f3f5f8',short:'#1d2a54',back:'학생부',shoe:'#fff'},PE2={top:'#2f7d5c',trim:'#f3f5f8',short:'#1f3d33',back:'학생부',shoe:'#fff'},EN={top:'#df6f2a',trim:'#2c3442',short:'#33465e',hiv:1,shoe:'#5b5f66'};
const CR=(top,trim='#fff',short='#15181f',back='러닝크루')=>({top,trim,short,back});
// [이름, 모습] 사람 여덟 명의 얼굴과 체형을 옷과 장비로 나눠 입힌다
const CAST=[['지우 학생',pk('long','f2',{...PE})],['민준 학생',pk('long','m3',{...PE})],['서연 학생',pk('long','f3',{...PE2})],['도윤 학생',pk('long','m1',{...PE2})],['하은 학생',pk('tee','f1',{...PE,trim:'#ffc917'})],['시우 학생',pk('tee','m2',{...PE2,trim:'#ffc917'})],['유나 대학생',pk('tee','f3',{...CR('#6b50c4','#fff','#1b1f2b','대학부'),watch:1})],['준호 대학생',pk('tee','m3',{...CR('#6b50c4','#fff','#1b1f2b','대학부'),glasses:'#20242c'})],['채원 대학생',pk('race','f2',CR('#6b50c4','#fff','#1b1f2b','대학부'))],
 ['현우 엔지니어',pk('long','m2',{...EN,helmet:'#ffd21f'})],['은지 엔지니어',pk('long','f1',{...EN,helmet:'#fff'})],['태호 엔지니어',pk('long','m4',{...EN,helmet:'#fff'})],['소영 연구원',pk('tee','f4',{...CR('#eef1f5','#2a7de0','#2b3a57','AX연구'),ink:'#1d2a54'})],['재민 연구원',pk('tee','m1',{...CR('#eef1f5','#2a7de0','#2b3a57','AX연구'),ink:'#1d2a54',watch:1})],['미경 시민',pk('tee','f4',{...CR('#d9588f','#fff','#22252d','아산'),cap:'#fff'})],['상철 시민',pk('race','m4',{...CR('#2f8a4e','#fff','#20242c','아산'),hair:'#b9b4ae',cap:'#20242c'})],['영숙 시민',pk('long','f4',{...CR('#e8833a','#fff','#2a2f3a','아산'),hair:'#c9c4be',h:.96})],['동훈 시민',pk('tee','m2',CR('#1795b5','#fff','#1b1f2b','아산'))],['수빈 크루',pk('race','f3',{...CR('#ffc21a','#101c3f'),ink:'#101c3f',glasses:'#b3402a'})],['건우 크루',pk('race','m1',{...CR('#ffc21a','#101c3f'),ink:'#101c3f'})],['나래 크루',pk('race','f1',{...CR('#ffc21a','#101c3f'),ink:'#101c3f',watch:1})],['정민 선수',pk('race','m2',{...CR('#14181f','#19c8ff','#14181f','선수'),glasses:'#1d3a5f',watch:1})],['가람 선수',pk('race','f2',{...CR('#1f4fa8','#ffc917','#14181f','선수'),glasses:'#20242c'})]];
function people(){pack=CAST.map(([n,o],i)=>{const r=human({...o,bib:String(1001+i*37),tag:n,seed:i,shoe:o.shoe||['#fff','#ff6a3c','#c8f53a','#5fd0ff','#ffd23a'][i%5]});scene.add(r);r.u={n,i,base:15.7+((i*7)%NR)/NR*3.3,s:0,x:0,hx:0,v:0,p:i*1.7};return r});kit=crowdKit();G0.pack=pack;choose(who)}
function choose(w){who=w;if(!mine[w]){mine[w]=human({ch:w==='f'?'f1':'m1',kind:'race',top:'#f7f8fa',trim:'#d8341f',short:'#15181f',bib:'2026',back:'아산',ink:'#d8341f',shoe:'#ff5a2c',watch:1,glasses:w==='m'?'#20242c':0});scene.add(mine[w])}for(const k in mine)mine[k].visible=k===w;me=mine[w];store.set('asan-ax-who',w);for(const k of['f','m'])$('w'+k).setAttribute('aria-checked',k===w)}

// ---------- 코스 배치 ----------
const G0={state:'load',dist:0,items:[],live:[],batch:new Map(),ims:[],zones:[],idx:0,course:COURSES[0],t:0};window.__game=G0;
const at=(s,x,make,o={})=>G0.items.push({s,x,make,...o});
const inst=(s,x,geo,ry=0,y=0)=>{let b=G0.batch.get(geo);if(!b)G0.batch.set(geo,b=[]);b.push({s,x,y,ry})};
const stand=(s,side,off,geo,ry=0,y=0)=>inst(s,side*off,geo,(side<0?1:-1)*Math.PI/2+ry*side,y);
const post=(s,side,off,txt,w,h,y,o={})=>at(s,side*off,()=>{const m=sign(txt,w,h,o);m.position.y=y;m.rotation.y=-side*(o.t??.25);return m});
const steam=(s,x,y,sc=1)=>at(s,x,()=>{const g=new THREE.Group();for(let i=0;i<5;i++){const m=new THREE.Mesh(cache.puff||(cache.puff=Pl(3.2,3.2)),steamM);m.frustumCulled=false;g.add(m)}return g},{upd:(o,t)=>o.children.forEach((m,i)=>{const k=(t*.28+i/5)%1;m.position.set(Math.sin(t+i*2)*.5*k,y+k*5*sc,i*.3);m.scale.setScalar(sc*(.35+Math.sin(k*3.14)*1.1))})});
const gate=(s,name,c1,c2,fg)=>{at(s,0,()=>{const g=new THREE.Group(),b=sign(name,10.4,1.7,{bg:c1,fg});g.add(mesh(G.arch(c1,c2)));b.position.set(0,8.1,.86);g.add(b);return g})};
const cheer=(s,n,sp=1.1,stu=.55)=>{if(n>3)G0.zones.push([s-n*sp,s+1]);if(LITE)n=Math.ceil(n*.6);for(let i=0;i<n;i++)for(const d of[-1,1])if(R()<.88){const st=R()<stu,q=kit[st?V(6):6+V(6)];inst(s-i*sp*(LITE?1.6:1)+rr(-.25,.25),d*(R()<.75?rr(5.95,6.5):rr(6.9,7.5)),q,Math.PI-d*1.15+rr(-.3,.3),.12)}};
const SHOPS=['온천탕','국밥','칼국수','약국','족욕카페','떡집','한과','분식','온양시장','찻집'];
const signGeo=(n,b)=>{const k='sg'+n+b[0];if(!PG[k]){const m=sign(n,5.4,.66,{bg:b[0],fg:b[1]}),g=m.geometry.clone();g.translate(0,.33,0);g.userData.mats=m.material;PG[k]=g}return PG[k]};
function decorate(sA,sB){
  seed=20261224;const near=(s,km,r)=>Math.abs(s-sAt(km))<r;
  for(let s=sA-14;s<sB+215;s+=9){const g=segAt(s),j=rr(-1.5,1.5),i=Math.round((s-g.s0)/9);
    for(const d of[-1,1]){const S=s+j;const tf={onsen:'grass',ginkgo:'dry',shrine:'grass',field:'dry',town:'grass',maeng:'dry',oeam:'dry',disp:'grass',disp2:'grass',chip:'grass'}[g.id];if(g.id!=='onsen'||d<0&&s<62){const w=['maeng','oeam'].includes(g.id);inst(s,d*(w?7.75:9.7),G.turf(tf),Math.PI/2);if(!w)inst(s+4.5,d*13,G.turf(tf),Math.PI/2)}
      if(g.id==='onsen'){if(d<0&&s<62){if(i%2)stand(S,d,rr(8.5,9.5),G.tree(['#e8862f','#d9632a','#f0a63c'],'aut'));continue}
        if(i%7===3&&d>0){stand(S,d,12,G.spa(),-.5);steam(S,d*12,1,1.2)}else{{const X=rr(12.6,13.6),ry=(d<0?1:-1)*Math.PI/2-.12*d,n=pick(SHOPS),b=pick([['#f3f1ea','#23406e'],['#23406e','#fff'],['#b5342a','#fff'],['#f0c22c','#222'],['#2f6b52','#fff']]);inst(S,d*X,G.shop(),ry);inst(S-Math.cos(ry)*3.8,d*X+Math.sin(ry)*3.8,signGeo(n,b),ry,2.82)}if(R()<.75)post(S-.5,d,9.6,pick(SHOPS),.95,3.6,rr(4.6,6),{v:1,bg:pick(['#d8341f','#1f5fa8','#ffc917','#2f7d62']),fg:'#fff',t:.05});if(i%3===0)steam(S,d*rr(9,11),8)}
        if(i%3===1)stand(S,d,7.9,G.lamp())}
      if(g.id==='ginkgo'){stand(S,d,6.9,G.ginkgo(0),rr(-2,2),.1);if(i%2)stand(S+4,d,9.8,G.ginkgo(0),rr(-2,2));if(d<0&&i%3===0){stand(S,d,rr(15,24),G.ginkgo(0));stand(S+3,d,rr(13,18),G.bush(['#d99a2c','#b9862e'],'gk'))}if(d>0){inst(s,36,G.river());if(i%2===0)inst(s,36,G.river());if(i%3===0)stand(S,d,7.9,G.bench());stand(S,d,12.2,G.grass(['#e2c078','#d4a850'],'reed'))}}
      if(g.id==='shrine'){if(!(d<0&&near(s,5.62,20))){stand(S,d,rr(9,13),G.pine(),rr(-2,2));stand(S+4,d,rr(15,26),G.pine(),rr(-2,2))}if(i%3===0)stand(S,d,7.9,G.stonelamp());if(i%2)stand(S+2,d,rr(8,12),G.bush(['#4f8a43','#62a04c'],'sh'));if(i%4===2)stand(S,d,rr(10,15),G.tree(['#d8432a','#e8662f','#c9331f'],'map'))}
      if(g.id==='field'){stand(S,d,18.5,G.rice(),Math.PI/2);stand(S,d,36.5,G.rice(),Math.PI/2);if(i%5===0)stand(S,d,8.6,G.pole(),1.57);if(i%6===2)stand(S,d,9.4,G.bale());if(i%9===4)at(s,d*31,()=>mesh(G.greenhouse()));if(i%2)stand(S,d,8.6,G.grass(['#a7b24a','#cdb653'],'fld'))}
      if(g.id==='disp'||g.id==='disp2'){if(i%4===(d<0?0:2))stand(s,d,25,G.fab());stand(s,d,8.6,G.fence());if(i%4===1)stand(S,d,11,G.tree(['#3f6f8a','#4a7f8f'],'nt'));if(i%3===2)stand(S,d,7.9,G.lamp());if(i%5===3)at(S,d*11.5,()=>robot(),{upd:(o,t)=>o.userData.upd(t)})}
      if(g.id==='town'){if(!(d>0&&near(s,21.9,24))){if(i%2===0)stand(S,d,rr(17,20),G.apt(),-.2);if(i%2)stand(S,d,rr(30,36),G.apt(),-.2);stand(S,d,8.4,G.tree(['#f09ab5','#8fb85a','#f2b84a'],'tw'))}if(i%3===1)stand(S,d,7.9,G.lamp())}
      if(g.id==='chip'){if(i%4===(d<0?1:3))stand(s,d,26,G.fab());stand(s,d,8.8,G.fence());if(i%8===2)stand(S,d,13,i%16===2?G.wafer():G.chip(),-1);if(i%4===0)stand(S,d,10.6,G.bush(['#2f7f78','#3f9a86'],'cp'));if(i%6===5)at(S,d*12,()=>robot(),{upd:(o,t)=>o.userData.upd(t)})}
      if(g.id==='maeng'){const h=near(s,35.08,20);if(!(h&&d<0)){if(i%5===2)stand(S,d,16,G.hanok(0),-.45);else stand(S,d,rr(10,14),R()<.5?G.pine():G.tree(['#e0a02c','#d9762a','#a9a040'],'mg'),rr(-2,2));if(i%2)stand(S+3,d,rr(17,27),G.tree(['#e0a02c','#d9762a','#a9a040'],'mg'))}stand(s,d,8.5,G.wall(1))}
      if(g.id==='oeam'){stand(s,d,8.5,G.wall(0));if(i%2===0)stand(S,d,14.5,R()<.8?G.choga():G.hanok(0),-.45);else{stand(S,d,rr(10.3,11.5),G.persimmon());stand(S+2,d,rr(20,28),R()<.6?G.choga():G.tree(['#c9602a','#d98a2c'],'oe'),-.4)}if(i%7===3)stand(S,d,10.6,G.jars(),-.5);if(i%9===5)stand(S,d,7.3,G.totem(),-1.1);if(i%6===4)steam(S,d*15,4.4,.7)}
    }
    if(g.id==='disp'&&i%5===0)inst(s,0,G.frame('#48dcff'));if(g.id==='disp2'&&i%6===0)inst(s,0,G.frame('#c07bff'));
    if(i%5===0)for(const d of[-1,1]){if(g.id==='ginkgo'&&d>0){inst(s,100,G.skyline(),-1.2);continue}const kc={onsen:['#a9803c','#c98a35','#8f9a4a'],ginkgo:['#c9992c','#e0ae32','#a98f3a'],shrine:['#5c8f48','#3f7a42','#c9602f'],field:['#7f9a45','#a58f3c','#c98a35'],town:['#6f9a5a','#8fb060','#d99aa8'],maeng:['#a9923a','#c97f2e','#7f8f42'],oeam:['#a8702f','#c9602a','#8a7a38']}[g.id];if(kc)inst(s+rr(-15,15),d*rr(82,120),G.knoll(g.id,kc),R()*.8);else inst(s,d*rr(75,90),G.skyline(),d*1.4)}
  }
  const c=SEGS.find(g=>g.id==='chip');for(let s=c.s0+10;s<c.s1;s+=20)inst(s,0,G.rail());
  for(let s=c.s0+20;s<c.s1;s+=26)for(const x of[-2.6,2.6])at(s,x,()=>mesh(G.oht(),matFlat,false),{upd:(o,t,it)=>{o.position.z=-it.s-(x<0?1:-1)*((t*9*U.lit.value)%26)}});
  for(let s=sA+40;s<sB;s+=125){const g=segAt(s);if(!['shrine','maeng','oeam','ginkgo'].includes(g.id))inst(s,0,G.cross());inst(s-16,-3.1,G.arrow());inst(s-16,3.1,G.arrow(),0)}
  for(let s=sA+60;s<sB;s+=230)for(let i=0;i<14;i++)inst(s+i*2.1,(s%460<230?1:-1)*5.05,G.cone1());
  for(let s=sA+70;s<sB;s+=95)for(const d of[-1,1])if(R()<.8)at(s,d*7.7,()=>{const g=new THREE.Group(),b=sign(pick(['아산 AX 마라톤','제조 AX 전환','온양온천','이순신의 도시 아산']),.95,3.3,{v:1,...pick([{bg:'#1f5fa8',fg:'#fff'},{bg:'#fff',fg:'#1f5fa8'},{bg:'#ffc917',fg:'#101c3f'}])});b.position.set(-d*.55,3.4,0);g.add(mesh(G.bpole()),b);return g});
  // 명소
  const S=sAt;at(34,-19,()=>{const g=new THREE.Group(),m=mesh(G.station()),b=sign('온양온천역',11,1.7,{bg:'#1f4fa8',fg:'#fff'});b.position.set(0,10,4.75);g.add(m,b);g.rotation.y=.95;return g});
  gate(S(2.15)+6,'은행나무길','#ffc917','#fff','#101c3f');at(S(5.5)+24,0,()=>mesh(G.hongsal()));
  at(S(5.5)+48,-20,()=>{const g=new THREE.Group(),m=mesh(G.shrine()),b=sign('현충사',3,1.1,{bg:'#14213a',fg:'#f3d27a'});b.position.set(0,6.2,4.35);g.add(m,b);g.rotation.y=.8;return g});
  gate(S(11.6),'탕정 디스플레이','#101c3f','#19c8ff','#fff');gate(S(14.05),'예지 보전 라인','#3a2a78','#c07bff','#fff');gate(S(23.7),'배방 반도체','#0c3a44','#5fffe0','#fff');
  at(S(21.9)+34,21,()=>{const g=new THREE.Group(),m=mesh(G.station()),b=sign('탕정역',9,1.7,{bg:'#1f4fa8',fg:'#fff'});b.position.set(0,10,4.75);g.add(m,b);g.rotation.y=-.95;return g});
  gate(S(34)-12,'맹씨행단','#7a3b26','#e9d9b8','#fff');at(S(35.08),-17,()=>{const m=mesh(G.hanok(1));m.rotation.y=.85;return m});for(const q of[-14,13])inst(S(35.08)+q,-13.8,G.ginkgo(1));
  gate(S(37.2),'외암민속마을','#8a4a22','#e8b95a','#fff');
  for(const p of PLACES)if(S(p.km)>sA+30&&S(p.km)<sB-20)cheer(S(p.km)+24,12);for(let s=sA+130;s<sB-60;s+=150)if(!PLACES.some(p=>Math.abs(S(p.km)+30-s)<45))cheer(s,6,1.2,.9);
  for(let km=5;km<=40;km+=5)if(km!==5||sA<S(4))post(S(km),1,6.4,km+'km',1.7,1,2.3,{bg:'#101c3f',fg:'#ffc917'});
}
const dataAt=(s,x,y=1)=>{G0.pts++;at(s,x,()=>{const g=new THREE.Group(),m=mesh(G.data()),h=new THREE.Mesh(cache.hq||(cache.hq=Pl(1.7,1.7)),halo);h.frustumCulled=false;g.add(m,h);g.position.y=y;return g},{type:'data',upd:(o,t,it)=>{o.children[0].rotation.y=t*3+it.s;o.position.y=y+Math.sin(t*4+it.s)*.1}})};
const MISS={disp:{n:'AI 비전 검사 드론',h:'드론과 나란히 달리면 AX 전환율이 오릅니다',f:'카메라와 AI가 화면 불량을 찾아냅니다.'},disp2:{n:'예지 보전 로봇',h:'네발 로봇과 나란히 달리세요',f:'센서 신호를 읽어 고장 나기 전에 고칩니다.'},chip:{n:'자율 물류 로봇',h:'운반 로봇과 나란히 달리세요',f:'로봇이 스스로 길을 찾아 반도체 자재를 나릅니다.'}};
function course(sA,sB){seed=Math.floor(Math.random()*1e6)+11;G0.pts=0;G0.ms=[];
  for(const g of SEGS)if(MISS[g.id]){const a=Math.max(g.s0+30,sA+50),b=Math.min(g.s1,sB)-25;if(b-a>90)G0.ms.push({id:g.id,a,b,s:a,sync:0,st:0})}G0.pts+=G0.ms.length*45;
  for(let s=sA+70;s<sB-50;s+=rr(58,80)){const x=rr(-2.6,2.6),a=rr(-1,1);for(let i=0;i<7;i++)dataAt(s+i*3.4,clamp(x+a*Math.sin(i*.55)*2,-3.9,3.9))}
  for(let s=sA+190;s<sB-60;s+=210){const d=pick([-1,1]);for(let k=0;k<4;k++)at(s+k*2.2,d*4.45,()=>{const m=mesh(G.water());m.rotation.y=Math.PI/2;return m},{type:'water',k:s});post(s-4,d,6.2,'급수대',2,.8,2.6,{bg:'#1f8fd8',fg:'#fff'})}}
function batches(){for(const m of G0.ims){W.remove(m.n,m.f);m.n.dispose();m.f.dispose()}G0.ims=[];const e=new THREE.Object3D();
  for(const [geo,l] of G0.batch){l.sort((a,b)=>a.s-b.s);const all=new Float32Array(l.length*16),S=l.map(q=>q.s);l.forEach((q,i)=>{e.position.set(q.x,q.y,-q.s);e.rotation.set(0,q.ry,0);e.updateMatrix();e.matrix.toArray(all,i*16)});
    const mx=(w)=>{let b=0,m=1;for(let i=0;i<S.length;i++){while(S[i]-S[b]>w)b++;m=Math.max(m,i-b+1)}return m+1},mk=(n,sh)=>{const o=new THREE.InstancedMesh(geo,geo.userData.mats||matFlat,n);o.castShadow=sh;o.receiveShadow=true;o.frustumCulled=false;o.count=0;W.add(o);return o};
    G0.ims.push({S,all,n:mk(mx(NEAR+36),geo!==PG.rv0),f:mk(mx(DR),false),a:0,b:0,c:0,k:''})}}
function windowed(){for(const m of G0.ims){const d=G0.dist,S=m.S;while(m.a<S.length&&S[m.a]<d-34)m.a++;while(m.b<S.length&&S[m.b]<d+NEAR)m.b++;while(m.c<S.length&&S[m.c]<d+DR-2)m.c++;if(m.b<m.a)m.b=m.a;const k=m.a+','+m.b+','+m.c;if(k===m.k)continue;m.k=k;
  const put=(o,a,b)=>{o.count=b-a;o.visible=b>a;if(b>a){o.instanceMatrix.array.set(m.all.subarray(a*16,b*16));o.instanceMatrix.needsUpdate=true}};put(m.n,m.a,m.b);put(m.f,m.b,m.c)}}
let pal=null;
function build(c){for(const o of G0.live)W.remove(o.o);if(pal){scene.remove(pal);pal=null}G0.items=[];G0.live=[];G0.batch=new Map();G0.zones=[];G0.idx=0;
  const sA=c?sAt(c.a):0,sB=c?sAt(c.b):TOTAL;G0.sA=sA;G0.sB=sB;decorate(sA,sB+(DR-215));
  if(c){course(sA,sB);gate(sA+9,'출발','#d8341f','#fff','#fff');cheer(sA+18,16);gate(sB,'결승','#ffc917','#d8341f','#101c3f');cheer(sB+4,22);at(sB,0,()=>{const m=sign('아산 AX 마라톤     FINISH     아산 AX 마라톤',10.2,.3,{bg:'#d8341f',fg:'#fff'});m.position.y=1.28;return m},{upd:o=>{if(o.visible&&(G0.dist>=G0.sB-.3||field().some(r=>r.u.s>=G0.sB))){o.visible=false;if(G0.dist>=G0.sB-1)for(let i=0;i<6;i++)burst(rr(-4,4),1.3,-.4,pick(['#d8341f','#fff']),7)}}})}
  G0.items.sort((a,b)=>a.s-b.s);batches()}

// ---------- 진행 ----------
let last=0,px=0,phase=0,speed=0,stam=100,tired=0,sim=0,gained=0,got=0,five=0,fiveZ=null,wk=null,nextP=0,cardT=0,popT=0,cnt=0,sel=COURSES[0],finT=0,rank=NR+1,best=0,draft=0,drT=0,over=0,syncOn=0;
const inp={l:0,r:0,u:0,d:0};
const VIEWS=['자동','뒤에서','옆에서','하늘에서','러너 시점'];let view=0,cy=0,cd=9.5,ch=4,cl=1.9,cf=0,ly=0,lp=0,lookT=0,scT=0,scK=0,sc=null;
const fmt=s=>{s=Math.round(s);return Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const pop=(a,b='',t=1.6)=>{$('pop').textContent=a;if(b){const s=document.createElement('small');s.textContent=b;$('pop').append(s)}$('pop').classList.add('on');popT=t};
const card=(a,b,ax)=>{$('card').firstElementChild.textContent=a;$('card').lastElementChild.textContent=b;$('card').className=ax?'on ax':'on';cardT=7.5};
const axRate=()=>Math.min(100,Math.round(gained/(G0.pts*.82)*100));
const field=()=>MP.on?[...pack.slice(0,Math.max(0,NR+1-MP.H)),...MP.mates.values()]:pack;
const order=()=>[...field().map(r=>({n:r.u.n,s:r.u.s,t:r.u.t})),{n:'나',s:G0.dist,me:1}].sort((a,b)=>b.s-a.s);
const fade=()=>{const e=$('fade');e.style.transition='none';e.style.opacity=1;void e.offsetWidth;e.style.transition='opacity .7s';e.style.opacity=0};
// ---------- 함께 달리기 ----------
const MP={mode:store.get('asan-ax-mode')==='multi'?'multi':'solo',on:false,id:'',H:1,mates:new Map(),gun:0,go:null,seen:new Set(),nick:store.get('asan-ax-nick')||'',e:0,sync:0};G0.MP=MP;
const raceT=()=>MP.gun?(performance.now()-MP.gun)/1000:0,hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
// 여럿이 달릴 때 나머지 선수는 시간만으로 위치가 정해져 모두의 화면에서 같다
const aiAt=(u,T)=>u.s0+(u.base+.55)*(T-1.3*(1-Math.exp(-T/1.3)))+4.5*(Math.sin(T*.21+u.p*2.1)-Math.sin(u.p*2.1));
const KIT=['#1795b5','#6b50c4','#e8833a','#2f8a4e','#d9588f','#c9402c','#2c4fb0','#14181f'];
function mate(id,p){const h=hash(id),r=human({ch:p.w==='m'?['m1','m2','m3'][h%3]:['f1','f2','f3'][h%3],kind:'race',top:KIT[h%8],trim:'#fff',short:'#15181f',bib:String(2000+h%900),back:p.n,shoe:['#c8f53a','#5fd0ff','#ffd23a'][h%3],tag:p.n,tagc:'#d8341f',watch:1});scene.add(r);r.u={peer:id,n:p.n,s:G0.sA,x:0,hx:0,v:0,p:h%7,base:17,t:0};return r}
function mateMove(r,dt,st){const q=Net.S.peers.get(r.u.peer),u=r.u;if(st==='count'||!q){u.v*=.98;u.s+=q?0:u.v*dt;return}const T=G0.sA+q.p.s+q.p.vel*Math.min(1.2,(performance.now()-q.at)/1000),e=T-u.s;u.v=q.p.vel;if(Math.abs(e)>25)u.s=T;else u.s+=q.p.vel*dt+e*Math.min(1,dt*3.2);u.x+=(q.p.x-u.x)*Math.min(1,dt*5);if(q.p.e&&q.p.e!==u.e){if(u.e!==undefined){pop(u.n+' : 파이팅!','',1.3);Snd.fx('ok')}u.e=q.p.e}}
function mpStep(dt,st){if(!MP.on||st==='home')return;for(const q of Net.others())if(q.p.r===MP.id&&!MP.mates.has(q.id)){const m=mate(q.id,q.p);m.u.x=q.p.x;MP.mates.set(q.id,m)}MP.H=Math.max(MP.H,1+MP.mates.size);
  if((MP.sync-=dt)<0){MP.sync=.15;Net.set({st:st==='fin'?'fin':'run',s:Math.round((G0.dist-G0.sA)*10)/10,x:Math.round(px*100)/100,vel:st==='count'?0:Math.round(speed*10)/10,...(st==='count'&&MP.go?{g:{...MP.go,left:Math.max(0,cnt)}}:{g:null})})}
  if(st==='count')for(const q of Net.others())if(q.p.g&&q.p.g.c===sel.id&&q.p.g.id<MP.id){MP.id=q.p.g.id;Net.set({r:MP.id},1)}}
function launch(id,left){MP.seen.add(id);MP.next={id,left};begin()}
const cheerAll=()=>{if(MP.on&&G0.state==='run'&&performance.now()-(MP.lastE||0)>1500){MP.lastE=performance.now();MP.e++;Net.set({e:MP.e},1);pop('파이팅!','',.8);Snd.fx('ok')}};
function lobby(){const L=$('lobby'),m=MP.mode==='multi';$('mSolo').setAttribute('aria-checked',!m);$('mMulti').setAttribute('aria-checked',m);L.hidden=!m;$('desc').hidden=m;const o=Net.others();$('go').textContent=m?(o.some(q=>q.p.st==='lobby'&&q.p.c===sel.id)?'다 함께 출발하기':'출발하기'):'출발하기';
  if(!m)return;$('lstat').textContent=!Net.S.ready?'연결하는 중입니다':Net.hint();const au=Net.auth();$('gin').hidden=!['out','busy'].includes(au);$('gin').disabled=au==='busy';$('gin').lastElementChild.textContent=au==='busy'?'브라우저에서 로그인해 주세요':'Google 계정으로 로그인';for(const e of document.querySelectorAll('.inonly'))e.hidden=au!=='in';if(au==='in'&&!MP.nick&&Net.userName()){MP.nick=Net.userName();$('nick').value=MP.nick;Net.set({n:MP.nick})}
  $('lpeople').replaceChildren(...[{n:(MP.nick||'나')+' (나)',c:sel.id,st:'lobby'},...o.map(q=>q.p)].slice(0,12).map(p=>{const d=document.createElement('li'),b=document.createElement('b');b.textContent=p.n;d.append(b,' '+(p.st==='lobby'?COURSES.find(c=>c.id===p.c).n+' 대기':'달리는 중'));return d}))}
function announce(){Net.set({v:1,l:MP.mode==='multi'?1:0,n:MP.nick||'러너',w:who,c:sel.id,st:'lobby',r:'',s:0,x:0,vel:0,f:0,g:null},1);lobby()}
Net.onChange(()=>{if(G0.state!=='home'&&G0.state!=='end'){return}if(G0.state==='end'&&MP.on)board();if(MP.mode==='multi'&&G0.state==='home'){for(const q of Net.others()){const g=q.p.g;if(g&&g.c===sel.id&&g.id&&!MP.seen.has(g.id)&&g.left>.8){launch(g.id,g.left);return}}lobby()}});
function mpBegin(){for(const m of MP.mates.values())scene.remove(m);MP.mates.clear();MP.on=MP.mode==='multi'&&Net.S.ok;MP.H=1;MP.gun=0;MP.go=null;MP.f=0;if(!MP.on){MP.next=null;return}
  const n=MP.next||{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),left:6.6};MP.next=null;MP.seen.add(n.id);MP.id=n.id;MP.go={id:n.id,c:sel.id};cnt=n.left;Net.set({v:1,l:1,n:MP.nick||'러너',w:who,c:sel.id,st:'run',r:n.id,s:0,vel:0,f:0,g:{...MP.go,left:cnt}},1);
  const ids=[Net.S.me||'',...Net.others().map(q=>q.id)].sort(),k=ids.indexOf(Net.S.me||'');px=clamp(-2.6+k*1.3,-4,4);Net.set({x:px},1);pack.forEach((r,i)=>{const u=r.u;u.s0=u.s=G0.sA-2.4-Math.floor(i/4)*1.9;u.x=u.hx=-3.6+(i%4)*2.3+(Math.floor(i/4)%2)*.6})}
function begin(){fade();Snd.start();last1=0;snapUrl='';build(sel);G0.course=sel;G0.dist=G0.sA;px=.6;sim=gained=got=five=over=finT=speed=tired=draft=drT=0;fiveZ=wk=null;stam=100;U.lit.value=.15;rank=NR+1;best=99;for(const k in inp)inp[k]=0;
  nextP=PLACES.findIndex(p=>p.km>=sel.a-1e-6);$('home').hidden=$('end').hidden=$('paused').hidden=true;$('hud').hidden=false;$('card').className='';$('count').textContent='';cnt=3.6;G0.state='count';$('fight').hidden=!(MP.mode==='multi'&&Net.S.ok);G0.last='';cy=.9;cd=13;ch=5;scT=6;sc=null;
  pack.forEach((r,i)=>{const j=(i*5)%NR;r.u.s=G0.dist+7.2-Math.floor(j/4)*1.9;r.u.x=r.u.hx=-3.6+(j%4)*2.3+(Math.floor(j/4)%2)*.6;r.u.v=0;r.u.t=0});mpBegin();bg();document.activeElement?.blur()}
function home(){fade();for(const m of MP.mates.values())scene.remove(m);MP.mates.clear();MP.on=false;setTimeout(announce,0);G0.state='home';Snd.home();$('hud').hidden=$('end').hidden=$('paused').hidden=true;$('home').hidden=false;build(null);G0.dist=sAt(2.35);speed=8;px=0;pack.forEach((r,i)=>{r.u.s=G0.dist+[2.6,-1.4,4.6,-3.6,6.8,9,-6][i%7]+(i>6?i*3.4:0);r.u.x=[-1.9,2,1.8,-2.3,-.6,2.6,.6][i%7]});opts()}
function pause(v){if(MP.on&&['run','count'].includes(G0.state)){$('paused').hidden=!v;if(v)$('resume').focus();return}if(v&&(G0.state==='run'||G0.state==='count')){G0.was=G0.state;G0.state='pause';$('paused').hidden=false;Snd.stop();$('resume').focus()}else if(!v&&G0.state==='pause'){G0.state=G0.was;$('paused').hidden=true;Snd.resume(G0.state);document.activeElement?.blur()}}
function finish(){if(MP.on){MP.f=raceT();Net.set({st:'fin',f:Math.round(MP.f*100)/100,s:Math.round((G0.dist-G0.sA)*10)/10},1)}$('card').classList.remove('on');G0.state='fin';finT=0;G0.final=order();G0.fr=G0.final.findIndex(q=>q.me)+1;Snd.fx('fin');pop(G0.fr+'위로 완주!','',3);for(let i=0;i<5;i++)burst(rr(-3,3),4,-2,pick(['#ffc917','#d8341f','#19c8ff']),16)}
let last1=0,snapUrl='',snapAsk=0,slow=1;
function showEnd(){fade();Snd.end();{const A=window.desktop?.achieve,ms=G0.ms||[];if(A){A('FIRST_FINISH');A('FINISH_'+sel.id.toUpperCase());if(MP.on&&MP.mates.size)A('RUN_TOGETHER');if(axRate()>=90)A('AX_90');if(five>=20)A('HIGH_FIVE_20');if(ms.length&&ms.every(m=>m.sync/(m.b-m.a)>.7))A('ROBOT_FRIEND')}}$('photo').hidden=!snapUrl;if(snapUrl)$('photo').firstElementChild.src=snapUrl;$('end').dataset.rank=G0.fr<4?G0.fr:0;const k='asan-ax-'+sel.id,b=+store.get(k)||0,rec=!b||sim<b;if(rec)store.set(k,sim.toFixed(1));$('hud').hidden=true;$('end').hidden=false;$('end').scrollTop=0;
  $('eCourse').textContent=`${sel.n} ${(sel.b-sel.a).toFixed(1)}km, 기록 ${fmt(sim)}`;$('eTime').textContent=`${G0.fr}위`;$('eBest').textContent=rec?(b?`이전 기록 ${fmt(b)}을 넘어선 새 기록입니다.`:'이 종목의 첫 기록입니다.'):`최고 기록 ${fmt(b)}`;
  const st=[['AX 전환율',axRate()+'%'],['추월',over+'명'],['하이파이브',five+'번'],['모은 데이터',got]];
  $('stats').replaceChildren(...st.map(([a,b])=>{const d=document.createElement('div'),x=document.createElement('b');x.textContent=b;d.append(a,x);return d}));
  board();$('up').hidden=!Net.hasBoard();$('upmsg').textContent='';$('upnick').value=MP.nick;$('upgo').disabled=false;
  if(G0.fr===1)window.desktop?.achieve?.('WIN');
  $('places').replaceChildren(...PLACES.filter(p=>p.km>=sel.a-.01&&p.km<=sel.b+.01).map(p=>{const l=document.createElement('li'),i=document.createElement('i'),d=document.createElement('div'),b=document.createElement('b');i.textContent=p.km.toFixed(1)+'km';b.textContent=p.n;d.append(b,p.t);l.append(i,d);return l}));$('again').focus({preventScroll:true})}
// 순위: 혼자면 결승 순간의 거리, 여럿이면 실제 결승 시간으로 정한다
function board(){let f;if(MP.on){const L=G0.sB-G0.sA,tAI=u=>{let a=0,b=900;for(let i=0;i<40;i++){const m=(a+b)/2;aiAt(u,m)-G0.sA<L?a=m:b=m}return b},R=[{n:MP.nick||'나',me:1,t:MP.f},...pack.slice(0,Math.max(0,NR+1-MP.H)).map(r=>({n:r.u.n,t:tAI(r.u)})),...[...MP.mates.values()].map(m=>{const q=Net.S.peers.get(m.u.peer);return{n:m.u.n,real:1,t:q&&q.p.r===MP.id&&q.p.f?q.p.f:q&&q.p.r===MP.id?1e6:2e6}})].sort((a,b)=>a.t-b.t);G0.fr=R.findIndex(q=>q.me)+1;$('eTime').textContent=G0.fr+'위';$('end').dataset.rank=G0.fr<4?G0.fr:0;f=R.map(q=>({...q,g:q.t>=2e6?'나감':q.t>=1e6?'달리는 중':q.me?'':(q.t<MP.f?'':'+')+(q.t-MP.f).toFixed(1)+'초'}))}
  else{const my=G0.final[G0.fr-1].s;f=G0.final.map(q=>{const g=(my-q.s)/PACE;return{...q,g:q.me?'':(g<0?'':'+')+g.toFixed(1)+'초'}})}
  const ix=[...new Set([0,1,2,3,4,G0.fr-2,G0.fr-1,G0.fr,...f.map((q,i)=>q.real?i:-1)])].filter(i=>i>=0&&i<f.length).sort((a,b)=>a-b).slice(0,14);
  $('board').replaceChildren(...ix.map(i=>{const l=document.createElement('li'),q=f[i];l.className=q.me?'me':q.real?'real':'';for(const t of[i+1+'위',q.n,q.g]){const e=document.createElement('span');e.textContent=t;l.append(e)}return l}))}
async function ranks(){$('ranks').hidden=false;$('rkname').textContent=sel.n+' 공동 순위표';const O=$('rklist'),say=t=>{const l=document.createElement('li');l.textContent=t;O.replaceChildren(l)};if(!Net.hasBoard()){say(Net.noBoard);return}say('불러오는 중입니다');let done=0;setTimeout(()=>{if(!done)say('순위표를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.')},10000);
  try{const [a,id]=await Promise.all([Net.load(sel.id),Net.uid()]);done=1;const v=a.filter(q=>q[sel.id]>0).sort((x,y)=>x[sel.id]-y[sel.id]).slice(0,50);if(!v.length){say('아직 기록이 없습니다. 완주하고 첫 기록을 올려 보세요.');return}O.replaceChildren(...v.map((q,i)=>{const l=document.createElement('li');l.className=q.id===id?'me':'';for(const t of[i+1+'위',q.n,fmt(q[sel.id])]){const e=document.createElement('span');e.textContent=t;l.append(e)}return l}))}catch{done=1;say('순위표를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.')}}
function touchIt(l){const it=l.it;if(it.done)return;const z=it.s-G0.dist;if(z>1)return;if(z<-1.2){it.done=1;return}
  if(it.type==='data'&&Math.abs(it.x-px)<1.15){it.done=1;l.o.visible=false;gained++;got++;Snd.fx('data');burst(px,1.4,-.4,'#5fdcff',5)}
  if(it.type==='water'&&Math.abs(it.x-px)<1.5&&wk!==it.k){wk=it.k;it.done=1;stam=Math.min(100,stam+28);tired=0;Snd.fx('water');pop('급수 완료','체력 +28',1);burst(px,1.3,-.4,'#4fc3ff',10)}}
const cA={};['top','hor','ground','road','sun'].forEach(k=>{cA[k]=new THREE.Color()});
let mapBase;function bg(){const c=$('map'),x=c.getContext('2d'),xs=PATH.map(p=>p.x),ys=PATH.map(p=>p.y),x0=Math.min(...xs),y0=Math.min(...ys),k=246/Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0),ox=(300-(Math.max(...xs)-x0)*k)/2,oy=(300-(Math.max(...ys)-y0)*k)/2;mapBase=p=>[ox+(p.x-x0)*k,oy+(p.y-y0)*k];drawMap()}
function drawMap(){const x=$('map').getContext('2d'),km=kmAt(G0.dist);x.clearRect(0,0,300,300);x.lineCap=x.lineJoin='round';const line=(a,b,c,w)=>{x.beginPath();const p=mapBase(posAt(a));x.moveTo(...p);for(const q of PATH)if(q.km>a&&q.km<b)x.lineTo(...mapBase(q));x.lineTo(...mapBase(posAt(b)));x.strokeStyle=c;x.lineWidth=w;x.stroke()};
  line(0,41.1,'#ffffff30',5);line(sel.a,sel.b,'#ffffff70',7);line(sel.a,clamp(km,sel.a+.01,sel.b),'#ff5a3c',8);
  for(const p of PLACES){const q=mapBase(posAt(p.km));x.beginPath();x.arc(...q,8,0,7);x.fillStyle=p.ax?'#19c8ff':'#ffc917';x.fill();x.lineWidth=3;x.strokeStyle='#101c3f';x.stroke()}
  const q=mapBase(posAt(km));x.beginPath();x.arc(...q,12,0,7);x.fillStyle='#d8341f';x.fill();x.lineWidth=5;x.strokeStyle='#fff';x.stroke()}

function theme(s,dt){const g=segAt(s),i=SEGS.indexOf(g),n=SEGS[i+1],k=n?clamp((s-(g.s1-50))/50,0,1):0,a=g.t,b=n?n.t:a,l=(p)=>mix(a[p],b[p],k);
  for(const p in cA)cA[p].set(a[p]).lerp(theme.c.set(b[p]),k);
  skyU.top.value.copy(cA.top);skyU.hor.value.copy(cA.hor);skyU.sun.value.copy(cA.sun);const nt=l('night');skyU.night.value=U.night.value=nt;scene.fog.color.copy(cA.hor).lerp(cA.top,.12);
  groundM.color.copy(cA.ground);roadM.color.copy(cA.road);walkM.color.copy(cA.road).lerp(theme.c.set('#e8dcc8'),.45);hemi.color.copy(cA.hor).lerp(theme.c.set('#fff'),.4);hemi.groundColor.copy(cA.ground);hemi.intensity=l('hemi')*.42;sun.color.copy(cA.sun);sun.intensity=l('si')*1.35;
  hills[0].material.color.copy(cA.hor).lerp(cA.top,.38);hills[1].material.color.copy(cA.hor).lerp(cA.top,.5).lerp(cA.ground,.28);skyU.cov.value=mix(.50,.56,nt);groundM.userData.mix.value=l('lit');env(dt);
  amb.material.color.set(k<.5?a.leaf:b.leaf);theme.id=k<.5?g.id:(n||g).id;
  const km=kmAt(s),h=q=>{const A=posAt(q),B=posAt(q+.25);return Math.atan2(B.x-A.x,A.y-B.y)};let d=h(Math.min(km+.35,40.6))-h(Math.max(0,Math.min(km,40.5)));d=Math.atan2(Math.sin(d),Math.cos(d));const tb=clamp(d*.0004,-.0003,.0003)*(calm?.4:1);U.bx.value+=(tb-U.bx.value)*Math.min(1,dt*.8);hills.forEach((m,j)=>m.position.x+=(U.bx.value*-60000*(j?1:.6)-m.position.x)*dt)}
theme.c=new THREE.Color();


function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;gamepad(clamp(raw,0,.05));slow+=((G0.state==='fin'&&finT<.75?.3:1)-slow)*.14;step(clamp(raw,0,.05)*slow);draw();if(G0.state==='pause'||G0.state==='end')Snd.tick();if(snapAsk){snapAsk=0;try{cv.toBlob(b=>{if(b)snapUrl=URL.createObjectURL(b)},'image/jpeg',.88)}catch{}}perf(raw)}
let DPR0=dpr,dprW=devicePixelRatio;let Qm=store.get('asan-ax-q')||'auto';function quality(q,by){if(by)store.set('asan-ax-lite','');Qm=q;store.set('asan-ax-q',q);pl=q==='auto'?0:9;dpr=q==='low'?.75:q==='mid'?Math.min(1,DPR0):q==='high'?clamp(devicePixelRatio||1,touch?1:1.5,3):DPR0;sun.castShadow=q!=='low';fxOn=!touch||q==='auto'||q==='high';if(fx)fx.ao=q!=='low'&&q!=='mid';ren.setPixelRatio(dpr);size()}
let pf=0,pn=0,pl=0;function perf(d){if(Qm!=='auto')return;if(d>.3||G0.state==='pause')return;pf+=d;if(++pn<100)return;const a=pf/pn;pf=pn=0;if(a>.027&&pl<5&&!G0.lock){pl++;if(pl===1&&fx)fx.ao=false;else if(pl===4&&touch){fxOn=false;store.set('asan-ax-lite','1')}else if(pl<4){dpr=Math.max(1,dpr*.82);ren.setPixelRatio(dpr);size()}else sun.castShadow=false}}
// 경쟁자: 각자의 페이스 + 승부처 스퍼트 + 앞사람 비켜 가기
let near3=[];function rivals(dt,st,t){{const F=field(),A=F.filter(r=>r.u.s>=G0.dist).sort((a,b)=>a.u.s-b.u.s).slice(0,2),B=F.filter(r=>r.u.s<G0.dist).sort((a,b)=>b.u.s-a.u.s).slice(0,1);near3=MP.on?[...A,...B,...MP.mates.values()]:[...A,...B]}mpStep(dt,st);const FF=field();if(MP.on)for(const r of pack)if(!FF.includes(r))r.visible=false;FF.forEach((r,i)=>{const u=r.u;
    if(st==='home'){u.s+=(8+Math.sin(t*.4+u.p)*.35)*dt}
    else if(u.peer)mateMove(r,dt,st);
    else if(MP.on&&st!=='count'){const T=raceT(),s1=aiAt(u,T);u.v=Math.max(0,(s1-u.s)/Math.max(dt,.001));if(u.v>40)u.v=u.base;u.s=s1;u.x+=clamp(clamp(u.hx+Math.sin(T*.17+u.p)*.9,-4.2,4.2)-u.x,-1.6*dt,1.6*dt)}
    else if(st!=='count'){const gap=G0.dist-u.s,done=u.s>G0.sB+6;let v=u.base+Math.sin(t*.23+u.p*2.1)*.9+(gap>0?Math.min(gap*.045,2.6):Math.max(gap*.02,-1.5))+(u.s-G0.sA<150?1.8:0)+(G0.sB-u.s<170&&!done?1.2+(i%4)*.35:0);if(done)v=Math.max(0,4-(u.s-G0.sB-6)*.12);u.v+=(v-u.v)*Math.min(1,dt*1.1);
      let tx=u.hx+Math.sin(t*.17+u.p)*.7;for(const q of pack){if(q===r)continue;const z=q.u.s-u.s,x=u.x-q.u.x;if(z>-.6&&z<4&&Math.abs(x)<1){tx+=(x>=0?1:-1)*1.7;if(z>0&&z<1.4)u.v=Math.min(u.v,q.u.v+.3)}}
      {const z=G0.dist-u.s,x=u.x-px;if(z>-.8&&z<4&&Math.abs(x)<1.05)tx+=(x>=0?1:-1)*1.9}
      u.x+=clamp(clamp(tx,-4.2,4.2)-u.x,-1.8*dt,1.8*dt);u.s+=u.v*dt}
    const z=u.s-G0.dist;r.visible=z<Math.min(DR*.6,170)&&z>-22&&Math.hypot(u.x-cam.position.x,-z-cam.position.z)>(st==='home'?3.4:2.8);if(!r.visible)return;r.position.set(u.x,0,-z);u.ph=(u.ph??u.p)+dt*(st==='home'?8.6:3.5+u.v*.45);r.lod(Math.hypot(u.x-cam.position.x,-z-cam.position.z)<(touch?(HI?16:9):24));r.pose(u.ph,st==='count'?'ready':'run',t);const nr=Math.abs(z)<45;if(r.nr!==nr){r.nr=nr;r.traverse(m=>{if(m.isMesh)m.castShadow=nr&&m!==r.tag})}
    r.tag.visible=st==='run'&&z<30&&z>-3&&view!==4&&G0.dist-G0.sA>70&&near3.includes(r);if(r.tag.visible)r.tag.quaternion.copy(cam.quaternion)})}
function partner(dt,t,play){let on=0;const m=G0.ms&&G0.state!=='home'?G0.ms.find(m=>G0.dist>m.a-60&&G0.dist<m.b+40):null;
  if(!m){if(pal){scene.remove(pal);pal=null}}else{if(!pal||pal.key!==m.id){if(pal)scene.remove(pal);pal=buddy(m.id);pal.key=m.id;scene.add(pal);m.s=m.a;m.x=2.4}
    if(m.st===0&&G0.dist>m.a-9&&play){m.st=1;pop(MISS[m.id].n,MISS[m.id].h,3.2);Snd.fx('warn')}
    if(m.st===1){const g=m.s-G0.dist;m.s+=(PACE+1.2+Math.sin(t*.55)*1.5-clamp(g*.16,-3,3))*dt;m.x=2.4*Math.cos(t*.28);if(Math.abs(m.x-px)<1.2)m.x+=m.x>px?.8:-.8;const ds=speed*dt;if(Math.abs(g)<6.5&&play){on=1;m.sync+=ds;gained+=45*ds/(m.b-m.a)}if(G0.dist>m.b){m.st=2;const pc=Math.min(100,Math.round(m.sync/(m.b-m.a)*100));card(`${MISS[m.id].n} 동행 ${pc}%`,MISS[m.id].f,1);Snd.fx('ok')}}
    if(m.st===2)m.s+=11*dt;pal.position.set(mix(pal.position.x,m.x,Math.min(1,dt*3)),0,-(m.s-G0.dist));pal.userData.upd(t);pal.visible=Math.hypot(pal.position.x-cam.position.x,pal.position.z-cam.position.z)>4.6}
  if(on!==syncOn){syncOn=on;$('bars').classList.toggle('sync',!!on)}}
// 명소가 보이는 쪽으로 카메라를 돌려 준다 (side: 명소가 있는 쪽)
const SCENE=[[0,-1],[2.4,1],[3.1,1],[5.5,-1],[8,1],[9.7,-1],[12.2,1],[14.6,-1],[15.3,1],[19.5,-1],[21.85,1],[25,-1],[27.2,1],[33,1],[34.75,-1],[37.6,1],[39,-1]].map(([k,d])=>({s:sAt(k),d}));
// ---------- 게임패드 ----------
const PADB={},focusables=()=>{const top=['ranks','settings','paused','end','home'].map($).find(e=>e&&!e.hidden);return top?[...top.querySelectorAll('button,input,a')].filter(e=>e.offsetParent&&!e.disabled):[]};
let padOn=false,navT=0;function gamepad(dt){const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!g){if(padOn){padOn=false;inp.ax=0;inp.u=inp.d=inp.l=inp.r=0}return}
  const b=i=>g.buttons[i]?.pressed||g.buttons[i]?.value>.35,hit=i=>{const p=b(i),o=PADB[i];PADB[i]=p;return p&&!o},x=Math.abs(g.axes[0])>.18?g.axes[0]:0,y=Math.abs(g.axes[1])>.5?g.axes[1]:0,any=g.buttons.some(q=>q.pressed)||x||y;if(any&&!padOn){padOn=true;Snd.init();$('keys').textContent='왼쪽 스틱 이동, A 또는 RT 전력 질주, B 천천히, Y 시점, X 파이팅, Start 일시정지'}if(!padOn)return;
  const A=hit(0),B=hit(1),X=hit(2),Y=hit(3),St=hit(9),up=b(12)||y<0,dn=b(13)||y>0,lf=b(14)||x<-.5,rt=b(15)||x>.5,sheet=['ranks','settings','paused'].some(i=>!$(i).hidden);
  if(['run','count'].includes(G0.state)&&!sheet){inp.ax=b(14)?-1:b(15)?1:x;inp.u=b(0)||b(7)?1:0;inp.d=b(1)||b(6)?1:0;if(Y)setView(view+1);if(X)cheerAll();if(St)pause(true);const rx=g.axes[2]||0,ry=g.axes[3]||0;if(Math.hypot(rx,ry)>.2){ly=clamp(ly-rx*dt*2.4,-3,3);lp=clamp(lp+ry*dt*1.4,-.5,1.6);lookT=1.2}return}
  inp.ax=0;inp.u=inp.d=0;if(St&&!$('paused').hidden){pause(false);return}if(B){if(!$('settings').hidden)$('settings').hidden=true;else if(!$('ranks').hidden)$('ranks').hidden=true;else if(!$('paused').hidden)pause(false);return}
  navT-=dt;const dir=up||lf?-1:dn||rt?1:0;if(!dir)navT=0;const F=focusables();if(!F.length)return;let i=F.indexOf(document.activeElement);if(dir&&navT<=0){navT=.22;const el=document.activeElement;if(el?.type==='range'&&(lf||rt)){el.value=+el.value+(rt?10:-10);el.dispatchEvent(new Event('input',{bubbles:true}));return}i=i<0?0:(i+dir+F.length)%F.length;F[i].focus();F[i].scrollIntoView({block:'nearest'})}if(A){if(i<0){const d=$('go').offsetParent?$('go'):F[0];d.focus()}else F[i].click()}}
function step(dt){if(['load','pause','end'].includes(G0.state))return;const t=G0.t+=dt,st=G0.state,play=st==='run';
  if(st==='count'){const c=Math.ceil(cnt-.6);cnt-=dt;const n=Math.ceil(cnt-.6);if(n!==c||$('count').textContent===''){if(n>0){$('count').textContent=n;Snd.fx('beep')}else{$('count').textContent='';G0.state='run';MP.gun=performance.now();Snd.fx('gun');pop('출발!',touch?'전력 질주를 누르고 있으면 빨라집니다':'↑ 전력 질주   ← → 이동   C 시점',2.8);const p=PLACES[nextP];card(p.n,p.t,p.ax);nextP++}}}
  const sprint=play&&inp.u&&!tired,ease=play&&inp.d&&!inp.u;draft=0;if(play)for(const r of field()){const z=r.u.s-G0.dist;if(z>1&&z<5.5&&Math.abs(r.u.x-px)<.95){draft=1;break}}drT=draft?drT+dt:0;
  let tgt=st==='home'?8:st==='count'?0:st==='fin'?Math.max(0,13-finT*4):(sprint?FAST:ease?EASY:PACE)+(draft?.7:0);speed+=(tgt-speed)*Math.min(1,dt*2);
  if(play){stam=clamp(stam+dt*((sprint?-7.5:ease?6:2.3)+(draft?3:0)),0,100);if(stam<=0&&!tired){tired=1;pop('숨 고르기','체력이 25까지 차면 다시 질주할 수 있습니다',1.6)}if(stam>25)tired=0}
  const k0=kmAt(G0.dist);G0.dist+=speed*dt;const km=kmAt(G0.dist);if(st==='home'&&G0.dist>SEGS[1].s1-90)home();
  if(play){sim+=(km-k0)*270*(17/Math.max(speed,4));if(G0.dist>=G0.sB)finish()}
  if(st==='fin'){const f0=finT;finT+=dt;if(f0<.95&&finT>=.95)snapAsk=1;if(finT<3.2&&Math.random()<.6)burst(rr(-5,5),rr(5,8),rr(-9,3),pick(['#ffc917','#d8341f','#19c8ff','#fff']),8);if(finT>4.2){G0.state='end';showEnd();return}}
  const dir=play?clamp(inp.r-inp.l+(inp.ax||0),-1,1):0,ox=px;step.vx=mix(step.vx||0,dir*5.6,Math.min(1,dt*8));px=st==='home'?0:clamp(px+step.vx*dt,-4.6,4.6);
  phase+=dt*(st==='home'?8.6:3.5+speed*.45);me.visible=view!==4||st!=='run';me.position.set(px,0,0);me.rotation.set(0,clamp(-step.vx*.05,-.35,.35),clamp(-step.vx*.02,-.15,.15));me.pose(phase,st==='count'?'ready':st==='fin'?'cheer':'run',t);crowdT.value=t;
  rivals(dt,st,t);partner(dt,t,play);
  if(play){const n=1+field().filter(r=>r.u.s>G0.dist).length;if(n<rank){over+=rank-n;Snd.fx('jump');if(n<=3&&n<best)pop(n+'위로 올라섰습니다','',1.2)}rank=n;best=Math.min(best,n);
    const z=G0.zones.find(z=>G0.dist>z[0]&&G0.dist<z[1]);if(z&&Math.abs(px)>3.5){if(!z.t||t-z.t>.28){z.t=t;five++;stam=Math.min(100,stam+2.2);Snd.fx('five');burst(px+Math.sign(px)*.7,1.7,-.3,'#ffc917',5);if(fiveZ!==z){fiveZ=z;pop('하이파이브!','응원을 받아 체력이 차오릅니다',1.3)}}}}
  W.position.z=G0.dist;while(G0.idx<G0.items.length&&G0.items[G0.idx].s<G0.dist+DR){const it=G0.items[G0.idx++];if(it.s<G0.dist-34)continue;const o=it.make(),y=o.position.y;o.position.set(it.x,y,-it.s);W.add(o);o.traverse(m=>{if(m.isMesh){m.userData.cs=m.castShadow;m.castShadow=false}});G0.live.push({it,o})}
  G0.live=G0.live.filter(l=>{const z=l.it.s-G0.dist;if(z<-34){W.remove(l.o);return false}if(!l.sh&&z<NEAR){l.sh=1;l.o.traverse(m=>{if(m.isMesh)m.castShadow=!!m.userData.cs})}if(l.it.upd&&z<200)l.it.upd(l.o,t,l.it);if(play&&l.it.type)touchIt(l);return true});windowed();
  tiles.forEach((o,i)=>{o.position.z=((G0.dist%20)+20)-i*20});for(const[x,sz]of tex)x.offset.y=(G0.dist/sz)%1;
  theme(G0.dist,dt);const lt=st==='home'?1:clamp(.3+gained/Math.max(1,G0.pts*.82*clamp((G0.dist-G0.sA)/(G0.sB-G0.sA),.05,1))*.8+(syncOn?.25:0),0,1);U.lit.value+=(lt-U.lit.value)*Math.min(1,dt*1.5);const cz=G0.zones.reduce((m,z)=>Math.min(m,G0.dist<z[0]?z[0]-G0.dist:G0.dist>z[1]?G0.dist-z[1]:0),99);Snd.update(['disp','disp2','chip'].includes(theme.id)?1:0,st==='run'?clamp((speed-17)/3.4*.75+(rank<4?.12:0)+(G0.sB-G0.dist<220?.5:0),0,1):0,st==='home'?.0:st==='fin'?.95:Math.max(0,1-cz/45)**1.6*.75);if(play||st==='fin')Snd.step(phase,clamp(speed/PACE,.3,1.3));
  const ind=U.night.value>.8,sp=speed*dt;aP.forEach((p,i)=>{p.z+=sp;p.y-=(ind?-.5:1.3)*p.s*dt;p.x+=Math.sin(t*1.3+p.r)*dt*.9;if(p.z>9){p.z-=78;p.x=rr(-20,20)}if(p.y<0)p.y+=13;if(p.y>13)p.y-=13;Q.position.set(p.x,p.y,p.z);Q.rotation.set(t*2*p.s+p.r,t+p.r,p.r);const nc=Math.hypot(p.x-cam.position.x,p.y-cam.position.y,p.z-cam.position.z)<4?0:1;Q.scale.setScalar(nc*p.s*(theme.id==='ginkgo'||theme.id==='maeng'?.8:.4));Q.updateMatrix();amb.setMatrixAt(i,Q.matrix)});amb.instanceMatrix.needsUpdate=true;
  bP.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.vy-=(st==='fin'?4.5:14)*dt;if(st==='fin')p.vy=Math.max(p.vy,-2.6);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=(p.vz+speed*.3)*dt}Q.position.set(p.x||0,p.y||0,p.z||0);Q.rotation.set(t*9,i,0);Q.scale.setScalar(Math.min(1.2,Math.max(0,p.l||0)*2.4));Q.updateMatrix();bst.setMatrixAt(i,Q.matrix)});bst.instanceMatrix.needsUpdate=true;
  windT.value=t;
  camera(dt,t,st);sky.position.copy(cam.position);if(st!=='home')hud(km,dt)}
function camera(dt,t,st){const port=cam.aspect<.8;{const w=cam.userData.f+(calm||st!=='run'?0:clamp((speed-16.5)/4.5,0,1)*7);if(Math.abs(cam.fov-w)>.02){cam.fov+=(w-cam.fov)*Math.min(1,dt*2.4);cam.updateProjectionMatrix()}}
  if(st==='home'){const a=calm?.55:.55+Math.sin(t*.2)*.25;cam.position.set(Math.sin(a)*5.4,1.75,-Math.cos(a)*5.4);const L=cam.aspect>1.1,S=touch&&innerHeight<560;cam.lookAt(S?2.7:L?2.0:0,S?1.05:L?1.25:port?.35:1.1,0);return}
  let Y=0,D=port?9.4:7.6,H=port?4.2:3.2,K=port?1.7:1.9,v=view;
  if(v===0){const q=SCENE.find(q=>G0.dist>q.s-8&&G0.dist<q.s+100);if(q&&st==='run'){Y=-q.d*(port?.5:.72);D=port?10.5:9.2;H=port?3.9:3.2;K=port?2.8:2.8}else{const m=Math.floor(t/9)%4;if(m===1&&st==='run'){Y=.34;H=2.4}if(m===3&&st==='run'){H=10.5;D=17;K=1.6}}if(st==='count'){Y=mix(.15,1.05,clamp(cnt/3.6,0,1));D=12}}
  if(v===2){Y=1.2;D=port?9:7.4;H=1.9;K=1.5}if(v===3){H=17;D=22;K=0}if(st==='fin'){Y=2.55;D=port?6.2:4.9;H=1.7;K=port?.5:.78}
  if(lookT>0&&!inp.look&&(lookT-=dt)<=0)lookT=0;if(!inp.look&&lookT===0){ly*=Math.max(0,1-dt*2);lp*=Math.max(0,1-dt*2)}
  const e=Math.min(1,dt*(calm?6:st==='fin'?5.5:1.15));cy+=(Y-cy)*e;cd+=(D-cd)*e;ch+=(H-ch)*e;cl+=(K-cl)*e;
  if(v===4&&st==='run'){cam.position.set(px,1.95+Math.abs(Math.sin(phase))*.05*(calm?0:1),.1);const a=ly;cam.lookAt(px-Math.sin(a)*10,1.9-lp*8,-Math.cos(a)*10);return}
  const a=cy+ly,h=clamp(ch+lp*9,.7,24),lim=mix(theme.id==='ginkgo'?2.9:4.6,30,clamp((h-8)/4,0,1));cam.position.set(clamp(px*.75+Math.sin(a)*cd,-lim,lim),h,Math.cos(a)*cd);cam.lookAt(px*.75-Math.sin(a)*9,cl-lp*2,-Math.cos(a)*9)}
function hud(km,dt){if(G0.state==='run'&&!last1&&km>sel.b-1){last1=1;pop('마지막 1km',rank<4?'메달권입니다. 끝까지 지켜 내세요':'남은 힘을 모두 쏟을 때입니다',2.4);Snd.fx('warn')}if(G0.state==='run'&&nextP<PLACES.length&&km>=PLACES[nextP].km-.12&&PLACES[nextP].km<sel.b-.05){const p=PLACES[nextP++];card(p.n,p.t,p.ax)}
  if(cardT>0&&(cardT-=dt)<=0)$('card').classList.remove('on');if(popT>0&&(popT-=dt)<=0)$('pop').classList.remove('on');
  const ax=axRate(),n=PLACES[nextP],sd=clamp(km,sel.a,sel.b),key=[(sd-sel.a).toFixed(1),Math.floor(sim/4),ax,Math.round(stam),rank,draft].join();if(key===G0.last)return;G0.last=key;
  $('km').textContent=(sd-sel.a).toFixed(1);$('road').textContent=roadAt(sd);$('time').textContent=fmt(sim);$('next').textContent=n&&n.km<=sel.b?`${n.n.replace('곡교천 ','').replace('디스플레이 단지','단지')} ${Math.max(0,n.km-sd).toFixed(1)}km`:'결승';
  const o=order(),i=o.findIndex(q=>q.me),A=o[i-1],B=o[i+1];$('rk').textContent=G0.state==='fin'?G0.fr:i+1;$('ah').textContent=A?`앞 ${A.n} ${Math.round(A.s-G0.dist)}m`:'선두로 달리는 중';$('bh').textContent=B?`뒤 ${B.n} ${Math.round(G0.dist-B.s)}m`:'';
  $('axv').textContent=ax+'%';$('axb').style.transform=`scaleX(${ax/100})`;$('stv').textContent=Math.round(stam)+(draft?' 바람막이 회복 중':'');$('stb').style.transform=`scaleX(${stam/100})`;$('stb').parentNode.classList.toggle('low',!!tired||stam<20);drawMap()}

function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);if(fx)fx.size(Math.floor(w*dpr),Math.floor(h*dpr));cam.aspect=w/h;cam.fov=cam.userData.f=w/h<.8?70:w/h<1.2?62:54;cam.updateProjectionMatrix()}
function opts(){$('opts').replaceChildren(...COURSES.map(c=>{const b=document.createElement('button'),n=document.createElement('b');b.className='opt';b.id='opt-'+c.id;b.setAttribute('role','radio');b.setAttribute('aria-checked',c===sel);n.textContent=c.big;const r=+store.get('asan-ax-'+c.id);b.append(n,c.n);if(r)b.append(document.createElement('br'),fmt(r));b.onclick=()=>{sel=c;store.set('asan-ax-sel',c.id);opts();announce();$('opt-'+c.id).focus()};return b}));$('desc').textContent=sel.d}
const setView=v=>{view=v%VIEWS.length;$('vn').textContent=VIEWS[view];$('view').setAttribute('aria-label','시점 바꾸기, 지금 '+VIEWS[view]);ly=lp=0};
addEventListener('resize',()=>{if(!touch&&Math.abs(devicePixelRatio-dprW)>.01){dprW=devicePixelRatio;DPR0=clamp(dprW||1,1.5,2);quality(Qm)}else size()});for(const e of['pointerdown','keydown'])addEventListener(e,()=>Snd.init(),{once:true});
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',Space:'u',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.code==='Escape'||e.code==='KeyP'){pause(MP.on?$('paused').hidden:G0.state!=='pause');return}if(!['run','count'].includes(G0.state))return;if(e.code==='KeyC'&&!e.repeat)setView(view+1);if(e.code==='KeyE'&&!e.repeat)cheerAll();const a=KEY[e.code];if(a){e.preventDefault();inp[a]=1}});
addEventListener('keyup',e=>{const a=KEY[e.code];if(a)inp[a]=0});addEventListener('blur',()=>{for(const k in inp)inp[k]=0});
for(const[id,a]of[['bl','l'],['br','r'],['bs','u']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();inp[a]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch{}});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{inp[a]=0;b.classList.remove('on')});b.addEventListener('contextmenu',e=>e.preventDefault())}
let sx,sy;const cv=$('c');cv.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;inp.look=1;try{cv.setPointerCapture(e.pointerId)}catch{}});cv.addEventListener('pointermove',e=>{if(!inp.look)return;ly=clamp(ly-(e.clientX-sx)*.006,-3,3);lp=clamp(lp+(e.clientY-sy)*.004,-.5,1.6);sx=e.clientX;sy=e.clientY;lookT=2.5});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>inp.look=0);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
if(window.Capacitor?.isNativePlatform?.()){$('full').hidden=true;Capacitor.Plugins.App?.addListener('backButton',()=>{for(const i of['settings','ranks'])if(!$(i).hidden){$(i).hidden=true;return}if(G0.state==='end')home();else if(['run','count'].includes(G0.state)||!$('paused').hidden)pause($('paused').hidden);else Capacitor.Plugins.App.exitApp()})}
$('go').onclick=begin;$('again').onclick=begin;$('homeb').onclick=$('quit').onclick=home;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('view').onclick=e=>{setView(view+1);e.currentTarget.blur()};
const mute=v=>{$('mute').setAttribute('aria-pressed',v);Snd.mute(v);store.set('asan-ax-mute',v?1:'')};$('mute').onclick=e=>{mute($('mute').getAttribute('aria-pressed')!=='true');e.currentTarget.blur()};mute(!!store.get('asan-ax-mute'));
$('keys').textContent=touch?'화살표로 이동, 전력 질주는 길게 누르기, 화면을 밀면 풍경 둘러보기':'↑ 전력 질주, ← → 이동, C 시점, 마우스로 끌면 풍경 둘러보기';
sel=COURSES.find(c=>c.id===store.get('asan-ax-sel'))||COURSES[0];setView(0);
Object.assign(G0,{inp,step,setView,render:draw,fx,begin,home,info:()=>({px,stam,tired,got,five,over,rank,draft,speed,sim,rate:axRate(),sync:G0.ms?.map(m=>Math.round(m.sync/(m.b-m.a)*100)),calls:ren.info.render.calls,tris:ren.info.render.triangles,km:kmAt(G0.dist)}),pick:i=>{sel=COURSES[i]}});
for(const k of['f','m'])$('w'+k).onclick=()=>{choose(k);announce()};
for(const[b,m]of[['mSolo','solo'],['mMulti','multi']])$(b).onclick=()=>{MP.mode=m;store.set('asan-ax-mode',m);announce();if(m==='multi'&&!MP.nick)$('nick').focus()};
$('nick').value=MP.nick;const setNick=v=>{MP.nick=v.trim().slice(0,8);store.set('asan-ax-nick',MP.nick)};$('nick').oninput=e=>{setNick(e.target.value);clearTimeout(MP.nt);MP.nt=setTimeout(announce,400)};
$('rkopen').onclick=ranks;$('rkclose').onclick=()=>$('ranks').hidden=true;$('fight').onclick=cheerAll;
$('gin').onclick=()=>Net.login();$('gout').onclick=async()=>{await Net.logout();lobby()};$('room').value=Net.room();$('room').onchange=e=>{Net.setRoom(e.target.value);e.target.value=Net.room()};
const setOpen=()=>{$('settings').hidden=false;$('erase').hidden=Net.auth()!=='in';$('erase').textContent='내 온라인 기록과 계정 지우기';$('erase').dataset.ok='';for(const b of $('qs').children)b.setAttribute('aria-checked',b.value===Qm);$('setclose').focus()};$('gear').onclick=$('pgear').onclick=setOpen;$('setclose').onclick=()=>$('settings').hidden=true;
for(const[id,k,d]of[['vm','asan-ax-vm',80],['vf','asan-ax-vf',80]]){const e=$(id);e.value=store.get(k)??d;e.oninput=()=>{store.set(k,e.value);Snd.vol(+$('vm').value/80,+$('vf').value/80)}}Snd.vol(+$('vm').value/80,+$('vf').value/80);
for(const b of $('qs').children)b.onclick=()=>{quality(b.value,1);setOpen();b.focus()};$('full').onclick=()=>window.desktop?window.desktop.fullscreen():document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
$('erase').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='정말 지울까요? 한 번 더 누르면 지워집니다';return}b.disabled=true;try{await Net.erase();b.textContent='지웠습니다'}catch{b.textContent='지우지 못했습니다. 다시 시도해 주세요';b.dataset.ok=''}b.disabled=false};
for(const e of document.querySelectorAll('.quit')){e.hidden=!window.desktop;e.onclick=()=>window.desktop.quit()}window.desktop?.info().then(i=>{if(i?.steamName&&!MP.nick){MP.nick=i.steamName.slice(0,8);$('nick').value=MP.nick}});
$('up').onsubmit=async e=>{e.preventDefault();const n=$('upnick').value.trim().slice(0,8);if(!n){$('upmsg').textContent='순위표에 보일 이름을 적어 주세요.';return}setNick(n);$('nick').value=n;$('upgo').disabled=true;$('upmsg').textContent='올리는 중입니다';try{await Net.save(n,sel.id,sim);$('upmsg').textContent='공동 순위표에 올렸습니다.'}catch{$('upgo').disabled=false;$('upmsg').textContent=Net.upFail}};
Net.init();
const fonts=Promise.race([Promise.all([document.fonts.load('40px "Black Han Sans"','아산은행나무길현충사탕정배방외암온양천역맹씨단출발결승학생엔지니어힘내세요화이팅러닝크루대부고연구선수0123456789'),document.fonts.load('600 16px "IBM Plex Sans KR"','아산')]).catch(()=>{}),new Promise(r=>setTimeout(r,3500))]);
size();Promise.all([fonts,loadTex(),loadPeople(n=>{$('load').textContent='선수들이 몸을 풀고 있습니다 '+Math.min(99,Math.round(n/66500))+'%'})]).then(()=>{surfaces();people();quality(Qm);home();$('load').remove();$('home').hidden=false;requestAnimationFrame(n=>{last=n;requestAnimationFrame(frame)})}).catch(e=>{console.error(e);$('load').textContent='선수 자료를 불러오지 못했습니다. 페이지를 새로고침해 주세요.'});
}
