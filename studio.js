'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
all('[data-icon]').forEach(t=>t.outerHTML=icon(t.dataset.icon))
const colors=['#ff7745','#b9a0ef','#62baff','#56dabb'],strokes=['做功','排气','进气','压缩'],cycle=x=>((x%720)+720)%720
const state={mode:'cut',angle:43,explosion:0,goal:0,yaw:-.38,pitch:.225,zoom:1,panX:0,panY:0,spool:0,phases:[],hidden:new Set(),selected:null,solo:false,playing:true,rate:50,labels:false,quality:'auto',sound:false,vol:.45,haptic:false,view:'iso',cyl:0,overrun:false}
try{let q=localStorage.getItem('engine.quality');if(['auto','ultra','high','medium','low'].includes(q))state.quality=q}catch{}
const viewport=$('#viewport'),fx=$('#fx'),ctx=fx.getContext('2d'),data=$('#panel'),model=Motor.create(),ids=Object.keys(model.parts),renderer=Viewport.create($('#scene'),model),scene=renderer.canvas,sim=new EngineKit.Sim(),sound=new EngineKit.Sound()
let dirty=true,cam,ratio=1,quality=1,anim=null,drawer='',pane='gauges',lastTime=0,lastData=-1000,frames=0,period=0,fps=0,toastTimer,raf=0,sourceBtn,soundToken=0
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),set=(sel,data)=>{let el=$(sel);if(el&&el.textContent!==String(data))el.textContent=data}
const rot={iso:[-.38,.225],front:[0,0],side:[-Math.PI/2,0],top:[0,Math.PI/2],back:[Math.PI,.085]}
const pill=(text,attr)=>'<button class="option" '+attr+'>'+text+'</button>'
const piston='<svg viewBox="0 0 26 28" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="2" width="16" height="13" rx="2"/><path d="M5 6h16M5 9h16m-10 6v5l-2 3m6-8v5l2 3"/><circle cx="13" cy="23" r="3.5"/></svg>'
$('#cylinders').innerHTML=Motor.xs.map((_,i)=>'<button class="cyl" data-cyl="'+i+'">'+piston+'<b>'+(i+1)+' 缸</b><strong></strong><small></small><i></i></button>').join('')
const cells=all('.cyl')
const strokeSpans=all('.colored span')
strokeSpans.forEach((a,i)=>a.style.setProperty('--stg',colors[i]))
const controls={rpm:1500,throttle:40,exp:100}
const humanAngle=()=>state.angle===720?720:Math.floor(state.angle)
function fill(el){el.style.setProperty('--v',100*(el.value-el.min)/(el.max-el.min)+'%')}
function notify(msg){let a=$('#toast');a.hidden=false;a.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>a.hidden=true,2100)}
function invalidate(){dirty=true;if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
const wide=matchMedia('(orientation:landscape) and (max-height:560px)')
const compact=matchMedia('(max-width:900px),(max-height:560px)')
function chooseTab(tab){
 document.body.dataset.tab=tab
 all('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab))
 invalidate()
}
function miniTuning(on){
 document.body.classList.toggle('mini',on)
 $('#toast').hidden=true
 setSize()
}
function clearScreen(on){
 if(on)closePanel()
 document.body.classList.remove('mini')
 document.body.classList.toggle('focus',on)
 showViews(false)
 if(on){scene.focus({preventScroll:true});notify(compact.matches?'轻点画面调速 · 双击复位':'点画面调速 · 双击复位 · Esc 退出')}
 else scene.focus({preventScroll:true})
 setSize()
}
function chooseQuality(q){
 state.quality=q
 try{localStorage.setItem('engine.quality',q)}catch{}
 setSize();panelUpdate()
}
function setSize(){
 let w=viewport.clientWidth,h=viewport.clientHeight
 if(!w||!h)return
 document.body.classList.toggle('narrow-stage',w<830||h>w*.88)
 const soft=renderer.name!=='WebGL 2'
 const ultra=state.quality==='ultra',d=devicePixelRatio||1
 const cap=ultra?(soft?2.6:3.5):state.quality==='high'?2:state.quality==='low'?.85:state.quality==='medium'?1.25:soft?quality:1.9*quality
 const pixels=soft?(ultra?2450000:1450000):(ultra?6600000:3700000)
 ratio=Math.min(ultra?Math.max(1.42,d*1.16):d,cap,Math.sqrt(pixels/(w*h)),4096/w,4096/h)
 let dpr=Math.min(ultra?Math.min(2.8,ratio):Math.min(d,1.8),4096/w,4096/h,Math.sqrt(8000000/(w*h)))
 fx.width=Math.round(w*dpr);fx.height=Math.round(h*dpr)
 invalidate()
}
function syncAudio(){
 let token=++soundToken,on=state.sound&&state.playing&&!document.hidden
 sound.vol=state.vol*.82
 $('#audio').innerHTML=icon(state.sound?'speaker':'mute');$('#audio').classList.toggle('on',state.sound)
 $('#audio').setAttribute('aria-label',$('#audio').title=state.sound?'静音':'开启声音')
 Promise.resolve(sound.setOn(on)).then(()=>{if(token!==soundToken&&sound.on!==!!(state.sound&&state.playing&&!document.hidden))syncAudio()}).catch(()=>{state.sound=false;$('#audio').classList.remove('on');$('#audio').innerHTML=icon('mute');notify('声音启动失败，请再点一次')})
}
function play(on){
 state.playing=on;document.body.classList.toggle('paused',!on)
 $('#playPause').innerHTML=icon(on?'pause':'play');$('#playPause').setAttribute('aria-label',on?'暂停':'播放')
 set('#running',on?'运行中':'已暂停');lastTime=0
 if(state.sound||sound.on)syncAudio()
 invalidate()
}
function seek(a){
 if(state.playing)play(false)
 state.angle=a===720?720:cycle(a)
 invalidate()
}
function tune(key,val){
 controls[key]=+val
 if(key!=='exp')for(const b of all('[data-preset]'))b.classList.toggle('on',b.dataset.preset===controls.rpm+','+controls.throttle)
 for(const e of all('#'+key+',[data-slider="'+key+'"]')){e.value=val;fill(e)}
 for(const e of all('#'+key+'Val,[data-out="'+key+'"]'))e.textContent=val+(key==='rpm'?'':'%')
 if(key==='rpm')sim.rpmTarget=+val
 if(key==='throttle')sim.throttle=+val/100
 if(key==='exp'){state.goal=state.explosion=val/100}
 if(!state.playing&&key!=='exp'){
 sim.rpm=sim.rpmTarget;sim.thrEff=sim.throttle
 const prev=sim.hist,acc=sim.histAcc,saved=[sim.coolant,sim.oil]
 sim.hist={n:1,i:0,rpm:[0],boost:[0],torque:[0]};sim.step(6);sim.hist=prev;sim.histAcc=acc;sim.bov=0;[sim.coolant,sim.oil]=saved
 }
 invalidate()
}
function syncMode(){
 all('[data-mode]').forEach(b=>{let on=b.dataset.mode===state.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})
 $('#explodeControl').hidden=state.mode!=='explode'||state.solo
 if(state.mode==='explode'){let a=$('#exp');a.value=Math.round(state.explosion*100);fill(a);set('#expVal',a.value+'%')}
 $('#restore').hidden=!state.hidden.size||!!state.selected
 if(drawer==='parts'){
  set('#numParts','共 18 组 · 隐藏 '+state.hidden.size+' 组')
  for(const button of all('#panel [data-part]')){
   const key=button.dataset.part,row=button.closest('.row'),hidden=state.hidden.has(key)
   row.classList.toggle('sel',state.selected===key)
   if(row.classList.contains('off')!==hidden){
    row.classList.toggle('off',hidden)
    const eye=row.querySelector('[data-eye]')
    eye.innerHTML=icon(hidden?'blind':'eye')
    eye.setAttribute('aria-label',(hidden?'显示':'隐藏')+model.parts[key].title)
   }
  }
 }
 invalidate()
}
function changeMode(mode){
 select(null);state.mode=mode;state.goal=mode==='explode'?1:0
 if(mode==='explode'&&(state.view==='top'||state.zoom>1.3))view('iso')
 syncMode()
}
function view(name='iso',instant=false){
 const r=rot[name],vars=['yaw','pitch','zoom','panX','panY'],target=[r[0],r[1],1,0,0]
 const from=vars.map(k=>state[k])
 target[0]=from[0]+Math.atan2(Math.sin(target[0]-from[0]),Math.cos(target[0]-from[0]))
 anim={from,target,vars,start:performance.now(),duration:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?1:490}
 state.view=name;set('#view span',$('[data-view="'+name+'"]').textContent)
 all('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===name));showViews(false);invalidate()
}
function frame(){
 const full=document.body.classList.contains('focus'),w=viewport.clientWidth,h=viewport.clientHeight
 let t=0,l=0,b=0,r=0
 if(!full){
 if(wide.matches){if(innerWidth>680)l=76}
 else if(compact.matches)t=54
 else{
  const dock=!!drawer||document.body.classList.contains('narrow-stage')
  if(state.labels&&!state.solo){l=r=Math.min(w*.19,152)}
  else if(!dock){l=Math.min(w*.16,170);r=44}
  t=12;b=12
 }
 if(!$('#explodeControl').hidden)b=46
 }
 return {x:(l-r)*.5/w,y:(t-b)*.5/h,width:1-(l+r)/w,height:1-(t+b)/h}
}
function zoomAt(z,ox,oy,nx,ny,from){
 const f=frame(),w=viewport.clientWidth,h=viewport.clientHeight
 const ratioX=f.width*w,ratioY=f.height*h
 const k=z/from.scale,cx=(.5+f.x)*w,cy=(.5+f.y)*h
 const limitX=Math.max(.25,(z-.18)*Math.min(ratioX,ratioY*1.3)*.53/w)
 const limitY=Math.max(.25,(z-.18)*Math.min(ratioX*1.1,ratioY)*.53/h)
 state.zoom=z;state.panX=clamp((nx-cx-(ox-cx)*k)/w+from.px*k,-limitX,limitX)
 state.panY=clamp((ny-cy-(oy-cy)*k)/h+from.py*k,-limitY,limitY)
 if(z<=1&&z!==from.scale){state.panX=state.panY=0}
 invalidate()
}
function zoom(scale,e){
 anim=null;const rect=scene.getBoundingClientRect(),f=frame()
 let x=e?e.clientX-rect.left:rect.width*(.5+f.x),y=e?e.clientY-rect.top:rect.height*(.5+f.y)
 zoomAt(clamp(state.zoom*scale,.6,6),x,y,x,y,{scale:state.zoom,px:state.panX,py:state.panY})
}
function select(id){
 if(state.solo){anim=null;state.solo=false;state.zoom=preSolo.zoom;state.panX=preSolo.panX;state.panY=preSolo.panY}
 state.selected=id;$('#card').hidden=!id;document.body.classList.toggle('has-part',!!id)
 if(id){
 state.hidden.delete(id)
 let p=model.parts[id];set('#card h2',p.title);set('#card p',p.text);set('#solo','单独查看')
 }
 syncMode()
}
let preSolo={}
function isolate(){
 if(!state.solo){
 preSolo={zoom:state.zoom,panX:state.panX,panY:state.panY};state.solo=true;state.zoom=1;state.panX=state.panY=0;anim=null
 }else{state.solo=false;Object.assign(state,preSolo)}
 set('#solo',state.solo?'恢复总成':'单独查看');syncMode()
}
function updateUI(){
 const a=humanAngle(),sel=state.cyl
 set('#actual',Math.round(sim.rpm));set('#actualTorque',Math.round(sim.torque));set('#actualPower',sim.power.toFixed(1))
 set('#rVal',Math.round(sim.rpm));set('#tVal',Math.round(sim.torque));set('#pVal',sim.power.toFixed(1));set('#bVal',Math.abs(sim.map-1)<.005?'0.00':(sim.map>=1?'+':'')+(sim.map-1).toFixed(2))
 set('#degrees',a+'°')
 const fireOffset=Motor.fire[sel]/180
 for(let j=0;j<4;j++){
 const stage=(j-fireOffset+4)%4
 const color=colors[stage],el=strokeSpans[j]
 if(el.dataset.tone!==color){el.dataset.tone=color;el.style.setProperty('--stg',color);el.title=(sel+1)+' 缸 · '+strokes[stage]}
 }
 set('#tracking',(sel+1)+' 缸循环')
 $('#rpmLine').style.setProperty('--fill',Math.min(100,sim.rpm/62)+'%')
 $('#scrub').value=a;$('.colored i').style.left=a/7.2+'%'
 cells.forEach((el,j)=>{
 let p=state.phases[j],s=Math.floor(p/180)
 el.style.setProperty('--tone',colors[s]);el.style.setProperty('--progress',(p%180)/1.8+'%')
 el.classList.toggle('active',j===sel);el.setAttribute('aria-pressed',j===sel)
 el.querySelector('strong').textContent=sim.overrun&&s===0?'膨胀':strokes[s]
 el.querySelector('small').textContent=sim.pressureCurve()[Math.floor(p)].toFixed(1)+' bar'
 })
 if(state.mode==='explode'){
 $('#exp').value=Math.round(state.explosion*100);fill($('#exp'));set('#expVal',$('#exp').value+'%')
 }
}
// Fixed 3D noise field sampled at crank angle, also deterministic while scrubbing.
const fireFrames=new Map()
function noise(i,j,k){
 let z=(Math.imul(i,1597334677)^Math.imul(j,3812015801)^Math.imul(k,1073676287))
 z=Math.imul(z^(z>>>15),2246822519)
 return ((z^(z>>>13))>>>0)/4294967295
}
function field(x,y,t){
 let i=Math.floor(x),j=Math.floor(y),k=Math.floor(t),a=x-i,b=y-j,c=t-k
 a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c)
 function layer(k){
 return (noise(i,j,k)*(1-a)+noise(i+1,j,k)*a)*(1-b)+(noise(i,j+1,k)*(1-a)+noise(i+1,j+1,k)*a)*b
 }
 return layer(k)*(1-c)+layer(k+1)*c
}
function fireCell(idx,large){
 const key=idx+(large?100:0)
 if(fireFrames.has(key))return fireFrames.get(key)
 let can=document.createElement('canvas'),n=large?164:94;can.width=can.height=n
 let c=can.getContext('2d'),im=c.createImageData(n,n),out=im.data
 let t=idx*.41
 for(let j=0,p=0;j<n;j++)for(let i=0;i<n;i++,p+=4){
 let x=i/n,y=j/n,u=x*4,v=y*4-t*.32
 const a=field(u,v,t),b=field(u*2.5+a,v*2.5+a,t*1.5),f=field(u*7+b,v*7+b,t*2.7)
 const hot=a*.48+b*.33+f*.19
 const d=Math.hypot((x-.5)*1.34,y*.88)
 const h=clamp(.97+1.24*(hot-.5)-d*.91,0,1)
 out[p]=Math.min(255,h*617);out[p+1]=Math.min(254,17+Math.pow(h,1.61)*285)
 out[p+2]=Math.min(252,5+Math.pow(h,3.8)*223)
 out[p+3]=255*clamp((h-.07)*2.16,0,1)*clamp((1-y)*4,0,1)*clamp((.5-Math.abs(x-.5))*9,0,1)
 }
 c.putImageData(im,0,0);fireFrames.set(key,can)
 return can
}
function overlays(view){
 const w=viewport.clientWidth,h=viewport.clientHeight,d=fx.width/w
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
 const pos=(...a)=>{let [x,y,z]=view.project(...a);return [x/ratio,y/ratio,z]}
 const front=Math.cos(state.yaw),top=Math.abs(state.pitch),detail=state.quality==='ultra'
 if(state.mode==='cut'&&!state.hidden.has('head')&&state.explosion<.025&&!state.solo&&!state.hidden.has('block')&&!state.hidden.has('piston')&&front>.26&&top<1){
 const r=view.scale/ratio,gain=clamp((front-.26)/.37,0,1)*clamp((1-top)/.5,0,1)
 Motor.xs.forEach((x,j)=>{
 const p=state.phases[j],s=Math.floor(p/180),a=p*Math.PI/180
 const crown=.425*Math.cos(a)+Math.sqrt(1.96-.425**2*Math.sin(a)**2)+.28
 const pts=[[x-.359,2.195,.02],[x+.359,2.195,.02],[x+.359,crown,.02],[x-.359,crown,.02]].map(v=>pos(...v))
 const [ox,oy]=pts[0],vx=pts[1][0]-ox,vy=pts[1][1]-oy,hy=pts[3][1]-oy
 if(ox>w||ox+vx<0||oy>h+Math.abs(vy)||oy+hy<-Math.abs(vy))return
 const advance=clamp(sim.adv*.7+4,3,30),deg=p>680?p-720:p
 const elapsed=deg+advance
 const fuel=sim.overrun?0:.31+.69*sim.load
 const fire=elapsed>=0&&deg<151&&fuel>0
 const heat=fire?gain*fuel*clamp(elapsed/14,0,1)*Math.exp(-Math.max(deg-30,0)/49):0
 const hue=['#c79c63','#9c90b4','#57b7ff','#74c6ae'][s]
 ctx.save();ctx.transform(vx,vy,0,hy,ox,oy);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip()
 const tint=ctx.createLinearGradient(0,0,0,1)
 tint.addColorStop(0,hue+'95');tint.addColorStop(.48,hue+'55');tint.addColorStop(1,hue+'12')
 ctx.globalAlpha=gain*(s===2?.91:s===1?.6:.38)
 ctx.fillStyle=tint;ctx.fillRect(0,0,1,1)
 if(fire){
 const k=elapsed/(151+advance)*30,frame=Math.floor(k)
 const expansion=Math.min(1,.055+elapsed*.031)
 const span=expansion*1.37,height=Math.min(1.22,.29+elapsed*.032)
 ctx.globalCompositeOperation='lighter'
 for(let f=0;f<2;f++){
 ctx.globalAlpha=clamp((f?k-frame:1-k+frame)*heat*1.55,0,1)
 ctx.drawImage(fireCell(frame+f,detail),.5-span/2,-.018,span,height)
 }
 ctx.globalCompositeOperation='source-over'
 if(elapsed<15&&!state.hidden.has('ignition')){
 ctx.globalAlpha=gain*clamp(1-elapsed/15,0,1)
 const arc=ctx.createRadialGradient(.5,.09,0,.5,.09,.21)
 arc.addColorStop(0,'#fff');arc.addColorStop(.13,'#def6ff');arc.addColorStop(.42,'#64bdffb1');arc.addColorStop(1,'#64bdff00')
 ctx.fillStyle=arc;ctx.fillRect(0,0,1,1)
 }
 }else if(s===1||s===2){
 // Turbulent wisps at the open valve. No flat arrows or bubbles over the piston.
 ctx.globalCompositeOperation='screen'
 const progress=(p%180)/180
 for(let k=0;k<(detail?22:12);k++){
 let u=(k*.618+progress*1.63)%1
 let y=s===2?u:1-u
 let x=.5+.26*Math.sin(6*u+k*18.31+progress*4)*(.44+.56*y)
 let radius=.102+.139*u
 let wisp=ctx.createRadialGradient(x,y,0,x,y,radius)
 wisp.addColorStop(0,hue+'c8');wisp.addColorStop(1,hue+'00')
 ctx.globalAlpha=gain*(detail?.083:.132)*Math.sin(progress*Math.PI)
 ctx.fillStyle=wisp;ctx.fillRect(x-radius,y-radius,2*radius,2*radius)
 }
 }
 ctx.restore()
 if(heat>.03){
 ctx.save();ctx.globalCompositeOperation='lighter'
 const u=ox+vx*.5,v=oy+vy*.5
 for(let k of [0,1]){
 let y=v+k*hy,rr=r*(k?.47:.58)
 const g=ctx.createRadialGradient(u,y,0,u,y,rr)
 g.addColorStop(0,'#ffb25dbb');g.addColorStop(.51,'#ff7f244a');g.addColorStop(1,'#ff570000')
 ctx.globalAlpha=heat*(k?.7:.77);ctx.fillStyle=g;ctx.fillRect(u-rr,y-rr,rr*2,rr*2)
 }
 ctx.restore()
 }
 })
 }
 if(state.labels&&!document.body.classList.contains('focus'))placeLabels(pos,w,h)
}
const tagKeys=['ignition','camEx','head','piston','timing','crank','oilPan','turbo','flywheel','rod','block','intake','pipes','valveCover','intercooler','exhaust','valves','camIn']
$('#labels').innerHTML=tagKeys.map(k=>'<button class="tag" data-part="'+k+'">'+model.parts[k].title+'</button>').join('')
const tags=all('.tag');$('#labels').hidden=true
function placeLabels(pos,w,h){
 const edges=[[],[]],mobile=w<685
 const top=compact.matches&&!wide.matches?59:5
 const bottom=$('#explodeControl').hidden&&$('#restore').hidden?0:50
 const slots=Math.max(0,Math.min(mobile?3:5,Math.floor((h-top-bottom)/35)))
 for(let b of tags){
 const p=model.parts[b.dataset.part];b.hidden=true
 if(!p.visible||state.solo||state.mode!=='explode'&&['intake','pipes','exhaust','intercooler','camIn','valves','valveCover'].includes(p.id)&&Math.cos(state.yaw)>0)continue
 if(state.mode==='whole'&&['rod','crank','camIn','camEx','valves','piston'].includes(p.id))continue
 let at=[...p.at]
 if(p.id==='piston'||p.id==='rod'){
 let i=p.id==='piston'?0:2,t=state.phases[i]*Math.PI/180
 at[1]=.425*Math.cos(t)+Math.sqrt(1.96-.425**2*Math.sin(t)**2)-(i?.62:0)
 }
 let [x,y]=pos(...at.map((q,i)=>q+p.pos[i]))
 if(x<0||x>w||y<0||y>h)continue
 let side=x>w*.5?1:0
 if(edges[side].length<slots)edges[side].push({x,y,b})
 }
 for(let j=0;j<2;j++){
 let list=edges[j].sort((a,b)=>a.y-b.y),last=top-13
 for(let [i,{x,y,b}] of list.entries()){
 let cy=clamp(y,last+32,h-bottom-18-(list.length-1-i)*34);last=cy
 b.hidden=false;b.classList.toggle('on',b.dataset.part===state.selected)
 let left=j?w-b.offsetWidth-(mobile?5:33):mobile?5:33
 b.style.left=left+'px';b.style.top=cy+'px'
 let end=j?left:left+b.offsetWidth
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end+(j?-9:9),cy);ctx.lineTo(end,cy);ctx.strokeStyle='#d4e1ee88';ctx.stroke();ctx.beginPath();ctx.arc(x,y,2.5,0,7);ctx.fillStyle='#ff965e';ctx.fill()
 }
 }
}
function tick(time){
 raf=0
 if(document.hidden)return
 let dt=lastTime?Math.min(.15,(time-lastTime)/1000):0;lastTime=time
 if(state.playing){sim.step(dt);state.overrun=sim.overrun;state.angle=cycle(state.angle+dt*sim.rpm*6/state.rate);state.spool+=dt*sim.turbo*.18*50/state.rate;if(sound.on&&sound.send)sound.update(sim);dirty=true}
 if(anim){
 let f=clamp((time-anim.start)/anim.duration,0,1),t=f*f*(3-2*f)
 anim.vars.forEach((k,i)=>state[k]=anim.from[i]+(anim.target[i]-anim.from[i])*t);if(f>=1)anim=null;dirty=true
 }
 if(state.goal!==state.explosion){let step=matchMedia('(prefers-reduced-motion:reduce)').matches?1:dt*1.06;state.explosion+=clamp(state.goal-state.explosion,-step,step);if(Math.abs(state.explosion-state.goal)<.001)state.explosion=state.goal;dirty=true}
 if(dirty&&viewport.clientWidth>0&&viewport.clientHeight>0){
 state.overrun=sim.overrun;state.phases=Motor.fire.map(x=>cycle(state.angle-x));model.apply(state)
 let w=Math.max(1,Math.round(viewport.clientWidth*ratio)),h=Math.max(1,Math.round(viewport.clientHeight*ratio))
 document.body.classList.toggle('inspect',state.zoom>1.16||Math.abs(state.panX)+Math.abs(state.panY)>.09)
 state.frame=frame();state.load=sim.load;state.advance=sim.adv;state.throttle=sim.thrEff
 cam=renderer.camera(w,h,state)
 if(state.solo){
 const p=model.parts[state.selected],center=centers[p.id]||[0,1,0]
 for(let i=0;i<3;i++)cam.center[i]=center[i]+p.pos[i]
 cam.scale*=Math.min(3,4.6/(center[3]||3.8))*(1+state.explosion*.55)
 }
 const sh=$('.shadow'),foot=cam.project(.16,-1.26-state.explosion*1.88,0)
 sh.style.left=(foot[0]/ratio)+'px';sh.style.top=(foot[1]/ratio)+'px'
 sh.style.width=(cam.scale*(5+state.explosion)/ratio)+'px'
 sh.style.opacity=state.solo||state.zoom>1.6||state.hidden.has('oilPan')?0:Math.max(0,1-Math.abs(state.pitch)*.82)
 const key=[w,h,cam.cx,cam.cy,cam.scale,state.quality,state.mode,state.explosion,state.yaw,state.pitch,state.zoom,state.panX,state.panY,state.selected,state.solo,...state.hidden].join('|')
 renderer.render(cam,state,key);overlays(cam);updateUI();dirty=false
 if(drawer&&drawer!=='parts'&&(time-lastData>65||!state.playing)){panelUpdate();lastData=time}
 $('#loading').hidden=true
 if(state.playing&&!anim){
 frames++;period+=dt
 if(period>1.25){
 fps=Math.round(frames/period)
 if(state.quality==='auto'){
 const isSoft=renderer.name!=='WebGL 2'
 if(isSoft&&fps<23&&quality>.86){quality=Math.max(.86,quality-.07);setSize()}
 else if(!isSoft&&fps<30&&quality>.58){quality=Math.max(.58,quality-.12);setSize()}
 else if(!isSoft&&fps>=53&&quality<1){quality=Math.min(1,quality+.06);setSize()}
 }
 period=frames=0
 }
 }
 }
 if(!raf&&(state.playing||anim||state.goal!==state.explosion||dirty))raf=requestAnimationFrame(tick)
}
const centers={valveCover:[0,3.34,0,3.45],ignition:[0,2.86,0,3.2],head:[0,2.62,0],block:[0,.79,0],crank:[0,0,0,4.5],flywheel:[2,0,0,1.8],oilPan:[0,-.88,0],camIn:[0,3,-.26,4],camEx:[0,3,.26,4],timing:[-2,1.53,0],valves:[0,2.56,0],turbo:[2.36,.95,.14,2.9],intake:[0,2.24,-.92],exhaust:[.33,2,-.75,4],pipes:[.3,1.65,-.46,5.25],intercooler:[-1.42,.4,-.97,1.65],rod:[0,.65,0,3.02],piston:[0,1.43,0,2.8]}
const sliding=(key,title,min,max,step,val,suffix='')=>'<label class="line"><span>'+title+'</span><input aria-label="'+title+'" data-slider="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><output data-out="'+key+'">'+val+suffix+'</output></label>'
const live=(k,t)=>'<div class="line"><span>'+t+'</span><b id="stat-'+k+'">–</b></div>'
const tuning=()=>'<div class="action"><span id="targets"></span><button data-action="drive">回到模型调速</button></div>'
function catalog(){
 let h='<div class="action"><span id="numParts">共 18 组 · 隐藏 '+state.hidden.size+' 组</span><button data-action="restore">显示全部</button></div><p>点名称定位零件，点眼睛切换显示。</p>'
 for(let [t,list] of [['缸体与曲柄连杆',['block','piston','rod','crank','flywheel','oilPan']],['缸盖与配气机构',['valveCover','head','ignition','camIn','camEx','valves','timing']],['进排气与增压',['intake','exhaust','turbo','intercooler','pipes']]]){
 h+='<h3>'+t+'</h3>'
 for(const k of list){
 let hidden=state.hidden.has(k),p=model.parts[k]
 h+='<div class="row '+(hidden?'off':'')+(state.selected===k?' sel':'')+'"><button class="name" data-part="'+k+'">'+p.title+'</button><button class="icon" data-eye="'+k+'" aria-label="'+(hidden?'显示':'隐藏')+p.title+'">'+icon(hidden?'blind':'eye')+'</button></div>'
 }
 }
 return h
}
// Wide screens reserve a dedicated column for the inspector. Small ones use a modal.
function syncPanelLayout(){
 const modal=!!drawer&&compact.matches
 document.body.classList.toggle('docked',!!drawer&&!modal)
 $('#drawer').hidden=!drawer
 $('#drawer').setAttribute('aria-modal',String(modal))
 $('#scrim').hidden=!modal
 for(const e of all('header,main,footer'))e.inert=modal
 const group=drawer==='prefs'||drawer==='parts'?drawer:drawer?'gauges':''
 for(const b of all('header [data-open]')){
  b.setAttribute('aria-controls','drawer')
  b.setAttribute('aria-expanded',String(b.dataset.open===group))
 }
 if(modal&&!$('#drawer').contains(document.activeElement))$('#closePanel').focus({preventScroll:true})
 setSize()
}
compact.addEventListener('change',syncPanelLayout)
function openPanel(kind){
 if(!drawer&&!sourceBtn)sourceBtn=document.activeElement
 drawer=kind
 syncPanelLayout()
 let h='',title='运行数据'
 if(kind==='prefs'){
 title='显示与声音'
 h='<h3>渲染精度</h3><div class="options">'+[['auto','自动'],['low','低'],['medium','中'],['high','高'],['ultra','极高']].map(([k,n])=>pill(n,'data-quality="'+k+'"')).join('')+'</div><p id="status"></p><p>极高画质会提高渲染分辨率，增强金属纹理、接触阴影和燃烧细节，耗电和发热也会增加。</p><div class="action"><span>沉浸显示</span><button data-action="native">浏览器全屏</button></div><h3>播放与操作</h3>'+sliding('volume','音量',0,100,1,Math.round(state.vol*100),'%')+'<div class="line"><span>零件标签</span>'+pill(state.labels?'已开启':'已关闭','data-action="labels"')+'</div>'+(navigator.vibrate?'<div class="line"><span>触感反馈</span>'+pill(state.haptic?'已开启':'已关闭','data-action="haptic"')+'</div>':'')+'<p>声音按模拟转速合成，慢放速度只影响画面。暂停或切到后台会同步静音。</p><div class="action"><button data-action="default">恢复初始设置与视角</button></div><h3>操作说明</h3><p>左键拖动旋转，滚轮缩放，右键或中键拖动平移。触屏用单指旋转、双指缩放和平移。点击零件查看说明，双击复位视角。</p><p>空格播放或暂停，← → 每次调整 15°，↑ ↓ 每次调速 50 rpm。滑块获得焦点时，方向键调节该滑块。</p><p>1 / 2 / 3 切换整机、剖视、拆解，+ / − 缩放，R 复位，F 清屏。清屏后点画面可调速。Esc 退出当前操作。</p>'
 }else if(kind==='parts'){title='零件库';h=catalog()}
 else{
 pane=kind
 h='<div class="tabs">'+[['gauges','仪表'],['curve','特性'],['cylinder','气缸'],['spec','规格']].map(([k,v])=>'<button data-open="'+k+'" class="'+(k===kind?'on':'')+'">'+v+'</button>').join('')+'</div>'
 if(kind==='gauges')h+='<div class="gauges"><canvas id="tach"></canvas><canvas id="boost"></canvas></div>'+tuning()+live('load','模拟负载')+live('turbo','涡轮转速')+'<h3>温度与压力</h3>'+live('coolant','冷却液')+live('oil','机油')+live('iat','中冷后进气')+live('egt','排气')+live('oilP','机油压力')+live('lambda','过量空气系数 λ')+live('adv','点火提前角')

 if(kind==='curve')h+=live('torque','当前扭矩')+live('power','当前功率')+'<h3>全油门输出曲线</h3><div class="legend"><span><i style="--c:#3fa9ff"></i>扭矩 N·m</span><span><i style="--c:#ff9a3a"></i>功率 kW</span></div><canvas class="curve" id="curve"></canvas><p>实线为全油门时的输出。圆点标出当前工况，减速断油时负值显示在零线上。</p>'+tuning()+'<h3>最近 24 秒</h3><div class="legend"><span><i style="--c:#48d1ff"></i>转速</span><span><i style="--c:#46e3a0"></i>增压</span><span><i style="--c:#ff9a3a"></i>扭矩</span></div><canvas id="trend" class="curve" style="height:120px"></canvas>'
 if(kind==='cylinder')h+=live('phase','循环角度')+live('position','当前观察')+'<h3>各缸冲程与缸压</h3>'+Motor.xs.map((_,i)=>live('c'+i,(i+1)+' 缸')).join('')+'<h3>缸压随曲轴角度变化 · bar</h3><canvas id="pressure" class="curve"></canvas><p>以各缸做功上止点为 0°。四个圆点标出每缸在自己循环中的位置。</p><h3 id="holdStroke">按冲程停住第 '+(state.cyl+1)+' 缸</h3><div class="options">'+strokes.map((n,i)=>pill(n,'data-stroke="'+i+'"')).join('')+'</div>'
 if(kind==='spec')h+=[['布局','直列四缸 · 涡轮增压'],['配气机构','双顶置凸轮轴 · 16 气门'],['缸径 × 行程','75 × 85 mm'],['排量','1 502 cm³'],['压缩比','10.0 : 1'],['连杆中心距','140 mm'],['点火顺序','1 · 3 · 4 · 2'],['峰值扭矩','250 N·m / 1750–4400 r/min'],['峰值功率','约 125 kW / 5500 r/min'],['转速上限','6200 r/min']].map(([a,b])=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>').join('')+'<h3>模型说明</h3><p>气缸从正时链条一端开始编号。按 1、3、4、2 的顺序，每转 180° 有一缸进入做功冲程。进气和排气通道为便于观察做了简化。</p>'
 h+='<p>教学模拟数据，未对应特定量产发动机。增压值采用相对大气压，缸压采用绝对压力。</p>'
 }
 set('#panelTitle',title);data.innerHTML=h;data.scrollTop=0;all('#panel input').forEach(fill)
 panelUpdate()
 if(compact.matches||!document.activeElement.closest('header'))$('#closePanel').focus({preventScroll:true})
}
function panelUpdate(){
 if(!drawer)return
 set('#targets','目标 '+controls.rpm+' rpm · 节气门 '+controls.throttle+'%')
 set('#holdStroke','按冲程停住第 '+(state.cyl+1)+' 缸')
 if(drawer==='prefs'){
  set('#panel [data-action=labels]',state.labels?'已开启':'已关闭')
  set('#panel [data-action=native]',document.fullscreenElement?'退出全屏':'浏览器全屏')
 }
 const readings={load:Math.round(sim.load*100)+'%',turbo:Math.round(sim.turbo*1000).toLocaleString('en-US')+' r/min',phase:humanAngle()+'° / 720°',position:(state.cyl+1)+' 缸',lambda:sim.overrun?'断油':sim.lambda.toFixed(2),adv:sim.adv.toFixed(1)+'°',oilP:sim.oilP.toFixed(1)+' bar',power:sim.power.toFixed(1)+' kW',torque:Math.round(sim.torque)+' N·m'}
 for(const k of ['coolant','oil','iat','egt'])readings[k]=sim[k].toFixed(1)+' °C'
 for(let j=0;j<4;j++){let a=state.phases[j]||0;readings['c'+j]=(sim.overrun&&a<180?'膨胀':strokes[Math.floor(a/180)])+'　'+Math.floor(a)+'°　'+sim.pressureCurve()[Math.floor(a)].toFixed(1)+' bar'}
 for(const [key,val] of Object.entries(readings))set('#stat-'+key,val)
 const charts=EngineKit.charts
 if(drawer==='gauges'){charts.tach($('#tach'),sim.rpm,6200);charts.boost($('#boost'),sim.map-1)}
 if(drawer==='curve'){charts.curve($('#curve'),sim.rpm,sim.torque,sim.power);charts.trend($('#trend'),sim.hist)}
 if(drawer==='cylinder')charts.pressure($('#pressure'),sim.pressureCurve(),state.phases,sim.map)
 if(drawer==='prefs')set('#status',renderer.name+'　·　'+Math.round(viewport.clientWidth*ratio)+' × '+Math.round(viewport.clientHeight*ratio)+'　·　'+(state.playing?(fps||'–')+' FPS':'已暂停'))
 for(const b of all('[data-quality]')){const on=state.quality===b.dataset.quality;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
 for(const b of all('[data-speed]'))b.classList.toggle('on',state.rate===+b.dataset.speed)
 for(const b of all('[data-preset]'))b.classList.toggle('on',b.dataset.preset===controls.rpm+','+controls.throttle)
}
function closePanel(){
 if(!drawer)return
 drawer=''
 syncPanelLayout()
 data.replaceChildren()
 if(sourceBtn?.isConnected&&sourceBtn!==document.body)sourceBtn.focus({preventScroll:true})
 else scene.focus({preventScroll:true})
 sourceBtn=null
}
function toggleTags(){state.labels=!state.labels;document.body.classList.toggle('tagging',state.labels);$('#tag').classList.toggle('on',state.labels);$('#labels').hidden=!state.labels;syncMode()}
function rate(n){state.rate=n;set('#speed','1/'+n+'×');set('#slow','1/'+n+' 慢放');invalidate()}
function clearHidden(){state.hidden.clear();syncMode()}
function showPart(id,fromCatalog=false){
 if(compact.matches)closePanel()
 if(fromCatalog){if(state.mode==='whole'&&['piston','rod','crank','valves','camIn','camEx'].includes(id))changeMode('cut')
 view(['intake','intercooler','exhaust','pipes'].includes(id)?'back':id==='flywheel'?'side':'iso')}
 select(id)
 if(fromCatalog&&['camIn','camEx','flywheel','valves','intake','exhaust','pipes','intercooler','ignition'].includes(id)){isolate();view(id==='flywheel'?'side':id==='intake'||id==='exhaust'?'back':'iso')}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!e.target.closest('#views')&&!$('#viewList').hidden)showViews(false)
 if(!b)return
 if(state.haptic&&navigator.vibrate)navigator.vibrate(9)
 const d=b.dataset
 if(d.tab){chooseTab(d.tab);return}
 if(d.action==='drive'){closePanel();select(null);chooseTab('drive');return}
 if(d.action==='detailDrive'){clearScreen(true);miniTuning(true);return}
 if(d.action==='native'){
 if(compact.matches)closePanel()
 try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else clearScreen(true)}catch{clearScreen(true)}
 return
 }
 if(d.open){
  if(b.closest('header')){
   if(b.getAttribute('aria-expanded')==='true'){closePanel();return}
   sourceBtn=b
   openPanel(d.open==='gauges'?pane:d.open)
  }else openPanel(d.open)
  return
 }
 if(d.mode){changeMode(d.mode);return}
 if(d.view){view(d.view);return}
 if(d.part){showPart(d.part,!!b.closest('#panel'));return}
 if(d.eye){
 if(state.selected===d.eye)select(null)
 if(state.hidden.has(d.eye))state.hidden.delete(d.eye);else state.hidden.add(d.eye)
 syncMode();return
 }
 if(d.cyl!==undefined){
 state.cyl=+d.cyl
 if(state.mode!=='cut'||state.solo)changeMode('cut')
 select(null)
 if(['piston','block','head'].some(k=>state.hidden.has(k)))clearHidden()
 state.angle=cycle(Motor.fire[state.cyl]+36);seek(state.angle);view('front')
 notify((state.cyl+1)+' 缸 · '+(sim.overrun?'膨胀':'做功')+'冲程');return
 }
 if(d.stroke!==undefined){changeMode('cut');clearHidden();seek(Motor.fire[state.cyl]+Number(d.stroke)*180+65);if(compact.matches)closePanel();view('front');return}
 if(d.preset){let [r,t]=d.preset.split(',');tune('rpm',r);tune('throttle',t);return}
 if(d.speed){rate(+d.speed);panelUpdate();return}
 if(d.quality){chooseQuality(d.quality);return}
 if(d.action==='restore'){clearHidden();return}
 if(d.action==='labels'){toggleTags();b.textContent=state.labels?'已开启':'已关闭';return}
 if(d.action==='haptic'){state.haptic=!state.haptic;b.textContent=state.haptic?'已开启':'已关闭';return}
 if(d.action==='default'){
 closePanel();clearHidden();changeMode('cut');if(state.labels)toggleTags()
 state.sound=state.haptic=false;state.vol=.45;state.cyl=0;quality=1;chooseTab('drive');chooseQuality('auto');state.angle=43;Object.assign(sim,new EngineKit.Sim());tune('rpm',1500);tune('throttle',40);rate(50);play(true);syncAudio();view();setSize();return
 }
 switch(b.id){
 case 'closePanel':closePanel();break
 case 'playPause':play(!state.playing);break
 case 'speed':rate(({100:50,50:25,25:10,10:100})[state.rate]);break
 case 'next':seek(cycle(state.angle+15));break
 case 'view':showViews($('#viewList').hidden);break
 case 'reset':view();break
 case 'in':zoom(1.22);break
 case 'out':zoom(1/1.22);break
 case 'tag':toggleTags();break
 case 'audio':state.sound=!state.sound;syncAudio();if(state.sound&&!state.playing)notify('继续播放后开启声音');break
 case 'fullscreen':clearScreen(true);break
 case 'exitFocus':clearScreen(false);break
 case 'dismiss':select(null);break
 case 'solo':isolate();break
 case 'hide':state.hidden.add(state.selected);select(null);break
 case 'restore':clearHidden();break
 }
})
// Opening a menu with the keyboard keeps its options in the tab order.
function showViews(open){
 $('#viewList').hidden=!open
 $('#view').setAttribute('aria-expanded',String(open))
}
function nativeStatus(){
 const b=$('#native'),active=!!document.fullscreenElement
 b.hidden=!document.fullscreenEnabled
 b.innerHTML=icon(active?'shrink':'full')
 b.setAttribute('aria-label',b.title=active?'退出全屏':'浏览器全屏')
 setSize()
}
document.addEventListener('fullscreenchange',nativeStatus)
nativeStatus()
$('#scrim').onclick=closePanel
document.addEventListener('input',e=>{
 let el=e.target,key=el.dataset.slider||el.id
 if(key==='scrub'){seek(+el.value);return}
 if(key==='volume'){state.vol=+el.value/100;sound.setVolume(state.vol*.82);fill(el);set('[data-out="volume"]',el.value+'%');return}
 if(key in controls)tune(key,el.value)
})
let pointerFocus=false
document.addEventListener('pointerdown',()=>{pointerFocus=true},true)
document.addEventListener('keydown',e=>{
 if(e.key==='Tab')pointerFocus=false
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
 if(e.key==='Escape'){
  if(!$('#viewList').hidden)showViews(false)
  else if(drawer)closePanel()
  else if(document.body.classList.contains('focus'))clearScreen(false)
  else select(null)
  return
 }
 if(drawer&&compact.matches){if(e.key==='Tab'){
 let focus=all('#drawer button,#drawer input').filter(t=>t.offsetWidth)
 if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focus.at(-1)){e.preventDefault();focus[0].focus()}
 }return}
 if(e.target.isContentEditable||e.target.matches('input:not([type=range]),select,textarea'))return
 if(e.target.matches('input[type=range]')&&e.key.startsWith('Arrow'))return
 if(e.code==='Space'||e.key===' '){
  if(e.target.matches('button')&&!pointerFocus)return
  e.preventDefault();if(!e.repeat)play(!state.playing)
  return
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(state.angle+(e.key==='ArrowRight'?15:-15));return}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();tune('rpm',clamp(controls.rpm+(e.key==='ArrowUp'?50:-50),800,6200));return
 }
 const key=e.key.toLowerCase()
 if(key==='+'||key==='='||key==='-'){e.preventDefault();zoom(key==='-'?1/1.18:1.18);return}
 if(e.repeat)return
 if(key==='r')view()
 if(key==='f')clearScreen(!document.body.classList.contains('focus'))
 if(['1','2','3'].includes(key))changeMode(['whole','cut','explode'][Number(key)-1])
})
const pointers=new Map()
let drag=null,lastTap=0,lastPos=[0,0]
function gesture(){
 const p=[...pointers.values()],a=p[0],b=p[1]||a
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y),pitch:state.pitch,yaw:state.yaw,scale:state.zoom,px:state.panX,py:state.panY,multi:p.length>1,time:performance.now()}
}
scene.onpointerdown=e=>{
 if(e.button>2)return
 if(e.button===0)scene.focus({preventScroll:true})
 showViews(false);anim=null;scene.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=gesture();drag.pan=e.button===1||e.button===2||e.shiftKey
}
scene.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||!drag)return
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const cur=gesture(),dx=cur.x-drag.x,dy=cur.y-drag.y
 if(Math.hypot(dx,dy)>4||drag.multi)drag.moved=true
 if(!drag.moved)return
 if(cur.multi||drag.pan){
 const rect=scene.getBoundingClientRect()
 zoomAt(cur.multi?clamp(drag.scale*cur.d/Math.max(1,drag.d),.6,6):drag.scale,drag.x-rect.left,drag.y-rect.top,cur.x-rect.left,cur.y-rect.top,drag)
 }else{
 state.yaw=drag.yaw-dx*.008;state.pitch=clamp(drag.pitch+dy*.008,-1.55,1.55)
 set('#view span','自由视角');state.view='free';all('[data-view]').forEach(b=>b.classList.remove('on'))
 }
 invalidate()
}
scene.onpointerup=e=>{
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(!pointers.size&&drag&&!drag.multi&&!drag.moved&&!drag.pan&&cam){
 const rect=scene.getBoundingClientRect(),t=performance.now()
 if(lastTap&&t-lastTap<325&&Math.hypot(e.clientX-lastPos[0],e.clientY-lastPos[1])<28){
 if(document.body.classList.contains('focus'))miniTuning(!document.body.classList.contains('mini'))
 else select(null)
 view();lastTap=0
 }
 else{
 if(document.body.classList.contains('focus')){
 miniTuning(!document.body.classList.contains('mini'))
 lastTap=t;lastPos=[e.clientX,e.clientY];drag=null;return
 }
 let idx=renderer.pick((e.clientX-rect.left)*ratio,(e.clientY-rect.top)*ratio)
 const name=ids[idx-1];select(name&&name!==state.selected?name:null);lastTap=t;lastPos=[e.clientX,e.clientY]
 }
 }
 drag=pointers.size?{...gesture(),moved:true}:null
}
function cancelDrag(){pointers.clear();drag=null;lastTap=0}
scene.onpointercancel=cancelDrag
scene.onlostpointercapture=e=>{if(pointers.has(e.pointerId))cancelDrag()}
window.addEventListener('blur',cancelDrag)
scene.onmousedown=e=>{if(e.button===1)e.preventDefault()}
scene.oncontextmenu=e=>e.preventDefault()
scene.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||!e.deltaY)return
 e.preventDefault()
 const step=e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1
 zoom(Math.exp(-clamp(e.deltaY*step,-300,300)*.00135),e)
},{passive:false})
document.addEventListener('visibilitychange',()=>{lastTime=0;if(state.sound)syncAudio();if(!document.hidden)invalidate()})
scene.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('正在恢复三维画面…')})
scene.addEventListener('webglcontextrestored',()=>location.reload())
new ResizeObserver(setSize).observe(viewport)
window.addEventListener('resize',setSize)
for(const e of all('input'))fill(e)
view('iso',true);syncMode();setSize();invalidate()
