// Cenas 3D: mapa da trilha, mapa da missão e palco das aulas
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W=(()=>{ try{
const T=THREE,R=new T.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const C=h=>new T.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new T.Vector3(x,y,z),mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();
const rnd=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
function rb(w,h,d,r){const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2];
 for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],q=v.map((c,k)=>Math.sign(c)*(H[k]-r)),e=v.map((c,k)=>Math.abs(c)>H[k]-1e-4?Math.sign(c):0),l=Math.hypot(...e)||1;
  p.setXYZ(i,...q.map((c,k)=>c+e[k]/l*r));n.setXYZ(i,...e.map(c=>c/l))}return g}
const cube=rb(1,1,1,.09),mats={},M=(h,x)=>mats[h+(x||'')]||(mats[h+(x||'')]=new T.MeshStandardMaterial({color:C(h),roughness:.55,...(x?{emissive:C(h),emissiveIntensity:x}:{})}));
const box=(w,h,d,c,x,y,z,r=.06,e)=>{const m=new T.Mesh(rb(w,h,d,Math.min(r,w/2.2,h/2.2,d/2.2)),M(c,e));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m};
// blocos instanciados; o 8º valor marca bloco que brilha
function inst(all,ghost){const G=new T.Group();[0,1].forEach(k=>{const v=all.filter(a=>!!a[7]==!!k);if(!v.length)return;const mt=ghost?new T.MeshBasicMaterial({transparent:true,opacity:.16,depthWrite:false}):k?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial({roughness:.72}),m=new T.InstancedMesh(cube,mt,v.length),o=new T.Object3D();
 v.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.set(a[3],a[4],a[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,C(ghost?'#ffffff':a[6]))});m.castShadow=!ghost&&!k;m.receiveShadow=!ghost;m.frustumCulled=false;G.add(m)});return G}
const put=(v,fn,x,y,z,s=1,tint)=>fn((a,b,c,w,h,d,col,g)=>v.push([x+a*s,y+b*s,z+c*s,w*s,h*s,d*s,tint?tint(col):col,tint&&tint.off?0:g]));
function hero({shirt='#e8452c',skin='#e9b083',hair='#5b2a1a',long=0,bag=1,gear=''}={}){const g=new T.Group(),h=new T.Group(),eyes=[];
 g.add(box(.5,.46,.34,shirt,0,.5,0,.1));if(bag)g.add(box(.38,.38,.2,gear=='da'?'#ffc83d':'#1768c9',0,.54,-.26,.08));
 const limb=(x,y,c,l)=>{const p=new T.Group();p.position.set(x,y,0);p.add(box(.16,l,.18,c,0,-l/2,0,.06));g.add(p);return p};
 const legs=[limb(-.13,.3,'#2a1a45',.3),limb(.13,.3,'#2a1a45',.3)],arms=[limb(-.33,.7,shirt,.36),limb(.33,.7,shirt,.36)];arms.forEach(a=>a.add(box(.15,.13,.16,skin,0,-.38,0,.05)));
 h.position.y=.74;h.add(box(.86,.72,.72,skin,0,.36,0,.17),box(.94,.26,.82,hair,0,.68,-.02,.12),box(.94,long?.74:.4,.26,hair,0,long?.34:.5,-.34,.1),box(.3,.16,.16,hair,-.22,.58,.34,.06));
 for(const x of[-.2,.2]){const e=new T.Group();e.position.set(x,.36,.355);e.add(box(.25,.29,.06,'#ffffff',0,0,0,.03),box(.14,.18,.05,'#2a1a45',x>0?-.02:.02,-.01,.03,.024),box(.05,.06,.03,'#ffffff',.03,.05,.055,.012,.6));h.add(e);eyes.push(e)}
 h.add(box(.2,.05,.04,'#a8402e',0,.11,.36,.018),box(.12,.07,.02,'#f08f78',-.33,.18,.355,.009),box(.12,.07,.02,'#f08f78',.33,.18,.355,.009));
 if(gear=='fe')h.add(box(1,.24,.9,'#ffc83d',0,.82,0,.1),box(.9,.08,.4,'#ffc83d',0,.72,.5,.03));
 if(gear=='da'){const m=new T.Mesh(rb(1.24,1.16,1.12,.3),new T.MeshStandardMaterial({color:C('#bff4ff'),transparent:true,opacity:.24,roughness:.1,depthWrite:false}));m.position.y=.42;h.add(m,box(.5,.12,.5,'#ffc83d',0,-.12,0,.05))}
 if(gear=='se')h.add(box(1.02,.36,.92,'#8d93ad',0,.8,-.02,.12),box(.14,.3,.7,'#e8452c',0,1.08,-.05,.05),box(.12,.5,.5,'#8d93ad',-.49,.42,-.1,.05),box(.12,.5,.5,'#8d93ad',.49,.42,-.1,.05));
 if(gear=='cl')h.add(box(1,.2,.2,'#5b2a1a',0,.62,.36,.05),box(.3,.22,.1,'#8fe6ff',-.2,.62,.47,.04,.4),box(.3,.22,.1,'#8fe6ff',.2,.62,.47,.04,.4),box(.8,.16,.6,'#e8452c',0,-.02,0,.07));
 g.add(h);return{g,h,eyes,legs,arms,shirt}}
const life=(p,t,seed=0)=>{const b=(t+seed)%3.7;p.eyes.forEach(e=>e.scale.y=b<.13?.12:1);if(RM)return;p.h.rotation.y=Math.sin(t*.7+seed)*.18;p.h.position.y=.74+Math.sin(t*2.2+seed)*.018};

// ---------- os quatro cenários
const px=(i,a)=>(i%2?1:-1)*a[i%a.length];
const ENV={
fe:{step:6.6,exp:.92,hemi:['#dff3ff','#8aa06a',.55],sun:['#ffe9c4',1.75],fog:'#cfeefb',skin:['#66687e','#5fb548','#8b6a4a'],
 at:i=>V3(px(i,[2.6]),0,-i*6.6),h:()=>0,
 way(a,b){const m=(a.z+b.z)/2-.6;return[a,V3(a.x*.35,0,a.z),V3(a.x*.35,0,m),V3(b.x*.35,0,m),V3(b.x*.35,0,b.z),b]}},
da:{step:6.8,exp:.95,hemi:['#7fdcff','#2f6fa8',.7],sun:['#d6fbff',1.15],fog:'#0f7fae',skin:['#ffe6a8','#e8cf95','#5b7f9c'],
 at(i){const p=V3(px(i,[2.7,1.5,3.1]),0,-i*6.8);p.y=this.h(p.x,p.z);return p},h:(x,z)=>.9*z/6.8*.8,
 way(a,b){const o=[];for(let t=0;t<=10;t++){const k=t/10,e=k*k*(3-2*k);o.push(V3(a.x+(b.x-a.x)*e,0,a.z+(b.z-a.z)*k))}return o}},
se:{step:6.6,exp:1.12,hemi:['#8f8cff','#6a2a3a',.62],sun:['#c5ccff',1.05],fog:'#3a1a3c',skin:['#a59cc4','#4b4568','#332c4c'],
 at(i){const p=V3(px(i,[2.7,2.2]),0,-i*6.6);p.y=this.h(p.x,p.z);return p},
 h(x,z){const s=Math.max(0,-z/6.6),i=Math.floor(s+.5),f=s-i;return Math.round((i+(f>.28?(f-.28)/.44:f<-.28?(f+.28)/.44:0))*1.6/.2)*.2},
 way(a,b){return[a,V3(0,0,a.z-1),V3(0,0,b.z+1),b]}},
cl:{step:7.6,exp:.92,hemi:['#d6eaff','#f0b9c4',.5],sun:['#fff0d2',1.7],fog:'#ffe3e6',skin:['#eef6ff','#ffffff','#9db9e6'],
 at:i=>V3(px(i,[2.1,1.6]),Math.sin(i*1.9)*.7+i*.25,-i*7.6),h:()=>0,way:(a,b)=>[a,b]}};
let host,scene,K='fe',cam=new T.PerspectiveCamera(34,1,.1,400),mode='',sun,me,spins=[],movers=[],bits=[],N=0,cur=0,walk=null,pan=0,focus=V3(0,0,0),onLb=null,talk=null,crowd=[],scr=null,hop=0,far=false,pts=[],lbs=[],gear='',chunks=[],camP=null,camT=V3(0,0,0),fitP=null,mapT=null,yaw=0;
const gy=(x,z)=>ENV[K].h(x,z);
function wipe(){if(scene)scene.traverse(o=>{if(o.geometry&&o.geometry!==cube)o.geometry.dispose();if(o.isInstancedMesh)o.material.dispose()});scene=new T.Scene();spins=[];movers=[];bits=[];crowd=[];chunks=[];walk=null;talk=null;pan=0;camP=null;fitP=null;lbs=[]}
function lights(e,span=11){scene.add(new T.HemisphereLight(C(e.hemi[0]),C(e.hemi[1]),e.hemi[2]));const d=new T.DirectionalLight(C(e.sun[0]),e.sun[1]);d.castShadow=true;d.shadow.mapSize.set(2048,2048);Object.assign(d.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:90});d.shadow.bias=-.0006;d.shadow.normalBias=.04;scene.add(d,d.target);const b=new T.DirectionalLight(C('#8fb4ff'),.4);b.position.set(-6,4,-8);scene.add(b);R.toneMappingExposure=e.exp;sun=d}
const move=(o,f)=>{scene.add(o);if(!RM)movers.push(f);f(3)};
const group=(v,cast)=>{const g=inst(v);if(!cast)g.children.forEach(m=>m.castShadow=false);return g};
// vida ao redor: carros, peixes, morcegos, balões
function ambient(k,L,w,mini){const cz=-L/2+3;
 if(k=='fe'){if(!mini)for(let i=0;i<6;i++){const c=['#e8452c','#ffc83d','#1768c9','#ffffff','#34c3b8','#ff8fa8'][i],g=group([[0,.3,0,.75,.34,1.5,c],[0,.6,-.05,.62,.34,.8,c],[0,.62,-.05,.66,.2,.62,'#2a3b5c'],[-.36,.14,.45,.14,.28,.28,'#2a1a45'],[.36,.14,.45,.14,.28,.28,'#2a1a45'],[-.36,.14,-.45,.14,.28,.28,'#2a1a45'],[.36,.14,-.45,.14,.28,.28,'#2a1a45'],[.2,.32,.76,.14,.1,.04,'#fff7c2',1],[-.2,.32,.76,.14,.1,.04,'#fff7c2',1]],1),s=i%2?1:-1,q=L+14;move(g,t=>{const u=((t*1.9*s+i*q/6)%q+q)%q;g.position.set(s*6.6,0,-u+8);g.rotation.y=s>0?Math.PI:0})}
  for(let i=0;i<4;i++){const g=group([[0,0,0,2.4,.6,1,'#fff'],[.5,.4,0,1.2,.6,.9,'#fff'],[-.8,-.1,0,1.3,.4,.8,'#fff']]);move(g,t=>g.position.set((t*.25+i*8)%30-15,(mini?9:7)+i%2,cz-8+i*(mini?2:5)))}}
 if(k=='da'){for(let i=0;i<12;i++){const c=['#ffb057','#ff6f7d','#ffe14a','#8ff0e0'][i%4],g=group([[0,0,0,.5,.34,.2,c],[.32,0,0,.2,.26,.14,c],[-.36,.02,0,.16,.42,.1,c],[.2,.06,.11,.08,.09,.03,'#1a1030']]),r=2.4+rnd(i)*(w-1),z=cz+(rnd(i,3)-.5)*L*.9,s=i%2?1:-1;move(g,t=>{const a=t*.32*s+i*2;g.position.set(Math.cos(a)*r,gy(0,z)+1.8+rnd(i,7)*2.4+Math.sin(t+i)*.2,z+Math.sin(a)*2);g.rotation.y=-a+(s>0?-Math.PI/2:Math.PI/2)+0})}
  const n=60,o=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:C('#d8fbff'),transparent:true,opacity:.6}),n),d=new T.Object3D();o.frustumCulled=false;move(o,t=>{for(let i=0;i<n;i++){const z=cz+(rnd(i,1)-.5)*L*1.1;d.position.set((rnd(i,2)-.5)*w*2+Math.sin(t+i)*.12,gy(0,z)+((t*.55+rnd(i,4)*7)%7),z);d.scale.setScalar(.06+rnd(i,5)*.12);d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.instanceMatrix.needsUpdate=true})}
 if(k=='se'){for(let i=0;i<7;i++){const g=new T.Group(),bd=group([[0,0,0,.22,.22,.3,'#1a1030'],[.06,.05,.16,.05,.05,.03,'#ffd97a',1],[-.06,.05,.16,.05,.05,.03,'#ffd97a',1]]),a=box(.5,.05,.26,'#1a1030',.3,0,0,.02),b=box(.5,.05,.26,'#1a1030',-.3,0,0,.02);g.add(bd,a,b);const z=cz+(rnd(i)-.5)*L*.8;move(g,t=>{const u=t*.5+i*1.7;g.position.set(Math.cos(u)*(w*.6),gy(0,z)+3.6+Math.sin(t*1.3+i)*.5,z+Math.sin(u)*3);g.rotation.y=-u;a.rotation.z=Math.sin(t*14+i)*.6;b.rotation.z=-a.rotation.z})}
  const n=44,o=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:C('#ff9d3c'),toneMapped:false}),n),d=new T.Object3D();o.frustumCulled=false;move(o,t=>{for(let i=0;i<n;i++){const z=cz+(rnd(i,1)-.5)*L*1.1,s=i%2?1:-1,q=(t*.4+rnd(i,4)*5)%5;d.position.set(s*(w*.55+rnd(i,2)*w*.4),gy(0,z)-1+q,z);d.scale.setScalar(.09*(1-q/5));d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.instanceMatrix.needsUpdate=true})}
 if(k=='cl'){for(let i=0;i<(mini?6:14);i++){const s=.8+rnd(i)*1.1,g=group([[0,0,0,1.8*s,.6*s,s,'#fff'],[.7*s,.3*s,0,s,.6*s,s*.9,'#fff'],[-.8*s,-.1*s,0,s,.45*s,s*.8,'#fff']]);const z=cz+(rnd(i,2)-.5)*L*1.3;move(g,t=>g.position.set(((t*(.12+rnd(i,3)*.2)+i*5)%26)-13,-3.4+rnd(i,4)*1.3-(mini?2:0),z))}
  for(let i=0;i<4;i++){const v=[];put(v,BUILD.cl[0],0,0,0,.8);const g=group(v.filter(a=>a[1]>.3));const s=i%2?1:-1;move(g,t=>g.position.set(s*(w+rnd(i)*1.5),1+i*.6+Math.sin(t*.6+i)*.5,cz+(i/3-.5)*L*.9))}}}
// torre, coral, tocha ou árvore: a vegetação de cada mundo
function plant(v,k,x,y,z,q){const s=.7+rnd(q)*.55;
 if(k=='fe'){v.push([x,y+.35*s,z,.2*s,.8*s,.2*s,'#8a5636'],[x,y+1*s,z,.95*s,.7*s,.95*s,q%3?'#54b84a':'#7fce5a'],[x,y+1.5*s,z,.6*s,.45*s,.6*s,q%3?'#66c65a':'#96dc6c'])}
 if(k=='da'){const c=['#ff6f7d','#c98bff','#ffb057','#2fd0b4'][q%4];if(q%4==3)for(let i=0;i<5;i++)v.push([x+Math.sin(i*1.1+q)*.14,y+.2+i*.38*s,z,.2,.42*s,.12,i%2?'#1fae86':c]);else v.push([x,y+.4*s,z,.24*s,.8*s,.24*s,c],[x+.3*s,y+.6*s,z,.4*s,.18*s,.2*s,c],[x+.45*s,y+.85*s,z,.18*s,.45*s,.18*s,c],[x-.3*s,y+.45*s,z,.4*s,.18*s,.2*s,c],[x-.42*s,y+.7*s,z,.18*s,.4*s,.18*s,c])}
 if(k=='se'){if(q%2)v.push([x,y+.5,z,.16,1,.16,'#5b3a2a'],[x,y+1.1,z,.32,.16,.32,'#8d93ad'],[x,y+1.32,z,.24,.32,.24,'#ff8a2c',1],[x,y+1.52,z,.12,.2,.12,'#ffe14a',1]);else v.push([x,y+.35*s,z,.8*s,.9*s,.7*s,'#4b4568'],[x+.3*s,y+.2*s,z+.3*s,.5*s,.5*s,.5*s,'#5c5678'])}
 if(k=='cl'){v.push([x,y+.3*s,z,.18*s,.6*s,.18*s,'#a4643a'],[x,y+.85*s,z,.8*s,.55*s,.8*s,q%2?'#ffb3c4':'#8fd8c8'],[x,y+1.25*s,z,.5*s,.4*s,.5*s,q%2?'#ffc8d4':'#a9e6d8'])}}
const lockTint=k=>{const c={fe:'#c9d3dc',da:'#3f8fb0',se:'#3a3352',cl:'#b4c4e6'}[k],f=h=>mix(h,c,.4);f.off=1;return f};
function dense(p,s=.35){const o=[];for(let i=1;i<p.length;i++){const n=Math.max(1,Math.ceil(p[i].distanceTo(p[i-1])/s));for(let j=0;j<n;j++)o.push(p[i-1].clone().lerp(p[i],j/n))}o.push(p[p.length-1].clone());return o}

// ---------- mapa completo da trilha
const stand=i=>{const p=ENV[K].at(i);return K=='cl'?p.clone():V3(p.x*.62,ENV[K].h(p.x*.62,p.z),p.z)};
function world({k,n,done,open,at,shirt,mapa}){wipe();K=k;mode='world';N=n;cur=at;far=mapa;const E=ENV[k],v=[],L=(n-1)*E.step+8;scene.fog=new T.Fog(C(E.fog),30,80);lights(E,14);
 const st=[...Array(n)].map((_,i)=>stand(i)),routes=[];for(let i=0;i<n-1;i++)routes.push(dense(E.way(st[i],st[i+1])));const all=[...routes.flat(),...st],D=(x,z)=>{let m=99;for(const p of all){const d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d}return Math.sqrt(m)},z0=5,z1=-(n-1)*E.step-5;
 if(k=='fe'){for(let x=-11;x<=11;x++)for(let z=z0;z>=z1;z--){const d=D(x,z),av=Math.abs(Math.abs(x)-6.5)<1,c=av?'#565a70':d<.85?'#fff0c9':Math.abs(x)>7.5?'#c9cfdb':(x+z)&1?'#5fb548':'#73c557';v.push([x,-.5,z,1,av?.92:1,1,c]);if(av&&Math.abs(x)==6&&z%3==0)v.push([Math.sign(x)*6.5,0,z,.12,.03,.8,'#ffe9a0'])}
  for(let z=z0-1,q=0;z>z1;z-=3,q++)for(const s of[-1,1]){const h=1.8+rnd(q,s)*3.2,c=['#f39a6b','#6fb7e6','#f6d27a','#e98aa0','#8d86d6','#ffffff'][(q*2+(s>0?3:0))%6],x=s*(9.4+rnd(q,9));v.push([x,h/2,z,2.2,h,2.2,c],[x,h+.1,z,2.4,.2,2.4,mix(c,'#2a1a45',.3)]);for(let y=.7;y<h-.4;y+=.75)for(const w of[-.55,.05,.65]){v.push([x+w,y,z+1.1,.36,.42,.06,rnd(y,w+q)>.4?'#fff3b0':'#5a7fb0'],[x-s*1.1,y,z+w,.06,.42,.36,rnd(w,y+q)>.4?'#fff3b0':'#5a7fb0'])}}
  // janela gigante de navegador no fim da avenida
  v.push([0,3.4,z1+.6,9,5.4,.3,'#ffffff'],[0,5.7,z1+.8,9,.8,.3,'#2a1a5e'],...['#e8452c','#ffc83d','#54b84a'].map((c,i)=>[-3.9+i*.55,5.7,z1+1,.3,.3,.1,c]),[1.2,5.7,z1+1,5,.36,.1,'#fff'],[-2.4,3.6,z1+.8,3,2.6,.1,'#6fd0ea'],[1.8,4.5,z1+.8,3.6,.4,.1,'#e8452c'],[1.8,3.7,z1+.8,3.6,.22,.1,'#cfd3e6'],[1.8,3.2,z1+.8,3.6,.22,.1,'#cfd3e6'],[.9,2.4,z1+.8,1.7,.6,.1,'#ffc83d'])}
 if(k=='da'){for(let x=-10;x<=10;x++)for(let z=z0;z>=z1;z--){const d=D(x,z),e=Math.max(0,d-2.4),y=E.h(x,z)+Math.min(3.4,e*(.18+rnd(x,z)*.22));v.push([x,y-1.1,z,1,2.2,1,d<.8?'#fff6d2':e>4.2?mix('#5b7f9c','#c98bff',rnd(z,x)*.5):(x+z)&1?'#f7c463':'#ebb14e']);if(e>.6&&rnd(x*3,z)>.72)plant(v,k,x,y,z,Math.floor(rnd(z,x)*97))}
  // navio naufragado e arcos
  for(let i=0;i<Math.ceil(n/2);i++){const z=-E.step*(i*2+.5),y=E.h(0,z);[0,1,2,3,4,5,6].forEach(a=>{const g=a/6*Math.PI;v.push([Math.cos(g)*3.6,y+Math.sin(g)*3.4,z,1,1,1,a%2?'#5b7f9c':'#6f93ae'])})}
  put(v,b=>{b(0,.8,0,1.8,1,5,'#7a4a2c');b(0,1.4,-1.9,1.9,.9,1.2,'#8a5636');b(0,1.4,2.2,1.4,.7,.8,'#8a5636');b(0,2.8,0,.22,3.6,.22,'#a4643a');b(.5,3.2,0,1.2,1.4,.1,'#e9dfc4')},-7.6,E.h(0,-9)+1,-9)}
 if(k=='se'){for(let x=-10;x<=10;x++)for(let z=z0;z>=z1;z--){const d=D(x,z),y=E.h(x,z),a=Math.abs(x);if(a==6||a==7){v.push([x,y-1.9,z,1,1,1,(x+z)&1?'#ff6a1f':'#ffa02c',1]);continue}if(a>7){const h=y+rnd(x,z)*2.4+(a-7)*.7;v.push([x,h-3,z,1,6,1,rnd(z,x)>.5?'#332c4c':'#2a2440']);continue}v.push([x,y-1.75,z,1,3.5,1,d<.8?'#c4bbe0':(x+z)&1?'#5d557f':'#534b74'])}
  for(let i=0;i<n;i++){const z=-i*E.step+2.6,y=E.h(0,z);for(const x of[-5,-4,4,5])v.push([x,y+.6,z,1,1.6,.7,'#77709a'],[x,y+1.6,z,.5,.4,.7,'#8d86b0']);v.push([-3,y+1.4,z,.9,3.2,.9,'#6a6390'],[3,y+1.4,z,.9,3.2,.9,'#6a6390'],[0,y+3.1,z,7,.6,.9,'#77709a'],...[-3,-1.5,0,1.5,3].map(x=>[x,y+3.6,z,.7,.45,.9,'#8d86b0']),[0,y+2.5,z+.48,.7,.9,.06,i<=done?'#e8452c':'#332c4c'],[-3,y+1.6,z+.6,.26,.4,.26,'#ff8a2c',1],[3,y+1.6,z+.6,.26,.4,.26,'#ff8a2c',1])}
  const ey=E.h(0,z1),m=group([[0,0,0,3,3,.4,'#fff3c4',1],[0,0,0,3.8,2,.38,'#fff3c4',1],[0,0,0,2,3.8,.38,'#fff3c4',1],[.6,.5,.2,.6,.6,.1,'#ecd98e',1],[-.7,-.6,.2,.8,.5,.1,'#ecd98e',1]]);m.position.set(-5,ey+8,z1-6);m.children.forEach(o=>o.material.fog=false);scene.add(m);
  for(const x of[-3.4,0,3.4]){const h=x?4:6;v.push([x,ey+h/2,z1+.8,2.2,h,1.6,'#463f66'],[x,ey+h+.3,z1+.8,2.6,.6,2,'#5d557f'],[x,ey+h*.6,z1+1.65,.4,.8,.06,'#ffd97a',1]);for(let j=0;j<4;j++)v.push([x,ey+h+.8+j*.5,z1+.8,1.8-j*.45,.5,1.4-j*.35,'#8b2f3c'])}}
 if(k=='cl'){const cell=.62;for(let i=0;i<n;i++){const p=st[i];for(let q=0;q<4;q++){const r=[5.1,4.2,2.9,1.5][q];for(let a=-6;a<=6;a++)for(let b=-5;b<=5;b++){if(Math.hypot(a*.92,b)+rnd(a+i*9,b)*.5>r)continue;v.push([p.x+a*cell,p.y-.31-q*cell,p.z+b*cell,cell,cell,cell,q?mix('#9db9e6','#7f8fd0',q/4):(a+b)&1?'#b9d6ff':'#dcebff'])}}}
  routes.forEach((r,i)=>{const a=st[i],b=st[i+1],u=b.clone().sub(a),l=u.length(),m=Math.floor((l-5)/.45);for(let s=0;s<=m;s++){const c=a.clone().addScaledVector(u,(2.5+s*.45)/l);v.push([c.x,c.y-.14-Math.sin(s/m*Math.PI)*.3,c.z,1.1,.14,.32,s%2?'#d99a5c':'#c5803f']);if(s%3==0)for(const w of[-.55,.55])v.push([c.x+w,c.y+.15-Math.sin(s/m*Math.PI)*.3,c.z,.08,.6,.08,'#8a5636'])}})}
 pts=[];for(let i=0;i<n;i++){const p=st[i],s=Math.sign(E.at(i).x)||1,lk=i>open,lx=p.x+s*1.75,lz=p.z-.9,ly=k=='cl'?p.y:gy(lx,lz);put(v,BUILD[k][i]||PLAIN,lx,ly,lz,k=='cl'?.8:1,lk?lockTint(k):null);
  if(k!='da')plant(v,k,p.x-s*(k=='cl'?1.7:1.9),k=='cl'?p.y:gy(p.x-s*1.9,p.z-1.2),p.z-1.2,i*7+(k=='se'?1-(i*7)%2:0));if(k=='se')plant(v,k,p.x+s*1.2,gy(p.x,p.z+1.4),p.z+1.4,1+i*2);
  if(k=='fe'){v.push([p.x-s*1.6,.9,p.z+1.5,.12,1.8,.12,'#46485e'],[p.x-s*1.6,1.85,p.z+1.5,.34,.3,.34,'#fff3b0',1])}
  if(i>=done){const m=box(.42,.42,.42,lk?'#b9b4cf':'#ffc83d',p.x,p.y+(i==at?2.7:1.1),p.z+.2,.08,lk?0:.4);m.userData.y=m.position.y;scene.add(m);spins.push(m)}else v.push([p.x-s*.7,p.y+.8,p.z-.5,.09,1.6,.09,'#ffffff'],[p.x-s*.4,p.y+1.35,p.z-.5,.55,.4,.06,'#e8452c']);
  pts.push(V3(p.x+s*1,p.y+3.2,p.z-1),V3(p.x-1.6,p.y-.4,p.z+2.4),V3(p.x+s*3.2,p.y,p.z));lbs.push(V3(p.x+s*.7,p.y-.1,p.z+2.2))}
 scene.add(inst(v));ambient(k,L,k=='cl'?8:7);
 me=hero({shirt,gear:k});me.g.position.copy(st[at]);me.g.scale.setScalar(1.12);scene.add(me.g);focus.copy(st[at]);W2.route=i=>dense(ENV[K].way(st[i],st[i+1]));size()}
const W2={route:null};

// ---------- mapa da missão
const PLAN=[{L:[0,-3.3],s:[[-2.8,3.9],[2.8,2.5],[-2.9,.1]],m:(x,z)=>Math.abs(x)<=4.7&&Math.abs(z)<=6&&Math.abs(x)+Math.abs(z)<9.4},
 {L:[1.3,-3.2],s:[[2.7,4.3],[-2.9,3],[-3.1,-1.8]],m:(x,z)=>Math.abs(x)<=4.8&&Math.abs(z)<=6&&!(x>1&&z>-.3&&z<2.4)},
 {L:[0,-1.7],s:[[0,4.4],[3.7,1.6],[-3.7,1.2]],m:(x,z)=>Math.hypot(x/5.2,(z+.2)/6.1)<1},
 {L:[-1,-3.6],s:[[-2.8,4.3],[2.6,3.6],[3.1,-1.4]],m:(x,z)=>Math.abs(x)<=4.8&&Math.abs(z)<=6.2&&!(z>=.6&&z<2.1&&(x<2||x>3.7))},
 {L:[0,-3.5],s:[[2.4,4.4],[-1.2,2.7],[3.1,-.2]],m:(x,z)=>Math.abs(x)/5.6+Math.abs(z)/7.6<1.14&&Math.abs(x)<=4.8}];
function mission({k,i,st,n,shirt}){wipe();K=k;mode='mission';N=n;cur=Math.min(st,n-1);const E=ENV[k],P=PLAN[i%5],v=[];scene.fog=null;lights(E,10);
 const ss=[P.s[0],P.s[1],P.s[2]].slice(0,n).map(p=>V3(p[0],0,p[1])),paths=ss.slice(1).map((b,j)=>{const a=ss[j];return dense(i%2?[a,V3(a.x,0,b.z),b]:i%5==2?[a,V3(a.x+(b.x-a.x)*.5,0,Math.max(a.z,b.z)+.5),b]:[a,b])}),al=[...paths.flat(),...ss],D=(x,z)=>Math.min(...al.map(p=>Math.hypot(p.x-x,p.z-z))),cell=.8;
 const pal={fe:['#5fb548','#73c557','#fff0c9','#8b6a4a','#6e5138'],da:['#f7c463','#ebb14e','#fff6d2','#5b7f9c','#48688a'],se:['#5d557f','#534b74','#c4bbe0','#332c4c','#ff6a1f'],cl:['#b9d6ff','#dcebff','#ffcf8a','#9db9e6','#7f8fd0']}[k];
 for(let a=-6;a<=6;a++)for(let b=-8;b<=8;b++){const x=a*cell,z=b*cell;if(!P.m(x,z)){continue}const d=D(x,z);v.push([x,-.4,z,cell,.8,cell,d<.62?pal[2]:(a+b)&1?pal[0]:pal[1]]);if(P.m(x*1.12,z*1.1))v.push([x,-1.2,z,cell,.8,cell,pal[3]]);if(P.m(x*1.4,z*1.32))v.push([x,-2,z,cell,.8,cell,pal[4],k=='se']);
  const e=Math.hypot(x-P.L[0],z-P.L[1]);if(d>1.25&&e>2.9&&rnd(a+i*3,b)>.62){if(rnd(b,a+i)>.5)put(v,DECO[k][i]||DECO[k][0],x,0,z,.95);else plant(v,k,x,0,z,Math.floor(rnd(a,b+i)*90))}}
 // fosso entre as margens: lago, trilho, lava ou céu
 if(i%5==3||i%5==1){const c={fe:'#59b9e8',da:'#0b5f8c',se:'#ff7a24',cl:'#8fc4ff'}[k],bx=i%5==3;for(let a=-6;a<=6;a++)for(let z=-.2;z<2.4;z+=cell){const x=a*cell;if(!P.m(x,z)&&(bx?z>.5&&z<2.2:x>1))v.push([x,-1,z,cell,.5,cell,c,k=='se'])}}
 ss.forEach((p,j)=>{const c=j<st?'#54b84a':j==st?'#ffc83d':'#b9b4cf';v.push([p.x,.06,p.z,1.7,.12,1.7,'#ffffff'],[p.x,.1,p.z,1.4,.12,1.4,c]);const o=j==0?b=>{b(0,.5,0,.7,.9,.3,'#8a5636');b(-.24,1.1,.05,.5,.08,.6,'#fff');b(.24,1.1,.05,.5,.08,.6,'#fff');b(0,1.08,.05,.06,.1,.62,'#e8452c')}:j==1&&n>2?b=>{b(0,.55,0,1.1,.14,.6,'#a4643a');b(-.42,.25,0,.12,.5,.5,'#8a5636');b(.42,.25,0,.12,.5,.5,'#8a5636');b(-.2,.75,0,.26,.26,.26,'#1768c9');b(.2,.72,.1,.4,.1,.12,'#8d93ad')}:b=>{b(-.6,.8,0,.16,1.6,.16,'#fff');b(.6,.8,0,.16,1.6,.16,'#fff');b(0,1.55,0,1.4,.36,.12,'#e8452c');for(let q=0;q<5;q++)b(-.52+q*.26,1.55,.07,.13,.18,.02,'#fff')};put(v,o,p.x+(p.x>0?.95:-.95)*(Math.abs(p.x)>3.4?.2:1),.12,p.z-.75)});
 scene.add(inst(v));
 // o marco é construído um pedaço por estação concluída
 const bl=[];put(bl,(BUILD[k][i]||PLAIN),0,0,0,1.75);bl.sort((a,b)=>a[1]-a[4]/2-(b[1]-b[4]/2));const gh=inst(bl,1);gh.position.set(P.L[0],0,P.L[1]);scene.add(gh);const z=Math.ceil(bl.length/n);for(let j=0;j<n;j++){const g=inst(bl.slice(j*z,(j+1)*z));g.position.copy(gh.position);const on=j<st;g.userData.s=on?1:0;g.scale.setScalar(on?1:.0001);g.visible=on;scene.add(g);chunks.push(g)}chunks.ghost=gh;gh.visible=st<n;
 if(st<n){const m=box(.4,.4,.4,'#ffc83d',ss[cur].x,2.7,ss[cur].z,.08,.4);m.userData.y=2.7;scene.add(m);spins.push(m)}
 ambient(k,12,7,1);pts=[V3(-4.9,0,6),V3(4.9,0,6),V3(-4.9,0,-5),V3(4.9,0,-5),V3(P.L[0],5.8,P.L[1])];lbs=ss.map(p=>V3(p.x,0,p.z+1));
 me=hero({shirt,gear:k});me.g.position.copy(ss[cur]).setY(.16);me.g.scale.setScalar(1.15);scene.add(me.g);W2.route=j=>paths[j].map(p=>p.clone().setY(.16));W2.ss=ss;size()}
function built(j){const g=chunks[j];if(!g)return;g.visible=true;g.userData.grow=1;if(j==chunks.length-1)chunks.ghost.visible=false}

function stage({face,solo}){wipe();mode='stage';lights({hemi:['#b9a6ff','#3a1f70',.5],sun:['#ffe9c4',1.75],exp:1.05});sun.position.set(4,9,8);const v=[];
 for(let a=-8;a<=8;a++)for(let b=-5;b<=7;b++)v.push([a*.8,-.4,b*.8,.8,.8,.8,(a+b)&1?'#46348a':'#3d2d7c']);
 for(let a=-4;a<=4;a++)for(let b=-3;b<=0;b++)v.push([a*.8,.2,b*.8,.8,.45,.8,b?'#d99a5c':'#ffc83d']);
 for(const s of[-1,1]){for(let i=0;i<5;i++)v.push([s*4.7,.3+i*.8,-2.6,.75,.75,.75,i%2?'#e8452c':'#ff7a5c']);v.push([s*3.1,.75,-.4,.6,.65,.5,'#2a1a45'],[s*3.1,1.35,-.4,.5,.5,.45,'#2a1a45'])}
 v.push([.55,2.6,-2.7,5.2,3.1,.25,'#1a0e40']);scene.add(inst(v));
 for(let i=0;i<9;i++)scene.add(box(.28,.28,.28,i%2?'#ffc83d':'#ff8fa8',-3.9+i*.98,4.45-Math.sin(i/8*Math.PI)*.35,-2.2,.08,.9));
 const cv=document.createElement('canvas');cv.width=1024;cv.height=580;const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;scr={cv,tx};const pl=new T.Mesh(new T.PlaneGeometry(4.9,2.78),new T.MeshBasicMaterial({map:tx,toneMapped:false}));pl.position.set(.55,2.6,-2.55);scene.add(pl);
 talk=hero({hair:face[0],skin:face[1],shirt:face[2],long:face[3],bag:0});talk.g.position.set(-2.75,.42,-.5);talk.g.scale.setScalar(1.25);talk.g.rotation.y=.35;scene.add(talk.g);
 const cs=['#e8452c','#1768c9','#ffc83d','#34c3b8','#ff8fa8','#9a7cf0','#ffffff'],hs=['#5b2a1a','#1f1b2e','#c2622a','#2a1a45'],sk=['#e9b083','#8a5636','#f3cda6','#c98a5c'];
 (solo?[[.9,1.4]]:[[-2.6,2.2],[-1.3,2],[0,2.3],[1.3,2],[2.6,2.2],[-1.9,3.4],[-.6,3.5],[.7,3.4],[2,3.5]]).forEach(([x,z],i)=>{const p=hero({shirt:cs[i%7],hair:hs[i%4],skin:sk[(i*3)%4],long:i%3==1});p.g.position.set(x,0,z+.9);p.g.scale.setScalar(.8);p.g.rotation.y=Math.PI+(-x*.12);scene.add(p.g);crowd.push(p)});slide(0);size()}
function slide(i){if(!scr)return;const g=scr.cv.getContext('2d'),s=SLIDES[i%SLIDES.length];g.fillStyle=['#fff3d0','#dff3ff','#2a1a5e','#ffe1da'][i%4];g.fillRect(0,0,1024,580);const dk=i%4==2;g.fillStyle=dk?'#ffc83d':'#2a1a45';g.font='800 84px "Baloo 2",sans-serif';g.fillText(s[0],60,130);g.font=dk?'700 52px monospace':'700 54px Nunito,sans-serif';s.slice(1).forEach((l,k)=>{const y=260+k*105;if(!dk){g.fillStyle=['#e8452c','#1768c9','#ffc83d'][k];g.fillRect(60,y-40,44,44)}g.fillStyle=dk?'#fff':'#2a1a45';g.fillText(l,dk?60:130,y)});scr.tx.needsUpdate=true}
function burst(n=46){if(RM||!scene)return;const o=mode=='stage'?V3(0,1,1.5):me.g.position;for(let i=0;i<n;i++){const m=box(.14,.14,.14,['#e8452c','#ffc83d','#1768c9','#34c3b8','#ff8fa8'][i%5],o.x,o.y+1.4,o.z,.03);m.castShadow=false;m.userData.v=V3((Math.random()-.5)*5,3+Math.random()*4,(Math.random()-.5)*5);m.userData.f=o.y-6;scene.add(m);bits.push(m)}hop=1}
function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();fitP=null}
// distância e centro para caber tudo entre o topo e o cartão de baixo
const probe=new T.PerspectiveCamera(34,1,.1,500);
function fit(dir){const h=host.clientHeight,top=1-2*Math.min(.24,(host.dataset.top||126)/h),bot=-1+2*Math.min(.3,(host.dataset.bot||118)/h);probe.aspect=cam.aspect;probe.updateProjectionMatrix();const c=V3(0,0,0),b=new T.Box3().setFromPoints(pts);b.getCenter(c);let D=60;const q=V3(0,0,0);
 for(let r=0;r<14;r++){probe.position.copy(c).addScaledVector(dir,D);probe.lookAt(c);probe.updateMatrixWorld();let x0=9,x1=-9,y0=9,y1=-9;for(const p of pts){q.copy(p).project(probe);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}
  const s=Math.max((x1-x0)/1.84,(y1-y0)/(top-bot)),R0=V3(1,0,0).applyQuaternion(probe.quaternion),U=V3(0,1,0).applyQuaternion(probe.quaternion),hh=Math.tan(17*Math.PI/180)*D;c.addScaledVector(R0,(x0+x1)/2*hh*cam.aspect);c.addScaledVector(U,((y0+y1)/2-(top+bot)/2*s)*hh);D*=1+(s-1)*.8}
 return{p:c.clone().addScaledVector(dir,D),t:c,D}}
const ro=new ResizeObserver(size);
function attach(el){if(host)ro.unobserve(host);host=el;if(el){el.appendChild(R.domElement);ro.observe(el);size()}}
let last=0;const v3=V3(0,0,0);
function tick(ms){requestAnimationFrame(tick);if(!host||!host.isConnected||!scene||document.hidden)return;const t=ms/1e3,dt=Math.min(.05,t-last);last=t;
 if(mode!='stage'){life(me,t);
  if(walk){walk.k=Math.min(1,walk.k+dt/(RM?.01:Math.max(1.2,walk.r.length*.055)));const f=walk.k*(walk.r.length-1),a=Math.floor(f),A=walk.r[a],B=walk.r[Math.min(a+1,walk.r.length-1)],g=me.g.position,s=walk.k*walk.r.length*1.1;v3.copy(A).lerp(B,f-a);if(mode=='world'&&K!='cl')v3.y=gy(v3.x,v3.z);g.x=v3.x;g.z=v3.z;g.y+=(v3.y-g.y)*.35;g.y+=Math.abs(Math.sin(s))*.03;me.legs[0].rotation.x=Math.sin(s)*.9;me.legs[1].rotation.x=-Math.sin(s)*.9;me.arms[0].rotation.x=-Math.sin(s)*.8;me.arms[1].rotation.x=Math.sin(s)*.8;if(A!==B)me.g.rotation.y=Math.atan2(B.x-A.x,B.z-A.z);focus.lerp(g,.1);if(walk.k==1){[...me.legs,...me.arms].forEach(l=>l.rotation.x=0);const f=walk.f;walk=null;f&&f()}}
  else{const c=mode=='world'?stand(cur):W2.ss[cur].clone().setY(.16);me.g.rotation.y+=((mode=='world'&&far?.4:0)-me.g.rotation.y)*.1;focus.lerp(mode=='world'?v3.set(c.x+Math.sign(c.x)*.7,gy(0,c.z+pan)+(K=='cl'?c.y:0),c.z+pan):c,.12);if(hop>0){hop=Math.max(0,hop-dt*.7);me.g.position.y=c.y+Math.abs(Math.sin(hop*9))*.6;me.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*2.6*Math.min(1,hop*3))}else{me.g.position.y=c.y;me.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(RM?.1:.12+Math.sin(t*2.2)*.05))}}
  if(!RM){spins.forEach((m,i)=>{m.rotation.y=t*.9+i;m.position.y=m.userData.y+Math.sin(t*2+i)*.12});movers.forEach(f=>f(t))}
  chunks.forEach(g=>{if(g.userData.grow&&g.userData.s<1){g.userData.s=RM?1:Math.min(1,g.userData.s+dt*1.1);const e=g.userData.s;g.scale.setScalar(Math.max(.001,1+2.2*(e-1)**3+1.2*(e-1)**2))}});
  let g;if(mode=='mission'||far){const dir=mode=='mission'?V3(.16,.86,1):cam.aspect>1.15?V3(.95,1,.62):V3(.2,1.15,.8);dir.normalize();g=fitP||(fitP=fit(dir));g={...g,p:g.p.clone()};if(!RM){const a=Math.sin(t*.25)*(mode=='mission'?.09:.03),o=g.p.clone().sub(g.t).applyAxisAngle(V3(0,1,0),a);g.p=g.t.clone().add(o)}}
  else{const D=cam.aspect<.8?22:cam.aspect<1.3?18:16;g={p:V3(focus.x*.8+D*.1,focus.y+D*.56,focus.z+D*.82),t:V3(focus.x*.8,focus.y+.2,focus.z-1),D}}
  if(!camP||RM){camP=g.p.clone();camT.copy(g.t)}else{camP.lerp(g.p,.09);camT.lerp(g.t,.09)}cam.position.copy(camP);cam.lookAt(camT);if(scene.fog){const D=camP.distanceTo(camT);scene.fog.near=D*(far?1.5:1.15)+3;scene.fog.far=D*(far?3:1.5)+(K=='da'?16:26)}
  const big=mode=='world'&&far,S=big?34:mode=='mission'?10:13;if(sun.userData.S!=S){sun.userData.S=S;Object.assign(sun.shadow.camera,{left:-S,right:S,top:S,bottom:-S});sun.shadow.camera.updateProjectionMatrix()}const fx=big?camT:mode=='mission'?v3.set(0,0,0):focus;sun.position.set(fx.x+13,fx.y+26,fx.z+13);sun.target.position.copy(fx);
  if(onLb){const w=host.clientWidth,h=host.clientHeight;for(let i=0;i<lbs.length;i++){v3.copy(lbs[i]).project(cam);onLb(i,(v3.x+1)/2*w,(1-v3.y)/2*h,v3.z<1)}}
 }else{life(talk,t);if(!RM){talk.arms[1].rotation.x=-1.1+Math.sin(t*3)*.35;talk.arms[1].rotation.z=.5+Math.sin(t*2.1)*.3;talk.arms[0].rotation.x=Math.sin(t*2.3)*.35;talk.g.position.x=-2.75+Math.sin(t*.4)*.25;hop=Math.max(0,hop-dt*.5);crowd.forEach((p,i)=>{p.g.position.y=Math.abs(Math.sin(t*(hop?9:1.6)+i))*(hop?.4:.05);p.arms.forEach((a,k)=>a.rotation.z=(k?1:-1)*(hop?2.7:.15))})}
  const D=cam.aspect<1?16:cam.aspect<1.5?13.5:11;cam.position.set(1.6+(RM?0:Math.sin(t*.2)*.8),D*.5,D);cam.lookAt(0,1.25,-1)}
 bits=bits.filter(m=>{m.userData.v.y-=9*dt;m.position.addScaledVector(m.userData.v,dt);m.rotation.x+=dt*6;m.rotation.z+=dt*5;if(m.position.y<m.userData.f){scene.remove(m);m.geometry.dispose();return 0}return 1});
 R.render(scene,cam)}
requestAnimationFrame(tick);
let dy=null,mv=0;const cv=R.domElement;cv.addEventListener('pointerdown',e=>{dy=e.clientY;mv=0});addEventListener('pointerup',()=>dy=null);addEventListener('pointermove',e=>{if(dy==null||mode!='world'||walk||far)return;const d=e.clientY-dy,q=ENV[K].step;dy=e.clientY;mv+=Math.abs(d);pan=Math.max(-(N-1-cur)*q,Math.min(cur*q,pan-d*.035))});
return{world,mission,stage,slide,burst,attach,built,far(v){far=v;pan=0},go(i,f){walk={r:W2.route(i-1),k:0,f};cur=i;pan=0;if(mode=='mission'&&spins[0]){const p=W2.ss[i];spins[0].position.x=p.x;spins[0].position.z=p.z}},hide(){spins.forEach(m=>m.visible=false)},set lb(f){onLb=f},cv,get moved(){return mv>8}}
}catch(e){console.warn('3D indisponível',e);return null}})();
