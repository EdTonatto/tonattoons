import {T,M,E,PI,box,sph,cyl,mesh,grad,luzes,glow,po,rnd,ss,lp,boneco,estudio,mic,fita} from 'motor';
const GOLD='#ffd166', P='#e49c79', BLUE='#357d91', GR='#416f69';
const N={pele:'#b77c50',cabelo:'#4f2b32',roupa:'#cf6c67',calca:'#354663',estilo:'cacho'};
const R={pele:'#e4b08b',cabelo:'#343039',roupa:'#418c8a',calca:'#4d456e',estilo:'curto'};
const S={pele:'#995f47',cabelo:'#251c2d',roupa:'#9267a2',calca:'#354663',estilo:'longo'};
const Q={pele:'#d6a073',cabelo:'#624037',roupa:'#568bab',calca:'#343449',estilo:'curto'};
function tri(p,pts,color){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.computeVertexNormals();return mesh(p,geo,M(color,{side:T.DoubleSide,roughness:.7}));}
function bird(s,color=GOLD){
 const g=new T.Group();s.add(g);
 // Paper sculpture: sharply folded facets, asymmetrical tail, and articulated wings.
 const light=color, dark='#d99635', pale='#ffecaa';
 tri(g,[[0,.17,.52],[-.17,-.04,-.16],[0,-.13,-.5]],dark);
 tri(g,[[0,.17,.52],[.17,-.04,-.16],[0,-.13,-.5]],light);
 tri(g,[[0,.17,.52],[-.17,-.04,-.16],[0,.22,-.38]],pale);
 tri(g,[[0,.17,.52],[.17,-.04,-.16],[0,.22,-.38]],light);
 tri(g,[[0,.22,-.38],[-.26,.10,-.64],[0,-.13,-.5]],light);
 tri(g,[[0,.22,-.38],[.26,.10,-.64],[0,-.13,-.5]],dark);
 g.w=[-1,1].map(d=>{let w=new T.Group();g.add(w);tri(w,[[0,.15,.18],[d*.63,.33,-.22],[d*.29,-.01,-.42]],light);tri(w,[[0,.15,.18],[d*.29,-.01,-.42],[0,-.02,-.15]],dark);return w;});
 g.flap=(t,a=.2)=>g.w.forEach((w,i)=>w.rotation.z=(i?1:-1)*a*Math.sin(t*7));
 return g;
}
function land(s,storm=false){
 s.background=storm?grad('#243a58','#5d687a','#b6a1a0'):grad('#497f9d','#9bc5c6','#f6dea8','#eeb988');
 luzes(s,{ceu:storm?'#b5c9dc':'#fff2c7',chao:'#736a75',hi:1.1,sol:storm?'#b5c9dc':'#ffdc9a',si:storm?1.25:2.6,pos:[-4,7,5]});
 box(s,28,.25,22,M(storm?'#829090':'#80ad8c'),0,-.22,-4);
 box(s,4,.04,15,M('#e3bf91'),0,-.075,-3);
 for(let i=0;i<9;i++){let x=(i%2?1:-1)*(4.2+rnd()*4),z=-2-rnd()*10; sph(s,1.5,M(storm?'#516b76':'#538e80'),x,.8,z,[1.7,.8,1.3]);}
 let tree=new T.Group();s.add(tree);tree.position.set(-3.6,0,-2.4);
 cyl(tree,.13,.23,3.1,M('#8f5d49'),0,1.55,0);
 for(let i=0;i<5;i++) sph(tree,1.05,M(storm?'#567d81':'#4d8976'),Math.sin(i*1.6)*.85,3.05+Math.cos(i*1.7)*.5,Math.cos(i)*.6,[1,1.05,1]);
 const sun=sph(s,2.5,new T.MeshBasicMaterial({color:storm?'#c2cad2':'#ffebac'}),6.5,4.6,-24);sun.castShadow=false;
 let d=po(s,20,storm?'#c4d7df':'#ffeab7');
 let drops=storm?Array.from({length:40},()=>box(s,.019,.24,.019,M('#c2d9e8'),0,0,0)):[];
 const loc=drops.map(()=>[rnd()*10-5,rnd()*7,rnd()*5-2]);
 return t=>{d(t);tree.rotation.z=Math.sin(t*1.7)*.018;drops.forEach((b,i)=>{const [x,y,z]=loc[i];b.position.set(x+.13*Math.sin(t+i),((y-t*5)%7+7)%7,z);b.rotation.z=-.17;});}
}
function pair(s,storm=false){let env=land(s,storm),a=boneco(s,N),b=boneco(s,R),u=bird(s),v=bird(s);u.scale.setScalar(.76);v.scale.setScalar(.76);return {env,a,b,u,v};}
function couple(o,t,x=0.88,feel=1,h=1.2,move=false){
 o.env(t);o.a.r.position.set(-x,0,0);o.b.r.position.set(x,0,0);
 o.a.r.rotation.y=.28;o.b.r.rotation.y=-.28;
 o.a.pose(t,{anda:move,feliz:feel,triste:1-feel,maoD:[.26,h,.58],pit:.08,olha:.2});
 o.b.pose(t+.2,{anda:move,feliz:feel,triste:1-feel,maoE:[-.26,h,.58],pit:.08,olha:-.2});
 o.u.position.set(-x+.3,h+.14,.67);o.v.position.set(x-.3,h+.14,.67);
 o.u.rotation.set(.08,.25,-.05);o.v.rotation.set(.08,-.25,.05);
 o.u.flap(t,.02);o.v.flap(t+.2,.02);
}
function desk(s){estudio(s,'#4f527c');const w=M('#b77a56');box(s,2.5,.12,1.15,w,0,1.05,.65);for(const x of [-1.06,1.06])box(s,.14,1.06,.9,w,x,.52,.65);return w;}
function sheet(s,x,y,z,ink='#778c9c'){const g=new T.Group();s.add(g);g.position.set(x,y,z);box(g,.65,.035,.8,M('#fff3dc'),0,0,0);for(let i=0;i<5;i++)box(g,.42,.012,.024,M(ink),0,.025,-.25+i*.105);return g;}
export const cenarios={
 gancho(s){let o=pair(s);return t=>{couple(o,t,.86,1,1.13);o.u.rotation.y+=.18*Math.sin(t*2);o.v.rotation.y-=.18*Math.sin(t*2);};},
 encontro(s){let o=pair(s);return t=>{let k=ss(t,0,3.3);couple(o,t,lp(2.2,.88,k),1,lp(1.0,1.13,k),t<3.3);};},
 vinculo(s){let o=pair(s);return t=>{let k=ss(t,1,3.5);couple(o,t,.9,1-k,1.25);o.v.position.x-=.18*k;o.v.position.y+=1.1*k;o.v.rotation.z=.6*k;o.v.flap(t,.2*k);o.b.pose(t,{triste:k,feliz:1-k,pit:-.17*k,maoE:[-.2,1.2,.5],maoD:[.7,1.7,.3]});};},
 tempestade(s){let o=pair(s,true);return t=>{let k=ss(t,.1,2);couple(o,t,lp(1.25,.82,k),.15,1.05);o.a.pose(t,{triste:1,pit:.2,maoD:[.16,1.15,.5],maoE:[-.15,1.15,.5]});o.b.pose(t,{triste:1,pit:.2,maoD:[.15,1.15,.5],maoE:[-.16,1.15,.5]});o.u.position.y=1.2;o.v.position.y=1.2;};},
 escrita(s){desk(s);let a=boneco(s,S),b=boneco(s,Q),p=sheet(s,-.49,1.13,.7),q=sheet(s,.48,1.13,.7),pen=cyl(s,.025,.025,.28,M(GOLD),0,0,0);a.r.position.set(-.76,0,-.3);b.r.position.set(.76,0,-.3);return t=>{let k=ss(t,2,3);let x=-.49+.1*Math.sin(t*8);pen.position.set(x,1.22,.73);pen.rotation.z=.4;a.pose(t,{pit:.24,feliz:.8,maoD:[.27,1.2,.78],maoE:[-.3,1.15,.6]});b.pose(t,{pit:.15,feliz:1,maoE:[-.25,lp(1.15,1.65,k),.6],maoD:[.35,1.15,.65]});q.rotation.y=.13*k;};},
 inversao(s){desk(s);let a=boneco(s,Q),f=fita(s,'◆','#d8a157'),g=fita(s,'●','#607687');a.r.position.set(0,0,-.4);f.scale.setScalar(.62);g.scale.setScalar(.62);return t=>{let k=ss(t,1,3.6);f.position.set(lp(-.78,.78,k),1.34+.37*Math.sin(k*PI),.8);g.position.set(lp(.78,-.78,k),1.34+.23*Math.sin(k*PI),.65);f.rotation.y=k*PI*2;g.rotation.y=-k*PI*2;f.gira(t);g.gira(t);a.pose(t,{feliz:1,maoE:[-.56,1.65,.58],maoD:[.56,1.65,.58]});};},
 "refrão"(s){desk(s);let a=boneco(s,S),b=boneco(s,Q),pages=Array.from({length:5},(_,i)=>sheet(s,-.42+i*.02,1.12+i*.025,.7));a.r.position.set(-.72,0,-.35);b.r.position.set(.72,0,-.35);return t=>{pages.forEach((p,i)=>{let k=ss(t,.65+i*.57,1.5+i*.57);p.position.set(lp(-.42,.55,k),1.12+i*.025+.55*Math.sin(k*PI),.7);p.rotation.z=-PI*k;});a.pose(t,{pit:.19,feliz:ss(t,3,4),triste:1-ss(t,3,4),maoD:[.45,1.35,.62]});b.pose(t,{feliz:ss(t,3,4),maoE:[-.5,1.31,.55]});};},
 contraste(s){estudio(s,'#715c79');let a=boneco(s,S);a.r.position.set(0,0,-.8);cyl(s,.1,.2,1.65,M('#d4a25c'),0,.82,.75);const beam=new T.Group();s.add(beam);beam.position.set(0,1.65,.75);box(beam,2.8,.11,.2,M('#d4a25c'),0,0,0);for(let x of [-1.12,1.12]){cyl(beam,.04,.04,.56,M('#fff0cc'),x,-.27,0);cyl(beam,.46,.39,.09,M('#e6c08a'),x,-.59,0);}sph(beam,.33,E(GOLD,.65),-1.12,-.22,0);glow(beam,GOLD,1.25,-1.12,-.22,0);for(let i=0;i<3;i++)sph(beam,.24,M('#405369'),.89+i*.22,-.24+(i%2)*.15,0);return t=>{beam.rotation.z=.21*Math.sin(t*2.6)*Math.exp(-t*.35);a.pose(t,{feliz:.5,maoD:[.6,1.8,.2],maoE:[-.6,1.8,.2]});};},
 voz(s){estudio(s,'#3c547e');let a=boneco(s,S),m=fita(s,'♪','#b8a2d4');mic(s,0,.82);m.scale.setScalar(.64);m.position.set(1.02,2.05,.5);return t=>{m.gira(t);m.rotation.z=.12*Math.sin(t*2);a.pose(t,{fecha:.35+.35*Math.sin(t*2),feliz:.5,maoE:[-.22,1.25,.6],maoD:[.65,1.4+.2*Math.sin(t*2),.3],pit:-.08});};},
 crescendo(s){estudio(s,'#3c547e');let a=boneco(s,S);mic(s,0,.82);let rings=Array.from({length:5},(_,i)=>mesh(s,new T.TorusGeometry(1,.028,10,60),E(GOLD,.65),0,2.5,-.45));return t=>{let k=ss(t,.4,4.8);rings.forEach((r,i)=>{let q=(t*.43+i/5)%1;r.scale.setScalar(.4+q*1.65*k);r.material.transparent=true;r.material.opacity=(1-q)*k*.8;});a.pose(t,{feliz:1,fecha:.75,maoE:[-.65,lp(1.15,1.95,k),.26],maoD:[.65,lp(1.2,2.05,k),.26],pit:-.12*k});};},
 clipe(s){s.background=grad('#476b8a','#b4d4d7','#ffe3b4');luzes(s,{ceu:'#ffdfb7',chao:'#53798a',hi:1.2,sol:'#ffe4af',si:2,pos:[-4,7,6]});box(s,12,.3,8,M('#7dbaac'),0,-.25,0);box(s,6,.05,4,M('#488ba2',{roughness:.35}),0,0,0);let a=bird(s),b=bird(s);let lines=Array.from({length:4},(_,i)=>mesh(s,new T.TorusGeometry(.42,.015,10,48),M('#a3e0dc'),0,.06,0));lines.forEach(r=>r.rotation.x=-PI/2);return t=>{let k=ss(t,.3,4.7);a.position.set(lp(-1.25,-.48,k),.32+.05*Math.sin(t*4),0);b.position.set(lp(1.25,.48,k),.32+.05*Math.sin(t*4+1),0);a.rotation.y=.9;b.rotation.y=-.9;lines.forEach((r,i)=>{r.position.x=i<2?a.position.x:b.position.x;r.scale.setScalar(.6+(t*.5+i*.25)%1);});};},
 juntos(s){let o=pair(s);return t=>{let k=ss(t,0,3.2);couple(o,t,lp(1.8,.88,k),lp(.3,1,k),lp(.9,1.2,k),t<3.2);o.u.rotation.z=.2*(1-k);o.v.rotation.z=-.2*(1-k);};},
 soltar(s){let o=pair(s);return t=>{let k=ss(t,1.2,4.3);couple(o,t,.85,1,lp(1.05,1.35,k));o.u.flap(t,.18*k);o.v.flap(t,.18*k);};},
 final(s){let o=pair(s);return t=>{let k=ss(t,1,5.7);couple(o,t,.85,1,1.23);o.u.position.set(lp(-.55,-.36,k),1.42+2.35*k,-1.4*k);o.v.position.set(lp(.55,.36,k),1.42+2.35*k,-1.4*k);o.u.flap(t,.28*k);o.v.flap(t+.22,.28*k);o.a.pose(t,{feliz:1,pit:-.35*k,maoD:[.55,lp(1.7,1.2,k),.4]});o.b.pose(t,{feliz:1,pit:-.35*k,maoE:[-.55,lp(1.7,1.2,k),.4]});};}
};
export function capa(s){let o=pair(s);couple(o,1,.85,1,1.06);o.u.scale.setScalar(.83);o.v.scale.setScalar(.83);return {cam:[0,2.0,10.9],olha:[0,2.75,0]};}
