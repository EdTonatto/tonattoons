import { T, PI, V, M, E, box, sph, cyl, mesh, grad, boneco, ss, lp, cl, po, glow } from 'motor';
const BG='#173950', WHITE='#e9e5dc', BLUE='#52c9ed', GOLD='#ffc45e', HOT='#ff7757';
const hero={pele:'#d99a72',cabelo:'#4a2c20',roupa:'#2f9c95',calca:'#3a3f63',estilo:'cacho'};
function lighting(s){
 s.background=grad('#254962','#11293c');
 s.add(new T.HemisphereLight('#fff0d8','#334a67',2.2));
 const l=new T.DirectionalLight('#ffdaa7',3.5); l.position.set(-3,7,5); l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.001;l.shadow.normalBias=.035; s.add(l);
 const b=new T.DirectionalLight('#7fd8ff',1.3); b.position.set(4,3,-4); s.add(b);
}
function tube(p,pts,r,mat){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(x=>V(...x))),48,r,12,false),mat);
}
function ring(p,r,w,mat,x,y,z){
 const m=mesh(p,new T.TorusGeometry(r,w,12,48),mat,x,y,z);m.rotation.x=PI/2;return m;
}
function bathroom(s,closing=false){
 lighting(s);
 const wall=M('#9ebec2'), grout=M('#e9efeb'), metal=M('#8fa9b1',{metalness:.55}), porcelain=M(WHITE);
 box(s,7,5.8,.18,wall,0,2.5,-1.3);
 for(let i=-4;i<=4;i++)box(s,.025,5.8,.03,grout,i*.78,2.5,-1.19);
 for(let i=0;i<8;i++)box(s,7,.026,.03,grout,0,i*.74,-1.19);
 box(s,7,.18,6,M('#78a1a8'),0,-.1,1.0);
 tube(s,[[.7,3.6,-1.2],[.7,3.6,-.5],[.7,3.58,.15],[.7,3.4,.45]],.09,metal);
 cyl(s,.44,.66,.38,porcelain,.7,3.25,.45);
 cyl(s,.67,.65,.09,metal,.7,3.03,.45);
 const valve=new T.Group();s.add(valve);valve.position.set(.7,1.65,-.92);
 cyl(valve,.25,.25,.2,metal,0,0,0).rotation.x=PI/2;
 box(valve,.73,.13,.18,M(GOLD),0,0,.16);
 const droplets=[];
 for(let i=0;i<65;i++){const a=i*2.399963,r=.5*Math.sqrt((i%17)/16);const m=sph(s,.025,M(BLUE,{roughness:.25}),.7+r*Math.cos(a),0,.45+r*Math.sin(a),[.6,2.0,.6]);droplets.push({m,a,r,i});}
 const p=boneco(s,hero);p.r.position.set(-.9,0,.2);p.r.scale.setScalar(.76);p.r.rotation.y=.2;
 return(t,D=5)=>{
  const k=closing?1-ss(t,0,D*.55):ss(t,0,D*.28);valve.rotation.z=-PI*.42*k;
  p.pose(t,{feliz:.8,olha:.35,pit:-.11,maoD:[.78,1.55,.1]});
  droplets.forEach(({m,i,a,r})=>{const q=(t*1.7+i*.071)%1;m.visible=k>.04&&q<k;m.position.y=2.94-q*2.5;m.material.color.set(BLUE);});
 };
}
function model(s,mode){
 lighting(s);
 const p=new T.Group();s.add(p);
 const shell=M(WHITE,{side:T.DoubleSide}), rim=M('#9aaeb3',{metalness:.28}), copper=M('#cd9553',{metalness:.5}), rubber=M(GOLD,{roughness:.85}), water=M(BLUE,{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
 // Cutaway: posterior half of housing. Front half absent; no misleading transparent electrical enclosure.
 mesh(p,new T.CylinderGeometry(1.12,1.36,1.60,64,1,true,PI/2,PI),shell,0,2.20,0);
 ring(p,1.10,.045,rim,0,2.39,0);
 ring(p,1.34,.055,rim,0,1.42,0);
 mesh(p,new T.CylinderGeometry(1.18,1.31,.92,64,1,true,PI/2,PI),water,0,1.97,0,false);
 cyl(p,1.33,1.33,.09,shell,0,1.41,0);
 for(let i=0;i<32;i++){
  const a=i*2.399963,r=.08+.1*Math.sqrt(i)*1.75;
  cyl(p,.035,.035,.013,M('#466775'),r*Math.cos(a),1.354,r*Math.sin(a));
 }
 tube(p,[[1.72,2.12,0],[1.43,2.12,0],[1.22,2.03,0]],.17,rim);
 // Fixed rim and flexible disc. The radial deformation leaves the rim anchored.
 const membrane=mesh(p,new T.SphereGeometry(1.10,64,32),rubber,0,2.39,0);
 const orig=membrane.geometry.attributes.position.array.slice();
 const stem=cyl(p,.075,.075,.42,M('#ece6d5'),0,2.65,0);
 const lower=box(p,.57,.105,.42,copper,0,2.87,0);
 const upper=box(p,.57,.105,.42,copper,0,3.20,0);
 box(p,.82,.12,.63,M('#76868e'),0,3.35,0); box(p,1.45,.15,.14,shell,0,3.42,-.65); box(p,.13,.92,.16,shell,-.73,2.98,-.65); box(p,.13,.92,.16,shell,.73,2.98,-.65);
 // Schematic energy indicator on the heating element, not an actual glow temperature.
 const pts=[];for(let i=0;i<=120;i++){const u=i/120,a=u*PI*5.5,r=.13+.87*u;pts.push([r*Math.cos(a),1.76,r*Math.sin(a)]);}
 const coilMat=M('#787d80',{metalness:.7,roughness:.38,emissive:'#ff7646',emissiveIntensity:0});
 const coil=tube(p,pts,.055,coilMat);
 const dots=[];
 for(let i=0;i<58;i++){const mat=M(BLUE,{roughness:.3}); const m=sph(p,.035,mat,0,0,0,[.75,1.55,.75]);dots.push({m,i});}
 const incoming=[];
 for(let i=0;i<13;i++){const m=sph(p,.045,M(BLUE),0,2.12,0,[1.5,.7,.7]);incoming.push(m);}
 const flowHint=glow(p,BLUE,.85,1.35,2.12,0,.0);
 const hotHint=glow(p,HOT,1.9,0,1.76,0,.0);
 const outer=cyl(p,1.13,1.37,1.6,M(WHITE,{transparent:true,opacity:1,depthWrite:true}),0,2.20,0);
 const cap=cyl(p,1.13,1.13,.16,shell,0,3.05,0);
 outer.visible=cap.visible=false;
 function animate(t,D=5){
  let q=1,k=1,power=1,heat=1;
  const u=cl(t/D);
  if(mode==='duvida'){q=k=power=heat=0;outer.visible=cap.visible=u<.4;outer.material.transparent=true;outer.material.opacity=1-ss(u,.14,.4);}
  if(mode==='aberto'){q=k=power=heat=0;}
  if(mode==='entrada'){q=ss(u,.05,.45);k=power=heat=0;}
  if(mode==='pressao'){q=ss(u,.02,.34);k=.54*ss(u,.35,.85);power=heat=0;}
  if(mode==='membrana'){q=1;k=.55*ss(u,.08,.88);power=heat=0;}
  if(mode==='diafragma'){q=1;k=lp(.35,.78,ss(u,.12,.85));power=heat=0;}
  if(mode==='contato'){q=1;k=lp(.55,1,ss(u,.18,.66));power=k>=.99?1:0;heat=power*.6;}
  if(mode==='virada'){q=1;k=lp(.15,1,ss(u,.1,.64));power=k>=.99?1:0;heat=power*.65;}
  if(['resistencia','joule','quente'].includes(mode)){heat=ss(u,.03,.45);}
  if(mode==='vazao'){q=lp(1,.44,ss(u,.2,.75));heat=1;}
  if(mode==='fechar'){q=1-ss(u,.10,.85);k=1-ss(u,.18,.58);power=k>.99?1:0;heat=(1-ss(u,.2,.8));}
  if(mode==='desliga'){q=1-ss(u,.05,.7);k=1-ss(u,.06,.46);power=k>.99?1:0;heat=1-ss(u,.18,.65);}
  if(mode==='resposta'){q=ss(u,.03,.22)*(1-ss(u,.79,.98));k=ss(u,.15,.4)*(1-ss(u,.73,.91));power=k>.99?1:0;heat=ss(u,.4,.55)*(1-ss(u,.75,.95));}
  const pos=membrane.geometry.attributes.position;
  for(let j=0;j<pos.count;j++){const x=orig[3*j],y=orig[3*j+1],z=orig[3*j+2];const radius=Math.min(1,Math.hypot(x,z)/1.10);pos.setXYZ(j,x,y*.045+.225*k*(1-radius*radius),z);}
  pos.needsUpdate=true;membrane.geometry.computeVertexNormals();
  stem.position.y=2.65+.225*k;lower.position.y=2.87+.225*k;
  coilMat.emissiveIntensity=power*.65;
  coilMat.color.set(power?'#d58a55':'#787d80');
  hotHint.material.opacity=heat*.19;flowHint.material.opacity=q*.2;
  dots.forEach(({m,i})=>{
   const a=i*2.399963,r=.12+.99*Math.sqrt((i%47)/47),f=(t*(.75+q*.55)+i*.073)%1;
   m.visible=q>.03 && (i%9)/9<q;
   m.position.set(r*Math.cos(a),1.99-f*1.82,r*Math.sin(a));
   m.material.color.set(f>.18&&heat>.12?HOT:BLUE);
  });
  incoming.forEach((m,i)=>{const f=(t*1.2+i*.085)%1;m.visible=q>.03 && i/13<q;m.position.set(lp(1.78,1.16,f),2.12,-.02);});
 }
 return animate;
}
export const cenarios={gancho:s=>bathroom(s),loop:s=>bathroom(s,true)};
for(const n of ['duvida','aberto','entrada','pressao','membrana','diafragma','contato','virada','resistencia','joule','quente','vazao','fechar','desliga','resposta'])cenarios[n]=s=>model(s,n);
export function capa(s){model(s,'resistencia')(3,5);return {cam:[.8,3.4,13.7],olha:[.15,3.0,0]};}
