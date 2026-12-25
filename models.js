// 재질: 지평선 휘어짐 + 발광(glow) 처리. glow 1=밤에 켜짐, 2=AX 전환율에 따라 켜짐, 3=항상
const U={bx:{value:0},by:{value:.00026},night:{value:0},lit:{value:0}};
function bend(m,glow){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uBx:U.bx,uBy:U.by,uNight:U.night,uLit:U.lit});
    s.vertexShader=(glow?'attribute float glow;varying float vGlow;':'')+'uniform float uBx,uBy;\n'+s.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
       {float d=max(0.,-mvPosition.z-9.);mvPosition.x+=uBx*d*d;mvPosition.y-=uBy*d*d;gl_Position=projectionMatrix*mvPosition;}${glow?'vGlow=glow;':''}`);
    if(glow)s.fragmentShader='varying float vGlow;uniform float uNight,uLit;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
      `float gk=vGlow>2.5?1.:vGlow>1.5?uLit:vGlow*uNight;if(vGlow>1.5&&vGlow<2.5)diffuseColor.rgb*=mix(.22,1.,uLit);
       totalEmissiveRadiance+=vColor*gk*1.35;`);
  };
  m.customProgramCacheKey=()=>'b'+(glow?1:0); return m}
let matFlat=bend(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}),1);
const matSmooth=bend(new THREE.MeshLambertMaterial({vertexColors:true}),1);
const C=h=>new THREE.Color(h);
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const rr=(a,b)=>a+(b-a)*R(), pick=a=>a[Math.floor(R()*a.length)];
const Bx=(x,y,z)=>new THREE.BoxGeometry(x,y,z), Cy=(a,b,h,n=8)=>new THREE.CylinderGeometry(a,b,h,n), Ic=(r,d=1)=>new THREE.IcosahedronGeometry(r,d),
  Cp=(r,l)=>new THREE.CapsuleGeometry(r,l,6,16), Pl=(w,h)=>new THREE.PlaneGeometry(w,h), Sp=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b), To=(r,t,a=8,b=28)=>new THREE.TorusGeometry(r,t,a,b);
// 여러 도형을 한 덩어리로 합치는 도구
// 색으로 재질을 정한다: 1 콘크리트 2 돌 3 나무 4 볏짚 5 금속판 6 기와 7 유리 8 벽돌, 0 매끈한 도장
const LAYS={2:'#9d978d #8d877d #b9b5aa #c4beb0 #d8d3c6 #a9a294 #a59a86 #8f8879 #a39b89 #7b7568 #b2a996 #a59d8d #b5b0a4 #a5a094 #c9c6bd',3:'#6b4c33 #6a4a34 #8a4f34 #4c3a2f #a33a28 #7a3b26 #6b432a #8a5a38 #5d3e29 #9a6a3e #8a5a32 #a8713f #a8321f #c3281c #8c3a26 #2f7d62 #3a7a62 #e2d3a4 #d9a13a',4:'#d6ac55 #c49a45 #cfa24b #8d6a30',5:'#c9d4e4 #93a5bf #aab8cc #8796ad #dfe6ef #8998a5 #eef3f6 #dbe4ea',6:'#3a424e #59636f #333a45 #434b56 #6b737c',7:'#47586f #29344a #5b7089 #6fb4d8 #8aa0b5 #b9d3e2 #ffd98a #ffdf9e #ffdc92 #dfeef2',1:'#d9cbb8 #c7b3a2 #e7dfd2 #b9c3c9 #cdd6dd #eef2f4 #6c6460 #efe6d2 #d9b98a #cfae80 #e3cda6 #eee9e0 #e3e6ea #efe2d3 #5f7fa8 #b5785a #6b8f83 #e8e4dc #dfe4e8 #e9ddcf #8d8d88 #e9e6dc',8:'#96665a #8a6a5e'};
const LMAP={};for(const k in LAYS)for(const c of LAYS[k].split(' '))LMAP[c]=+k;const LAY=(c,o)=>typeof c==='string'?(LMAP[c]??0):0;
class Kit{
  constructor(){this.w=[];this.hw=0;this.l=[];this.p=[];this.n=[];this.c=[];this.g=[]}
  add(geo,col,x=0,y=0,z=0,o={}){
    const g=geo.index?geo.toNonIndexed():geo.clone(),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)),new THREE.Vector3(o.sx||1,o.sy||1,o.sz||1));
    if(o.w){const P=g.attributes.position;for(let i=0;i<P.count;i++){const a=P.getX(i),b=P.getY(i),c=P.getZ(i),k=1+o.w*Math.sin(a*5.1+b*7.3+c*3.7);P.setXYZ(i,a*k,b*k,c*k)}}
    g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,base=C(col),own=g.attributes.color;
    for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.g.push(o.g||0);this.l.push(o.l??LAY(col,o))}
    // 창유리: 창마다 가운데에서 잰 좌표와 크기를 남겨 유리 너머 방을 그린다
    {const lay=o.l??LAY(col,o);let q=null;if(lay===7&&(o.g||0)<2.5&&/Box|Plane/.test(geo.type)){g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3());if(z.y>.55&&Math.min(z.x,z.z)<.25&&Math.max(z.x,z.z)>.55)q=[c,z]}
     for(let i=0;i<P.count;i++){if(!q||Math.abs(N.getY(i))>.5){this.w.push(0,0,0,0);continue}const X=Math.abs(N.getX(i))>.5;if((X?q[1].z:q[1].x)<.5){this.w.push(0,0,0,0);continue}this.hw=1;this.w.push(X?P.getZ(i)-q[0].z:P.getX(i)-q[0].x,P.getY(i)-q[0].y,(X?q[1].z:q[1].x)/2,q[1].y/2)}}
    for(let i=0;i<P.count;i+=3){const j=1+(o.j||0)*(R()-.5);for(let k=0;k<3;k++)own?this.c.push(own.getX(i+k)*j,own.getY(i+k)*j,own.getZ(i+k)*j):this.c.push(base.r*j,base.g*j,base.b*j)}
    return this}
  geo(){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('glow',this.g,1);f('lay',this.l,1);if(this.hw)f('win',this.w,4);return g}
}
const mesh=(g,m=matFlat,sh=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;o.frustumCulled=false;return o};
// 글자판
const signs={};
function sign(text,w,h,{bg='#fff',fg='#101c3f',glow=false,v=false,round=0}={}){
  const key=[text,w,h,bg,fg,v].join();
  if(!signs[key]){const c=document.createElement('canvas'),px=Math.min(128,1024/Math.max(w,h));c.width=w*px;c.height=h*px;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
    let f=v?Math.min(c.width*.78,c.height/text.length*.86):c.height*.68;x.font=`${f}px "Black Han Sans","IBM Plex Sans KR","Noto Sans CJK KR",sans-serif`;
    if(v)[...text].forEach((t,i)=>x.fillText(t,c.width/2,c.height*(i+.5)/text.length));
    else{const tw=x.measureText(text).width;if(tw>c.width*.9){f*=c.width*.9/tw;x.font=x.font.replace(/^[\d.]+px/,f+'px')}x.fillText(text,c.width/2,c.height*.53)}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;signs[key]={m:bend(new THREE.MeshBasicMaterial({map:t})),g:Pl(w,h)}}
  return mesh(signs[key].g,signs[key].m,false)}

// 기와·초가 지붕: 처마 끝이 들리는 곡면
function roofGeo(w,d,h,ridge,thatch,c1,c2){
  const nx=thatch?30:Math.round(w/.36)*4,nz=thatch?18:14,pos=[],nor=[],col=[],a1=C(c1),a2=C(c2);
  const F=(x,z)=>{const a=Math.min(1,Math.abs(x)/(w/2)),b=Math.min(1,Math.abs(z)/(d/2)),t=Math.max(b,(a-ridge)/(1-ridge),0);
    return thatch?h*Math.sqrt(Math.max(0,1-t*t*.96))-.1*h+.03*Math.sin(x*3.1+z*2.3):h*Math.pow(1-t,1.45)+h*.3*Math.pow(a,5)*Math.pow(b,3)+.075*Math.abs(Math.cos(Math.PI*x/.36))};
  const f=(i,k)=>{const x=(i/nx-.5)*w,z=(k/nz-.5)*d,e=.03;return{p:[x,F(x,z),z],n:new THREE.Vector3(F(x-e,z)-F(x+e,z),2*e,F(x,z-e)-F(x,z+e)).normalize().toArray()}};
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const A=f(i,k),B=f(i+1,k),D=f(i,k+1),E=f(i+1,k+1);for(const v of[A,D,B,B,D,E]){pos.push(...v.p);nor.push(...v.n);const q=thatch?(i%2?a1:a2):(Math.abs(Math.cos(Math.PI*v.p[0]/.36))>.5?a2:a1);col.push(q.r,q.g,q.b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
function giwa(k,w,d,h,y,x=0,z=0,ridge=.62){
  k.add(roofGeo(w,d,h,ridge,0,'#3a424e','#59636f'),0,x,y,z,{j:.12,l:6});k.add(Bx(w-.1,.12,d-.1),'#7a3b26',x,y-.05,z,{sx:.93,sz:.9});
  k.add(Bx(w*ridge,.28,.34),'#e9e6dc',x,y+h+.04,z);k.add(Bx(w*ridge+.2,.14,.42),'#333a45',x,y+h+.22,z);
  for(const s of[-1,1])k.add(Bx(.3,.55,.4),'#333a45',x+s*w*ridge/2,y+h+.25,z,{rz:s*.35})}
const cache={},P=(n,v,f)=>{const k=n+v;return cache[k]||(cache[k]=(()=>{const q=new Kit();f(q);return q.geo()})())};
const V=n=>Math.floor(R()*n);
// 낱낱의 잎: 덩어리 겉면에 작은 잎을 붙여 윤곽을 또렷하게 한다
// 휴대폰도 성능이 되면 컴퓨터와 같은 고화질로 그린다
const HI=(()=>{if(!matchMedia('(pointer:coarse)').matches)return true;let q='auto';try{q=localStorage.getItem('asan-ax-q')||'auto'}catch{}if(q!=='auto')return q==='high';try{if(localStorage.getItem('asan-ax-lite'))return false}catch{}const ios=/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent);const m=navigator.deviceMemory,n=navigator.hardwareConcurrency||4;return ios||(m===undefined?n>=8:m>=8&&n>=8)})(),LITE=!HI;
function leaves(k,n,cols,x,y,z,r,sy=.85,size=.3){if(LITE)n=Math.round(n*.4);for(let i=0;i<n;i++){const u=R()*2-1,a=R()*6.283,q=Math.sqrt(1-u*u),d=r*rr(.95,1.16);k.add(new THREE.CircleGeometry(size*rr(.7,1.2),3,0,2.4),pick(cols),x+q*Math.cos(a)*d,y+u*d*sy,z+q*Math.sin(a)*d,{rx:R()*6,ry:R()*6,rz:R()*6,j:.15})}}

const G={
 ginkgo:(big)=>P('gk'+(big?1:0),V(4),k=>{const h=big?6:rr(3.6,4.4);k.add(Cy(big?.75:.2,big?1.1:.34,h,8),'#6b4c33',0,h/2,0,{j:.2,w:.03});
   for(let i=0;i<3;i++)k.add(Cy(.08,.16,2.4,5),'#6b4c33',Math.cos(i*2.1)*.7,h+.4,Math.sin(i*2.1)*.7,{rz:-Math.cos(i*2.1)*.6,rx:Math.sin(i*2.1)*.6});
   const s=big?2.1:1;for(let i=0;i<9;i++){const a=i*2.4,r=(i<6?1.25:.4)*s,y=h+(.7+i*.42)*s;const q=rr(1.05,1.5)*s,cs=['#ffc917','#ffb80a','#ffd84a','#f5a80c'];k.add(Ic(q,1),pick(cs),Math.cos(a)*r,y,Math.sin(a)*r,{j:.3,w:.1,sy:.85});leaves(k,46,['#ffd22e','#ffc20f','#ffe169','#e89f0a'],Math.cos(a)*r,y,Math.sin(a)*r,q,.85,.26*Math.sqrt(s))}
   for(let i=0;i<26;i++)k.add(Pl(.22,.22),pick(['#ffc917','#ffdd55']),rr(-2.4,2.4)*s,.04,rr(-2.4,2.4)*s,{rx:-1.57,ry:0})}),
 tree:(cols,id)=>P('tr'+id,V(3),k=>{const h=rr(1.6,2.3);k.add(Cy(.14,.24,h,6),'#6a4a34',0,h/2,0);for(let i=0;i<6;i++){const q=rr(.75,1.15),x=Math.cos(i*2.4)*(i?.75:0),z=Math.sin(i*2.4)*(i?.75:0);k.add(Ic(q,1),pick(cols),x,h+.5+i*.28,z,{j:.3,w:.1});leaves(k,34,cols,x,h+.5+i*.28,z,q,1,.2)}}),
 pine:()=>P('pine',V(4),k=>{const h=rr(4,6),l=rr(-.12,.12);k.add(Cy(.15,.3,h,7),'#8a4f34',0,h/2,0,{rz:l,j:.25});for(let i=0;i<6;i++){const a=i*2.2,y=h*(.62+i*.085);const q=rr(1,1.5),x=Math.cos(a)*(1.5-i*.2)-l*y,z=Math.sin(a)*(1.5-i*.2);k.add(Ic(q,1),pick(['#2f6b3f','#3a7d46','#27593a']),x,y,z,{sy:.42,j:.3,w:.09});leaves(k,34,['#3f8a4d','#2f6b3f','#56a05c'],x,y,z,q,.42,.2)}}),
 persimmon:()=>P('per',V(2),k=>{k.add(Cy(.13,.24,2.6,6),'#4c3a2f',0,1.3,0);for(let i=0;i<7;i++){const a=i*.9;k.add(Cy(.03,.09,2,5),'#4c3a2f',Math.cos(a)*.7,3+i*.12,Math.sin(a)*.7,{rz:-Math.cos(a)*.8,rx:Math.sin(a)*.8})}
   for(let i=0;i<34;i++)k.add(Ic(.16,1),'#ff6a1f',rr(-1.7,1.7),rr(2.6,4.6),rr(-1.7,1.7))}),
 bush:(c,id)=>P('bu'+id,V(3),k=>{for(let i=0;i<4;i++)k.add(Ic(rr(.4,.7),1),pick(c),rr(-.9,.9),.3,rr(-.5,.5),{j:.25,w:.1,sy:.8})}),
 grass:(c,id)=>P('gr'+id,V(3),k=>{for(let i=0;i<22;i++)k.add(new THREE.ConeGeometry(.06,rr(.4,.9),3),pick(c),rr(-1.6,1.6),.25,rr(-1.6,1.6),{rz:rr(-.3,.3)})}),
 rice:()=>P('rice',V(2),k=>{k.add(Bx(17,.3,9.2),'#a9812c',0,.05,0);for(let x=-8;x<=8;x+=.8)for(let z=-4.2;z<=4.2;z+=1.4)k.add(new THREE.ConeGeometry(.42,1.05,4),pick(['#e3b83a','#d7a72d','#efcb58']),x+rr(-.1,.1),.65,z,{ry:R()*3})}),
 bale:()=>P('bale',V(2),k=>{for(let i=0;i<3;i++){k.add(Cy(.85,.85,1.4,16),'#f3f3ee',i*2,.85,rr(-.4,.4),{rx:1.57});k.add(Cy(.87,.87,.12,16),'#bfcfc9',i*2,.85,0,{rx:1.57})}}),
 greenhouse:()=>P('gh',0,k=>{k.add(new THREE.CylinderGeometry(2.6,2.6,13,14,1,false,-Math.PI/2,Math.PI),'#dfeef2',0,0,0,{rx:-1.57,ry:0,rz:0,g:.25});for(let i=-6;i<=6;i+=2)k.add(new THREE.TorusGeometry(2.64,.05,4,14,Math.PI),'#8fa6ad',0,0,i)}),
 pole:()=>P('pole',0,k=>{k.add(Cy(.13,.18,8,7),'#8d8d88',0,4,0);k.add(Bx(2.4,.14,.14),'#5e6266',0,7.3,0);k.add(Bx(1.8,.14,.14),'#5e6266',0,6.6,0);for(const x of[-1,0,1])k.add(Cy(.08,.08,.3,6),'#b45a3c',x,7.5,0)}),
 lamp:()=>P('lamp',0,k=>{k.add(Cy(.08,.12,6,6),'#4a5470',0,3,0);k.add(Bx(1.8,.1,.12),'#4a5470',.9,6,0);k.add(Bx(.8,.1,.3),'#fff0c8',1.6,5.92,0,{g:1})}),
 shop:()=>P('shop',V(7),k=>{const n=2+V(3),h=3.3+n*2.7,w=rr(7,8.4),br=R()<.28,c=br?pick(['#96665a','#8a6a5e']):pick(['#d9cbb8','#c7b3a2','#e7dfd2','#b9c3c9']);k.add(Bx(w,h,7),c,0,h/2,0);k.add(Bx(w+.2,.5,7.2),'#6c6460',0,h+.1,0);k.add(Bx(w-.3,.6,6.6),'#6c6460',0,h+.05,0,{l:1});
   k.add(Bx(w*.95,2.7,.12),'#2b3038',0,1.4,3.5,{l:0});const m=3;for(let i=0;i<m;i++){const x=(i-1)*w*.31;k.add(Bx(w*.285,2.2,.06),'#ffdf9e',x,1.35,3.58,{g:1});k.add(Bx(.05,2.3,.1),'#c9ced4',x-w*.15,1.35,3.6)}k.add(Bx(w*.93,.07,.1),'#c9ced4',0,2.0,3.6);
   k.add(Bx(w*.97,.85,.3),pick(['#f3f1ea','#23406e','#b5342a','#f0c22c','#2f6b52']),0,3.15,3.62);k.add(Bx(w*.97,.06,.34),'#c9ced4',0,2.72,3.62);
   for(let f=0;f<n;f++){const y=4.75+f*2.7;for(let i=0;i<3;i++){const x=(i-1)*w*.31,g=R()<.5?1:0;k.add(Bx(w*.25,1.5,.06),g?'#ffd98a':'#47586f',x,y,3.49,{g});k.add(Bx(w*.265,.08,.16),'#e9ecee',x,y+.78,3.52);k.add(Bx(w*.265,.1,.24),'#e9ecee',x,y-.8,3.55);for(const s of[-1,0,1])k.add(Bx(.06,1.5,.12),'#e9ecee',x+s*w*.128,y,3.52);if(R()<.35){k.add(Bx(.85,.6,.4),'#dfe1e0',x+.3,y-1.15,3.75);k.add(Cy(.2,.2,.03,16),'#555b61',x+.3,y-1.15,3.96,{rx:1.57})}}
     for(const s of[-1,1])for(const z of[-1.6,1.4]){const g=R()<.4?1:0;k.add(Bx(.06,1.3,1.5),g?'#ffd98a':'#47586f',s*w/2,y,z,{g});k.add(Bx(.16,.1,1.7),'#e9ecee',s*w/2,y-.7,z)}}
   k.add(Cy(.75,.8,1.3,20),'#e0b63a',w*.25,h+1.1,-1);k.add(Bx(1.6,.9,1.1),'#9aa4a8',-w*.22,h+.8,0);k.add(Cy(.03,.03,2.4,5),'#777',-w*.4,h+1.5,1);for(const y of[h+2,h+2.3])k.add(Bx(.9,.03,.03),'#777',-w*.4,y,1)}),
 station:()=>P('sta',0,k=>{k.add(Bx(30,3,9),'#cdd6dd',0,5.5,0);for(let x=-14;x<=14;x+=4)k.add(Cy(.4,.4,4,10),'#eef2f4',x,2,3.4);k.add(Bx(29,4.4,.2),'#6fb4d8',0,9,4.4,{g:.7});for(let x=-14;x<=14;x+=2)k.add(Bx(.16,4.6,.3),'#fff',x,9,4.5);
   for(let i=-8;i<=8;i++)k.add(Bx(2.1,.45,11.5),i%2?'#eef3f6':'#dbe4ea',i*2,13.4-i*i*.032,0,{rz:-i*.064});k.add(Bx(28,2.4,7.6),'#b9d3e2',0,11.3,0);k.add(Bx(31,.5,10),'#8998a5',0,7,0);k.add(Bx(26,3.6,.2),'#ffe2ae',0,1.9,-2,{g:1})}),
 spa:()=>P('spa',0,k=>{k.add(Cy(3.2,3.4,.9,20),'#9d978d',0,.45,0,{j:.2});k.add(Cy(2.7,2.7,.1,20),'#69d3dc',0,.92,0,{g:.5});for(let i=0;i<14;i++)k.add(Ic(rr(.4,.7),0),'#8d877d',Math.cos(i*.45)*3.3,.55,Math.sin(i*.45)*3.3,{j:.3});
   giwa(k,5,3.4,1.2,3.3,0,-2.2);for(const x of[-1.8,1.8])for(const z of[-3.2,-1.2])k.add(Cy(.13,.13,3.3,8),'#a33a28',x,1.65,z)}),
 river:()=>P('riv',0,k=>{k.add(new THREE.PlaneGeometry(46,20,10,8),'#5fb3d6',0,.03,0,{rx:-1.57,j:.12});for(let i=0;i<16;i++)k.add(Pl(rr(1,4),.09),'#eafaff',rr(-20,20),.06,rr(-9,9),{rx:-1.57,g:.4});for(let i=0;i<30;i++)k.add(new THREE.ConeGeometry(.1,rr(1,1.9),3),pick(['#d9c48a','#c9ac62']),rr(-24,-21.5),.7,rr(-10,10),{rz:rr(-.2,.2)})}),
 hongsal:()=>P('hong',0,k=>{const r='#c3281c';for(const x of[-6.4,6.4]){k.add(Cy(.34,.38,10,12),r,x,5,0);k.add(Cy(.6,.7,.7,10),'#b9b5aa',x,.35,0)}k.add(Bx(14.6,.26,.3),r,0,8.6,0);k.add(Bx(14.6,.26,.3),r,0,7.4,0);
   for(let x=-6;x<=6;x+=.55){const h=2.6+(Math.abs(x)<.8?1:0);k.add(Cy(.06,.06,h,5),r,x,7.2+h/2,0);k.add(new THREE.ConeGeometry(.1,.4,5),r,x,7.4+h,0)}
   k.add(new THREE.CylinderGeometry(.75,.75,.2,24,1,false,0,Math.PI),'#d8341f',0,9.1,0,{rx:1.57,rz:0});k.add(new THREE.CylinderGeometry(.75,.75,.2,24,1,false,Math.PI,Math.PI),'#1f4fa8',0,9.1,0,{rx:1.57})}),
 shrine:()=>P('shr',0,k=>{for(let i=0;i<4;i++)k.add(Bx(20-i*1.2,.5,14-i*1.2),'#c4beb0',0,.25+i*.5,0,{j:.1});for(let i=0;i<5;i++)k.add(Bx(5,.4,.8),'#d8d3c6',0,.2+i*.4,9.3-i*.7);
   for(let x=-6;x<=6;x+=3)for(const z of[-3.6,3.6]){k.add(Cy(.3,.33,4.4,10),'#a8321f',x,4.2,z);k.add(Bx(.9,.4,.9),'#2f7d62',x,6.3,z);k.add(Bx(.6,.3,1.3),'#d9a13a',x,6.65,z)}
   k.add(Bx(12,4,6.6),'#8c3a26',0,4,0);for(let x=-4.5;x<=4.5;x+=3){k.add(Bx(2.3,3.2,.1),'#3a7a62',x,3.9,3.36);for(let i=-3;i<=3;i++)k.add(Bx(.07,3.1,.08),'#e2d3a4',x+i*.3,3.9,3.42);}
   k.add(Bx(13.4,.5,8.2),'#2f7d62',0,6.85,0);k.add(Bx(13.5,.16,8.3),'#d9a13a',0,7.1,0);giwa(k,18,12,3.6,7.3)}),
 hanok:(big)=>P('hk'+(big?1:0),V(3),k=>{const w=big?13:8,d=big?6:5;k.add(Bx(w,.7,d+1.6),'#a9a294',0,.35,0,{j:.15});k.add(Bx(w-1.4,2.7,d-1),'#efe6d2',0,2,0);
   for(let x=-w/2+.7;x<=w/2-.6;x+=(w-1.4)/(big?6:4))k.add(Bx(.26,2.8,.26),'#6b432a',x,2,d/2-.45);k.add(Bx(w-1.2,.22,.3),'#6b432a',0,3.3,d/2-.45);k.add(Bx(w-1.3,.18,1.2),'#8a5a38',0,.95,d/2);
   for(let i=0;i<(big?5:3);i++){const x=(i-(big?2:1))*(w-1.8)/(big?5:3);k.add(Bx(1.25,1.8,.08),'#fff2cf',x,2.05,d/2-.42,{g:1});for(let j=-2;j<=2;j++)k.add(Bx(.05,1.8,.1),'#6b432a',x+j*.24,2.05,d/2-.4);for(let j=0;j<4;j++)k.add(Bx(1.25,.05,.1),'#6b432a',x,1.4+j*.45,d/2-.4)}
   giwa(k,w+2.6,d+2.8,big?2.5:2,3.5)}),
 choga:()=>P('cg',V(4),k=>{const w=rr(6.5,8.5),d=4.6;k.add(Bx(w,.5,d+1),'#a59a86',0,.25,0,{j:.2});k.add(Bx(w-1,2.3,d-.8),pick(['#d9b98a','#cfae80','#e3cda6']),0,1.6,0,{j:.05});for(const x of[-w/2+.6,-w/6,w/6,w/2-.6])k.add(Cy(.12,.13,2.4,6),'#5d3e29',x,1.6,d/2-.35);
   for(const x of[-w/3,0,w/3])k.add(Bx(1.1,1.5,.1),'#ffeec4',x,1.5,d/2-.36,{g:1});k.add(roofGeo(w+1.8,d+2.2,2,.5,1,'#d6ac55','#c49a45'),0,0,2.55,0,{j:.2,l:4});for(let i=-2;i<=2;i++)k.add(Cy(.05,.05,d+1,4),'#8d6a30',i*w/5,4.38-Math.abs(i)*.14,0,{rx:1.57,sz:.35})}),
 wall:(tile)=>P('wl'+(tile?1:0),V(3),k=>{for(let y=0;y<4;y++)for(let x=-5;x<5;x+=.72)k.add(Ic(.46,1),pick(['#8f8879','#a39b89','#7b7568','#b2a996']),x+.36+(y%2)*.3+rr(-.05,.05),.25+y*.38,rr(-.05,.05),{sz:.75,sy:.66,sx:rr(.85,1.1),rz:rr(-.2,.2),w:.09});
   if(tile){k.add(Bx(10,.2,1.3),'#6b737c',0,1.75,0);k.add(new THREE.CylinderGeometry(.75,.75,10,4,1),'#434b56',0,1.8,0,{rz:1.57,rx:.785,sz:.55})}else k.add(Cy(.62,.72,10,18),'#cfa24b',0,1.72,0,{rz:1.57,sx:.5})}),
 jars:()=>P('jars',V(2),k=>{k.add(Bx(4,.3,2.4),'#a59d8d',0,.15,0);for(let i=0;i<9;i++){const s=rr(.35,.6),x=-1.5+(i%4),z=-.7+Math.floor(i/4)*.7;k.add(Sp(s,12,8),'#5a2f20',x,.3+s*.9,z,{sy:1.15});k.add(Cy(s*.7,s*.8,.12,12),'#74432f',x,.3+s*1.95,z)}}),
 totem:()=>P('tot',V(2),k=>{for(const x of[-.7,.7]){k.add(Cy(.3,.34,3.4,9),'#9a6a3e',x,1.7,0,{j:.12});k.add(Sp(.12),'#fff',x-.13,2.75,.26);k.add(Sp(.12),'#fff',x+.13,2.75,.26);k.add(Sp(.06),'#111',x-.13,2.75,.37);k.add(Sp(.06),'#111',x+.13,2.75,.37);k.add(new THREE.ConeGeometry(.12,.45,6),'#8a5a32',x,2.5,.34);k.add(Bx(.36,.12,.1),'#b12a1c',x,2.15,.3);k.add(Cy(.44,.36,.35,9),x<0?'#26282c':'#c99a4a',x,3.5,0)}}),
 stonelamp:()=>P('sl',0,k=>{k.add(Cy(.5,.6,.35,6),'#b5b0a4',0,.17,0);k.add(Cy(.17,.22,1.3,6),'#b5b0a4',0,.95,0);k.add(Bx(.66,.6,.66),'#ffd890',0,1.85,0,{g:1});for(const x of[-.3,.3])for(const z of[-.3,.3])k.add(Bx(.14,.62,.14),'#b5b0a4',x,1.85,z);k.add(new THREE.ConeGeometry(.75,.55,6),'#a5a094',0,2.4,0)}),
 fab:()=>P('fab',V(4),k=>{const w=34,h=rr(12,17),d=16;k.add(Bx(w,h,d),'#c9d4e4',0,h/2,0);for(let y=2;y<h;y+=2.1){k.add(Bx(w+.1,.12,d+.1),'#93a5bf',0,y,0)}for(let x=-w/2+3.4;x<w/2;x+=4.2)k.add(Bx(.22,h,.4),'#aab8cc',x,h/2,d/2);
   k.add(Bx(w*.96,.9,.12),'#48dcff',0,h-1.4,d/2+.1,{g:2});k.add(Bx(.12,.9,d*.96),'#48dcff',w/2+.1,h-1.4,0,{g:2});k.add(Bx(.12,.9,d*.96),'#48dcff',-w/2-.1,h-1.4,0,{g:2});
   for(let x=-w/2+2;x<w/2-1;x+=2.1)for(const y of[3,5.2])k.add(Bx(1.5,1.1,.1),pick(['#ffe9b0','#bff0ff','#ffe9b0']),x,y,d/2+.08,{g:2,l:7});for(let z=-d/2+2;z<d/2-1;z+=2.4)for(const s of[-1,1])k.add(Bx(.1,1.4,1.7),'#bff0ff',s*(w/2+.08),4,z,{g:2,l:7});
   for(let i=0;i<4;i++){const x=-12+i*8;k.add(Bx(4,1.6,5),'#8796ad',x,h+.8,-2);k.add(Cy(.55,.65,rr(3,5),10),'#dfe6ef',x+1,h+2.6,3);k.add(Bx(.2,.2,.2),'#ff4a3a',x+1,h+5.3,3,{g:3})}
   for(let i=0;i<3;i++)k.add(Cy(.3,.3,w,8),['#e8b23a','#4aa7d8','#d2dae4'][i],0,1+i*.75,d/2+.8,{rz:1.57})}),
 frame:(c)=>P('fr'+c,0,k=>{for(const x of[-6.6,6.6]){k.add(Bx(.7,9,.7),'#27324f',x,4.5,0);k.add(Bx(.16,8.6,.76),c,x-Math.sign(x)*.32,4.5,0,{g:2});for(let y=1.6;y<8;y+=2){k.add(Bx(.12,1.5,2.6),'#0d1734',x-Math.sign(x)*.45,y+.4,0);k.add(Bx(.14,1.25,2.3),pick(['#ff5fa8','#48dcff','#8a6bff','#5bffb0']),x-Math.sign(x)*.47,y+.4,0,{g:2})}}
   k.add(Bx(14,.7,.8),'#27324f',0,9.1,0);k.add(Bx(13,.16,.86),c,0,8.72,0,{g:2})}),
 fence:()=>P('fen',0,k=>{for(let x=-5;x<=5;x+=2.5)k.add(Cy(.05,.05,1.7,5),'#8b98ad',x,.85,0);for(const y of[.4,1,1.6])k.add(Bx(10,.06,.06),'#8b98ad',0,y,0)}),
 rail:()=>P('ral',0,k=>{for(const x of[-6.8,6.8])k.add(Bx(.5,8,.5),'#3b5566',x,4,0);k.add(Bx(14.4,.4,.5),'#3b5566',0,8,0);for(const x of[-2.6,2.6]){k.add(Bx(.3,.25,20),'#dfe8ec',x,7.6,0);k.add(Bx(.08,.08,20),'#5fffe0',x,7.42,0,{g:2})}}),
 oht:()=>P('oht',0,k=>{k.add(Bx(1.5,.5,1.8),'#f4f7f8',0,7.1,0);k.add(Bx(1.3,1.1,1.2),'#ff9f2e',0,6.2,0);k.add(Bx(1.34,.12,1.24),'#5fffe0',0,6.3,0,{g:3})}),
 chip:()=>P('chp',0,k=>{k.add(Cy(2.2,2.6,.8,4),'#5a6b78',0,.4,0,{ry:.785});k.add(Bx(5.4,5.4,.7),'#1b2430',0,4.2,0);k.add(Bx(3.6,3.6,.8),'#39495a',0,4.2,0);k.add(Bx(2.6,2.6,.86),'#5fffe0',0,4.2,0,{g:2});for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){const a=j*1.571;k.add(Bx(.35,.8,.2),'#f1c04a',Math.cos(a)*3-Math.sin(a)*i,4.2+Math.sin(a)*3+Math.cos(a)*i,0,{rz:a+1.571,g:.4})}
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if((i+j)%2)k.add(Bx(.3,.3,.9),'#0c2b33',i*.34,4.2+j*.34,0)}),
 wafer:()=>P('waf',0,k=>{k.add(Cy(3.4,3.4,.16,48),'#aebfd0',0,4.4,0,{rx:1.57});for(let x=-3;x<=3;x+=.62)for(let y=-3;y<=3;y+=.62)if(Math.hypot(x,y)<3)k.add(Bx(.55,.55,.2),new THREE.Color().setHSL((.48+.1*(x+y)/3+1)%1,.75,.62),x,4.4+y,0,{g:.45});k.add(Bx(3.4,1.4,1.6),'#5a6b78',0,.6,0)}),
 apt:()=>P('apt',V(4),k=>{const f=13+V(8),h=f*1.45+.8,w=11;k.add(Bx(w,h,6),pick(['#eee9e0','#e3e6ea','#efe2d3']),0,h/2,0);k.add(Bx(1.5,h+2,6.4),pick(['#5f7fa8','#b5785a','#6b8f83']),pick([-3.5,0,3.5]),h/2+1,0);k.add(Bx(w+.2,.5,6.2),'#6c6460',0,h,0);k.add(Bx(3,2,3),'#d9cbb8',0,h+1,-.5);
   for(let i=0;i<f;i++){const y=1.2+i*1.45;for(let x=0;x<4;x++){const g=R()<.4?1:0;k.add(Bx(2.1,1,.05),g?'#ffdc92':'#5b7089',-4.05+x*2.7,y,3.01,{g});k.add(Bx(.05,1,.1),'#eef2f4',-4.05+x*2.7,y,3.03,{l:0});k.add(Bx(2.25,.32,.1),'#eef2f4',-4.05+x*2.7,y-.55,3.1)}k.add(Bx(w,.09,.32),'#d3d6d8',0,y-.74,3.1,{l:1});
     for(const s of[-1,1])for(const z of[-1.5,1.3])k.add(Bx(.05,.8,1),R()<.3?'#ffdc92':'#5b7089',s*(w/2+.01),y,z)}}),
 arch:(c1,c2)=>P('ar'+c1,0,k=>{for(const x of[-6.4,6.4]){for(let i=0;i<6;i++)k.add(Cy(.75,.75,1.32,14),i%2?c1:c2,x,.7+i*1.3,0);k.add(Bx(2,.5,2),'#3b4258',x,.25,0)}for(let i=0;i<10;i++)k.add(Cy(.75,.75,1.44,14),i%2?c1:c2,-6.35+i*1.41,8.1,0,{rz:1.57})}),
 knoll:(id,cols)=>P('kn'+id,V(3),k=>{k.add(Ic(24,3),cols[0],0,-6,0,{sy:.62,sx:1.5,j:.12,w:.03});for(let i=0;i<90;i++){const a=R()*6.28,q=Math.sqrt(R())*.86,x=Math.cos(a)*q*35,z=Math.sin(a)*q*23,y=-6+14.6*Math.sqrt(1-q*q);k.add(Ic(rr(1.1,2.1),1),pick(cols),x,y+1.2,z,{j:.3,w:.1,sy:1.15})}}),
 skyline:()=>P('skl',V(3),k=>{for(let i=0;i<7;i++){const h=rr(14,38),x=-30+i*10;k.add(Bx(7.5,h,6),pick(['#e8e4dc','#dfe4e8','#e9ddcf']),x,h/2,rr(-6,6));for(let y=2;y<h-1;y+=1.7)k.add(Bx(6.6,.7,6.2),'#8aa0b5',x,y,0,{g:R()<.4?.7:0})}}),
 bench:()=>P('ben',0,k=>{k.add(Bx(2.2,.1,.6),'#a8713f',0,.55,0);k.add(Bx(2.2,.5,.08),'#a8713f',0,.95,-.28,{rx:-.15});for(const x of[-.9,.9])k.add(Bx(.1,.55,.5),'#3a4048',x,.27,0)}),
 student:()=>P('stu',V(6),k=>{const sk=pick(['#f2c8a0','#e6b68c']),girl=R()<.5,up=R()<.65,bl=pick(['#22305c','#22305c','#5a2a36']);k.add(Cp(.21,.46),bl,0,1.1,0);k.add(Bx(.16,.34,.05),'#fff',0,1.25,.2);k.add(Bx(.06,.28,.06),'#d8341f',0,1.22,.215);
   if(girl){k.add(new THREE.CylinderGeometry(.22,.36,.42,14),'#6b7078',0,.78,0);for(const x of[-.1,.1]){k.add(Cp(.06,.4),sk,x,.38,0);k.add(Cy(.07,.07,.16,8),'#fff',x,.16,0)}}else for(const x of[-.11,.11])k.add(Cp(.085,.62),'#6b7078',x,.42,0);
   for(const x of[-.11,.11])k.add(Bx(.13,.1,.28),'#222',x,.05,.05);k.add(Sp(.19,16,12),sk,0,1.72,0);k.add(Sp(.205,16,12),'#231a18',0,1.77,-.035);if(girl)k.add(Cp(.13,.22),'#231a18',0,1.6,-.12);for(const x of[-.07,.07])k.add(Sp(.024),'#111',x,1.72,.18);k.add(Bx(.09,.025,.02),'#b5453a',0,1.63,.175);
   for(const s of[-1,1]){k.add(Cp(.062,.42),bl,s*.32,up?1.62:1.12,0,{rz:up?-s*.35:s*.22});k.add(Sp(.065),sk,s*(up?.44:.38),up?1.94:.84,0)}if(up&&R()<.7)k.add(Bx(.9,.5,.04),pick(['#ffc917','#fff','#ff9fc0']),0,2.2,.02)}),
 crowd:()=>P('cr',V(6),k=>{const sk=pick(['#f0c49a','#e2ae82']),c=pick(['#d8341f','#ffc917','#1f8fd8','#3da35d','#ffffff','#e86aa0']);k.add(Cp(.24,.5),c,0,1.15,0);k.add(Bx(.36,.8,.24),pick(['#2d3a5e','#4a4a4a','#a58a63']),0,.42,0);k.add(Sp(.21),sk,0,1.82,0);k.add(Sp(.225),pick(['#2a1d18','#4b3225','#777']),0,1.88,-.04);const u=R()<.6;for(const s of[-1,1]){k.add(Cp(.075,.45),c,s*.36,u?1.72:1.2,0,{rz:u?-s*.35:s*.25});if(u)k.add(Bx(.1,.5,.03),s>0?'#ffc917':'#fff',s*.5,2.25,0)}}),
 cross:()=>P('cross',0,k=>{for(let x=-4.4;x<=4.4;x+=1.1)k.add(Bx(.58,.012,3.4),'#f2f0ea',x,.016,0,{j:.05});k.add(Bx(9.6,.012,.32),'#f2f0ea',0,.016,3.2)}),
 arrow:()=>P('arw',0,k=>{k.add(Bx(.16,.012,2.6),'#f2f0ea',0,.017,.5);const g=new THREE.CircleGeometry(.62,3);g.rotateZ(Math.PI/2);k.add(g,'#f2f0ea',0,.024,-1.1,{rx:-1.57,sz:1})}),
 cone1:()=>P('cn1',0,k=>{k.add(new THREE.ConeGeometry(.17,.72,18),'#f2551d',0,.4,0);k.add(Cy(.105,.13,.13,18),'#f6f6f4',0,.42,0);k.add(Cy(.062,.08,.08,18),'#f6f6f4',0,.6,0);k.add(Bx(.42,.05,.42),'#e04a17',0,.03,0)}),
 bpole:()=>P('bpl',0,k=>{k.add(Cy(.05,.07,5.6,10),'#8d949c',0,2.8,0);k.add(Sp(.1),'#c9ced4',0,5.62,0)}),
 // 장애물과 아이템
 barrier:()=>P('bar',0,k=>{for(const x of[-.95,.95]){k.add(Bx(.12,.95,.12),'#e6e6e6',x,.48,0);k.add(Bx(.14,.1,.9),'#e6e6e6',x,.05,0)}for(let i=0;i<6;i++)k.add(Bx(.39,.38,.1),i%2?'#fff':'#e23a22',-.97+i*.39,.72,0,{g:.35})}),
 cones:()=>P('con',0,k=>{for(const x of[-.75,0,.75]){k.add(new THREE.ConeGeometry(.28,.85,12),'#ff6a1f',x,.46,0,{g:.3});k.add(Cy(.17,.21,.16,12),'#fff',x,.5,0,{g:.3});k.add(Bx(.6,.07,.6),'#ff6a1f',x,.04,0)}}),
 jarob:()=>P('jo',0,k=>{for(const x of[-.65,.05,.7]){k.add(Sp(.36,14,10),'#6a3623',x,.42,0,{sy:1.2});k.add(Cy(.24,.28,.1,12),'#8a5038',x,.86,0)}}),
 banner:()=>P('ban',0,k=>{for(const x of[-1.15,1.15])k.add(Cy(.07,.09,3,8),'#e9edf4',x,1.5,0);k.add(Bx(2.4,1.5,.12),'#d8341f',0,2.15,0,{g:.3});k.add(Bx(2.4,.16,.16),'#ffc917',0,1.36,0,{g:.4});for(const x of[-.7,0,.7])k.add(new THREE.ConeGeometry(.26,.42,3),'#fff',x,2.15,.08,{rx:3.1416,g:.4})}),
 cart:()=>P('cart',0,k=>{k.add(Bx(2,1.1,1.4),'#3d7a54',0,1,0);k.add(Bx(2.1,.12,1.5),'#ffc917',0,1.6,0);for(const x of[-1,1])k.add(Cy(.4,.4,.14,14),'#2a2f3a',x,.4,.3,{rz:1.57});for(let i=0;i<12;i++)k.add(Ic(.27,1),pick(['#d8341f','#e8542f']),-.75+(i%4)*.5,1.8+(i>7?.25:0),-.4+Math.floor(i/4)*.35);for(const x of[-.95,.95])k.add(Cy(.05,.05,1.7,6),'#eee',x,2.3,0);k.add(Bx(2.3,.14,1.7),'#fff',0,3.1,0);k.add(Bx(2.3,.3,.06),'#d8341f',0,2.98,.86)}),
 crate:()=>P('crt',0,k=>{k.add(Bx(2,.95,1.4),'#4f6c96',0,.5,0);k.add(Bx(1.7,.85,1.2),'#6d8bb8',.05,1.42,0);k.add(Bx(1.9,.12,1.44),'#ffb400',0,.9,0,{g:.8});k.add(Bx(1.2,.4,.06),'#ff4a3a',.05,1.45,.62,{g:3})}),
 rocks:()=>P('rok',0,k=>{for(let i=0;i<9;i++)k.add(Ic(rr(.45,.65),0),pick(['#8f8879','#a39b89','#7b7568']),rr(-.65,.65),.35+Math.floor(i/3)*.55,rr(-.25,.25),{j:.2});k.add(Cy(.4,.55,2.1,7),'#cfa24b',0,1.95,0,{rz:1.57,j:.2})}),
 agv:()=>P('agv',0,k=>{k.add(Bx(1.9,.55,1.9),'#f5f8f9',0,.5,0);k.add(Bx(1.96,.12,1.96),'#5fffe0',0,.36,0,{g:3});k.add(Bx(1.5,1.2,1.5),'#ff9f2e',0,1.4,0);k.add(Bx(1.2,.5,.06),'#12303a',0,.6,.96);for(const x of[-.3,.3])k.add(Sp(.1),'#5fffe0',x,.6,1,{g:3});k.add(Cy(.12,.12,.25,8),'#ff4a3a',0,2.12,0,{g:3})}),
 water:()=>P('wat',0,k=>{k.add(Bx(1.3,.75,.7),'#fff',0,.38,0);k.add(Bx(1.32,.16,.72),'#1f8fd8',0,.62,0);for(const x of[-.4,0,.4]){k.add(Cy(.15,.11,.34,10),'#eaf7ff',x,.95,0);k.add(Cy(.13,.13,.04,10),'#4fc3ff',x,1.1,0,{g:1})}}),
 data:()=>P('dat',0,k=>{k.add(new THREE.OctahedronGeometry(.36),'#0758a8',0,0,0,{g:3,sy:1.25});k.add(To(.52,.035,6,20),'#1579b8',0,0,0,{rx:1.2,g:3})}),
 ok:()=>P('pok',0,k=>{k.add(Bx(2.3,2.9,.14),'#0c2447',0,1.7,0);k.add(Bx(2.1,2.6,.1),'#18c26a',0,1.7,.05,{g:2.9});k.add(Bx(.24,.75,.08),'#fff',-.42,1.5,.13,{rz:.8,g:3});k.add(Bx(.24,1.45,.08),'#fff',.24,1.78,.13,{rz:-.65,g:3})}),
 ng:()=>P('png',0,k=>{k.add(Bx(2.3,2.9,.14),'#0c2447',0,1.7,0);k.add(Bx(2.1,2.6,.1),'#c42a1c',0,1.7,.05,{g:2.9});for(const s of[-1,1])k.add(Bx(.24,1.6,.08),'#fff',0,1.7,.13,{rz:s*.785,g:3});for(let i=0;i<5;i++)k.add(Bx(.05,.8,.09),'#2a0906',rr(-.9,.9),rr(.8,2.6),.12,{rz:rr(-1,1)})}),
 vent:()=>P('ven',0,k=>{k.add(Cy(1,1.1,.12,20),'#56607e',0,.06,0);for(let i=-3;i<=3;i++)k.add(Bx(.1,.1,1.7-Math.abs(i)*.18),'#222a42',i*.26,.12,0)}),
 mark:()=>P('mrk',0,k=>{for(let i=0;i<8;i++)k.add(Pl(2.3,.55),i%2?'#ffb400':'#ff3a22',0,.03,1.8+i*1.1,{rx:-1.57,g:3})}),
 jet:()=>P('jet',0,k=>{for(let i=0;i<7;i++)k.add(Ic(.55+i*.09,1),pick(['#ffe3b0','#ff9a3c','#ff5a2c']),rr(-.2,.2),.4+i*.55,rr(-.2,.2),{g:3,w:.12,j:.2})})
};
// 로봇 팔(관절이 움직임)
function robot(){const g=new THREE.Group(),y='#ff9f2e';
  const b=P('rb0',0,k=>{k.add(Cy(1.1,1.4,1,14),'#3a4560',0,.5,0);k.add(Cy(.9,.9,.6,14),y,0,1.2,0)}),a=P('rb1',0,k=>{k.add(Bx(.7,3.4,.7),y,0,1.7,0);k.add(Cy(.6,.6,1,14),'#e9edf4',0,0,0,{rx:1.57});k.add(Bx(.2,2.6,.74),'#fff',0,1.7,0)}),
   e=P('rb2',0,k=>{k.add(Bx(.5,2.8,.5),y,0,1.4,0);k.add(Cy(.5,.5,.8,14),'#e9edf4',0,0,0,{rx:1.57});k.add(Bx(1.1,.3,.4),'#3a4560',0,2.9,0);for(const x of[-.45,.45])k.add(Bx(.16,.8,.3),'#3a4560',x,3.3,0);k.add(Bx(.7,.7,.1),'#48dcff',0,3.7,0,{g:2})});
  const B=mesh(b),A=mesh(a),E=mesh(e);A.position.y=1.5;E.position.y=3.4;B.add(A);A.add(E);g.add(B);g.scale.setScalar(1.25);
  const ph=R()*6;g.userData.upd=t=>{const l=U.lit.value;B.rotation.y=Math.sin(t*1.1+ph)*1.2*l;A.rotation.z=.75-.35*Math.sin(t*1.7+ph)*l-(1-l)*-.3;E.rotation.z=1.2+.6*Math.sin(t*1.7+ph+1)*l+(1-l)*.7};return g}
// 러너
// AX 로봇 친구: 드론 / 네발 로봇 / 운반 로봇
function buddy(id){const g=new THREE.Group();
  if(id==='disp'){const b=mesh(P('bd0',0,k=>{k.add(Sp(.55,20,14),'#f4f7fb',0,0,0,{sy:.6});k.add(Cy(.2,.2,.1,20),'#0a78d6',0,-.05,.5,{rx:1.57,g:3});for(const x of[-1,1])for(const z of[-1,1]){k.add(Cp(.06,.7),'#3a4560',x*.5,.1,z*.5,{rx:1.57,ry:x*z*.785});k.add(To(.42,.05,8,24),'#19c8ff',x*.85,.18,z*.85,{rx:1.57,g:2.9})}k.add(new THREE.ConeGeometry(.5,.9,20,1,true),'#0a5fae',0,-.75,0,{g:2.95})}));b.scale.setScalar(.58);g.add(b);g.userData.upd=t=>{b.position.y=3.6+Math.sin(t*2.2)*.2;b.rotation.set(-.12,Math.sin(t)*.2,Math.sin(t*1.4)*.1)}}
  else if(id==='disp2'){const b=mesh(P('bd1',0,k=>{k.add(Bx(.6,.42,1.5),'#ffc917',0,0,0);k.add(Bx(.5,.12,1.3),'#2a3040',0,.25,0);k.add(Bx(.46,.4,.5),'#2a3040',0,.22,-.95);for(const x of[-.12,.12])k.add(Sp(.07),'#19c8ff',x,.26,-1.21,{g:3});k.add(Cy(.03,.03,.6,6),'#2a3040',0,.5,.6);k.add(Sp(.08),'#ff4a3a',0,.82,.6,{g:3})}));b.position.y=1;g.add(b);const L=[];for(const x of[-.36,.36])for(const z of[-.55,.55]){const u=mesh(P('bdl',0,k=>{k.add(Cp(.09,.34),'#2a3040',0,-.24,0)})),d=mesh(P('bdk',0,k=>{k.add(Cp(.065,.34),'#ffc917',0,-.22,0);k.add(Sp(.09),'#222',0,-.46,0)}));u.position.set(x,0,z);d.position.y=-.48;u.add(d);b.add(u);L.push([u,d,x*z>0?0:Math.PI])}
    g.scale.setScalar(1.25);g.userData.upd=t=>{b.position.y=1+Math.abs(Math.sin(t*11))*.08;for(const[u,d,p]of L){u.rotation.x=-.35+Math.sin(t*11+p)*.65;d.rotation.x=.75+Math.cos(t*11+p)*.35}}}
  else{const b=mesh(G.agv());b.rotation.y=Math.PI;g.add(b);g.userData.upd=t=>{b.position.y=Math.abs(Math.sin(t*9))*.03}}
  return g}
function runner({top='#d8341f',short='#101c3f',shoe='#ffc917',skin='#f0c096',hair='#241a17',bib='AX',long=0,pony=0,helmet=0,glasses=0,stripe='#fff',tag='',me=0,h=1}={}){const leg=long?short:skin,slv=long?top:skin;
  const g=new THREE.Group(),hip=new THREE.Group();g.add(hip);hip.position.y=.98;
  const K=f=>{const k=new Kit();f(k);return mesh(k.geo(),matSmooth)};
  hip.add(K(k=>{k.add(Cp(.2,.12),short,0,.02,0,{sx:1.05,sz:.8});k.add(Cp(.215,.32),top,0,.38,0,{sx:1.08,sz:.72});for(const s of[-1,1])k.add(Cp(.02,.36),stripe,s*.225,.38,.02);k.add(Cy(.075,.085,.14,10),skin,0,.72,0)}));
  const b=sign(bib,.3,.2,{bg:'#fff',fg:'#101c3f'});b.position.set(0,.4,.163);hip.add(b);
  const head=K(k=>{k.add(Sp(.165,18,14),skin,0,.13,0,{sy:1.12,sz:1.02});k.add(Sp(.178,18,12),hair,0,.17,.02,{sy:1.02});k.add(Sp(.05),skin,-.17,.12,0);k.add(Sp(.05),skin,.17,.12,0);k.add(To(.175,.022,6,24),'#fff',0,.2,.005,{rx:1.5});for(const x of[-.06,.06])k.add(Sp(.022),'#1a1a1a',x,.12,-.165);if(pony){k.add(Cp(.055,.2),hair,0,.08,.22,{rx:.45});k.add(Sp(.05),'#d8341f',0,.2,.18)}if(helmet){k.add(Sp(.215,20,12),helmet,0,.2,0,{sy:.85});k.add(Cy(.25,.25,.03,24),helmet,0,.2,-.03)}if(glasses)for(const x of[-.07,.07])k.add(To(.05,.01,6,14),'#111',x,.12,-.172)});head.position.y=.8;hip.add(head);
  const L=[],A=[];for(const s of[-1,1]){
    const th=new THREE.Group(),sh=new THREE.Group();th.position.set(s*.11,0,0);sh.position.y=-.45;th.add(K(k=>{k.add(Cp(long?.1:.092,.28),leg,0,-.22,0);k.add(Cp(.112,.16),short,0,-.12,0)}),sh);
    sh.add(K(k=>{k.add(Cp(long?.08:.068,.3),leg,0,-.2,0);k.add(Cy(.066,.066,.12,10),'#fff',0,-.36,0);k.add(Cp(.066,.17),shoe,0,-.45,-.06,{rx:1.57,sy:1,sz:.9});k.add(Bx(.13,.04,.31),'#fff',0,-.51,-.06)}));hip.add(th);L.push([th,sh]);
    const ar=new THREE.Group(),fo=new THREE.Group();ar.position.set(s*.27,.55,0);ar.rotation.z=s*.14;fo.position.y=-.27;ar.add(K(k=>{k.add(Cp(long?.068:.058,.2),slv,0,-.13,0);k.add(Cp(.075,.07),top,0,-.04,0)}),fo);fo.add(K(k=>{k.add(Cp(long?.06:.048,.18),slv,0,-.12,0);k.add(Sp(.062),skin,0,-.27,0);if(s<0)k.add(Cy(.056,.056,.05,10),'#19c8ff',0,-.2,0,{g:3})}));hip.add(ar);A.push([ar,fo])}
  g.scale.setScalar(1.12*h);if(tag){const T=sign(tag,1.9,.36,{bg:'#101c3f',fg:'#fff'});T.position.y=2.35;g.add(T);g.tag=T}
  g.pose=(p,mode,air=0)=>{ // mode: run jump slide cheer
    const s=Math.sin(p);hip.position.y=.98+Math.abs(Math.cos(p))*.07;hip.rotation.set(-.13,s*.1,0);head.rotation.set(.08,-s*.08,0);
    L.forEach(([t,k],i)=>{const q=p+i*Math.PI;t.rotation.x=Math.sin(q)*.85+.2;k.rotation.x=-(.2+1.55*Math.max(0,Math.cos(q)))});A.forEach(([a,f],i)=>{const q=p+i*Math.PI;a.rotation.x=-Math.sin(q)*.8-.1;f.rotation.x=1.6;a.rotation.z=(i?1:-1)*.14});
    if(mode==='jump'){L[0][0].rotation.x=1.25;L[0][1].rotation.x=-.9;L[1][0].rotation.x=-.75;L[1][1].rotation.x=-.9;A[0][0].rotation.x=-.9;A[1][0].rotation.x=1.5}
    if(mode==='slide'){hip.position.y=.3;hip.rotation.x=1.05;L[0][0].rotation.x=.45;L[0][1].rotation.x=-.05;L[1][0].rotation.x=.9;L[1][1].rotation.x=-1.3;head.rotation.x=-.7;A[0][0].rotation.x=-.8;A[1][0].rotation.x=-.6}
    if(mode==='cheer')A.forEach(([a,f],i)=>{a.rotation.x=0;a.rotation.z=(i?1:-1)*(2.6+Math.sin(p*2)*.15);f.rotation.x=.2})};
  return g}
