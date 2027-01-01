(() => {
 const track=document.querySelector('.storyTrack'), box=document.querySelector('#showcase'), cv=box.querySelector('canvas');
 const buttons=[...track.querySelectorAll('.chapterBar button')];
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let progress=0,yaw=0,render=()=>{},frame=0,angle=0;
 function draw(value){
  progress=value;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.round(value))));
  render();
 }
 const pinned=()=>getComputedStyle(box.parentElement).position==='sticky';
 function follow(){
  if(reduce.matches||!pinned())return;
  const rect=track.getBoundingClientRect();
  const value=Math.min(2,Math.max(0,-rect.top/Math.max(1,rect.height-innerHeight)*2));
  if(progress!==value){cancelAnimationFrame(frame);draw(value)}
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
   if(pinned()&&!reduce.matches){
     const top=track.getBoundingClientRect().top+scrollY+Math.max(0,track.offsetHeight-innerHeight)*i/2;
     scrollTo({top,behavior:'smooth'});return;
   }
   cancelAnimationFrame(frame);
   if(reduce.matches){draw(i);return}
   const initial=progress,start=performance.now();
   function tick(now){
     const f=Math.min(1,Math.max(0,(now-start)/820));
     draw(initial+(i-initial)*f*f*(3-2*f));if(f<1)frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
 });
 addEventListener('scroll',follow,{passive:true});addEventListener('resize',follow);
 new ResizeObserver(follow).observe(track);follow();
 try{
 const T=window.THREE,gl=cv.getContext('webgl2',{alpha:true,antialias:true})||cv.getContext('webgl',{alpha:true,antialias:true});
 const scene=new T.Scene, root=new T.Group,cam=new T.OrthographicCamera(-5,5,4,-4,.1,90);
 const renderer=gl?new T.WebGLRenderer({canvas:cv,context:gl,alpha:true,antialias:true}):nh(cv,root,T);
 const parts=makeBuggy(T,root,!gl);
 scene.add(root,new T.HemisphereLight(0xffffff,0x7b7181,1.8));
 for(const [x,y,z,color,strength] of [[-4,6,4,0xffffff,2],[4,3,-5,0xe7efff,3],[-2,1,-3,0xff3546,1.2]]){
  const light=new T.DirectionalLight(color,strength);light.position.set(x,y,z);scene.add(light);
 }
 renderer.setPixelRatio?.(Math.min(1.65,devicePixelRatio));
 let intro=reduce.matches?0:1;
 render=()=>{
  const expansion=Math.sin(progress*Math.PI/2)**2;
  for(const [g,v] of parts)g.position.copy(v).multiplyScalar(expansion*.91);
  const a=-1.02+progress*1.04+yaw-intro*.52, el=.32+expansion*.29+intro*.13;
  const target=.59+expansion*.83, radius=(8.1+expansion*5.1+intro*1.2)*Math.max(1,1.58/cam.aspect);
  cam.top=radius*.286;cam.bottom=-cam.top;cam.right=cam.top*cam.aspect;cam.left=-cam.right;cam.updateProjectionMatrix();
  cam.position.set(radius*Math.sin(a)*Math.cos(el),target+radius*Math.sin(el),radius*Math.cos(a)*Math.cos(el));cam.lookAt(0,target,0);
  renderer.render(scene,cam);
 };
 const resize=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h,false);render()};
 resize();new ResizeObserver(resize).observe(box);box.classList.add('ready');
 cv.addEventListener('webglcontextlost',()=>box.classList.remove('ready'));
 cv.addEventListener('webglcontextrestored',()=>{resize();box.classList.add('ready')});
 let down=0;
 cv.onpointerdown=e=>{down=e.clientX;angle=yaw;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){yaw=angle+(e.clientX-down)*.012;render()}};
 const birth=performance.now();
 if(intro)requestAnimationFrame(function ease(now){intro=(1-Math.min(1,(now-birth)/1400))**3;render();if(intro)requestAnimationFrame(ease)});
 }catch{box.classList.remove('ready')}
})();

// Shared buggy geometry extracted from OpenDIY workshop.
function makeBuggy(l,e,software=false){let n=()=>software;let i=l.Vector3,u=[],c,o=14750498,f=2106153,r=3751752,m=12568785,p=14129730,v=16772540,O=5400236,N=[-1,1],L=Math.PI,y=new Map;function s(Y=0,x=0,A=0,U=0){return c=new l.Group,e.add(c),u.push([c,new i(Y,x,A),U]),c}function h(Y,x,A,U,j){y.has(x)||y.set(x,new l.MeshPhongMaterial({color:x,specular:x===m?15658734:5526612,shininess:48,transparent:x===11259375,opacity:x===11259375?.21:1,side:l.DoubleSide}));let K=new l.Mesh(Y,y.get(x));return K.position.set(A,U,j),c.add(K),K}function d(Y,x,A,U,j,K,Q,z=0){if(!z)return h(new l.BoxGeometry(j,K,Q),Y,x,A,U);z=Math.min(z,j*.42,K*.42,Q*.42);let w=j/2-z,q=K/2-z,R=new l.Shape;return R.moveTo(-w,-q),R.lineTo(w,-q),R.lineTo(w,q),R.lineTo(-w,q),R.closePath(),h(new l.ExtrudeGeometry(R,{depth:Q-2*z,bevelSize:z,bevelThickness:z,bevelSegments:4}).center(),Y,x,A,U)}function b(Y,x,A,U,j,K,Q="z"){let z=h(new l.CylinderGeometry(j,j,K,n()?20:48),Y,x,A,U);return Q==="z"&&(z.rotation.x=L/2),Q==="x"&&(z.rotation.z=L/2),z}function S(Y,x,A,U){let j=new i(...x),K=new i(...A),Q=K.clone().sub(j),z=b(Y,...j.lerp(K,.5).toArray(),U,Q.length(),"y");return z.quaternion.setFromUnitVectors(new i(0,1,0),Q.normalize()),z}function E(Y,x,A,U,j,K){return h(new l.TorusGeometry(j,K,n()?8:12,n()?36:64),Y,x,A,U)}function C(Y,x){for(let A=0;A<Y;A++){let U=A*2*L/Y;x(Math.cos(U),Math.sin(U),U,A)}}function Yn(){let j=(z,w,q,R)=>{let rt=new l.Shape(w.map(([Tt,ut])=>new l.Vector2(Tt,ut)));return h(new l.ExtrudeGeometry(rt,{depth:R,bevelThickness:.01,bevelSize:.01,bevelSegments:1}),z,0,0,q-R/2)},K=(z,w,q=.038)=>{for(let R=1;R<w.length;R++)S(z,w[R-1],w[R],q)},Q=(z,w,q,R=22)=>h(new l.TubeGeometry(new l.CatmullRomCurve3(z.map(rt=>new i(...rt))),R,q,6,!1),w,0,0,0);d(4606800,0,.04,0,4.34,.15,1.43,.06),d(f,0,.14,0,3.64,.11,1.24,.04),S(8423313,[-1.53,.28,0],[1.53,.28,0],.07);for(let z of N){d(f,z*1.55,.26,0,.57,.49,.53,.09),b(4606800,1.55*z,.32,0,.26,.5),d(m,z*2.13,.19,0,.55,.09,1.12,.03).rotation.z=z*.5;for(let w=-.4;w<=.42;w+=.2)d(f,z*2.28,.315,w,.025,.05,.1);S(f,[z*2.34,.39,-.74],[z*2.34,.39,.74],.062);for(let w of N)K(4606800,[[z*1.9,.17,w*.55],[z*2.3,.4,w*.7],[z*2.2,.63,w*.51],[z*1.68,.41,w*.43]],.044),S(r,[z*1.35,.25,w*.33],[z*1.56,1.03,w*.45],.067),b(m,z*1.57,1.01,w*.45,.085,.13);d(r,z*1.55,.93,0,.12,.12,1.03)}for(let z of N){K(r,[[-1.5,.16,z*.43],[-.98,.16,z*.87],[1.03,.16,z*.87],[1.52,.16,z*.4]],.064);for(let w=-1;w<=1;w+=.35)b(m,w,.16,z*.91,.037,.046)}for(let z of N){for(let w of N){let q=1.55*w;s(w*.39,.68,z*.84,2);for(let it of N)S(r,[q+.37*it,.14,.29*z],[q,.14,1.25*z],.067),S(8423313,[q+.28*it,.49,.4*z],[q,.35,1.25*z],.033);S(m,[q,.27,.13*z],[q,.27,z*1.43],.05),b(r,q,.27,1.22*z,.21,.25),b(m,q,.27,1.32*z,.145,.11);let R=new i(q,1.01,.48*z),rt=new i(q,.18,1.08*z);S(m,R.toArray(),rt.toArray(),.05),S(4606800,R.clone().lerp(rt,.16).toArray(),R.clone().lerp(rt,.61).toArray(),.085);let Tt=rt.clone().sub(R).normalize(),ut=new i(1,0,0).cross(Tt),Rt=[];for(let it=0;it<=122;it++){let At=it/122,kt=At*17*L;Rt.push(R.clone().lerp(rt,.12+At*.73).addScaledVector(ut,.113*Math.cos(kt)).add(new i(Math.sin(kt)*.113,0,0)).toArray())}Q(Rt,m,.022,126);for(let it of[.07,.84])S(o,R.clone().lerp(rt,it).toArray(),R.clone().lerp(rt,it+.07).toArray(),.133);s(w*.28,-.08,z*1.78,1);let vt=1.48*z;b(1579292,q,.27,vt,.764,.58);for(let it of N)E(1579292,q,.27,vt+it*.233,.63,.136),b(1052949,q,.27,vt+it*.305,.51,.04),E(4606800,q,.27,vt+it*.34,.458,.038),E(o,q,.27,vt+it*.36,.485,.039),b(8423313,q,.27,vt+it*.352,.145,.086),b(1052949,q,.27,vt+it*.41,.085,.033),C(8,(At,kt,he)=>d(4606800,q+At*.282,.27+kt*.282,vt+it*.355,.346,.085,.063).rotation.z=he+.13),C(16,(At,kt)=>b(m,q+.482*At,.27+.482*kt,vt+it*.394,.018,.018));C(26,(it,At,kt,he)=>{for(let Ot=-1;Ot<=1;Ot++){let pe=kt+(Ot===0?.1:0),oe=d(f,q+.768*Math.cos(pe),.27+.768*Math.sin(pe),vt+Ot*.214,.108,.134,.203);oe.rotation.order="ZXY",oe.rotation.z=pe,oe.rotation.x=(Ot||1)*.24}})}}s(.6,1.69,.1,3),d(4606800,.77,.43,0,1.01,.48,1.11,.08);for(let z of N){b(o,.7,.48,z*.47,.255,.26),b(f,.7,.48,z*.63,.199,.07);for(let w=-.85;w<0;w+=.15)d(r,w,.47,z*.32,.105,.48,.45,.026);Q([[-.76,.4,z*.32],[-.66,.8,z*.32],[.34,.77,z*.55],[.63,.56,z*.5]],z>0?o:1052949,.035)}for(let z=0;z<9;z++)d(8423313,.42+z*.081,.716,0,.04,.138,.77);s(-.1,2.73,0,0);for(let z of N){let w=.76*z;j(o,[[-1.1,.26],[.82,.26],[1.35,1.01],[.51,.9],[-.7,.8]],w,.07),j(f,[[-.84,.32],[.61,.32],[.99,.81],[-.54,.7]],w*1.06,.025);for(let q=0;q<3;q++)j(q===0?m:o,[[-.44+q*.24,.38],[-.32+q*.24,.38],[-.11+q*.24,.675],[-.23+q*.24,.675]],w*1.09,.015);K(f,[[-1.92,.55,z*.44],[-.83,.84,w],[-.2,1.68,.57*z],[.69,1.67,.57*z],[1.64,.78,.46*z]],.065),S(4606800,[.7,1.68,.57*z],[.47,.34,w],.05),S(f,[.62,1.58,.57*z],[1.86,1.22,.67*z],.04),d(4606800,.31,.88,.361*z,.23,.87,.52,.08).rotation.z=-.24,d(o,.42,1.32,.361*z,.19,.22,.37,.065),S(r,[1.54,.77,z*.45],[1.92,1.34,z*.56],.057),j(o,[[1.54,1.26],[2.31,1.36],[2.39,1.67],[1.59,1.49]],z*1.05,.054),d(o,-1.32,.72,.47*z,1.39,.095,.19,.03).rotation.z=.21,S(m,[-.16,1.68,z*.54],[.65,1.67,-z*.54],.038)}d(o,-1.37,.737,0,1.4,.095,1.02,.028).rotation.z=.206;for(let z of[-.21,.21])d(f,-1.35,.81,z,.55,.055,.31).rotation.z=.206;d(f,.18,1.68,0,1.01,.085,1.23,.04),d(o,1.96,1.4,0,.77,.09,2.11,.03).rotation.z=.176,d(f,2.25,1.48,0,.16,.09,2.02),d(f,-.35,1.69,0,.136,.17,1.32,.045),d(f,-2.11,.55,0,.178,.21,1.08,.022);for(let z=-5;z<=5;z++)b(16775655,-.427,1.7,z*.11,.044,.034,"x");for(let z=-3;z<=3;z++)b(v,-2.214,.555,z*.139,.055,.033,"x")}function Ht(){for(let[Y]of u){if(Y.children.length<8||Y.children.some(A=>!A.isMesh))continue;let x=new Map;for(let A of Y.children){let U=A.geometry;A.updateMatrix(),x.has(A.material)||x.set(A.material,[]),x.get(A.material).push(A)}Y.clear();for(let[A,U]of x){let j=0,K=0;for(let Tt of U){let ut=Tt.geometry;j+=ut.attributes.position.count,K+=ut.index?.count||ut.attributes.position.count}let Q=new Float32Array(j*3),z=new Float32Array(j*3),w=new(j>65535?Uint32Array:Uint16Array)(K),q=0,R=0;for(let Tt of U){let ut=Tt.geometry;ut.applyMatrix4(Tt.matrix),Q.set(ut.attributes.position.array,q*3),z.set(ut.attributes.normal.array,q*3);let Rt=ut.index?.count||ut.attributes.position.count;for(let vt=0;vt<Rt;vt++)w[R++]=q+(ut.index?ut.index.array[vt]:vt);q+=ut.attributes.position.count,ut.dispose()}let rt=new l.BufferGeometry;rt.setAttribute("position",new l.BufferAttribute(Q,3)),rt.setAttribute("normal",new l.BufferAttribute(z,3)),rt.setIndex(new l.BufferAttribute(w,1)),Y.add(new l.Mesh(rt,A))}}}s();Yn();Ht();return u}
// Software view for devices without WebGL
function nh(t,e,l){let a=l.Vector3,n=t.getContext("2d"),i=new WeakMap,u=0,c=0,o,f,r;function m(v,O){let N=Math.min(1.5,920/Math.max(v,O),devicePixelRatio),L=Math.round(v*N),y=Math.round(O*N);u===L&&c===y||(t.width=u=L,t.height=c=y,f=n.createImageData(u,c),r=new Uint32Array(f.data.buffer),o=new Float32Array(u*c))}function p(v,O){if(!r)return;o.fill(-1/0),r.fill(0),e.updateMatrixWorld(!0),O.updateMatrixWorld(!0);let N=new l.Matrix4().multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),L=new a(-.36,.81,.47).normalize(),y=O.getWorldDirection(new a).negate(),s=y.clone().add(L).normalize(),h=new a(.5,.6,-.8).normalize(),d=[];e.traverse(S=>{S.isMesh&&(S.material.transparent?d.push(S):b(S))}),d.forEach(b),n.putImageData(f,0,0);function b(S){let E=S.geometry,C=E.attributes,G=C.position.array,V=C.normal.array,W=E.index?.array,Z=i.get(E);Z||(Z=new Float32Array(G.length/3*4),i.set(E,Z));let st=new l.Matrix4().multiplyMatrices(N,S.matrixWorld).elements,tt=new l.Matrix3().getNormalMatrix(S.matrixWorld).elements,qt=S.material,fl=qt.color.getHex(),xe=fl>>16,wn=fl>>8&255,sl=fl&255,ce=qt.map?.image,Ie=C.uv?.array,ra;ce&&(ra=new Uint32Array(ce.getContext("2d").getImageData(0,0,ce.width,ce.height).data.buffer));for(let Ht=0,Y=0;Ht<G.length;Ht+=3,Y+=4){let x=G[Ht],A=G[Ht+1],U=G[Ht+2],j=V[Ht],K=V[Ht+1],Q=V[Ht+2];Z[Y]=(st[0]*x+st[4]*A+st[8]*U+st[12]+1)*u*.5,Z[Y+1]=(1-st[1]*x-st[5]*A-st[9]*U-st[13])*c*.5,Z[Y+2]=-st[2]*x-st[6]*A-st[10]*U-st[14];let z=j*tt[0]+K*tt[3]+Q*tt[6],w=j*tt[1]+K*tt[4]+Q*tt[7],q=j*tt[2]+K*tt[5]+Q*tt[8],R=Math.max(0,z*s.x+w*s.y+q*s.z),rt=Math.max(0,z*h.x+w*h.y+q*h.z),Tt=Math.max(0,z*y.x+w*y.y+q*y.z);Z[Y+3]=.35+.52*Math.max(0,z*L.x+w*L.y+q*L.z)+.13*Tt+.18*rt+.41*R**28+.18*(1-Tt)**4}let Yn=W?W.length:G.length/3;for(let Ht=0;Ht<Yn;Ht+=3){let Y=(W?W[Ht]:Ht)*4,x=(W?W[Ht+1]:Ht+1)*4,A=(W?W[Ht+2]:Ht+2)*4,U=Z[Y],j=Z[Y+1],K=Z[x],Q=Z[x+1],z=Z[A],w=Z[A+1],q=K-U,R=Q-j,rt=z-U,Tt=w-j,ut=q*Tt-rt*R;if(ut>-1e-4)continue;let Rt=Math.max(0,Math.ceil(Math.min(U,K,z))),vt=Math.min(u-1,Math.floor(Math.max(U,K,z))),it=Math.max(0,Math.ceil(Math.min(j,Q,w))),At=Math.min(c-1,Math.floor(Math.max(j,Q,w))),kt=Z[Y+2],he=Z[x+2]-kt,Ot=Z[A+2]-kt,pe=Z[Y+3],oe=Z[x+3]-pe,da=Z[A+3]-pe,te=Tt/ut,k=-R/ut;for(let at=it;at<=At;at++){let nt=((Rt-U)*Tt-(at-j)*rt)/ut,ht=((at-j)*q-(Rt-U)*R)/ut;for(let St=Rt,Wt=u*at+St;St<=vt;St++,Wt++,nt+=te,ht+=k){if(nt<-1e-5||ht<-1e-5||nt+ht>1.00001)continue;let ze=kt+he*nt+Ot*ht;if(!(ze<=o[Wt]))if(o[Wt]=ze,ra){let Pe=Ie[Y/2]*(1-nt-ht)+Ie[x/2]*nt+Ie[A/2]*ht,Ul=Ie[Y/2+1]*(1-nt-ht)+Ie[x/2+1]*nt+Ie[A/2+1]*ht;r[Wt]=ra[Math.floor((1-Ul)*(ce.height-1))*ce.width+Math.floor(Pe*(ce.width-1))]}else{let Pe=pe+oe*nt+da*ht,Ul=Math.max(0,Pe-.85)*100,rl=Math.min(255,xe*Pe+Ul),ma=Math.min(255,wn*Pe+Ul),fe=Math.min(255,sl*Pe+Ul);if(qt.transparent){let we=r[Wt],tl=qt.opacity;rl=rl*tl+(we&255)*(1-tl),ma=ma*tl+(we>>8&255)*(1-tl),fe=fe*tl+(we>>16&255)*(1-tl)}r[Wt]=4278190080|fe<<16|ma<<8|rl}}}}}}return{setSize:m,render:p}}
