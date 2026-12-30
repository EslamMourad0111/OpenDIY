// Independent rigs for the Three.js workshop. Explosion offsets belong to the parent groups.
(() => {
 const T=window.THREE, V=T.Vector3, M=T.Matrix4;
 const t=(ar,en)=>document.documentElement.lang==='ar'?ar:en;
 const axes=[['دوران القاعدة','Base yaw',-180,180],['الكتف','Shoulder',-32,36],['المرفق','Elbow',-27,54],['دوران الساعد','Forearm roll',-180,180],['ميل المعصم','Wrist pitch',-55,70],['دوران الماسك','Tool roll',-180,180]];
 const names=[
  [['قاعدة التثبيت','Mounting plate'],['محرك القاعدة','Base drive'],['منصة الدوران','Turntable']],
  [['حامل الكتف','Shoulder bracket'],['العضد','Upper arm'],['مفصل الكتف','Shoulder joint'],['غطاء الكتف','Shoulder housing'],['محور الكتف','Shoulder shaft'],['غطاء الكتف','Shoulder housing'],['محور الكتف','Shoulder shaft'],['مفصل المرفق','Elbow joint'],['غطاء المرفق','Elbow housing'],['محور المرفق','Elbow shaft'],['غطاء المرفق','Elbow housing'],['محور المرفق','Elbow shaft']],
  [['الساعد','Forearm'],['مفصل المعصم','Wrist joint'],['محور المعصم','Wrist shaft']],
  [['وصلة المعصم','Wrist link'],['ذراع الماسك','Gripper link'],['فك الماسك','Gripper jaw'],['ذراع الماسك','Gripper link'],['فك الماسك','Gripper jaw']]
 ];
 const offset=(x,y,z)=>new M().makeTranslation(x,y,z);
 const pivot=(p,m)=>offset(...p).multiply(m).multiply(offset(...p.map(x=>-x)));
 const rigid=(mesh,matrix)=>{mesh.matrixAutoUpdate=false;mesh.matrix.multiplyMatrices(matrix,mesh.userData.rest);mesh.matrixWorldNeedsUpdate=true};
 let rig, panel, tip, frame=0, running=false, audio=null, lights=false, selection=0, angles=axes.map(()=>0), last=0, time=0, point=null, hoverFrame=0, dirty=false;
 const ray=new T.Raycaster();
 function prepare(model,groups){
  pause();rig?.dispose?.();rig=null;lights=false;time=0;angles.fill(0);selection=0;
  groups.forEach(([g,v,stage],i)=>{
   if(model===1){
    g.userData.articulated=true;
    g.children.forEach((mesh,j)=>{mesh.userData.part=names[i]?.[j];mesh.updateMatrix();mesh.userData.rest=mesh.matrix.clone()});
   }
   if(model===0){
    if(stage===2){
     g.userData.articulated=true;
     const labels=[['ذراع التعليق السفلي','Lower control arm'],['ذراع التعليق العلوي','Upper control arm'],['ذراع التعليق السفلي','Lower control arm'],['ذراع التعليق العلوي','Upper control arm'],['نصف المحور','Drive axle'],['حامل العجلة','Wheel carrier'],['صُرّة العجلة','Wheel hub'],['مكبس المساعد','Damper rod'],['جسم المساعد','Damper body'],['نابض التعليق','Coil spring'],['مثبّت النابض','Spring seat'],['مثبّت النابض','Spring seat']];
     g.children.forEach((mesh,j)=>{mesh.updateMatrix();mesh.userData.rest=mesh.matrix.clone();mesh.userData.part=labels[j]});
    }
    if(stage===0&&v.y>2){
     const lamps=new T.MeshPhongMaterial({color:0xa4acbb,shininess:90});
     for(const mesh of g.children)if(mesh.position.x===-.427||mesh.position.x===-2.214)mesh.material=lamps;
     g.userData.lamps=lamps;
    }
    if(stage===1)g.userData.part=['مجموعة العجلة','Wheel assembly'];
    if(stage===3)g.userData.part=['المحرّك والبطارية','Motor & battery'];
    if(stage===0)g.userData.part=v.y?['هيكل الحماية','Roll cage & body']:['الشاسيه','Chassis'];
   }
  });
 }
 function arm(){
  const [base,shoulder,elbow,roll,wrist,twist]=angles.map(a=>a*Math.PI/180);
  const turn=new M().makeRotationY(base);
  const upper=turn.clone().multiply(pivot([0,1,0],new M().makeRotationZ(shoulder)));
  const lower=upper.clone().multiply(pivot([-.85,2.86,0],new M().makeRotationZ(elbow)))
    .multiply(pivot([-.85,2.86,0],new M().makeRotationAxis(new V(2.4,-.31,0).normalize(),roll)));
  const hand=lower.clone().multiply(pivot([1.56,2.55,0],new M().makeRotationZ(wrist)))
    .multiply(pivot([2,2,0],new M().makeRotationY(twist)));
  rig.groups.forEach(([g],i)=>g.children.forEach((mesh,j)=>{
   if(i===0&&j<2)return;
   rigid(mesh,i===0||i===1&&j===0?turn:[null,upper,lower,hand][i]);
  }));
  dirty=true;
 }
 function bounds(){
  if(!dirty||rig?.model!==1)return;
  dirty=false;rig.corners.length=0;
  for(const [g] of rig.groups){
   const box=new T.Box3();
   for(const mesh of g.children){
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
   }
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])rig.corners.push([g,new V(x,y,z)]);
  }
 }
 function car(seconds,rest=false){
  const spin=rest?0:seconds*5.6;
  for(const [g,v,stage] of rig.groups){
   if(stage!==1&&stage!==2)continue;
   const side=Math.sign(v.z), axle=Math.sign(v.x), x=1.55*axle;
   const phase=seconds*5.2-axle*1.88+side*.68;
   const rise=rest?0:.125*Math.sin(phase)+.05*Math.sin(phase*2.25);
   if(stage===1){
    const move=offset(0,rise,0).multiply(pivot([x,.27,1.48*side],new M().makeRotationZ(spin)));
    for(const mesh of g.children)rigid(mesh,move);
   }else{
    // Shear each link about its inboard mount. The shock compresses along its own axis.
    g.children.forEach((mesh,j)=>{
     let m;
     if(j<5){
      const inner=j===4?.13:j%2?.4:.29;
      m=offset(0,-rise*inner/(1.25-inner),0);m.elements[9]=side*rise/(1.25-inner);
     }else if(j<7)m=offset(0,rise,0);
     else{
      const start=new V(0,-.83,.60*side), end=start.clone();end.y+=rise*.84;
      const q=new T.Quaternion().setFromUnitVectors(start.clone().normalize(),end.clone().normalize());
      const basis=new M().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),start.clone().normalize()));
      m=pivot([x,1.01,.48*side],new M().makeRotationFromQuaternion(q).multiply(basis).multiply(new M().makeScale(1,j===8?1:end.length()/start.length(),1)).multiply(basis.clone().invert()));
     }
     rigid(mesh,m);
    });
   }
  }
 }
 function light(on){
  lights=on;
  for(const [g] of rig.groups){
   const lamp=g.userData.lamps;
   if(!lamp)continue;
   lamp.color.set(on?0xfff9cc:0x8792a1);lamp.emissive.set(on?0xffedac:0);lamp.emissiveIntensity=2;
   g.userData.glow?.forEach(x=>x.visible=on);
  }
  rig.draw();sync();
 }
 function illuminate(g){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#fffdeb');gradient.addColorStop(.32,'#fff2a87a');gradient.addColorStop(1,'#ffe48500');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(c),mat=new T.SpriteMaterial({map,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
  g.userData.glow=[];
  for(const [x,y] of [[-.47,1.7],[-2.26,.555]])for(const z of [-.36,0,.36]){
   const sp=new T.Sprite(mat);sp.position.set(x,y,z);sp.visible=false;sp.scale.setScalar(.64);sp.raycast=()=>{};g.add(sp);g.userData.glow.push(sp);
  }
  rig.dispose=()=>{mat.dispose();map.dispose();g.userData.lamps.dispose()};
 }
 function mute(){
  if(audio){const {ctx,volume}=audio;audio=null;volume.gain.setTargetAtTime(0,ctx.currentTime,.012);setTimeout(()=>ctx.close().catch(()=>{}),90)}
 }
 async function sound(){
  if(audio){mute();sync();return}
  try{
   const ctx=new (window.AudioContext||window.webkitAudioContext)(),volume=ctx.createGain();
   volume.gain.value=0;volume.connect(ctx.destination);
   const motors=[['sawtooth',88,.34],['triangle',351,.42],['sine',702,.11]].map(([type,freq,level])=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();filter.frequency.value=980;
    osc.type=type;osc.frequency.value=freq;gain.gain.value=level;osc.connect(filter);filter.connect(gain);gain.connect(volume);osc.start();return [osc,freq]
   });
   audio={ctx,volume,motors};await ctx.resume();
   if(audio?.ctx!==ctx)return;
   if(!running)start();volume.gain.setTargetAtTime(.12,ctx.currentTime,.09);sync();
  }catch{mute();sync();panel.querySelector('output').textContent=t('الصوت غير متاح','Audio unavailable')}
 }
 function tick(now){
  if(!running)return;
  time+=last?Math.min(.06,(now-last)/1000):0;last=now;
  if(rig.model===0){
   car(time);
   if(audio)for(const [osc,hz] of audio.motors)osc.frequency.setTargetAtTime(hz*(.94+.07*Math.sin(time*5.2)+.03*Math.sin(time*13)),audio.ctx.currentTime,.025);
  }else{
   angles=[95,15,28,63,29,102].map((amplitude,i)=>amplitude*Math.sin(time*(.67+i*.14))+(i===2?5:0));arm();angleLabel();
  }
  rig.draw();if(point)hover();frame=requestAnimationFrame(tick)
 }
 function pause(){
  cancelAnimationFrame(frame);running=false;last=0;mute();if(tip)tip.hidden=true;point=null;
  if(rig&&panel)sync()
 }
 function start(){
  if(running||!rig||!rig.assembled())return;
  if(rig.model===1)time=0;
  running=true;sync();frame=requestAnimationFrame(tick)
 }
 function reset(){
  if(!rig)return;pause();time=0;
  if(rig.model===0){car(0,true);light(false)}
  if(rig.model===1){angles.fill(0);arm();angleLabel()}
  rig.draw()
 }
 function split(percent){
  if(!rig)return;
  const locked=percent>0;
  if(locked!==rig.locked){rig.locked=locked;if(locked)reset();sync()}
 }
 function angleLabel(){
  if(rig.model!==1)return;
  const slider=panel.querySelector('input');
  slider.min=axes[selection][2];slider.max=axes[selection][3];slider.value=Math.round(angles[selection]);slider.style.setProperty('--amt',(slider.value-slider.min)/(slider.max-slider.min)*100+'%');
  panel.querySelector('output').textContent=slider.value+'°';
 }
 function sync(){
  if(!rig||!panel)return;
  const robot=rig.model===1;
  const state=(id,value,ar,en)=>{
   const b=panel.querySelector('#'+id);if(!b)return;b.setAttribute('aria-pressed',value);b.textContent=t(ar,en)
  };
  state('runMotion',running,running?'إيقاف':robot?'حرّك الذراع':'اختبر القيادة',running?'Pause':robot?'Move arm':'Test drive');
  state('headlights',lights,'الأنوار','Lights');state('motorSound',!!audio,'الصوت','Sound');
  panel.querySelectorAll('option').forEach((o,i)=>o.textContent=t(...axes[i]));
  panel.querySelectorAll('button,input,select').forEach(b=>{b.disabled=rig.locked});
  panel.querySelector('small').textContent=rig.locked?t('أعد التجميع لتجربة الحركة','Reassemble to test motion'):robot?t('مرّر المؤشر أو المس القطعة لمعرفة اسمها','Hover or tap a part to identify it'):t('دوران العجلات واختبار التعليق','Wheel spin & suspension travel');
  angleLabel()
 }
 function hover(){
  hoverFrame=0;if(!rig||!point)return;
  const {canvas,camera,root}=rig,rect=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(point.x-rect.left)/rect.width*2-1,y:1-(point.y-rect.top)/rect.height*2},camera);
  const mesh=ray.intersectObject(root,true)[0]?.object,part=mesh?.userData.part||mesh?.parent.userData.part;
  tip.hidden=!part;if(!part)return;
  tip.textContent=t(...part);
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-8,point.x+14))+'px';
  tip.style.top=Math.max(6,point.y-tip.offsetHeight-15)+'px'
 }
 function mount(args){
  if(!panel){
   panel=document.createElement('div');panel.id='motionTools';document.getElementById('rotorControls').after(panel);
   tip=document.createElement('div');tip.id='partTip';tip.hidden=true;document.body.append(tip);
   const cv=args.canvas;
   let timer;
   const probe=e=>{
    if(!rig||e.buttons&&e.type==='pointermove')return;
    point={x:e.clientX,y:e.clientY};if(!hoverFrame)hoverFrame=requestAnimationFrame(hover);
    clearTimeout(timer);
    if(e.pointerType==='touch')timer=setTimeout(()=>{tip.hidden=true;point=null},1900)
   };
   cv.addEventListener('pointermove',probe);cv.addEventListener('pointerup',probe);
   for(const name of ['pointerleave','pointerdown','pointercancel'])cv.addEventListener(name,e=>{if(name==='pointerleave'&&e.pointerType==='touch')return;point=null;tip.hidden=true});
   new MutationObserver(()=>{sync();if(point)hover()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
   new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)pause()}).observe(cv);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('pagehide',pause);
   addEventListener('scroll',()=>{point=null;tip.hidden=true},{passive:true});
  }
  panel.hidden=args.model>1;
  panel.closest('#lab').classList.toggle('motorLab',!panel.hidden);
  if(panel.hidden){panel.replaceChildren();return}
  rig={...args,locked:false};
  panel.innerHTML='<div><button id="runMotion" type="button"></button>'+(args.model===0?'<button id="headlights"></button><button id="motorSound"></button>':'<select aria-label="Axis / المحور">'+axes.map(()=>'<option></option>').join('')+'</select>')+'</div><div>'+(args.model===1?'<input dir="ltr" type="range" aria-label="Angle / الزاوية" step="1">':'')+'<output dir="ltr"></output></div><small></small>';
  panel.querySelector('#runMotion').onclick=()=>running?pause():start();
  if(args.model===0){
   for(const [g,v,stage] of args.groups){
    if(stage===1)for(const mesh of g.children){mesh.updateMatrix();mesh.userData.rest=mesh.matrix.clone()}
    if(g.userData.lamps&&!args.software)illuminate(g);
   }
   panel.querySelector('#headlights').onclick=()=>light(!lights);
   panel.querySelector('#motorSound').onclick=sound;
  }else{
   panel.querySelector('select').onchange=e=>{selection=e.target.selectedIndex;angleLabel()};
   panel.querySelector('input').oninput=e=>{const val=+e.target.value;pause();angles[selection]=val;arm();angleLabel();rig.draw()};
  }
  sync()
 }
 window.OpenMotion={prepare,mount,split,bounds,reset,pause};
})();
