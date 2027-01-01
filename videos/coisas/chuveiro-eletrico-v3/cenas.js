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
 const valve=new T.Group();s.add(valve);valve.position.set(.7,1.65,-.23);
 tube(s,[[.7,1.65,-1.17],[.7,1.65,-.6],[.7,1.65,-.23]],.11,metal);
 cyl(valve,.25,.25,.2,metal,0,0,0).rotation.x=PI/2;
 box(valve,.73,.13,.18,M(GOLD),0,0,.16);
 const droplets=[];
 for(let i=0;i<65;i++){const a=i*2.399963,r=.5*Math.sqrt((i%17)/16);const m=sph(s,.025,M(BLUE,{roughness:.25}),.7+r*Math.cos(a),0,.45+r*Math.sin(a),[.6,2.0,.6]);droplets.push({m,a,r,i});}
 const p=boneco(s,hero);p.r.position.set(-.35,0,-.06);p.r.scale.setScalar(.92);p.r.rotation.y=.02;
 return(t,D=5)=>{
  const k=closing?1-ss(t,0,D*.55):ss(t,0,D*.28);valve.rotation.z=-PI*.42*k;
  const reach=ss(t,0,D*.22)*(1-ss(t,D*.48,D*.82));const turn=valve.rotation.z;
  p.r.position.x=-.48+.13*reach;
  p.pose(t,{feliz:.75,olha:.3,pit:lp(.02,-.35,ss(t,D*.3,D*.7)),maoD:[lp(.5,.94,reach),lp(.9,1.8+.14*Math.sin(turn),reach),lp(.12,-.02,reach)],maoE:[-.48,lp(.9,1.25,ss(t,D*.48,D*.9)),.18]});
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
 const arrows=[];for(let i=0;i<3;i++){const a=new T.ArrowHelper(V(0,1,0),V((i-1)*.46,2.03,.46),.22,0x52c9ed,.09,.08);p.add(a);arrows.push(a);}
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
  if(mode==='resposta')p.rotation.y=lp(-.30,.30,ss(u,0,1));
  if(mode==='ganchoMecanico')p.rotation.y=lp(-.40,.10,ss(u,0,.9));
  if(mode==='ganchoMecanico'){q=ss(u,0,.27);k=ss(u,.18,.53);power=k>=.99?1:0;heat=ss(u,.55,.85);}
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
  arrows.forEach((a,i)=>{a.visible=mode==='pressao'&&q>.35;a.position.y=1.95+Math.sin(t*3+i)*.035;a.setLength(.13+.18*q,.10,.085);});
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
   m.material.color.set(f>.35&&heat>.12?HOT:BLUE);
  });
  incoming.forEach((m,i)=>{const f=(t*1.2+i*.085)%1;m.visible=q>.03 && i/13<q;m.position.set(lp(1.78,1.16,f),2.12,-.02);});
 }
 return animate;
}

// Visual demonstrations: a different spatial composition for each explanation beat.
function stage(s){
 lighting(s);const g=new T.Group();s.add(g);return g;
}
function coilShape(p,y,mat,rad=1.05){
 const pts=[];for(let i=0;i<=160;i++){const u=i/160,a=u*PI*6,r=.12+(rad-.12)*u;pts.push([r*Math.cos(a),y,r*Math.sin(a)]);}
 return {mesh:tube(p,pts,.065,mat),curve:new T.CatmullRomCurve3(pts.map(v=>V(...v)))};
}
function flexDisc(p,y,r=1.1){
 const m=mesh(p,new T.SphereGeometry(r,64,32),M(GOLD,{roughness:.7}),0,y,0),a=m.geometry.attributes.position,original=a.array.slice();
 ring(p,r,.055,M('#9aaeb3',{metalness:.25}),0,y,0);
 return (k)=>{for(let i=0;i<a.count;i++){const x=original[i*3],z=original[i*3+2],rr=Math.min(1,Math.hypot(x,z)/r);a.setXYZ(i,x,original[i*3+1]*.05+.36*k*(1-rr*rr),z);}a.needsUpdate=true;m.geometry.computeVertexNormals();};
}
function exploded(s){
 const g=stage(s),shell=M(WHITE),metal=M('#9aaeb3',{metalness:.35}),cu=M('#cd9553',{metalness:.45});
 const parts=Array.from({length:4},()=>{const p=new T.Group();g.add(p);return p;});
 cyl(parts[0],1.05,1.26,.24,shell,0,0,0);for(let i=0;i<24;i++){const a=i*2.39996,r=.98*Math.sqrt((i+1)/24);cyl(parts[0],.045,.045,.02,M('#445c69'),r*Math.cos(a),.13,r*Math.sin(a));}
 coilShape(parts[1],0,M('#7b8588',{metalness:.6}),.98);
 flexDisc(parts[2],0)(0);cyl(parts[2],.075,.075,.36,shell,0,.21,0);
 box(parts[3],.7,.12,.52,cu,0,0,0);box(parts[3],.7,.12,.52,cu,0,.29,0);box(parts[3],.9,.12,.67,metal,0,.46,0);
 const casing=mesh(g,new T.CylinderGeometry(1.13,1.32,1.5,64,1,true,PI/2,PI),M(WHITE,{side:T.DoubleSide,transparent:true,opacity:1,depthWrite:false}),0,2.25,0);
 return(t,D)=>{const u=cl(t/D),k=ss(u,.08,.64);g.rotation.y=lp(.48,-.32,ss(u,0,1));parts.forEach((p,i)=>{p.position.y=lp(1.55+i*.48,.83+i*1.03,k);});casing.position.x=-1.2*k;casing.material.opacity=1-.84*k;casing.visible=u<.84;};
}
function waterRoute(s){
 const g=stage(s),mat=M('#b3e4ef',{transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false});
 const path=[[-1.35,3.72,0],[-1.35,2.62,0],[-1.06,2.24,0],[-.55,2.24,0],[.12,2.24,0]];
 tube(g,path,.25,mat);
 const curve=new T.CatmullRomCurve3(path.map(x=>V(...x)));
 const tank=mesh(g,new T.CylinderGeometry(.98,1.14,1.27,48,1,true,PI/2,PI),M(WHITE,{side:T.DoubleSide}),.35,1.66,0);
 cyl(g,1.14,1.14,.12,M('#90a8b0'),.35,1.02,0);
 const fluid=cyl(g,.97,1.02,1,M(BLUE,{transparent:true,opacity:.4,depthWrite:false}),.35,1.08,0);
 const particles=Array.from({length:22},()=>sph(g,.065,E(BLUE,.4),0,0,0,[1,1.35,1]));
 const jets=Array.from({length:32},(_,i)=>{const a=i*2.399963,r=.8*Math.sqrt((i+1)/32);return sph(g,.035,M(BLUE),.35+r*Math.cos(a),0,r*Math.sin(a),[.7,1.8,.7]);});
 return(t,D)=>{const u=t/D,k=ss(u,.05,.73);fluid.scale.y=Math.max(.02,k);fluid.position.y=1.08+k*.5;particles.forEach((m,i)=>{const f=(t*.8+i/22)%1;m.visible=f<ss(u,0,.32);m.position.copy(curve.getPoint(f));});jets.forEach((m,i)=>{let f=(t*1.5+i*.1)%1;m.visible=k>.48;m.position.y=.95-f*.95;});g.rotation.y=lp(-.3,.22,ss(u,0,1));};
}
function pressureDemo(s){
 const g=stage(s);const shell=M(WHITE,{side:T.DoubleSide}),blue=M(BLUE,{transparent:true,opacity:.42,depthWrite:false});
 mesh(g,new T.CylinderGeometry(1.0,1.12,1.3,48,1,true,PI/2,PI),shell,0,1.88,0);
 cyl(g,1.12,1.12,.12,shell,0,1.19,0);for(let i=0;i<14;i++){const a=i*2.4,r=.82*Math.sqrt((i+1)/14);cyl(g,.04,.04,.02,M('#385567'),r*Math.cos(a),1.12,r*Math.sin(a));}
 const liquid=cyl(g,.98,1.05,1.17,blue,0,1.28,0);
 const def=flexDisc(g,2.58,1.0);
 const inlet=tube(g,[[1.52,2.03,0],[1.18,2.03,0],[.85,1.99,0]],.17,M('#90a8b0'));
 const arrows=Array.from({length:3},(_,i)=>{const a=new T.ArrowHelper(V(0,1,0),V((i-1)*.48,1.65,.38),.8,0x4bc8ff,.17,.12);g.add(a);return a});
 const drops=Array.from({length:25},(_,i)=>{const a=i*2.4,r=.85*Math.sqrt((i+1)/25);return sph(g,.04,M(BLUE),r*Math.cos(a),0,r*Math.sin(a),[.8,1.8,.8]);});
 return(t,D)=>{const u=cl(t/D),k=ss(u,.05,.66);liquid.scale.y=Math.max(.02,k);liquid.position.y=1.28+.58*k;def(.8*k);arrows.forEach((a,i)=>{const f=ss(u,.21+i*.09,.72+i*.07);a.visible=f>.02;a.position.z=.87;a.setColor(new T.Color("#137dba"));a.setLength(.18+.65*f,.17,.15);});drops.forEach((m,i)=>{m.visible=k>.25;m.position.y=1.08-((t*.95+i*.13)%1)*.9;});g.rotation.y=lp(.32,-.24,ss(u,0,1));};
}
function diaphragmDemo(s,withStem=false){
 const g=stage(s),p=new T.Group();g.add(p);const def=flexDisc(p,2.13,1.12);
 const stem=cyl(p,.075,.075,.48,M('#ece6d5'),0,2.4,0);
 const pad=box(p,.62,.11,.50,M('#cd9553',{metalness:.45}),0,2.66,0);
 const fixed=box(p,.62,.11,.50,M('#cd9553',{metalness:.45}),0,3.12,0);
 stem.visible=pad.visible=fixed.visible=withStem;
 const arrows=Array.from({length:5},(_,i)=>{const a=new T.ArrowHelper(V(0,1,0),V((i-2)*.32,1.18,.35),.68,0x52c9ed,.13,.095);p.add(a);return a});
 return(t,D)=>{const u=cl(t/D),k=withStem?lp(.32,.94,ss(u,.14,.80)):ss(u,.08,.68)*(1-.25*ss(u,.82,1));def(k);stem.position.y=2.4+.36*k;pad.position.y=2.66+.36*k;arrows.forEach((a,i)=>{a.setLength(.34+.35*k,.13,.095);a.position.y=1.20+.06*Math.sin(t*3+i);});p.rotation.y=lp(-.50,.45,ss(u,0,1));p.rotation.x=withStem?.02:lp(-.22,.20,ss(u,0,1));};
}
function contactDemo(s,mode){
 const g=stage(s);
 const body=M('#dae3df'),cu=M('#c88a45',{metalness:.28,roughness:.38});
 const frame=new T.Group();g.add(frame);
 box(frame,2.02,.20,.62,body,0,3.20,0);for(const q of [-1,1])box(frame,.19,1.73,.48,body,q*.93,2.40,-.18);
 box(frame,1.26,.22,.82,cu,0,2.98,0);
 const stem=cyl(frame,.16,.16,1.24,M('#b3c7c9'),0,1.37,0);
 const lower=box(frame,1.26,.22,.82,cu,0,2.10,0);
 const upperSurface=box(frame,1.36,.045,.86,M(GOLD,{emissive:GOLD,emissiveIntensity:0}),0,2.86,0);
 const bottomSurface=box(frame,1.36,.045,.86,M(GOLD,{emissive:GOLD,emissiveIntensity:0}),0,2.23,0);
 const indicator=glow(frame,'#ffd166',.85,0,2.85,.56,0);
 return(t,D)=>{const u=cl(t/D);let k=mode==='contato'?ss(u,.18,.64):mode==='desliga'?1-ss(u,.12,.58):0;
  const dy=.66*k;lower.position.y=2.10+dy;stem.position.y=1.37+dy;bottomSurface.position.y=2.23+dy;const power=k>.99;
  bottomSurface.material.emissiveIntensity=upperSurface.material.emissiveIntensity=power?.7:0;indicator.material.opacity=power?.22:0;
  frame.rotation.y=lp(.38,-.38,ss(u,0,1));};
}
function heatDemo(s,flow=false){
 const g=stage(s),metal=M('#7b8588',{metalness:.55,emissive:'#ff7348',emissiveIntensity:0});
 const coil=coilShape(g,2.05,metal,1.12);
 const plate=cyl(g,1.24,1.24,.12,M('#d8e2de'),0,1.2,0);
 const trail=Array.from({length:16},()=>sph(g,.045,E('#ffab62',1.5),0,0,0));
 const waves=Array.from({length:3},(_,i)=>ring(g,1.1,.023,M(HOT,{transparent:true,opacity:0,depthWrite:false,emissive:HOT,emissiveIntensity:.5}),0,2.05,0));
 const beads=Array.from({length:60},(_,i)=>{const a=i*2.399963,r=1.02*Math.sqrt((i%51+1)/51);return {m:sph(g,.055,M(BLUE),r*Math.cos(a),0,r*Math.sin(a),[.72,1.45,.72]),i};});
 return(t,D)=>{const u=cl(t/D),k=flow?1:ss(u,.13,.64);metal.color.set('#9a8f81').lerp(new T.Color('#ff985e'),k);metal.emissiveIntensity=.72*k;
 trail.forEach((m,i)=>{const f=(t*.42+i/16)%1;m.position.copy(coil.curve.getPoint(f));m.visible=!flow&&k>.12;});
 beads.forEach(({m,i})=>{const f=(t*.62+i*.083)%1;m.position.y=3.12-f*2.92;m.visible=flow;m.material.color.set(BLUE).lerp(new T.Color(HOT),ss(f,.37,.72));});
 waves.forEach((w,i)=>{const f=(t*.63+i/3)%1;w.visible=!flow;w.scale.setScalar(.93+.68*f);w.position.y=2.05+.28*f;w.material.opacity=k*.3*(1-f);});plate.visible=flow;g.rotation.y=lp(-.38,.42,ss(u,0,1));};
}
export const cenarios={
 gancho:s=>bathroom(s),loop:s=>bathroom(s),fechar:s=>bathroom(s,true),
 ganchoMecanico:s=>model(s,'ganchoMecanico'),duvida:exploded,
 aberto:s=>contactDemo(s,'aberto'),entrada:waterRoute,pressao:pressureDemo,
 membrana:s=>diaphragmDemo(s),diafragma:s=>diaphragmDemo(s,true),
 contato:s=>contactDemo(s,'contato'),resistencia:s=>heatDemo(s,false),
 quente:s=>heatDemo(s,true),desliga:s=>contactDemo(s,'desliga'),
 resposta:s=>model(s,'resposta')
};
export function capa(s){model(s,'resistencia')(3,5);return {cam:[.8,3.4,13.7],olha:[.15,3.0,0]};}
