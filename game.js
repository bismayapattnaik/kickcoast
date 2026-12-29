'use strict';
const T=THREE,{sin,cos,min,max,abs,floor,PI,atan,exp}=Math,{x,y,road,turn,slope,length:distance,cap}=Coast,$=s=>document.getElementById(s);
let seed=34871;function rng(){return (seed=(1664525*seed+1013904223)>>>0)/4294967296}
const vec=(...v)=>new T.Vector3(...v),scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true,powerPreference:'high-performance'});
const red=0xfc492b,mint=0x19ebce,white=0xffefd2,ink=0x191f2e,honey=0xffaf28;
const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,10),pipe=new T.CylinderGeometry(1,1,1,10),leaf=new T.ConeGeometry(1,1,8),rock=new T.DodecahedronGeometry(1);
const mats=new Map();
function mat(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
 return mats.get(c)
}
const bright=c=>new T.MeshBasicMaterial({color:c});
const group=(p=scene,a=0,b=0,c=0)=>{let o=new T.Group();p.add(o);o.position.set(a,b,c);return o};
function obj(parent,g,c,a,b,d,w,h,l){
 let o=new T.Mesh(g,mat(c));parent.add(o);o.position.set(a,b,d);o.scale.set(w,h,l);return o
}
const cube=(p,...a)=>obj(p,box,...a),sphere=(p,...a)=>obj(p,ball,...a);
function tex(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
scene.fog=new T.FogExp2(0xf8c59d,.0027);
scene.add(new T.HemisphereLight(0xfff1db,0xac91a4,1.76));
const sun=new T.DirectionalLight(0xffd19c,2.16);sun.position.set(90,48,-84);scene.add(sun);
const skytex=tex(2048,1024,(c,w,h)=>{
 let g=c.createLinearGradient(0,45,0,570);
 ['#275390','#59a5cd','#a3d7de','#ffdaac','#ffad82','#e98772'].forEach((v,i)=>g.addColorStop([0,.47,.67,.808,.88,1][i],v));
 c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let j=0;j<76;j++){
  let a=rng()*w,b=255+rng()*232;
  for(let k=0;k<14;k++){
   c.fillStyle=k<9?'#fff4d821':'#fdbea713';c.beginPath();c.ellipse(a+rng()*212,b+rng()*12,9+rng()*63,1+rng()*4,-.016,0,2*PI);c.fill()
  }
 }
});
let sky=new T.Mesh(new T.SphereGeometry(1300,60,34),new T.MeshBasicMaterial({map:skytex,side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-10;scene.add(sky);
const glowtex=tex(256,256,c=>{
 let g=c.createRadialGradient(128,128,0,128,128,128);
 ['#ffffee','#fffbe6','#ffe491bc','#ffaf536a','#ff6b421c','#ffae4200'].forEach((v,i)=>g.addColorStop([0,.12,.15,.28,.53,1][i],v));c.fillStyle=g;c.fillRect(0,0,256,256)
});
const orb=new T.Sprite(new T.SpriteMaterial({map:glowtex,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));orb.scale.set(620,620,1);scene.add(orb);
const ocean=new T.Mesh(new T.PlaneGeometry(8000,8000),new T.ShaderMaterial({
 uniforms:{time:{value:0}},
 vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.72,55.31)))*4398.13);}
 void main(){
 vec3 dir=normalize(wp-cameraPosition);vec2 q=wp.xz;float s=hash(floor(q*vec2(.45,2.)+time*.35));
 float t=sin(q.y*2.5+sin(q.x*.33)+time)*.06;
 float shine=pow(max(0.,dot(normalize(dir.xz),normalize(vec2(.66,-1.)))),34.);
 vec3 c=mix(vec3(.015,.215,.34),vec3(.18,.61,.72),.28+s*.22+t);
 c=mix(c,vec3(1.,.81,.66),exp(-abs(dir.y)*4.8));
 c+=vec3(1.,.52,.17)*shine*(.31+step(.87,s+t)*.86);gl_FragColor=vec4(mix(c,vec3(1.,.74,.58),smoothstep(1540.,3590.,length(q-cameraPosition.xz))),1.);
 }`
}));ocean.rotation.x=-PI/2;ocean.position.y=-198;scene.add(ocean);

function scanned(name,repeat,shade){
 function load(m){
  const t=new T.TextureLoader().load('assets/'+name+'-'+m+'.jpg');
  if(m==='Diffuse')t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=4;return t
 }
 return new T.MeshPhongMaterial({map:load('Diffuse'),normalMap:load('nor_gl'),color:shade,normalScale:new T.Vector2(.63,.63),shininess:7,specular:0x171518,side:T.DoubleSide})
}
const roadmat=scanned('asphalt_02',2,0xb4afaf),cliffMat=scanned('rock_face_03',1,0xffd5ae),grit=scanned('aerial_rocks_02',1,0xffdcaa);
const position=(s,u=0,z=0)=>vec(x(s)+u*road(s),y(s)+z,-s);
function ribbon(a,b,c,ya,yb,step=2){
 const pts=[],uv=[],idx=[];
 for(let s=-36,i=0;s<=distance+164;s+=step,i++){
  for(let [l,v] of [[a,ya],[b,yb]]){let u=typeof l==='number'?l:l(s);let p=position(s,u,typeof v==='number'?v:v(s));pts.push(...p.toArray());uv.push(l===a?0:1,s/12)}
  let j=i*2;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();let m=new T.Mesh(geo,mat(c));scene.add(m);return m
}
ribbon(-5.6,5.6,roadmat,0,0);
ribbon(-8,-5.59,grit,.14,-.02);ribbon(5.59,9,grit,-.02,-.44);
ribbon(-16,-7,cliffMat,s=>6+3*sin(s*.058),-.4);
ribbon(-44,-15,cliffMat,s=>21+sin(s*.04)*9,s=>5+3*sin(s*.058));
ribbon(8,30,0xba7654,-.2,-31);ribbon(29,52,0x673d33,-29,-220);
for(let k of [-1,1]){ribbon(k*5.23-.072,k*5.23+.072,white,.025,.025);ribbon(k*.101-.056,k*.101+.056,0xffb33a,.023,.023)}
const batches=new Map(),helper=new T.Object3D();
function put(g,c,p,w,h,d,rx=0,ry=0,rz=0){
 let m=mat(c),id=g.id+'-'+m.id;if(!batches.has(id))batches.set(id,{g,m,list:[]});
 helper.position.copy(p);helper.scale.set(w,h,d);helper.rotation.set(rx,ry,rz,'YXZ');helper.updateMatrix();batches.get(id).list.push(helper.matrix.clone())
}
const scenery=[];function bake(parent=scene){
 for(let {g,m,list} of batches.values()){
  if(list.length<100){let im=new T.InstancedMesh(g,m,list.length);list.forEach((a,i)=>im.setMatrixAt(i,a));parent.add(im);continue}
  const groups=new Map();
  for(let matrix of list){let n=floor(-matrix.elements[14]/180);if(!groups.has(n))groups.set(n,[]);groups.get(n).push(matrix)}
  for(let [chunk,items] of groups){let im=new T.InstancedMesh(g,m,items.length);items.forEach((a,i)=>im.setMatrixAt(i,a));im.userData.station=chunk*180+90;scenery.push(im);parent.add(im)}
 }
 batches.clear()
}
function bar(a,b,w,c,g=pipe){
 const d=b.clone().sub(a);let m=mat(c),id=g.id+'-'+m.id;if(!batches.has(id))batches.set(id,{g,m,list:[]});
 let mid=a.clone().lerp(b,.5);
 batches.get(id).list.push(new T.Matrix4().compose(mid,new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.clone().normalize()),vec(w,d.length()+.04,w)))
}
const timber=0x68443b,metal=0xb2aba3,greens=[0x21473e,0x375936,0x617538,0x7a8237];
let treeShade=tex(256,128,(c,w,h)=>{
 const old=seed;
 for(let i=0;i<420;i++){
  let t=rng()*PI*2,v=rng()**.57,xx=128+cos(t)*v*104,yy=64+sin(t)*v*46;
  c.fillStyle='#ffffffa0';c.beginPath();c.ellipse(xx,yy,3+rng()*12,2+rng()*8,t,0,PI*2);c.fill()
 }
 seed=old
});
const groundShade=new T.MeshBasicMaterial({map:treeShade,color:0x182244,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
const plane=new T.PlaneGeometry();
for(let s of [181,722,1396]){
 const base=position(s,19,-.9);
 put(rock,cliffMat,base.clone().add(vec(0,-41,0)),11.6,43,16);
 for(let j=0;j<5;j++)put(pipe,j%2?0xe64828:0xfff1d5,base.clone().add(vec(0,j*3.3+2,0)),3-j*.263,3.32,3-j*.263);
 put(pipe,ink,base.clone().add(vec(0,17,0)),2.61,.41,2.61);
 put(pipe,bright(0xffdd83),base.clone().add(vec(0,18,0)),1.3,1.8,1.3);
 put(leaf,0xb32719,base.clone().add(vec(0,19.86,0)),2.15,2,2.15)
}
for(let j=0;j<29;j++){
 let a=110+sin(j*32)*27,b=-72*j;
 put(rock,0x414152,vec(a,-206,b),18,24,26);
 put(rock,0x716049,vec(a+12,-201,b+12),7,33,11)
}
function pine(s,u,h){
 let p=position(s,u,-.35);
 put(pipe,timber,p.clone().add(vec(0,h*.45,0)),.14,h,.14);
 for(let j=0;j<6;j++){
  let r=(.244-j*.026)*h;put(leaf,greens[j%3],p.clone().add(vec(0,h*(.395+.103*j),0)),r,h*.38,r,0,rng())
 }
}
function acacia(s,u,h){
 let p=position(s,u,-.36),t=p.clone().add(vec(-.4,h*.66,.5));
 bar(p,t,.22,timber);
 for(let j=0;j<7;j++){
  let a=j*2.4,r=h*(.1+rng()*.36),q=t.clone().add(vec(r*cos(a),h*(.065+rng()*.27),r*sin(a)));
  bar(t,q,.105,timber);put(rock,greens[j%4],q,h*.286,h*.183,h*.294,0,a,.1);for(let t=0;t<5;t++){let w=a*3+t*2.39;put(rock,greens[(t+j)%4],q.clone().add(vec(cos(w)*h*.21,t*h*.036-.07*h,sin(w)*h*.21)),h*.15,h*.108,h*.154,.15,w,.3)}
 }
 for(let i=0;i<6;i++){
  let q=s+2+rng()*3;put(plane,groundShade,position(q,min(4.2,u-3-rng()*5),.052),3+rng()*4,1.3+rng()*2.8,1,-PI/2+.103,rng()*.12)
 }
}
const chevrons=[-1,1].map(k=>new T.MeshBasicMaterial({map:tex(128,128,c=>{
 c.fillStyle='#ffb41a';c.fillRect(0,0,128,128);c.translate(64,64);c.scale(k,1);c.beginPath();c.moveTo(-48,-57);c.lineTo(-7,-57);c.lineTo(50,0);c.lineTo(-7,57);c.lineTo(-48,57);c.lineTo(8,0);c.fillStyle='#16151e';c.fill()
})}));
for(let s=-25;s<distance+118;s+=4){
 let a=position(s,5.88,.73),b=position(s+4,5.88,.73);
 bar(a,b,.16,metal,box);bar(a.clone().add(vec(0,-.23,0)),b.clone().add(vec(0,-.23,0)),.105,metal,box);
 put(box,timber,position(s,5.88,.34),.17,1.16,.16);
 put(box,white,position(s,5.88,.83),.18,.19,.16);
 if(abs(turn(s))>.013&&s%12===7){
  let k=turn(s)>0?1:-1;
  put(box,timber,position(s,-k*6.24,.74),.104,1.6,.1);
  put(box,chevrons[(k+1)/2],position(s,-k*6.24,1.68),1.32,1.32,.123,0,-atan(slope(s)))
 }
 if(rng()<.58)pine(s,-8-rng()*2,5+rng()*12);
 if(rng()<.18&&abs(s-3)>12)acacia(s,7.4,5+rng()*3.6);
 if(rng()<.25)acacia(s,-7,5+rng()*6);
 let r=1.6+rng()*3;
 rng();put(rock,cliffMat,position(s,-9.3-r*.35,r*.55),r,r*1.38,r*1.4,rng()*.48,rng());
 for(let i=0;i<16;i++){
  let u=(i%2?1:-1)*(5.74+rng()*1.36);
  put(leaf,i%3?0xd49c44:0xaba235,position(s+rng()*4,u,.12),.042,.25+rng()*.64,.047,rng()*.8,0,rng()-.5)
 }
}
for(let i=0;i<88;i++){
 let s=rng()*2050,x0=114+rng()*312;
 put(rock,[0x614d61,0x33465b,0x354955][i%3],vec(x0,-229,-s),44+rng()*74,48+rng()*125,rng()*91+43,0,rng());
 put(rock,0x725978,vec(-120-rng()*120,y(s)-49,-s),63,60+rng()*97,82)
}
const stripe=new T.MeshLambertMaterial({map:tex(384,96,(c,w,h)=>{
 c.fillStyle='#ef3818';c.fillRect(0,0,w,h);c.fillStyle='#fff4ce';c.transform(1,0,-.58,1,0,0);
 for(let i=0;i<8;i++)c.fillRect(65*i,0,30,96)
})});
const checkers=new T.MeshBasicMaterial({map:tex(512,64,c=>{for(let i=0;i<32;i++)for(let j=0;j<4;j++){
 c.fillStyle=(i+j)%2?'#fbecd2':'#1a1523';c.fillRect(i*16,j*16,16,16)
}})});
for(let k of [-1,1])put(box,red,position(distance,5.49*k,2.6),.32,5.35,.32);
put(box,checkers,position(distance,0,4.75),11.8,1.07,.28,0,-atan(slope(distance)));
ribbonFinish();
function ribbonFinish(){
 let o=cube(scene,checkers,0,0,0,11.1,.023,1.4);o.position.copy(position(distance,0,.06));o.rotation.order='YXZ';o.rotation.y=-atan(slope(distance));o.rotation.x=-.105
}
bake();const easyHide=group();
for(let reduced of [true,false]){
for(let h of Coast.hazards){
 if(Coast.enabled(h,0)!==reduced)continue;
 if(h.type==='car')continue;
 if(h.type==='gate'){
  for(let k of [-1,1]){
   put(box,ink,position(h.s,h.u+k*1.03,.52),.118,1.06,.148);
   put(box,ink,position(h.s,h.u+k*1.03,.09),.42,.18,.84);
   put(ball,honey,position(h.s,h.u+k*1.03,1.1),.13,.15,.13)
  }
  for(let z of [.35,.85])put(box,stripe,position(h.s,h.u,z),2.73,.34,.12,0,-atan(slope(h.s)))
 }else if(h.type==='oil'){
  for(let i=0;i<10;i++)put(plane,i%3?0x34223b:0x224064,position(h.s+rng()-.5,h.u+rng()-.5,.055+i*.002),1.4,2.8,1,-PI/2+.103,rng()*.15);
  for(let k of [-1,1])put(leaf,red,position(h.s,h.u+k*1.27,.32),.21,.7,.23)
 }else{
  put(rock,cliffMat,position(h.s,h.u,.49),1.02,.89,1,.31,.68);
  for(let k of [-1,1])put(rock,grit,position(h.s+.4,h.u+k*.85,.18),.44,.4,.42)
 }
}
bake(reduced?scene:easyHide)}
const cars=Coast.hazards.filter(h=>h.type==='car').map((h,i)=>{
 let o=group(),c=i%2?0xb64334:0xf3b455;
 cube(o,c,0,.55,0,1.94,.68,4.04);cube(o,ink,0,1.074,-.26,1.73,.63,2.47);cube(o,c,0,1.41,-.26,1.81,.13,2.57);
 cube(o,ink,0,.51,2.032,1.66,.29,.04);
 cube(o,metal,0,.275,2.058,1.98,.135,.11);
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   obj(o,pipe,ink,.96*s,.312,k*1.36,.345,.19,.345).rotation.z=PI/2;
   obj(o,pipe,metal,1.066*s,.312,k*1.36,.181,.028,.181).rotation.z=PI/2
  }
  cube(o,c,s*.865,1.14,0,.05,.54,.105);
  cube(o,bright(0xfff6ce),s*.68,.574,2.055,.36,.18,.045);
  cube(o,c,s*.876,1.12,.94,.072,.59,.096)
 }
 return {h,o}
});
function segment(parent,c,r1,r2){
 let o=obj(parent,new T.CylinderGeometry(r1,r2,1,10),c,0,0,0,1,1,1);
 return (a,b)=>{o.position.lerpVectors(a,b,.5);o.scale.y=a.distanceTo(b);o.quaternion.setFromUnitVectors(vec(0,1,0),a.clone().sub(b).normalize())}
}
const shadowmat=new T.MeshBasicMaterial({color:0x25142c,transparent:true,opacity:.49,depthWrite:false});
function rider(i){
 const root=group(),deck=group(root),coat=i?0xe44822:0x117d81,trim=i?0xffae3c:0x53ffe1,pants=i?0x283042:0x243655;
 const label=new T.MeshLambertMaterial({map:tex(160,160,c=>{
  c.fillStyle=i?'#ee5022':'#147778';c.fillRect(0,0,160,160);c.fillStyle='#fff7d6';c.font='italic 1000 98px Arial';c.fillText(i?'02':'01',16,116);c.fillRect(22,126,108,7)
 })});
 cube(deck,0x93532c,0,.127,0,.273,.059,1.115);cube(deck,ink,0,.161,0,.27,.014,1.08);
 for(let k of [-1,1]){
  cube(deck,trim,0,.166,.508*k,.268,.022,.052);
  cube(deck,metal,0,.095,k*.39,.345,.048,.066);
  for(let s of [-1,1])obj(deck,pipe,trim,s*.156,.066,k*.39,.066,.076,.066).rotation.z=PI/2
 }
 let chest=group(root);
 sphere(chest,coat,0,.222,0,.232,.331,.152);
 sphere(chest,coat,0,.368,0,.289,.158,.168);
 obj(chest,pipe,coat,0,.144,0,.186,.293,.168);
 obj(chest,pipe,pants,0,-.024,0,.176,.154,.176);
 obj(chest,plane,label,0,.298,.172,.295,.29,1);
 sphere(chest,ink,0,.491,0,.14,.094,.122);
 const head=group(chest,0,.59,0);
 sphere(head,i?white:ink,0,.084,0,.169,.182,.187);
 sphere(head,0x192435,0,.047,-.081,.164,.101,.149);
 sphere(head,trim,0,.069,.012,.175,.027,.185);cube(head,white,0,.146,.17,.071,.026,.021);
 const limbs=[-1,1].map(k=>{
  const shoe=group(deck,0,.212,k*.326);shoe.rotation.y=k*.26;
  cube(shoe,white,0,-.015,0,.274,.047,.111);sphere(shoe,ink,0,.027,0,.139,.064,.066);
  return {k,shoe,thigh:segment(root,pants,.109,.084),calf:segment(root,pants,.079,.051),arm:segment(root,coat,.089,.071),sleeve:segment(root,i?0xffb031:0x42b9b3,.081,.046),glove:sphere(root,ink,0,0,0,.078,.097,.068),knee:sphere(root,pants,0,0,0,.09,.099,.095)}
 });
 const shade=obj(root,new T.CircleGeometry(1,18),shadowmat,-.49,.044,.41,.34,1.21,1);shade.rotation.order='YXZ';shade.rotation.set(-PI/2,-.7,0);
 let shield=obj(root,new T.SphereGeometry(1,21,16),new T.MeshBasicMaterial({color:trim,opacity:.16,transparent:true,depthWrite:false}),0,.79,0,.94,1.05,.94);
 let ring=obj(root,new T.TorusGeometry(.89,.026,7,48),bright(trim),0,.29,0,1,1,1);ring.rotation.x=PI/2;
 return p=>{
  const lean=p.steer*.34+p.du*.028,hand=p.slide,side=lean<0?-1:1,t=p.tuck;
  const hip=vec(lean*.48+side*hand*.25,.88-t*.201-hand*.32,.07);
  root.position.copy(position(p.s,p.u,.045));root.rotation.order='YXZ';root.rotation.set(-.095,-atan(slope(p.s)),0);
  deck.rotation.y=-p.du*.032+side*hand*.82;deck.rotation.z=-lean*.22;
  chest.position.copy(hip);chest.rotation.order='ZXY';chest.rotation.set(-.26-.87*t-.46*hand,.22,-lean*.57-side*hand*.4);
  head.rotation.x=.16+t*.54+hand*.21;head.rotation.y=-.18-lean*.54;
  for(let l of limbs){
   let k=l.k,foot=vec(0,.24,k*.326).applyQuaternion(deck.quaternion);
   let q=hip.clone().add(vec(k*.096,0,k*.061));
   let strike=p.leg===k?sin(PI*cap(p.kick/.42,0,1)):0;
   foot.lerp(vec(k*.99,.83,.02),strike);
   l.shoe.position.copy(deck.worldToLocal(root.localToWorld(foot.clone())));l.shoe.position.y-=.028;
   l.shoe.rotation.z=k*.72*strike;
   let knee=foot.clone().lerp(q,.5).add(vec(k*.105+.064,-.025,-.18-.15*t-.11*hand));
   knee.lerp(q.clone().lerp(foot,.51),strike);l.thigh(q,knee);l.knee.position.copy(knee);l.calf(knee,foot);
   let shoulder=vec(k*.202,.378,0).applyQuaternion(chest.quaternion).add(hip);
   let down=k===side?hand:0;
   let elbow=shoulder.clone().add(vec(k*(.23-.114*t),-.225-.05*down,.075+.16*t));
   let palm=elbow.clone().add(vec(k*(.255-.37*t),-.128+.19*t,.014+.175*t));
   palm.lerp(vec(side*1.12,.096,.11),down);elbow.y-=.112*down;
   l.arm(shoulder,elbow);l.sleeve(elbow,palm);l.glove.position.copy(palm)
  }
  ring.visible=shield.visible=p.guard>0;ring.position.y=.36+.32*sin(p.guard*10)
 }
}
const riders=[rider(0),rider(1)],cam=new T.PerspectiveCamera(60,1,.071,4200);
function view(p,i,width,height,menu){
 for(let chunk of scenery){let dz=chunk.userData.station-p.s;chunk.visible=dz<570&&dz>-125}
 const s=p.s,k=atan(slope(s)),v=p.v;
 let pos=position(s,p.u,.93),dir=vec(sin(k),-.102,-cos(k));
 const back=menu?3.15:4.5+v*.025;
 cam.position.copy(pos).addScaledVector(dir,-back);
 cam.position.y+=menu?.49:1.03+p.slide*.28;cam.position.x+=menu?-1.45:-p.du*.079;
 let aim=position(s+9,p.u*.91,1.07);
 if(menu){aim.copy(pos);aim.x-=1.28;aim.y+=.032}
 cam.aspect=width/height;cam.fov=menu?47:min(80,53+v*.42+(cam.aspect<.86?6:0));cam.updateProjectionMatrix();
 cam.lookAt(aim);cam.rotateZ(-.057*p.steer);
 sky.position.copy(cam.position);orb.position.copy(cam.position).add(vec(603,107,-913));
 renderer.setViewport(width*i,0,width,height);renderer.setScissor(width*i,0,width,height);
 renderer.render(scene,cam)
}
let level=1,edge=[0,0];
for(let b of document.querySelectorAll('[data-level]'))b.onclick=()=>{level=Number(b.dataset.level);for(let btn of document.querySelectorAll('[data-level]'))btn.setAttribute('aria-pressed',String(btn===b))};
let g=Coast.init(),mode='menu',paused=false,playing=false,hiddenHud=false,last=0,acc=0,mask=[0,0],id='',me=0,seq=0,stream=null,online=false,want=false,clock=0,held=new Set(),touch=0,panels=[],soundOn=true,ac,noiseGain,noiseLP;
const label=i=>i?'EMBER':'TIDE';
function audio(){
 if(ac){ac.resume();return}
 try{
 ac=new AudioContext();let b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 let n=ac.createBufferSource();n.buffer=b;n.loop=true;noiseGain=ac.createGain();noiseGain.gain.value=0;noiseLP=ac.createBiquadFilter();noiseLP.type='lowpass';n.connect(noiseLP).connect(noiseGain).connect(ac.destination);n.start()
 }catch{}
}
function beep(f,d=.13){
 if(!ac||!soundOn)return;let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;
 o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+d);v.gain.setValueAtTime(.15,t);v.gain.exponentialRampToValueAtTime(.001,t+d);
 o.connect(v).connect(ac.destination);o.start();o.stop(t+d)
}
function layout(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(min(1.25,1480/w,940/h,devicePixelRatio));renderer.setSize(w,h,false);renderer.setScissorTest(true)
}
layout();addEventListener('resize',layout);
function panel(i){
 let p=document.createElement('div');p.className='panel';p.style.setProperty('--team',i?'#ff9868':'#65ffe9');
 p.innerHTML='<div class="veil"></div><div class="name"></div><div class="progress"><span></span><span></span></div><div class="warning"></div><div class="call"></div><div class="guard"><small></small><b></b><i></i></div><div class="speed"><b></b><small>MPH</small></div><div class="hint"></div><canvas class="route" width="180" height="260"></canvas>';
 $('hud').append(p);let q=s=>p.querySelector('.'+s);
 q('hint').textContent=mode==='net'?'← →  STEER    ↑  TUCK    SPACE  SLIDE    F  GUARD   G  KICK':i?'← →  STEER    ↑  TUCK    ↓  SLIDE    /  GUARD   .  KICK':'A D  STEER    W  TUCK    S  SLIDE    F  GUARD    G  KICK';
 return {speed:q('speed b'),name:q('name'),kick:q('guard small'),guard:q('guard b'),bar:q('guard i'),warning:q('warning'),call:q('call'),track:q('progress').children,veil:q('veil'),map:q('route').getContext('2d')}
}
function info(ui,p){
 let other=g.p[1-p.i],diff=p.s-other.s;
 ui.name.textContent=label(p.i)+'  /  '+(abs(diff)<.5?'EVEN':diff>0?'+'+Math.round(diff)+' m':Math.round(diff)+' m');
 ui.speed.textContent=Math.round(p.v*2.237);
 ui.kick.textContent=p.kcd?'KICK '+p.kcd.toFixed(1):abs(diff)<2.25&&abs(p.u-other.u)<2.55?'IN REACH  /  KICK':'KICK READY';
 ui.guard.textContent=p.guard?'GUARD UP':p.cool?'GUARD  '+p.cool.toFixed(1):'GUARD READY';
 ui.bar.style.transform='scaleX('+(p.guard?p.guard/1.12:1-p.cool/[4,5.5,6.5][g.level])+')';
 ui.call.textContent=p.ttl?p.msg:p.draft?'SLIPSTREAM':p.slide>.5?'POWERSLIDE':'';
 ui.veil.style.opacity=p.flash;
 for(let r of g.p)ui.track[r.i].style.left=min(99.5,100*r.s/distance)+'%';
 let c=ui.map;c.clearRect(0,0,180,260);c.beginPath();
 const line=(s,u=0)=>[90+(x(s)-x(p.s)+u)*1.04,225-(s-p.s)*1.54];
 for(let a=p.s;a<=p.s+132;a+=2)c.lineTo(...line(a));
 c.lineJoin='round';c.lineWidth=15;c.strokeStyle='#111e32a1';c.stroke();c.lineWidth=3;c.strokeStyle='#fff4d0';c.stroke();
 function dot(pt,col,r){c.fillStyle=col;c.beginPath();c.arc(...pt,r,0,PI*2);c.fill()}
 let closest=200,msg='';
 for(let h of Coast.hazards){
  if(!Coast.enabled(h,g.level))continue;let z=Coast.at(h,g.t),d=z-p.s;
  if(d>0&&d<132)dot(line(z,h.u),'#ff5426',6);
  if(d>0&&d<closest&&d<(h.type==='car'?66:49)){
   closest=d;msg=(h.type==='car'?'TRAFFIC':h.type.toUpperCase())+' · '+(abs(h.u)<1.55?'CENTER':h.u<0?'LEFT':'RIGHT')+' '+Math.ceil(d)+'m'
  }
 }
 if(!msg&&abs(turn(p.s+22))>.017&&p.v>24)msg=turn(p.s+22)>0?'RIGHT BEND  ↗':'↖  LEFT BEND';
 ui.warning.hidden=!msg;ui.warning.textContent=msg;
 if(abs(diff)<120)dot(line(other.s,other.u),other.i?'#ff6943':'#4effdf',8);dot(line(p.s,p.u),'white',9)
}
function dialog(tag,title,desc,choices){
 $('dialog').hidden=false;$('label').textContent=tag;$('heading').textContent=title;$('copy').textContent=desc;
 $('buttons').replaceChildren();choices.forEach(([s,fn],i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=fn;if(!i)b.className='main';$('buttons').append(b)})
}
function inactive(){return !playing||paused||g.win>=0}
function hud(){
 $('title').hidden=mode!=='menu'||!$('dialog').hidden;
 $('tools').hidden=$('hud').hidden=hiddenHud||inactive();
 $('pad').hidden=mode!=='net'||inactive();
 document.body.classList.toggle('net',mode==='net');
 if(inactive())$('go').textContent=''
}
function menu(){
 if(id){post('leave').catch(()=>{});id=''}
 stream?.close();stream=null;mode='menu';playing=online=paused=want=false;g=Coast.init(level);$('dialog').hidden=true;held.clear();hud()
}
function setup(){
 audio();held.clear();edge=[0,0];touch=0;mask=[0,0];playing=true;paused=want=hiddenHud=false;acc=0;last=performance.now();
 $('hud').replaceChildren();panels=mode==='local'?[panel(0),panel(1)]:[panel(me)];$('dialog').hidden=true;hud()
}
function local(){mode='local';g=Coast.init(level);setup()}
$('local').onclick=local;
$('help').onclick=()=>{
 dialog('Rider guide','CARVE','Roll downhill automatically. Tuck for speed, steer against the pull of corners and slide early to brake. Follow close behind for a slipstream. Skim a hazard for extra speed or guard one hit for 1.1 seconds. Kick when side by side. A guard reflects a kick onto the attacker. Easy has fewer hazards, Intermediate has the full course, and Hard has faster acceleration, stronger drift and a longer guard cooldown. Esc pauses, M mutes and H hides the HUD.',[['Split screen',local],['Back',menu]]);hud()
}
function results(){
 let title=g.win===2?'PHOTO TIE':label(g.win)+' WINS';
 const stats=g.p.map(p=>label(p.i)+' • '+p.kicks+' kicks, '+p.pass+' passes, '+p.blocks+' blocks').join('    /    ');
 dialog('Finish  /  '+g.t.toFixed(2)+' s',title,stats,[[want?'Waiting for rival':'Rematch',()=>{if(mode==='local')local();else if(!want){want=true;post('again');results()}}],['Exit',menu]]);hud()
}
function pauseUI(f){
 paused=f;held.clear();touch=0;inputs();if(f)dialog('Cape Relay','PAUSED','Both riders are stopped. Resume when you’re ready.',[['Resume',pause],['Exit race',menu]]);
 else $('dialog').hidden=true;hud()
}
function pause(){if(!playing||g.win>=0)return;if(mode==='net')post('pause');else pauseUI(!paused)}
$('tools').onclick=pause;
function post(path,extra=''){return fetch('/'+path+'?id='+id+extra,{method:'POST',keepalive:true}).then(async r=>{let value=await r.json();if(!r.ok)throw Error(value.error||'Race unavailable');return value})}
function waiting(){
 playing=false;dialog('Wi-Fi  /  '+label(me),'RIDERS  1 / 2','Open '+location.origin+' on the other device and choose Wi-Fi race. If this address is localhost, use the Wi-Fi address shown in the host window on the second device.',[['Leave',menu]]);hud()
}
$('join').onclick=async()=>{
 if(location.protocol==='file:'){
  dialog('Two devices','WI-FI RACE','Extract the ZIP and run Host race.cmd on one computer. Open the Wi-Fi address printed there on both devices, then choose Wi-Fi race on each.',[['Back',menu]]);hud();return
 }
 audio();$('join').disabled=true;
 try{
  let seat=await post('join','&level='+level);me=seat.i;id=seat.id;mode='net';waiting();
  stream=new EventSource('/live?id='+id);
  stream.onmessage=e=>{
   const data=JSON.parse(e.data),oldWin=g.win;g=data.g;
   if(data.connected<2){if(playing||online)waiting();online=false;return}
   if(!online||!playing||(oldWin>=0&&g.win<0)){online=true;setup()}
   if(g.win>=0){if(oldWin<0)results();return}
   if(paused!==data.paused)pauseUI(data.paused)
  };
  stream.onerror=()=>{menu();dialog('Wi-Fi','LINK LOST','Reconnect on the same Wi-Fi network, then join the race again.',[['Back',menu]]);hud()}
 }catch(e){dialog('Wi-Fi','NO SEAT',e.message,[['Back',menu]]);hud()}finally{$('join').disabled=false}
};
function send(){if(mode==='net'&&id&&playing)post('key','&seq='+(++seq)+'&k='+mask[0]).catch(()=>{})}
function inputs(){
 const bits=map=>map.reduce((v,[s,k])=>held.has(s)?v|k:v,0);
 let a=bits([['KeyA',1],['KeyD',2],['KeyW',4],['KeyS',8],['KeyF',16],['ShiftLeft',16],['KeyG',32]]),
 b=bits([['ArrowLeft',1],['ArrowRight',2],['ArrowUp',4],['ArrowDown',8],['Space',8],['Slash',16],['ShiftRight',16],['Enter',16],['Period',32],['Numpad0',32]]);
 if(mode==='local'){edge[0]|=(a&~mask[0])&48;edge[1]|=(b&~mask[1])&48}
 mask=mode==='net'?[a|b|touch,0]:[a,b];send()
}
setInterval(send,330);
window.addEventListener('pagehide',()=>{if(id)post('leave').catch(()=>{})});
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='KeyM')soundOn=!soundOn;
 if(e.code==='Escape'){if(playing)pause();else menu();return}
 if(e.code==='KeyH'){hiddenHud=!hiddenHud;hud()}
 if(inactive())return;
 e.preventDefault();held.add(e.code);inputs()
});
addEventListener('keyup',e=>{held.delete(e.code);inputs()});
addEventListener('blur',()=>{held.clear();touch=0;inputs();if(mode==='local'&&!inactive())pause()});
for(let b of document.querySelectorAll('[data-bit]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch|=Number(b.dataset.bit);inputs()};
 b.onlostpointercapture=()=>{touch&=~Number(b.dataset.bit);inputs()}
}
let prev=4,crash=0;
function frame(now){
 let dt=min(.1,max(0,(now-last)/1000));last=now;clock+=dt;
 if(mode==='local'&&!inactive()){
  acc+=dt;while(acc>=Coast.step){Coast.tick(g,[mask[0]|edge[0],mask[1]|edge[1]]);edge=[0,0];acc-=Coast.step}
  if(g.win>=0)results()
 }
 let preview=mode==='menu'||!playing;
 if(preview){
  let s=clock*8%220;
  g.p.forEach((p,i)=>{p.s=s+i*10;p.u=i?2:-.88;p.tuck=i?.8:.45;p.steer=.24*sin(clock)})
 }
 if(!inactive()){
  let count=Math.ceil(-g.t);
  if(count!==prev&&count>=0)beep(count?520:910);
  prev=count;$('go').textContent=count>0?count:g.t<.74?'GO':'';
  let hit=max(...g.p.map(p=>p.flash));if(hit>crash+.1)beep(117,.32);crash=hit;
 }
 if(noiseGain){noiseGain.gain.value=inactive()||!soundOn?0:.059;noiseLP.frequency.value=g.p[me]?.v*32+110}
 ocean.material.uniforms.time.value=clock;
 cars.forEach(({h,o})=>{o.visible=Coast.enabled(h,g.level);let s=Coast.at(h,g.t);o.position.copy(position(s,h.u,.027));o.rotation.order='YXZ';o.rotation.set(-.1,-atan(slope(s)),0)});
 easyHide.visible=g.level!==0;
 riders.forEach((fn,i)=>fn(g.p[i]));
 let count=preview||mode==='net'?1:2;
 for(let i=0;i<count;i++){
  let p=g.p[preview?0:mode==='local'?i:me];
  view(p,i,innerWidth/count,innerHeight,preview);
  if(!preview&&!hiddenHud)info(panels[i],p)
 }
 if(!inactive())$('tools').textContent=(g.t<0?'READY':floor(g.t/60)+':'+String(floor(g.t%60)).padStart(2,'0'))+'   Ⅱ';
 requestAnimationFrame(frame)
}
menu();requestAnimationFrame(frame);
