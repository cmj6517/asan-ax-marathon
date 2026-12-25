// 사실적인 사람: MakeHuman(CC0) 인체를 바탕으로 만든 데이터(people.json)를 뼈대로 움직인다
const PP={ready:false,tex:{},geo:{}};
async function loadPeople(onP){
  const r=await fetch('people.json');let txt;
  if(r.body&&r.body.getReader){const rd=r.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;onP&&onP(n)}txt=await new Blob(ch).text()}else txt=await r.text();
  PP.d=JSON.parse(txt);
  const L=new THREE.TextureLoader(),T=(k,f,srgb=1)=>new Promise((ok,no)=>L.load(f,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;PP.tex[k]=t;ok()},0,no));
  const hs=new Set,ss=new Set;for(const c of Object.values(PP.d.chars)){hs.add(c.hair);ss.add(c.skin)}
  await Promise.all([...[...hs].map(h=>T(h,h+'.png')),...[...ss].map(s=>T(s,'skin_'+s+'.jpg')),T('shoe','shoe.jpg'),T('eye','eye.jpg'),T('brow','brow.png')]);PP.ready=true}
const unb=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
function partGeo(cid,k){const id=cid+k;if(PP.geo[id])return PP.geo[id];const t=PP.d.topo[k],raw=new Int16Array(unb(PP.d.chars[cid].p[k])),n=t.n;
  if(!t.a){const uv=new Uint16Array(unb(t.uv)),f=new Float32Array(uv.length);for(let i=0;i<uv.length;i++)f[i]=uv[i]/16384;t.a={uv:new THREE.BufferAttribute(f,2),si:new THREE.BufferAttribute(new Uint8Array(unb(t.si)),4),sw:new THREE.BufferAttribute(new Uint8Array(unb(t.sw)),4,true),ix:new THREE.BufferAttribute(new Uint16Array(unb(t.ix)),1)}}
  const p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=raw[i]/PP.d.S;
  // 같은 위치의 점끼리 법선을 합쳐 이음매가 보이지 않게 한다
  const m=new Map(),id2=new Int32Array(n);for(let i=0;i<n;i++){const q=(raw[i*3]+32768)*4294967296+(raw[i*3+1]+32768)*65536+(raw[i*3+2]+32768);let v=m.get(q);if(v===undefined)m.set(q,v=m.size);id2[i]=v}
  const N=new Float32Array(m.size*3),ix=t.a.ix.array;for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const o of[ix[i],ix[i+1],ix[i+2]]){const w=id2[o]*3;N[w]+=x;N[w+1]+=y;N[w+2]+=z}}
  const nn=new Float32Array(n*3);for(let i=0;i<n;i++){const w=id2[i]*3,l=Math.hypot(N[w],N[w+1],N[w+2])||1;nn[i*3]=N[w]/l;nn[i*3+1]=N[w+1]/l;nn[i*3+2]=N[w+2]/l}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setAttribute('uv',t.a.uv);g.setAttribute('skinIndex',t.a.si);g.setAttribute('skinWeight',t.a.sw);g.setIndex(t.a.ix);return PP.geo[id]=g}
const PM={},pmat=(k,f)=>PM[k]||(PM[k]=bend(new THREE.MeshStandardMaterial(f())));
// 천 무늬. u=.5 가 앞 가운데, 0/1 이 등 가운데
function fabric(key,draw,w=768,h=512){return PM['t'+key]||(PM['t'+key]=(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);
  x.globalAlpha=.05;for(let i=0;i<2600;i++){x.fillStyle=i%2?'#000':'#fff';x.fillRect(Math.random()*w,Math.random()*h,1.5,3)}
  for(let i=0;i<26;i++){const X=Math.random()*w,q=x.createLinearGradient(X-26,0,X+26,0);q.addColorStop(0,'#0000');q.addColorStop(.5,i%2?'#000':'#fff');q.addColorStop(1,'#0000');x.globalAlpha=.07;x.fillStyle=q;x.fillRect(X-26,Math.random()*h*.5,52,h*.55)}x.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})())}
const shoeTex=c=>PM['sh'+c]||(PM['sh'+c]=(()=>{const v=document.createElement('canvas');v.width=v.height=512;const x=v.getContext('2d');x.drawImage(PP.tex.shoe.image,0,0,512,512);x.globalCompositeOperation='multiply';x.fillStyle=c;x.fillRect(0,0,512,512);x.globalCompositeOperation='source-over';x.fillStyle='#f3f3f0';x.fillRect(512*.75,512*.83,512*.25,512*.17);const t=new THREE.CanvasTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})());
const PF='"Black Han Sans","IBM Plex Sans KR","Noto Sans CJK KR",sans-serif';
function topTex(o){return fabric('T'+[o.kind,o.top,o.trim,o.bib,o.back].join(),(x,w,h)=>{x.fillStyle=o.top;x.fillRect(0,0,w,h);const tx=(s,X,Y,z,c)=>{x.font=`${z}px ${PF}`;x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';x.fillText(s,X,Y)};
  if(o.kind==='long'){x.fillStyle=o.trim;x.fillRect(w*.498,0,w*.005,h);for(const s of[.27,.73])x.fillRect(w*(s-.012),0,w*.024,h);x.fillRect(0,h*.10,w,h*.05);if(o.hiv){x.fillStyle='#e8f24a';x.fillRect(0,h*.34,w,h*.09);x.fillRect(0,h*.62,w,h*.09);x.fillStyle='#e9edf2';x.fillRect(0,h*.37,w,h*.03);x.fillRect(0,h*.65,w,h*.03)}}
  else{x.fillStyle=o.trim;for(const s of[.25,.75]){x.beginPath();x.moveTo(w*(s-.055),h);x.quadraticCurveTo(w*(s-.01),h*.5,w*(s-.05),0);x.lineTo(w*(s+.05),0);x.quadraticCurveTo(w*(s+.01),h*.5,w*(s+.055),h);x.fill()}}
  if(o.bib)for(const X of[w*.5,0,w]){const B=w*.27,H=h*.27,Y=h*(o.kind==='long'?.60:.62);x.fillStyle='#fdfdfb';x.fillRect(X-B/2,Y-H/2,B,H);x.fillStyle='#d8341f';x.fillRect(X-B/2,Y-H/2,B,H*.24);tx('아산 AX 마라톤',X,Y-H*.37,H*.17,'#fff');tx(o.bib,X,Y+H*.13,H*.58,'#14181f');x.fillStyle='#888';for(const a of[-1,1])for(const b of[-1,1]){x.beginPath();x.arc(X+a*B*.46,Y+b*H*.42,2.2,0,7);x.fill()}}
  if(o.back)for(const X of[0,w])tx(o.back,X,h*.36,h*.105,o.ink||'#fff');if(o.back)tx(o.back,w*.5,h*.40,h*.085,o.ink||'#fff')})}
const botTex=(c,t,hiv)=>fabric('B'+c+t+hiv,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle=t;for(const s of[.75,-.25])x.fillRect(w*(s-.018),0,w*.036,h);if(hiv){x.fillStyle='#e9edf2';x.fillRect(0,h*.62,w,h*.05)}},384,384);
// 달리기 한 주기(발 닿음=0)의 관절 각도(도)
const KEY_G={hip:[[0,33],[.1,24],[.2,8],[.33,-14],[.42,-19],[.5,-8],[.62,22],[.74,45],[.84,49],[.93,40]],knee:[[0,14],[.08,33],[.15,42],[.25,34],[.35,18],[.42,24],[.5,58],[.6,97],[.68,108],[.78,88],[.88,42],[.95,16]],ank:[[0,4],[.08,10],[.18,24],[.28,8],[.36,-20],[.42,-24],[.52,-14],[.66,-6],[.8,3],[.93,6]],toe:[[0,6],[.12,0],[.24,12],[.33,30],[.4,10],[.5,0],[.9,4]]};
const LUT={};for(const k in KEY_G){const K=KEY_G[k],n=K.length,at=i=>{const q=Math.floor(i/n);return[K[i-q*n][0]+q,K[i-q*n][1]]};LUT[k]=Float32Array.from({length:128},(_,j)=>{const c=j/128;let i=n-1;while(i>=0&&K[i][0]>c)i--;const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2),t=(c-b[0])/(d[0]-b[0]),w=d[0]-b[0],m1=(d[1]-a[1])/(d[0]-a[0])*w,m2=(e[1]-b[1])/(e[0]-b[0])*w,t2=t*t,t3=t2*t;return((2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*d[1]+(t3-t2)*m2)*Math.PI/180})}
const lut=(a,c)=>{c=(c%1+1)%1*128;const i=Math.floor(c),f=c-i;return a[i%128]*(1-f)+a[(i+1)%128]*f};
const AMP=.9;
const nameTag=(n,bgc='#0b1226c8')=>{const c=document.createElement('canvas');c.width=320;c.height=64;const x=c.getContext('2d');x.font='600 34px "IBM Plex Sans KR","Noto Sans CJK KR",sans-serif';const w=x.measureText(n).width+44;x.fillStyle=bgc;x.beginPath();x.roundRect((320-w)/2,6,w,52,26);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(n,160,33);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(Pl(1.15,.23),bend(new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false})));m.frustumCulled=false;return m};
function human(o){const D=PP.d.chars[o.ch],g=new THREE.Group(),B={},bs=PP.d.bones.map((n,i)=>{const b=new THREE.Bone(),p=PP.d.par[i],j=D.j[i],q=p<0?[0,0,0]:D.j[p];b.position.set(j[0]-q[0],j[1]-q[1],j[2]-q[2]);B[n]=b;if(p>=0)B[PP.d.bones[p]].add(b);else g.add(b);return b});
  for(const n of['armL','armR'])B[n].rotation.order='XZY';
  const sk=new THREE.Skeleton(bs,D.j.map(j=>new THREE.Matrix4().makeTranslation(-j[0],-j[1],-j[2]))),H=[],Lo=[],of=o.kind||'race',up={race:'singlet',tee:'tee',long:'jacket'}[of],dn=of==='long'?'pants':'shorts';
  const add=(k,m,to)=>{const s=new THREE.SkinnedMesh(partGeo(o.ch,k),m);s.bind(sk,new THREE.Matrix4());s.frustumCulled=false;s.castShadow=true;s.receiveShadow=k!==D.hair;g.add(s);to&&to.push(s);return s};
  const skin=pmat('S'+D.skin+(o.tone||''),()=>({map:PP.tex[D.skin],roughness:.62,color:o.tone||'#f6dcc8'})),
   topM=pmat('T'+[of,o.top,o.trim,o.bib,o.back,o.hiv].join(),()=>({map:topTex({...o,kind:of}),roughness:.82,side:THREE.DoubleSide})),botM=pmat('B'+[o.short,o.trim,o.hiv].join(),()=>({map:botTex(o.short,o.trim2||o.trim,o.hiv&&of==='long'),roughness:.85,side:THREE.DoubleSide})),
   sock=pmat('K'+(o.sock||'#f4f4f2'),()=>({color:o.sock||'#f4f4f2',roughness:.9})),shoe=pmat('H'+o.shoe,()=>({map:shoeTex(o.shoe),roughness:.6})),hair=pmat('A'+D.hair+(o.hair||''),()=>({map:PP.tex[D.hair],alphaTest:.42,side:THREE.DoubleSide,roughness:.52,color:o.hair||'#fff'}));
  for(const[lv,to]of[['H',H],['L',Lo]]){if(lv==='H'&&o.lowOnly)continue;const q=D.g+lv+'_';add(q+'body_'+of,skin,to);add(q+up,topM,to);add(q+dn,botM,to);if(of!=='long'||lv==='H')add(q+'sock',sock,to)}
  if(!o.lowOnly){add('eyes',pmat('eye',()=>({map:PP.tex.eye,roughness:.2})),H);add('brow',pmat('brow',()=>({map:PP.tex.brow,transparent:true,alphaTest:.25,roughness:.9,side:THREE.DoubleSide,color:o.hair||'#fff',polygonOffset:true,polygonOffsetFactor:-2})),H)}
  add('shoe',shoe);const hm=add(D.hair,hair);
  const hj=D.j[4],top=D.h,ey=partGeo(o.ch,'eyes');ey.computeBoundingBox();const eb=ey.boundingBox,eY=(eb.min.y+eb.max.y)/2-hj[1],eZ=eb.min.z-hj[2],cy=(top-hj[1])-.115,cz=eZ+.088;
  const gear=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;q.frustumCulled=false;B.head.add(q);return q};
  if(o.glasses){const m=pmat('G'+o.glasses,()=>({color:o.glasses,roughness:.08,metalness:.55,side:THREE.DoubleSide}));const v=new THREE.CylinderGeometry(.084,.081,.034,30,3,true,Math.PI-1.0,2.0);v.scale(.92,1,1.12);gear(v,m,0,eY-.002,cz-.024);gear(new THREE.CylinderGeometry(.085,.085,.007,30,1,true,Math.PI-1.62,3.24),pmat('Gf',()=>({color:'#1a1c20',roughness:.4,side:THREE.DoubleSide})),0,eY+.016,cz-.02)}
  if(o.cap||o.helmet){const c=o.cap||o.helmet,m=pmat('C'+c+(o.helmet?1:0),()=>({color:c,roughness:o.helmet?.3:.8,side:THREE.DoubleSide})),r=o.helmet?.128:.116,s=new THREE.SphereGeometry(r,30,16,0,6.284,0,1.62);s.scale(.94,o.helmet?.98:.92,1.1);gear(s,m,0,cy+(o.helmet?.012:.008),cz+.008);
    const b=new THREE.CylinderGeometry(r*(o.helmet?1.12:1),r*(o.helmet?1.14:1),.007,34,1,false,o.helmet?0:Math.PI-1.05,o.helmet?6.284:2.1);b.scale(.95,1,o.helmet?1.16:1.72);gear(b,m,0,cy+(o.helmet?.008:.012),cz+.008);if(o.helmet){const w=new THREE.BoxGeometry(.03,.02,.2);gear(w,m,0,cy+.013+r*.97,cz+.008)}}
  if(o.watch){const w=new THREE.CylinderGeometry(.034,.034,.026,16,1,true);const q=new THREE.Mesh(w,pmat('W',()=>({color:'#15181d',roughness:.5,side:THREE.DoubleSide})));q.position.set(0,.035,0);q.scale.z=1.25;B.handL.add(q)}
  g.scale.setScalar(1.13*(o.h||1));
  if(o.tag){const T=nameTag(o.tag,o.tagc);T.position.y=2.02;g.add(T);g.tag=T}
  // 발이 땅에 닿도록 골반 높이를 미리 계산
  const L1=D.j[11][1]-D.j[12][1],L2=D.j[12][1]-D.j[13][1],aH=D.j[13][1],off=D.j[0][1]-D.j[11][1],sup=c=>{const h=lut(LUT.hip,c)*AMP,k=lut(LUT.knee,c),a=h-k+lut(LUT.ank,c);let m=9;for(const z of[.05,-.12])m=Math.min(m,-aH*Math.cos(a)-z*Math.sin(a));return L1*Math.cos(h)+L2*Math.cos(h-k)-m};
  let hy=Array.from({length:64},(_,i)=>Math.max(sup(i/64),sup(i/64+.5)));for(let r=0;r<3;r++)hy=hy.map((v,i)=>(hy[(i+63)%64]+2*v+hy[(i+1)%64])/4);
  const side=[['L',0,-1],['R',.5,1]],rnd=(o.seed||0)*.37;
  g.lod=n=>{const h=n&&!o.lowOnly;if(g._l===h)return;g._l=h;for(const m of H)m.visible=h;for(const m of Lo)m.visible=!h;hm.visible=true};g.lod(!o.lowOnly);
  g.pose=(p,mode='run',t=0)=>{const c=p/6.28318,s=Math.sin(p),cs=Math.cos(p);
    if(mode==='run'||mode==='cheer'){const f=((c*64)%64+64)%64,i=Math.floor(f);B.hips.position.y=hy[i]*(1-f+i)+hy[(i+1)%64]*(f-i)+off;
      const yw=.13*Math.cos(p+.3);B.hips.rotation.set(-.07,yw,.05*Math.sin(p+.6));B.spine.rotation.set(-.05,-yw*.8,-.035*Math.sin(p+.6));B.chest.rotation.set(-.05,-yw*1.5,-.02*s);B.neck.rotation.set(.06,yw*.6,0);B.head.rotation.set(.08,yw*.6,.02*s);
      for(const[S,d,x]of side){const q=c+d,h=lut(LUT.hip,q)*AMP,k=lut(LUT.knee,q),a=lut(LUT.ank,q);B['leg'+S].rotation.set(h+.07,0,-x*.03);B['shin'+S].rotation.x=-k;B['foot'+S].rotation.x=a;B['toe'+S].rotation.x=lut(LUT.toe,q);
        const w=Math.cos((q+.5)*6.28318-.25);B['arm'+S].rotation.set(-.16+.62*w,x*(.42+.16*w),x*.13);B['fore'+S].rotation.x=1.62+.28*w;B['hand'+S].rotation.set(.05,0,x*.08)}
      if(mode==='cheer')for(const[S,,x]of side){B['arm'+S].rotation.set(.12,0,x*(2.55+.12*Math.sin(p*1.3)));B['fore'+S].rotation.x=.35}}
    else{const e=Math.sin(t*1.7+rnd)*.5;B.hips.position.y=D.j[0][1];B.hips.rotation.set(0,0,.02*e);B.spine.rotation.set(-.03,0,-.02*e);B.chest.rotation.set(-.02+.008*e,0,0);B.neck.rotation.set(0,0,0);B.head.rotation.set(.03,.15*Math.sin(t*.6+rnd),0);
      for(const[S,,x]of side){const f=mode==='ready'?(x>0?.32:-.22):0;B['leg'+S].rotation.set(f+(mode==='ready'?.06:0),0,x*.04);B['shin'+S].rotation.x=mode==='ready'?-.28:-.03;B['foot'+S].rotation.x=mode==='ready'?(x>0?-.1:.35):.02;B['toe'+S].rotation.x=0;
        B['arm'+S].rotation.set(mode==='ready'?(x>0?-.45:.3):.05,x*.3,x*.12);B['fore'+S].rotation.x=mode==='ready'?1.45:.22;B['hand'+S].rotation.set(0,0,0);
        if(mode==='up0'||mode==='up1'){const u=mode==='up1'?1:0;B['arm'+S].rotation.set(.25,0,x*(2.35+u*.4));B['fore'+S].rotation.x=.75-u*.5}
        if(mode==='clap0'||mode==='clap1'){const u=mode==='clap1'?1:0;B['arm'+S].rotation.set(.62,x*(.62-u*.5),x*.10);B['fore'+S].rotation.x=1.45;B['hand'+S].rotation.set(.15,0,0)}
        if(mode==='hold0'||mode==='hold1'){const u=mode==='hold1'?1:0;B['arm'+S].rotation.set(2.35+u*.18,x*.1,x*.06);B['fore'+S].rotation.x=.55}}
      if(mode==='ready')B.hips.position.y-=.03}};
  g.B=B;g.parts={H,Lo};return g}
// ---------- 관중: 자세 두 개를 구워 한 덩어리로 만들고 셰이더에서 오간다 ----------
const CELL=[],crowdT={value:0};
function crowdAtlas(){const c=document.createElement('canvas');c.width=1536;c.height=1024;const x=c.getContext('2d'),W=384,H=256,cells=[
  ['uni','#1d2a4d','#c23b2a'],['uni','#4a2230','#d9a441'],['zip','#2f7d62','#e9efe9'],['zip','#c9402c','#fff'],['tee','#f2efe8','#1f5fa8'],['tee','#ffc917','#101c3f'],['zip','#30343c','#9aa3b0'],['tee','#7fb2d8','#fff'],
  ['p','#6a7079','#5c6169'],['p','#26324f','#1c2640'],['p','#c2ad8b','#b19c7a'],['p','#33373f','#2a2d34'],['w','#fff','#fff'],['s','#e9e9e6','#fff'],['s','#30333a','#fff'],['p','#7b4a55','#6d404a']];
  cells.forEach(([k,a,b],i)=>{const X=(i%4)*W,Y=Math.floor(i/4)*H,P=W/1.5;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle=a;x.fillRect(X,Y,W,H);for(let n=0;n<14;n++){x.fillStyle=n%2?'#00000012':'#ffffff10';x.fillRect(X+Math.random()*W,Y,14,H)}const m=X+P*.5;
    if(k==='uni'){x.fillStyle='#fbfbf8';x.beginPath();x.moveTo(m-34,Y);x.lineTo(m+34,Y);x.lineTo(m,Y+H*.42);x.fill();x.fillStyle=b;x.beginPath();x.moveTo(m-6,Y+H*.06);x.lineTo(m+6,Y+H*.06);x.lineTo(m+8,Y+H*.34);x.lineTo(m,Y+H*.41);x.lineTo(m-8,Y+H*.34);x.fill();x.fillStyle='#0004';x.fillRect(m-1,Y+H*.42,2,H);x.fillStyle='#d9b65a';for(const q of[.52,.66])x.fillRect(m-7,Y+H*q,4,5);x.fillRect(m+26,Y+H*.34,12,12)}
    if(k==='zip'){x.fillStyle=b;x.fillRect(m-1.5,Y,3,H);x.fillRect(X,Y+H*.3,W,9)}if(k==='tee'){x.fillStyle=b;x.font=`26px ${PF}`;x.textAlign='center';x.fillText('아산',m,Y+H*.42)}if(k==='p'){x.fillStyle=b;x.fillRect(X,Y,W,8);for(let n=0;n<24;n++)x.fillRect(X+n*W/24,Y,3,H)}x.restore()});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function sway(m){const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.uT=crowdT;s.vertexShader='attribute vec3 posB;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;
  #ifdef USE_INSTANCING
  transformed=mix(position,posB,.5+.5*sin(uT*(8.+fract(instanceMatrix[3].z*.37)*4.)+instanceMatrix[3].z*2.3+instanceMatrix[3].x));
  #endif`)};m.customProgramCacheKey=()=>'sway';return m}
function crowdKit(){const at=crowdAtlas(),M={cloth:sway(bend(new THREE.MeshStandardMaterial({map:at,roughness:.85,side:THREE.DoubleSide})))},mk=(k,f)=>M[k]||(M[k]=sway(bend(new THREE.MeshStandardMaterial(f()))));
  // [인물, 옷, 윗옷 칸, 아래옷 칸, 치마, 동작, 머리색]
  const V=[['f2','long',0,8,1,'up'],['f1','long',0,8,1,'clap'],['m3','long',0,8,0,'up'],['m1','long',1,9,0,'clap'],['f3','long',1,8,1,'hold'],['m1','long',0,8,0,'hold'],['f4','long',2,10,0,'clap','#d8d0cc'],['m4','long',6,11,0,'clap','#cfc9c4'],['f3','tee',4,9,0,'up'],['m2','long',3,11,0,'up'],['f1','tee',5,11,0,'clap'],['m3','tee',7,10,0,'clap']];
  return V.map(([ch,kind,ct,cb,sk,act,hc],vi)=>{const D=PP.d.chars[ch],body=kind==='tee'||sk?'long':'long',h=human({ch,kind:'long',lowOnly:1,top:'#fff',trim:'#fff',short:'#fff',shoe:'#fff',seed:vi}),q=D.g+'L_',ps=[];
    ps.push([q+(sk||kind==='tee'?'body_race':'body_long'),'skin']);ps.push([q+(kind==='tee'?'tee':'jacket'),'cloth',ct]);if(!sk)ps.push([q+'pants','cloth',cb]);else ps.push([q+'sock','cloth',14]);ps.push(['shoe','cloth',sk||kind==='long'&&vi<6?14:13],[D.hair,'hair']);
    const pos=[],pb=[],nr=[],uv=[],groups=[],mats=[];const ske=h.parts.Lo[0].skeleton,bake=(geo,i,v,out)=>{const si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;out.set(0,0,0);const b=new THREE.Vector3().fromBufferAttribute(geo.attributes.position,i),w=new THREE.Vector3();for(let k=0;k<4;k++){const ww=sw.getComponent(i,k);if(!ww)continue;const j=si.getComponent(i,k);w.copy(b).applyMatrix4(v[j]);out.addScaledVector(w,ww)}return out};
    const fr=[0,1].map(f=>{h.pose(0,act+f);h.scale.setScalar(1);h.updateMatrixWorld(true);return ske.bones.map((b,i)=>new THREE.Matrix4().multiplyMatrices(b.matrixWorld,ske.boneInverses[i]))}),o=new THREE.Vector3(),n3=new THREE.Matrix3();
    const cell=(u,v,c)=>[((c%4)+clamp01(u/1.5)*.996+.002)/4,1-(Math.floor(c/4)+1-clamp01(v)*.992-.004)/4];
    const push=(key,m,c,geo)=>{const st=pos.length/3,ix=geo.index.array;for(let a=0;a<ix.length;a++){const i=ix[a];bake(geo,i,fr[0],o);pos.push(o.x,o.y,o.z);bake(geo,i,fr[1],o);pb.push(o.x,o.y,o.z);const j=geo.attributes.skinIndex.getX(i);o.fromBufferAttribute(geo.attributes.normal,i).transformDirection(fr[0][j]);nr.push(o.x,o.y,o.z);const U=geo.attributes.uv.getX(i),W=geo.attributes.uv.getY(i);uv.push(...(m==='cloth'?cell(key==='shoe'?.3:U,key==='shoe'?.5:W,c):[U,W]))}
      const k=m==='skin'?mk('s'+D.skin,()=>({map:PP.tex[D.skin],roughness:.65,color:'#f6dcc8'})):m==='hair'?mk('h'+D.hair+(hc||''),()=>({map:PP.tex[D.hair],alphaTest:.42,side:THREE.DoubleSide,roughness:.6,color:hc||'#fff'})):M.cloth;let g=groups.find(g=>g.k===k);groups.push({k,st,n:pos.length/3-st})};
    for(const[k,m,c]of ps)push(k,m,c,partGeo(ch,k));
    if(sk){const J=D.j,y1=J[1][1]+.07,y0=J[12][1]+.10,N=36;const g=[],r=(a,f)=>{const pl=1+.05*Math.cos(a*18)*f;return[Math.sin(a)*(.170+f*.07)*pl*(1),y1+(y0-y1)*f,Math.cos(a)*(.146+f*.07)*pl+J[0][2]-.012]};const st=pos.length/3;for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i/N*6.2832,b=(i+1)/N*6.2832,f=k/4,e=(k+1)/4;for(const[A,F]of[[a,f],[a,e],[b,f],[b,f],[a,e],[b,e]]){const p=r(A,F);pos.push(...p);pb.push(p[0],p[1],p[2]);nr.push(Math.sin(A),.25,Math.cos(A));uv.push(...cell(A/6.2832,1-F,cb))}}groups.push({k:M.cloth,st,n:pos.length/3-st})}
    if(act==='hold'){const J=D.j,y=D.h+.36,st=pos.length/3;const P=[[-.42,-.2],[.42,-.2],[-.42,.2],[-.42,.2],[.42,-.2],[.42,.2]];const im=mk('pl'+vi%2,()=>{const s=sign(vi%2?'힘내세요!':'아산 화이팅',.84,.4,{bg:vi%2?'#ffc917':'#ffffff',fg:'#d8341f'});return{map:s.material.map,roughness:.8,side:THREE.DoubleSide}});for(const[a,b]of P){pos.push(a,y+b,-.2);pb.push(a,y+b+.07,-.2);nr.push(0,0,-1);uv.push(.5-a/.84,.5+b/.4)}groups.push({k:im,st,n:6})}
    const g=new THREE.BufferGeometry(),F=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));
    // 같은 재질끼리 모아 그리기 횟수를 줄인다
    const ks=[...new Set(groups.map(q=>q.k))],idx=[];ks.forEach((k,i)=>{const s=idx.length;for(const q of groups)if(q.k===k)for(let a=0;a<q.n;a++)idx.push(q.st+a);g.addGroup(s,idx.length-s,i);mats.push(k)});
    F('position',pos,3);F('posB',pb,3);F('normal',nr,3);F('uv',uv,2);g.setIndex(idx);g.scale(1.12,1.12,1.12);const B2=g.attributes.posB;for(let i=0;i<B2.array.length;i++)B2.array[i]*=1.12;g.userData.mats=mats;return g})}
const clamp01=v=>Math.max(0,Math.min(1,v));
