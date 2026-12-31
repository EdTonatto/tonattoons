import {T, M, E, V, PI, box, cyl, sph, mesh, grad, luzes, boneco, tex, glow, ss, lp, cl, po} from 'motor';

const GOLD='#ffc34d', TEAL='#3cabb0', DARK='#293749', LIGHT='#c7d9df', GREEN='#62a879';
const mat=M(DARK), edge=M('#526578'), amber=E(GOLD,0.6), glass=M('#73d4f2',{transparent:true,opacity:.38,roughness:.15,metalness:.18,depthWrite:false});
const hero={pele:'#d99a72',cabelo:'#492f23',roupa:'#409ba2',calca:'#344559',estilo:'cacho'};
function world(s){
  s.background=grad('#193b52','#317577','#83bdad');
  luzes(s,{ceu:'#ffe7c4',chao:'#304f59',hi:1.1,sol:'#ffddb0',si:3,pos:[-4,7,5]});
  box(s,24,.2,18,M('#477d7c'),0,-.1,0);
  const dust=po(s,14,'#ffe8aa');
  return dust;
}
function group(s,x=0,y=0,z=0){const g=new T.Group();s.add(g);g.position.set(x,y,z);return g;}
function ring(s,r,t,c,x,y,z){const a=mesh(s,new T.TorusGeometry(r,t,12,40),M(c),x,y,z);a.rotation.y=PI/2;return a;}
function disk(s,r,h,m,x,y,z){const a=cyl(s,r,r,h,m,x,y,z);a.rotation.z=PI/2;return a;}
function beam(s,a,b,r=.014,c=GOLD){
  let va=V(...a),vb=V(...b),d=vb.clone().sub(va);
  const m=mesh(s,new T.CylinderGeometry(r,r,d.length(),8),E(c,.7),0,0,0,false);
  m.position.copy(va.clone().add(vb).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}
function flower(s,x,y,z,scale=1){
  const g=group(s,x,y,z);g.scale.setScalar(scale);
  cyl(g,.26,.19,.34,M('#d88450'),0,.17,0);
  cyl(g,.035,.04,.66,M(GREEN),0,.64,0);
  sph(g,.15,M(GREEN),.13,.6,0,[1.3,.48,.55]).rotation.z=.65;
  for(let j=0;j<8;j++){let a=j*PI/4;sph(g,.16,M(GOLD),Math.cos(a)*.23,1+Math.sin(a)*.23,0,[.9,1,.55]);}
  sph(g,.19,M('#f49a42'),0,1,.08,[1,1,.55]);return g;
}
const photoTexture=(flip=false,blur=false)=>tex(256,256,(c,w,h)=>{
  c.fillStyle='#93c9bc';c.fillRect(0,0,w,h);
  c.save();if(flip){c.translate(w,h);c.rotate(PI);}
  if(blur)c.filter='blur(10px)';
  c.fillStyle='#7aa88b';c.fillRect(0,210,256,46);
  c.fillStyle='#4d8d68';c.fillRect(123,103,10,82);
  c.fillStyle='#d88450';c.beginPath();c.moveTo(91,171);c.lineTo(165,171);c.lineTo(153,224);c.lineTo(103,224);c.fill();
  for(let j=0;j<8;j++){let a=j*PI/4;c.fillStyle=GOLD;c.beginPath();c.ellipse(128+Math.cos(a)*33,83+Math.sin(a)*33,20,23,a,0,2*PI);c.fill();}
  c.fillStyle='#f49a42';c.beginPath();c.arc(128,83,24,0,2*PI);c.fill();c.restore();
});
function card(s,x,y,z,size,flip=false,blur=false){
 const g=group(s,x,y,z);box(g,size*1.08,size*1.1,.07,M('#faf0db'),0,0,0);
 mesh(g,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:photoTexture(flip,blur)}),0,0,.042,false);return g;
}
function machine(s,{photo=true,blur=false,mode='normal'}={}){
  const g=group(s,.58,2.05,0), Y=0;
  // Side cutaway: optical axis left to right; top, bottom, far wall and rear remain.
  box(g,2.15,1.64,.12,mat,.42,Y,-.65);
  box(g,2.15,.15,1.34,edge,.42,.9,0);
  box(g,2.15,.15,1.34,mat,.42,-.9,0);
  box(g,.16,1.8,1.34,mat,1.52,0,0);
  box(g,.52,.15,.43,edge,.87,1.03,-.25);
  cyl(g,.16,.16,.10,M('#e3ad55'),.87,1.13,-.25);
  const lens=group(g,-.64,0,0);
  for(let i=0;i<3;i++)ring(lens,.64,.065,i===1?'#6d919e':DARK,-.37+i*.2,0,0);
  // visible glass and its curved shape
  sph(lens,.59,glass,-.13,0,0,[.23,1,1]);
  const sensor=group(g,1.28,0,0);
  box(sensor,.075,1.25,1.22,M('#286f75'),0,0,0);
  box(sensor,.09,1.15,1.12,M('#364455'),-.06,0,0);
  const im=mesh(sensor,new T.PlaneGeometry(1.02,1.02),new T.MeshBasicMaterial({map:photoTexture(true,blur),side:T.DoubleSide}),-.112,0,0,false);
  im.rotation.y=-PI/2;im.visible=photo;
  // circuit board at back
  box(g,.08,1.35,1.2,M('#408775'),1.42,0,-.02);
  return {g,lens,sensor,im};
}
function optics(s,mode){
 const dust=world(s), f=flower(s,-1.92,1.35,0,1);
 const m=machine(s,{photo:mode!=='reflexao',blur:mode==='foco'});
 const source=[[-1.92,2.35,.07],[-1.92,1.52,.06]];
 const paths=[];const dots=[];const segments=[];const rays=group(s,0,0,0);
 const lensX=-.19, lensY=2.05, sensorX=1.76;
 for(let j=0;j<2;j++){
  for(let off of [-.24,.24]){
    let a=source[j],b=[lensX,lensY+off,.11],c=[sensorX, j===0?1.72:2.45,.1];
    if(mode==='foco'||mode==='ajuste')c=[sensorX,lp(b[1], j===0?1.72:2.45,.68),.1];
    let color=j===0?GOLD:'#ffdf90';
    const first=beam(rays,a,b,.012,color);
    const second=mode!=='reflexao'?beam(rays,b,c,.012,color):null;
    segments.push({first,second,j,off});
    paths.push([a,b,c]);dots.push(sph(rays,.038,E(color,1.4),0,0,0));
  }
 }
 const setBeam=(obj,a,b)=>{if(!obj)return;let va=V(...a),vb=V(...b),d=vb.clone().sub(va);obj.position.copy(va.clone().add(vb).multiplyScalar(.5));obj.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());obj.scale.y=d.length()/obj.geometry.parameters.height;};
 const blurred=mode==='ajuste'?photoTexture(true,true):null, sharp=mode==='ajuste'?photoTexture(true,false):null;
 const extra=mode==='final'?card(s,.2,3.44,.45,.85):null;
 return(t)=>{
   dust(t);f.rotation.y=.08*Math.sin(t*2);
   if(mode==='ajuste') {
     const k=ss(t,.2,2.3), delta=.18*(1-k); m.lens.position.x=-.64+delta;
     m.im.material.map=k>.75?sharp:blurred;
     paths.forEach((p,i)=>{let seg=segments[i];p[1][0]=lensX+delta;p[2][1]=lp(p[1][1],seg.j===0?1.72:2.45,lp(.68,1,k));setBeam(seg.first,p[0],p[1]);setBeam(seg.second,p[1],p[2]);});
   }
   dots.forEach((d,i)=>{let k=(t*.8+i*.22)%1;let p=paths[i];if(mode==='reflexao')k*=.49;
     let j=k<.5?0:1, u=k<.5?k*2:(k-.5)*2;d.position.set(...p[j].map((v,n)=>lp(v,p[j+1][n],u)));});
   if(extra){extra.scale.setScalar(.02+.98*ss(t,1.5,2.8));extra.rotation.y=-.1;}
 };
}
function fullCamera(s,x,y,z){
  const g=group(s,x,y,z);
  box(g,1.4,.91,.56,mat,0,0,0);box(g,.38,.2,.45,edge,.32,.49,0);
  cyl(g,.14,.14,.08,M(GOLD),.47,.61,0);
  for(let j=0;j<3;j++){const a=cyl(g,.37-j*.025,.37-j*.025,.19, j%2?edge:mat,0,0,.32+j*.16);a.rotation.x=PI/2;}
  const a=cyl(g,.28,.28,.05,glass,0,0,.73);a.rotation.x=PI/2;
  sph(g,.18,M('#63b9d5',{metalness:.4,roughness:.15}),0,0,.75,[1,1,.2]);return g;
}
function iris(s){
 const dust=world(s),g=group(s,0,2.5,0);
 const rim=mesh(g,new T.TorusGeometry(.87,.13,18,48),M(DARK),0,0,0);
 const blades=[];for(let i=0;i<7;i++){
  const h=group(g);h.rotation.z=i*2*PI/7;
  const shape=new T.Shape();shape.moveTo(-.53,.27);shape.lineTo(.15,.05);shape.lineTo(.66,.51);shape.lineTo(.39,.86);shape.lineTo(-.24,.82);shape.closePath();
  let b=mesh(h,new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelSegments:2,bevelSize:.015,bevelThickness:.015}),M(i%2?'#8295a0':'#506572'),0,0,i*.009);blades.push(b);
 }
 const light=glow(g,GOLD,.9,0,0,-.22,.75);
 return(t)=>{dust(t);let q=.5+.5*Math.cos(t*1.8);blades.forEach((b,i)=>{b.position.y=.03+.28*q;b.rotation.z=.33*q});light.scale.setScalar(.4+.65*q);};
}
function shutter(s){
 const dust=world(s),g=group(s,0,2.5,0);
 box(g,1.7,1.48,.12,mat,0,0,0);
 const im=mesh(g,new T.PlaneGeometry(1.45,1.25),new T.MeshBasicMaterial({map:photoTexture(true)}),0,0,.075,false);
 const top=box(g,1.48,.64,.08,edge,0,.32,.15), bottom=box(g,1.48,.64,.08,edge,0,-.32,.15);
 const sparks=Array.from({length:12},(_,i)=>sph(s,.035,E(GOLD,1.3),0,0,0));
 return(t)=>{dust(t);let k=ss(t,.55,1.05)*(1-ss(t,2.45,2.95));top.position.y=.32+k*.7;bottom.position.y=-.32-k*.7;
 sparks.forEach((b,i)=>{b.visible=k>.2;b.position.set(-.65+(i%4)*.42,2.05+Math.floor(i/4)*.44,1.5-((t*1.5+i*.12)%1)*1.35);});};
}
function pixels(s,mode){
 const dust=world(s),g=group(s,0,2.45,0),n=mode==='carga'?3:8;
 const colors=['#e45750','#5abb70','#508ed9'],cells=[];
 const size=mode==='carga'?.52: .21, stride=size+.036;
 box(g,n*stride+.17,mode==='carga'?.87:n*stride+.17,.12,mat,0,0,0);
 for(let y=0;y<(mode==='carga'?1:n);y++)for(let x=0;x<n;x++){
  let c=(y%2===0?(x%2===0?0:1):(x%2===0?1:2)),p=[(x-(n-1)/2)*stride,(y-(mode==='carga'?0:(n-1)/2))*stride,.12];
  let base=box(g,size,size,.1,M('#6c8892'),...p);
  const chip=box(g,size*.82,size*.82,.065,E(mode==='carga'?GOLD:colors[c],.2),p[0],p[1],.215);
  cells.push({base,chip,c,x,y});
 }
 let bits=[];if(mode==='carga'){for(let x=0;x<3;x++)for(let j=0;j<(x+1)*4;j++){let b=sph(s,.037,E(GOLD,1),0,0,0);bits.push({b,x,j});}}
 return(t)=>{dust(t);
   cells.forEach((a,i)=>{let k=ss(t,.3+i*.018,1.8+i*.018);
   if(mode==='sensor'||mode==='pixel')a.chip.material.color.set('#ffc34d');
   if(mode==='cores')a.chip.material.color.set(k>.7?colors[a.c]:'#788e99');
   a.chip.material.emissive.set(a.chip.material.color);a.chip.material.emissiveIntensity=.02+k*(.22+.35*Math.sin(i*.8+t*2)**2);
   if(mode==='carga')a.chip.material.emissiveIntensity=.05+k*(a.x+1)*.38;});
   bits.forEach(({b,x,j})=>{b.visible=t>j*.15;b.position.set((x-1)*stride+Math.sin(j*4)*.13,2.49+Math.cos(j*3)*.14,.32+Math.max(0,1.2-(t-j*.15)*1.1));});
 };
}
function processing(s){
 const dust=world(s),g=group(s,0,2.5,0);
 const a=group(g,-.62,0,0);box(a,.97,.97,.11,mat,0,0,0);
 for(let y=0;y<5;y++)for(let x=0;x<5;x++)box(a,.155,.155,.06,M(['#e45750','#5abb70','#508ed9'][(x+y*2)%3]),(x-2)*.175,(y-2)*.175,.09);
 const b=card(g,.61,0,.09,.92);
 const dots=Array.from({length:6},()=>sph(g,.035,E(GOLD,1),0,-.65,.15));
 return(t)=>{dust(t);b.scale.setScalar(.07+.93*ss(t,1,2.5));dots.forEach((d,i)=>d.position.set(lp(-.6,.6,(t*.85+i*.15)%1),-.65,.15));};
}
export const cenarios={
 gancho:s=>optics(s,'gancho'),
 foto(s){const d=world(s), h=boneco(s,hero), f=flower(s,-1.25,0,.1,1.35), c=fullCamera(s,.45,1.8,.45), p=card(s,.77,3.03,.2,.86);
 h.r.position.set(.85,0,-.15);h.r.rotation.y=-.25;h.r.scale.setScalar(.86);
 return(t)=>{d(t);h.pose(t,{feliz:1,maoE:[-.42,1.83,.52],maoD:[.24,1.8,.52],olha:-.3});c.rotation.y=-.65;p.scale.setScalar(.01+.99*ss(t,1.1,2.2));};},
 reflexao:s=>optics(s,'reflexao'),lente:s=>optics(s,'lente'),inversao:s=>optics(s,'inversao'),foco:s=>optics(s,'foco'),ajuste:s=>optics(s,'ajuste'),
 abertura:iris,tempo:shutter,sensor:s=>pixels(s,'sensor'),pixel:s=>pixels(s,'pixel'),carga:s=>pixels(s,'carga'),cores:s=>pixels(s,'cores'),filtros:s=>pixels(s,'filtros'),processador:processing,
 arquivo(s){const dust=world(s),p=card(s,0,2.5,0,1.35,true);return(t)=>{dust(t);p.rotation.z=PI*ss(t,.3,2.5);p.rotation.y=.12*Math.sin(t);};},
 final:s=>optics(s,'final')
};
export function capa(s){const d=world(s);const c=fullCamera(s,.24,2.32,.3);c.scale.setScalar(1.45);c.rotation.y=-.26;
 flower(s,-1.25,1.1,0,1.05);const p=card(s,1.12,1.7,.8,.88);p.rotation.z=-.16;d(1);
 return {cam:[.15,2.5,11.6],olha:[0,3.1,0]};}
