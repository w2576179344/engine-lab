/* Dimensions in 100 mm units. X is the crank axis, Y is vertical. */
(function(){
const {Vec,Group,Mesh,Cylinder,Torus,Round,Tube,Curve,Box,Shape,Path,Extrude,Lathe,V2,Sphere,Geometry,Attr}=EngineKit
const rad=Math.PI/180, tau=Math.PI*2, xs=[-1.275,-.425,.425,1.275],fire=[0,540,180,360]
// 作者wmd
const info={
 valveCover:['气门室盖','封住气门机构，挡住飞溅的润滑油。顶部的圆盖是机油加注口。',[0,1.66,0],[-.8,3.4,.4]],
 ignition:['点火线圈与火花塞','每缸独立点火。压缩接近上止点时，火花塞放电，引燃混合气。',[0,2.2,0],[1.275,3.43,0]],
 camIn:['进气凸轮轴','由曲轴通过正时链条驱动。凸轮转一圈，曲轴转两圈，进气门完成一次开闭。',[0,1.26,-.55],[-.6,3,-.26]],
 camEx:['排气凸轮轴','凸轮压下挺柱，打开排气门。排出的高温气体会推动涡轮旋转。',[0,1.26,.55],[.6,3,.26]],
 valves:['气门与弹簧','每缸配有两个进气门和两个排气门。凸轮压下气门，弹簧再将它推回阀座。',[0,.94,0],[1.1,2.65,.21]],
 head:['气缸盖','密封气缸上部，容纳进气道、排气道和火花塞。底部与活塞顶部之间形成燃烧室。',[0,.65,0],[-1.63,2.44,.46]],
 block:['气缸体','这里有四个直列气缸。气缸内壁引导活塞运动，周围的水套用冷却液带走热量。',[0,0,-.85],[-.85,1.55,.41]],
 piston:['活塞组','燃气在活塞顶部膨胀，把它推向下止点。上面两道气环密封燃气，下面的油环刮除多余机油。',[0,.32,.55],[-1.275,1.65,.34]],
 rod:['连杆','小头套在活塞销上，大头连接曲柄销。活塞上下运动时，连杆摆动并推动曲轴旋转。',[0,-.22,.72],[.425,.68,.2]],
 crank:['曲轴','把活塞的往复运动变成旋转。1、4 缸同上同下，2、3 缸与它们相差 180°。',[0,-.9,0],[-.85,0,.34]],
 oilPan:['油底壳','储存从发动机各处流回的机油。底部的加强筋增加刚度，也能帮助散热。',[0,-1.88,0],[.7,-1.07,.54]],
 flywheel:['飞轮','通过转动惯量减小每次做功带来的转速波动。外沿齿圈用于起动发动机。',[1.32,-.48,0],[1.98,.42,.42]],
 timing:['正时与附件传动','内侧链条带动两根凸轮轴，曲轴转两圈，凸轮轴各转一圈。外侧皮带驱动发电机等附件。',[-1.15,0,.18],[-2.03,2.94,.29]],
 intake:['进气歧管','节气门控制空气流量，歧管把冷却后的增压空气分配到四个气缸。',[0,.4,-1.55],[-1.35,2.45,-1.05]],
 exhaust:['排气歧管','把四个气缸排出的废气汇集起来，送往涡轮增压器的热端。',[1.05,.24,.36],[2.1,2.02,.39]],
 turbo:['涡轮增压器','废气吹动涡轮，带动同轴的压气机吸入并压缩空气。正面可见的是压气机叶轮。',[1.72,-.1,.86],[2.37,1.13,1.08]],
 intercooler:['中冷器','空气压缩后会变热。中冷器用外部气流带走热量，再把空气送往进气歧管。',[-.84,-.55,-1.25],[-1.49,.49,-1]],
 pipes:['增压管路','把压气机出口、中冷器和节气门连在一起。金属卡箍用于固定软管、保持气密。',[.32,.65,-.68],[2.04,1.87,-.94]]
}
const M={iron:0,steel:1,silver:2,polish:3,black:4,bronze:5,orange:6,brass:7,rubber:8,shadow:9,blue:10,cut:11,heat:12,ivory:13,red:14,teal:15}
function create(){
const parts={},batches=[],dynamic=[],shapes=new Map(),cache=(s,f)=>{if(!shapes.has(s))shapes.set(s,f());return shapes.get(s)}
function batch(part,mode=0,moves=false){
 const g=new Group();g.idKey=part;g.show=mode;g.moves=moves;g.parentPart=parts[part];batches.push(g);if(moves)dynamic.push(g);return g
}
for(const [id,[title,text,offset,at]] of Object.entries(info)){
 parts[id]={id,title,text,offset,at,index:Object.keys(parts).length+1,pos:[0,0,0],visible:true}
}
function add(g,geometry,m,x=0,y=0,z=0,axis='y'){
 const obj=new Mesh(geometry,null);obj.mat=m;obj.position.set(x,y,z)
 if(axis==='x')obj.rotation.z=-Math.PI/2
 if(axis==='z')obj.rotation.x=Math.PI/2
 g.add(obj);return obj
}
function box(g,m,x,y,z,w,h,d,r=0){return add(g,cache(['b',w,h,d,r].join(),()=>r?new Round(w,h,d,1,r):new Box(w,h,d)),m,x,y,z)}
function cyl(g,m,x,y,z,r,h,axis='y',n=28,r2=r,open=false){return add(g,cache(['c',r,r2,h,n,open].join(),()=>new Cylinder(r,r2,h,n,1,open)),m,x,y,z,axis)}
function ring(g,m,x,y,z,r,t,axis='z',n=36,n2=8){
 const o=add(g,cache(['o',r,t,n,n2].join(),()=>new Torus(r,t,n2,n)),m,x,y,z)
 if(axis==='x')o.rotation.y=Math.PI/2
 if(axis==='y')o.rotation.x=-Math.PI/2
 return o
}
function pipe(g,m,r,pts,n=24,seg=10,closed=false){return add(g,new Tube(new Curve(pts.map(p=>new Vec(...p)),closed,'catmullrom',.46),n,r,seg,closed),m)}
function bolt(g,x,y,z,r=.037,axis='z',m=M.silver){
 const v=axis==='x'?[-1,0,0]:axis==='z'?[0,0,1]:[0,1,0]
 cyl(g,M.iron,x,y,z,r*1.42,r*.48,axis,12)
 cyl(g,m,x+v[0]*r*.43,y+v[1]*r*.43,z+v[2]*r*.43,r,r*.83,axis,6)
 cyl(g,M.black,x+v[0]*r*.88,y+v[1]*r*.88,z+v[2]*r*.88,r*.48,.004,axis,6)
}
function profile(g,m,coords,x=0,y=0,z=0,n=48){return add(g,new Lathe(coords.map(a=>new V2(...a)),n),m,x,y,z)}
const {iron,steel,silver,polish,black,bronze,orange,brass,rubber,shadow,blue,cut,heat,ivory,red,teal}=M
const block=batch('block'),front=batch('block',1),slice=batch('block',2),head=batch('head'),headFront=batch('head',1),roof=batch('valveCover'),lid=batch('valveCover',1),plugs=batch('ignition'),pan=batch('oilPan'),chain=batch('timing'),intake=batch('intake'),exhaust=batch('exhaust'),turbo=batch('turbo'),ic=batch('intercooler'),duct=batch('pipes')
const crank=batch('crank',0,true),fly=batch('flywheel',0,true),camI=batch('camIn',0,true),camE=batch('camEx',0,true),fan=batch('turbo',0,true)
const pistons=[],rods=[],valveArr=[],springs=[],links=[]
// Back casting and machined cut faces. Each bore remains open.
box(block,black,0,.82,-.498,3.66,2.8,.235,.046)
box(front,steel,0,1.26,.51,3.65,1.83,.24,.04)
// Cast ribs, water jacket core plugs and rear fasteners.
for(let j=0;j<5;j++){
 let x=(j-2)*.85
 box(block,iron,x,.79,-.623,.126,2.705,.152,.028)
 for(let y of [-.38,.195,.906,1.71,2.044]){
 cyl(block,steel,x,y,-.702,.068,.058,'z',20)
 cyl(block,iron,x,y,-.736,.051,.036,'z',6)
 cyl(block,shadow,x,y,-.756,.025,.005,'z',6)
 }
}
for(const x of xs){
 for(const side of [-1,1]){
 box(block,iron,x+.184*side,.272,-.64,.061,1.228,.063,.011).rotation.z=side*.336
 box(block,iron,x+.21*side,1.426,-.647,.052,1.224,.091,.014).rotation.z=-side*.259
 }
 cyl(block,steel,x,1.493,-.637,.195,.068,'z',36)
 cyl(block,iron,x,1.493,-.678,.164,.031,'z',32)
 ring(block,steel,x,1.493,-.697,.142,.011,'z',36,6)
 cyl(block,iron,x,.136,-.642,.111,.064,'z')
 cyl(block,steel,x,.136,-.679,.079,.02,'z',12)
}
for(let i=0;i<3;i++){
 box(block,iron,0,.49+i*.179,-.637,3.52,.033,.064,.008)
}
for(const x of [-.64,.32,1.26]){
 cyl(block,rubber,x,.635,-.72,.084,.157,'z',20)
 cyl(block,steel,x,.635,-.802,.059,.04,'z',6)
}
pipe(block,steel,.032,[[-1.56,.637,-.704],[-1.19,.637,-.784],[.98,.637,-.784],[1.442,.61,-.765],[1.675,.452,-.661]],21,9)

box(front,iron,0,-.09,.51,3.69,1.02,.26,.04)
for(let i=0;i<5;i++){
 const x=(i-2)*.85,edge=i===0||i===4,w=edge?.172:.085
 box(block,steel,x,1.27,-.176,w,1.84,.466,.012)
 box(slice,cut,x,1.27,.073,w,1.84,.031,.006)
 if(edge){
 box(slice,iron,x,1.27,.096,.082,1.51,.026,.012)
 box(slice,shadow,x,1.27,.11,.058,1.44,.018,.008)
 for(let i=0;i<4;i++)box(slice,steel,x,.645+i*.4,.115,.099,.039,.02,.005)
 }else{
 box(slice,bronze,x,1.27,.094,.012,1.74,.016)
 }
 box(slice,polish,x-.025,1.26,.094,.013,1.78,.016)
 box(block,iron,x,.01,-.401,w+.055,.7,.21,.027)
 box(front,steel,x,.82,.655,.086,2.72,.09,.018)
 for(let j=0;j<4;j++)bolt(front,x,-.37+.78*j,.721,.046)
 for(const y of [2.16,.39])bolt(slice,x,y,.098,.026,'z',bronze)
}
for(const x of xs){
 // Honed inside surface. The cut exposes the back half of each bore.
 const liner=new Cylinder(.379,.379,1.83,56,1,true,Math.PI/2,Math.PI)
 const index=liner.index.array,normal=liner.attributes.normal.array
 for(let k=0;k<index.length;k+=3){const a=index[k];index[k]=index[k+1];index[k+1]=a}
 for(let k=0;k<normal.length;k++)normal[k]*=-1
 add(block,liner,iron,x,1.27,0)
 for(const side of [-1,1]){
 const edge=x+side*.376
 box(slice,silver,edge,1.27,.018,.022,1.826,.055,.003)
 box(slice,iron,edge+side*.015,1.27,.035,.012,1.816,.031,.002)
 }
 for(let i=0;i<4;i++)box(front,iron,x-.305+.2*i,1.294,.695,.018,1.31,.033,.005)
 for(let y of [.57,1.952]){
 for(let side of [-1,1]){
 let z=x+side*.233
 cyl(front,steel,z,y,.692,.066,.062,'z',20)
 bolt(front,z,y,.737,.042,'z',steel)
 }
 }
 for(const y of [.37,2.175])add(slice,new Torus(.377,.011,5,26,Math.PI),silver,x,y,0).rotation.x=-Math.PI/2
 box(front,iron,x,1.25,.629,.64,1.32,.041,.02)
 for(let j=0;j<5;j++)box(front,steel,x,.78+j*.218,.661,.68,.025,.046,.006)
 cyl(front,black,x,.11,.66,.15,.046,'z')
 cyl(front,steel,x,.11,.692,.126,.025,'z')
 bolt(front,x,.11,.72,.05)
}
for(const y of [.36,2.185,-.56]){
 box(block,steel,0,y,-.412,3.79,.074,.49,.015)
 box(front,steel,0,y,.344,3.79,.074,.7,.01)
}
for(const sign of [-1,1]){
 let x=1.79*sign
 box(block,steel,x,.79,0,.105,2.75,1.17,.037)
 for(let j=0;j<8;j++)box(block,iron,x+sign*.061,.22+j*.24,0,.05,.062,1.12,.01)
 for(const z of [-.53,.53]){
 box(block,steel,x,.83,z,.168,2.73,.17,.028)
 for(let j=0;j<6;j++)bolt(block,x,.015+.39*j,z+.1,.035)
 }
}
for(let i=0;i<2;i++){
 let z=i?.525:-.525
 box(pan,black,0,-.65,0,3.73,.095,1.38,.028)
 box(pan,steel,0,-.707,0,3.76,.062,1.4,.015)
 for(let j=0;j<12;j++)bolt(pan,-1.71+j*.31,-.644,z*1.22,.03,'y')
}
box(pan,iron,0,-.84,0,3.63,.23,1.26,.06)
box(pan,black,.3,-1.044,0,2.84,.39,1.21,.097)
for(let j=0;j<17;j++)box(pan,iron,-1.02+j*.166,-1.085,0,.049,.352,1.236,.018)
for(let j=0;j<15;j++)bolt(pan,-1.68+.24*j,-.804,.63,.029)
bolt(pan,1.45,-1.075,.62,.084,'z',brass)
// Crankshaft, counterweights, bearing caps and I-beam rods.
for(let j=0;j<5;j++){
 const x=(j-2)*.85
 cyl(crank,polish,x,0,0,.145,.295,'x')
 for(const s of [-1,1])cyl(crank,bronze,x+.097*s,0,0,.158,.025,'x')
 box(block,steel,x,-.24,-.17,.117,.53,.29,.03)
 // Split main-bearing saddle, cap fasteners and oil-feed bosses.
 ring(block,iron,x,0,0,.176,.033,'x',40,8)
 box(block,iron,x,-.165,0,.126,.137,.584,.02)
 for(const m of [-1,1]){
 cyl(block,steel,x,-.19,m*.251,.057,.214,'y',12)
 cyl(block,polish,x,-.269,m*.251,.061,.022,'y',14)
 cyl(block,iron,x,-.31,m*.251,.048,.068,'y',6)
 }
 box(block,steel,x,-.064,.011,.124,.055,.532,.009)
 if(j<4)pipe(block,brass,.012,[[x+.044,-.031,-.287],[x+.132,.175,-.315],[x+.242,.312,-.28],[x+.307,.344,-.218]],12,7)
}
for(const s of [-1,1])cyl(crank,steel,1.89*s,0,0,.111,.38,'x')
for(let j=0;j<4;j++){
 const x=xs[j],sign=j===0||j===3?1:-1
 cyl(crank,polish,x,sign*.425,0,.125,.29,'x')
 for(const side of [-1,1]){
 const xw=x+side*.213
 const sh=new Shape();sh.moveTo(-.166,.415);sh.bezierCurveTo(-.163,.668,.163,.668,.166,.415);sh.lineTo(.215,.035);sh.lineTo(.354,-.25);sh.bezierCurveTo(.23,-.53,-.23,-.53,-.354,-.25);sh.lineTo(-.215,.035);sh.closePath()
 let geo=new Extrude(sh,{depth:.124,bevelEnabled:true,bevelThickness:.011,bevelSize:.012,bevelSegments:1,curveSegments:16});geo.translate(0,0,-.062);geo.rotateY(Math.PI/2)
 add(crank,geo,steel,xw,0,0).rotation.x=sign===1?0:Math.PI
 cyl(crank,iron,xw,-sign*.236,0,.133,.137,'x')
 cyl(crank,polish,xw,sign*.425,0,.09,.137,'x')
 for(const f of [-1,1]){
 const cx=xw+.071*f
 ring(crank,polish,cx,sign*.425,0,.109,.009,'x',28,6)
 for(let k of [-1,1]){
 cyl(crank,iron,cx,-sign*.241,k*.164,.053,.007,'x',20)
 cyl(crank,shadow,cx+f*.005,-sign*.241,k*.164,.039,.007,'x',16)
 }
 }
 for(let t of [-.116,.116]){
 cyl(crank,iron,xw,-.403*sign,t,.028,.045,'y',14)
 cyl(crank,shadow,xw,-.426*sign,t,.02,.006,'y',14)
 }
 }
 const p=batch('piston',0,true),r=batch('rod',0,true);pistons.push(p);rods.push(r)
 profile(p,silver,[[.313,-.221],[.363,-.206],[.371,-.178],[.371,.068],[.365,.08],[.366,.246],[.36,.267],[.328,.28],[.29,.28],[.257,.261],[.225,.255],[.001,.255]],0,0,0,80)
 // Crown, top land, scraper rail and closely spaced oil-drain ports.
 ring(p,steel,0,.267,0,.334,.008,'y',64,6)
 ring(p,iron,0,.267,0,.271,.008,'y',60,6)
 cyl(p,iron,0,.255,0,.25,.009,'y',64)
 for(const h of [.084,.115,.143,.173,.199,.23])ring(p,steel,0,h,0,.367,.004,'y',56,5)
 for(const y of [.1,.157,.214]){
 cyl(p,black,0,y,0,.372,.028,'y',72)
 cyl(p,polish,0,y+.005,0,.373,.011,'y',72)
 }
 for(const y of [-.19,.07,.258])ring(p,polish,0,y,0,.362,.008,'y',36,5)
 for(let k=-3;k<=3;k++){
 const a=k*.24;cyl(p,iron,Math.sin(a)*.37,.051,Math.cos(a)*.37,.012,.01,'z',8).rotation.y=a
 }
 for(const side of [-1,1]){
 cyl(p,iron,.36*side,0,0,.089,.014,'x',32)
 ring(p,polish,.369*side,0,0,.077,.007,'x',32,6)
 cyl(p,black,.37*side,0,0,.066,.007,'x',32)
 ring(p,steel,.372*side,0,0,.052,.006,'x',30,6)
 for(const angle of [-.56,.56]){
 let a=angle+(side<0?Math.PI:0)
 let patch=new Cylinder(.3718,.3718,.182,16,1,true,a-.21,.42)
 add(p,patch,steel,0,-.071,0)
 }
 for(let j=-4;j<=4;j++){
 let a=j*.142+(side<0?Math.PI:0)
 cyl(p,shadow,.372*Math.sin(a),.096,.372*Math.cos(a),.0068,.006,'z',7).rotation.y=a
 }
 }
 ring(r,bronze,0,0,0,.097,.025,'x',22)
 const rod=new Shape();rod.moveTo(-.073,-.035);rod.lineTo(.073,-.035);rod.lineTo(.081,-.81);rod.lineTo(.128,-1.28);rod.lineTo(-.128,-1.28);rod.lineTo(-.081,-.81);rod.closePath()
 box(r,iron,0,-.672,.036,.098,1.054,.011,.005)
 for(let t of [-1,1]){
 box(r,polish,t*.057,-.67,.048,.009,1.048,.012,.004).rotation.z=t*.016
 cyl(r,iron,t*.132,-1.488,.119,.036,.119,'y',12)
 cyl(r,polish,t*.132,-1.542,.118,.042,.025,'y',6)
 }
 const web=new Extrude(rod,{depth:.065,bevelThickness:.009,bevelSize:.009,bevelSegments:1});web.translate(0,0,-.0325);add(r,web,steel)
 for(const side of [-1,1]){
 box(r,silver,side*.087,-.68,0,.034,1.21,.136,.009).rotation.z=side*.029
 cyl(r,polish,.159*side,-1.465,0,.026,.247,'y',10)
 bolt(r,.159*side,-1.343,0,.034,'y')
 }
 ring(r,silver,0,-1.4,0,.159,.053,'x',28)
 cyl(r,steel,0,-1.4,0,.193,.239,'x',28,.19,true)
 box(r,steel,0,-1.467,0,.364,.057,.32,.016)
}
cyl(fly,iron,1.983,0,0,.785,.143,'x',64)
for(const [r,w,m] of [[.72,.17,steel],[.675,.19,polish],[.56,.2,iron],[.27,.23,silver],[.15,.25,black]])cyl(fly,m,1.983,0,0,r,w,'x',44)
for(let j=0;j<60;j++){
 let a=j*tau/60;box(fly,steel,1.983,.781*Math.cos(a),.781*Math.sin(a),.14,.059,.052).rotation.x=a
 if(j%5===0)cyl(fly,shadow,1.983,.46*Math.cos(a),.46*Math.sin(a),.067,.21,'x',12)
}
// Cylinder head, cam bearings, valve springs and plugs.
box(head,iron,0,2.255,-.303,3.74,.105,.646,.014)
box(head,silver,0,2.219,.005,3.67,.034,.086,.009)
box(head,steel,0,2.53,-.455,3.71,.478,.382,.042)
box(headFront,steel,0,2.502,.26,3.73,.554,.82,.044)
box(headFront,black,0,2.222,.302,3.76,.035,.734,.013)
for(const s of [-1,1]){
 box(head,black,0,2.83,.485*s,3.81,.058,.213,.012)
 box(head,silver,0,2.79,.485*s,3.82,.047,.22,.009)
 for(let j=0;j<5;j++){
 let x=(j-2)*.85
 box(head,steel,x,2.52,s*.225,.118,.57,.624,.02)
 box(head,silver,x,2.976,s*.263,.114,.322,.215,.045)
 bolt(head,x,2.606,.55,.051)
 bolt(head,x,3.14,s*.263,.037,'y')
 }
}
for(const s of [-1,1]){
 let g=s<0?camI:camE
 cyl(g,polish,-.072,0,0,.055,3.91,'x')
 for(let j=0;j<4;j++){
 const x=xs[j], peak=s<0?455:275,alpha=(180-(fire[j]+peak)/2)*rad
 for(const side of [-1,1]){
 const a=x+side*.159
 cyl(g,bronze,a,.043*Math.cos(alpha),.043*Math.sin(alpha),.115,.102,'x',20)
 cyl(g,polish,a+.036,.043*Math.cos(alpha),.043*Math.sin(alpha),.118,.017,'x',20)
 const v=batch('valves',0,true);valveArr.push({v,j,s,a})
 cyl(v,polish,0,.336,0,.021,.68,'y',10);cyl(v,s>0?bronze:steel,0,.021,0,.045,.055,'y',18,s>0?.099:.113)
 cyl(v,silver,0,.662,0,.075,.073,'y',16)
 cyl(head,brass,a,2.555,s*.26,.065,.031,'y',16)
 let helix=[];for(let k=0;k<=52;k++){let t=k/52;helix.push([.056*Math.sin(t*tau*6),.362+t*.27,.056*Math.cos(t*tau*6)])}
 const spring=batch('valves',0,true);springs.push({spring,j,s,a})
 for(const q of helix)q[1]-=.362
 pipe(spring,s>0?polish:steel,.012,helix,78,6)
 cyl(head,steel,a,2.566,s*.26,.072,.028,'y',16)
 ring(v,iron,0,.625,0,.056,.011,'y',22,6)
 }
 }
}
for(const x of xs){
 for(const [m,y,r,h] of [[steel,2.259,.033,.13],[polish,2.35,.063,.12],[ivory,2.565,.051,.34],[rubber,2.957,.073,.47],[iron,3.285,.114,.24]]){
 cyl(plugs,m,x,y,0,r,h,'y',m===polish?6:16)
 }
 box(plugs,black,x,3.41,.026,.257,.147,.344,.037)
 box(plugs,iron,x,3.425,.232,.142,.093,.124,.017)
 bolt(plugs,x,3.49,.01,.04,'y')
}
box(roof,black,0,3.237,-.372,3.74,.338,.476,.089)
box(roof,black,0,3.017,-.52,3.73,.345,.158,.049)
box(roof,rubber,0,2.872,-.531,3.75,.043,.17,.009)
for(let j=0;j<7;j++)bolt(roof,-1.686+.56*j,3.033,-.632,.032,'z',iron)
for(let i=0;i<4;i++){
 const x=xs[i]
 box(roof,iron,x,3.4,-.146,.42,.08,.425,.033)
 for(const m of [-1,1])bolt(roof,x+.169*m,3.423,-.21,.028,'y')
}

box(lid,black,0,3.086,.2,3.75,.556,.885,.094)
for(const z of [-.5,.5]){
 box(roof,iron,0,3.284,z,3.84,.207,.219,.059)
 box(roof,orange,0,3.33,z+(z>0?.111:-.111),3.57,.044,.019,.005)
 for(let k=0;k<4;k++)box(roof,steel,0,3.404,z+(k-1.5)*.049,3.54,.026,.019,.006)
 for(let k=0;k<7;k++)bolt(roof,-1.685+.56*k,3.286,z+.118,.032)
}
for(const x of [-1.796,1.796])box(roof,black,x,3.24,0,.18,.314,1.15,.064)
cyl(roof,black,-1.504,3.429,-.34,.18,.115)
cyl(roof,orange,-1.504,3.49,-.34,.147,.025)
box(roof,black,-1.504,3.509,-.34,.222,.031,.054,.009)
for(let k=0;k<5;k++)box(lid,iron,0,2.942+k*.045,.643,3.39,.018,.024,.005)
// Three sprockets, an 18:36 drive and a moving closed chain.
for(const [g,r,count] of [[camI,.215,36],[camE,.215,36],[crank,.1075,18]]){
 cyl(g,iron,-2.002,0,0,r,.084,'x',36)
 cyl(g,steel,-2.049,0,0,r*.926,.029,'x',36)
 ring(g,polish,-2.066,0,0,r*.85,.01,'x',28,6)
 for(let i=0;i<count;i++){
 const a=i*tau/count,c=Math.cos(a),s=Math.sin(a)
 box(g,bronze,-2.02,c*r,s*r,.083,.041,.018).rotation.x=a
 if(count===36&&i%6===0)cyl(g,shadow,-2.07,c*.129,s*.129,.038,.014,'x',14)
 }
 bolt(g,-2.096,0,0,.061,'x',brass)
}
cyl(crank,black,-2.15,0,0,.387,.133,'x',44)
for(let i=0;i<4;i++)ring(crank,steel,-2.1-.036*i,0,0,.376,.016,'x',40,6)
cyl(crank,steel,-2.224,0,0,.314,.06,'x',40)
cyl(crank,iron,-2.257,0,0,.263,.024,'x')
for(let i=0;i<6;i++)bolt(crank,-2.28,.192*Math.sin(i*tau/6),.192*Math.cos(i*tau/6),.031,'x')
bolt(crank,-2.299,0,0,.091,'x',polish)
const chainPts=[]
for(let j=0;j<32;j++){
 let angle=j*tau/32,y=Math.sin(angle),z=Math.cos(angle)
 let a=[[0,0,.124],[3,.26,.234],[3,-.26,.234]].sort((a,b)=>(b[0]-a[0])*y+(b[1]-a[1])*z+b[2]-a[2])[0]
 chainPts.push(new Vec(-2.017,a[0]+y*a[2],a[1]+z*a[2]))
}
const track=[],ls=[0]
for(let i=0;i<chainPts.length;i++){
 let a=chainPts[i],b=chainPts[(i+1)%chainPts.length],d=a.distanceTo(b)
 ls.push(ls.at(-1)+d);track.push([a,b,d])
 let q=cyl(chain,iron,-2.017,(a.y+b.y)/2,(a.z+b.z)/2,.031,d+.002,'y',8)
 q.rotation.x=Math.atan2(b.z-a.z,b.y-a.y)
}
for(let j=0;j<94;j++){
 const o=batch('timing',0,true);links.push(o)
 box(o,steel,0,0,0,.063,.063,.05);cyl(o,brass,-.034,0,0,.017,.015,'x',7)
}
for(const s of [-1,1]){let o=box(chain,iron,-1.977,1.54,s*.38,.1,1.92,.055,.015);o.rotation.x=s*.12;bolt(chain,-2.038,1.4,s*.375,.047,'x')}
// Intake plenum, stainless runners, collector and intercooled charge pipe.
cyl(intake,black,0,2.19,-1.07,.239,3.51,'x')
for(let j=0;j<9;j++){
 let x=(j-4)*.418
 ring(intake,iron,x,2.19,-1.07,.237,.02,'x',32,6)
}
for(const s of [-1,1]){
 cyl(intake,iron,s*1.73,2.19,-1.07,.252,.058,'x')
 cyl(intake,black,s*1.767,2.19,-1.07,.209,.038,'x')
 cyl(intake,steel,s*1.79,2.19,-1.07,.132,.024,'x')
}
box(intake,iron,0,2.146,-1.298,3.396,.108,.053,.018)
for(const x of xs){
 cyl(intake,black,x,2.429,-1.084,.159,.063)
 for(let m of [-1,1])cyl(intake,steel,x,2.429+.031*m,-1.084,.163,.013)
}

for(const x of xs){
 pipe(intake,iron,.143,[[x,2.15,-1.08],[x,2.47,-1.08],[x,2.59,-.84],[x,2.53,-.54]],15)
 cyl(intake,steel,x,2.54,-.586,.178,.105,'z')
 pipe(exhaust,heat,.097,[[x,2.48,-.53],[x,2.32,-.84],[x+.22,2.08,-.884],[1.73,1.84+(x+.4)*.109,-.848+(x+.5)*.122],[2.19,1.68,-.47],[2.33,1.45,-.22]],30,12)
 cyl(exhaust,bronze,x,2.401,-.733,.123,.096,'z')
}
box(ic,iron,-1.42,.39,-.968,1.22,1,.25,.065)
for(let i=0;i<17;i++)box(ic,silver,-1.42,-.022+i*.052,-.972,1.17,.023,.283)
for(const x of [-2.06,-.78])box(ic,steel,x,.39,-.963,.157,1.06,.337,.042)
pipe(duct,blue,.116,[[2.781,1.51,.561],[2.845,1.64,.528],[2.89,1.79,.5],[2.78,2,-.12],[2.52,1.96,-1.1],[1.84,1.27,-1.19],[-.49,1.04,-1.19],[-.778,.78,-.97]],60,18)
pipe(duct,silver,.116,[[-2.06,.808,-.97],[-2.072,1.115,-.988],[-2.078,1.883,-1.067],[-2.034,2.074,-1.067],[-1.923,2.169,-1.067],[-1.762,2.19,-1.067]],36,18)
for(const y of [1.088,1.801]){
 cyl(duct,rubber,-2.074,y,y>1.3?-1.065:-.994,.143,.137)
 for(let d of [-1,1])cyl(duct,steel,-2.074,y+.055*d,y>1.3?-1.065:-.994,.145,.025)
}
for(let m of [-1,1]){
 cyl(duct,steel,-1.859+m*.044,2.184,-1.067,.14,.022,'x')
 cyl(ic,steel,-1.42+m*.499,.5,-1.135,.045,.052,'z',6)
}
cyl(duct,rubber,-1.859,2.184,-1.067,.138,.148,'x')
for(let x of [-.22,.78,1.38]){
 const y=1.05+(x+.49)*.107
 for(let m of [-1,1])cyl(duct,steel,x+m*.042,y,-1.194,.133,.021,'x',26).rotation.z+=.102
 cyl(duct,rubber,x,y,-1.194,.13,.127,'x').rotation.z+=.102
}
let tx=2.34,ty=1.096
for(const [z,r,m] of [[-.195,.372,heat],[.563,.418,silver]]){
 ring(turbo,m,tx,ty,z,r,.153,'z',46,16)
 cyl(turbo,m,tx,ty,z-.015,r-.03,.231,'z',40)
 ring(turbo,steel,tx,ty,z+.094,r+.075,.019,'z',42)
 ring(turbo,polish,tx,ty,z+.171,r-.118,.029,'z',44)
 for(let i=0;i<8;i++){let a=i*tau/8;bolt(turbo,tx+Math.cos(a)*(r+.02),ty+Math.sin(a)*(r+.02),z+.153,.029)}
}
cyl(turbo,black,tx,ty,.15,.208,.55,'z')
for(const z of [.03,.13,.23,.319])cyl(turbo,bronze,tx,ty,z,.227,.032,'z')
cyl(turbo,shadow,tx,ty,.726,.27,.084,'z',42)
cyl(turbo,steel,tx,ty,.79,.307,.17,'z',48,.286,true)
ring(turbo,polish,tx,ty,.883,.306,.023,'z',48)
ring(turbo,black,tx,ty,.875,.278,.01,'z',48)
for(let j=0;j<12;j++){
 let a=tau*j/12
 // Twisted inducer blades with alternating splitter vanes.
 let vertices=[],faces=[],rows=16
 for(let k=0;k<=rows;k++){
 let t=k/rows,r=(j%2?.115:.045)+(j%2?.143:.213)*t
 for(let q=0;q<4;q++){
 const h=q<2?1:0,side=q===0||q===3?-1:1
 const phi=a-.61*t*t+h*(.147+.109*t)+side*.005/r
 vertices.push(r*Math.cos(phi),r*Math.sin(phi),-.038+h*(.049+.094*(1-t)**2))
 if(k<rows){const i=k*4+q,n=k*4+(q+1)%4;faces.push(i,n,i+4,n,n+4,i+4)}
 }
 }
 const blade=new Geometry();blade.setAttribute('position',new Attr(new Float32Array(vertices),3))
 blade.setIndex(faces);blade.computeVertexNormals();add(fan,blade,j%2?silver:polish)
}
cyl(fan,silver,0,0,.035,.046,.146,'z',24,.095)
bolt(fan,0,0,.114,.034,'z',bronze)
pipe(turbo,heat,.135,[[tx,ty,-.194],[2.76,1.03,-.316],[2.88,.54,-.29],[2.73,-.21,-.25],[2.68,-.45,-.484],[2.68,-.526,-.577]],38,20)
for(let k=0;k<2;k++)cyl(turbo,k?iron:steel,2.68,-.47-k*.032,-.512-k*.037,.183-k*.016,.044,'z',36).rotation.x=-.68

for(let k=0;k<2;k++)pipe(turbo,k?bronze:steel,.027,[[1.77,.72+k*.124,.414],[2.02,.432+k*.13,.388],[2.334,.42+k*.12,.19],[2.41,.851,.172]],15)
pipe(turbo,silver,.046,[[1.71,2.312,.384],[2.19,2.28,.469],[2.484,2.13,.287],[2.434,1.31,.139]],24,14)
pipe(turbo,rubber,.038,[[2.225,2,.389],[2.226,2.152,.393],[2.216,2.28,.458]],12)
pipe(turbo,steel,.03,[[2.225,1.79,.389],[2.216,1.639,.392],[2.136,1.40,.397]],12)
for(let y of [2.213,1.718])cyl(turbo,steel,2.221,y,.41,.053,.066,'y',6)

cyl(turbo,black,2.225,1.903,.389,.125,.284)
for(const y of [1.788,2.011])cyl(turbo,steel,2.225,y,.389,.134,.028)
box(turbo,iron,1.98,.527,.12,.43,.109,.354,.039)
// Belt-driven alternator, tensioner and oil pipes at the timing end.
const alternator=batch('timing',0,true), pulley=batch('timing',0,true)
for(const [y,z,r,g] of [[1.035,.61,.217,alternator],[1.88,.12,.146,pulley]]){
 cyl(chain,iron,-2.045,y,z,r*1.31,.269,'x',32)
 cyl(g,black,-2.219,0,0,r,.134,'x',40)
 cyl(g,steel,-2.298,0,0,r*.87,.043,'x',40)
 cyl(g,iron,-2.326,0,0,r*.73,.029,'x',36)
 for(let j=0;j<8;j++){
 let a=j*tau/8
 cyl(g,shadow,-2.344,Math.cos(a)*r*.55,Math.sin(a)*r*.55,r*.111,.011,'x',10)
 }
 bolt(g,-2.351,0,0,.052,'x',polish)
}
cyl(chain,bronze,-1.984,1.035,.61,.315,.289,'x')
for(let j=0;j<19;j++){
 let a=j*tau/19
 box(chain,silver,-2.001,1.035+.317*Math.cos(a),.61+.317*Math.sin(a),.362,.049,.036,.009).rotation.x=a
}
for(const x of [-2.175,-1.844])cyl(chain,steel,x,1.035,.61,.342,.046,'x',36)
for(let j=0;j<2;j++){
 let x=-2.198-j*.042
 pipe(chain,rubber,.029,[[x,-.308,.213],[x,.125,.479],[x,.91,.813],[x,1.15,.8],[x,1.953,.254],[x,2.027,.128],[x,1.976,.012],[x,.26,-.328],[x,-.1,-.37],[x,-.35,-.157]],48,7,true)
}
// The oil gallery and wiring harness follow the cylinder head.
for(let side of [-1,1]){
 cyl(head,side===1?bronze:iron,0,2.82,.667*side,.047,3.61,'x',20)
 for(let j=0;j<5;j++){
 let x=-1.7+j*.85
 cyl(head,steel,x,2.82,.667*side,.061,.113,'x',12)
 bolt(head,x,2.841,.723*side,.029)
 }
}
for(let j=0;j<4;j++){
 const x=xs[j]
 pipe(plugs,rubber,.027,[[x,3.431,.198],[x+.088,3.458,.286],[x+.132,3.466,.316],[x+.326,3.442,.317]],10,7)
 cyl(plugs,black,x+.287,3.446,.319,.044,.151,'x',10)
 for(const q of [-1,1]){
 let a=x+q*.238
 cyl(head,iron,a,2.318,.327,.057,.102,'z',18)
 cyl(head,steel,a,2.319,.38,.044,.026,'z',10)
 cyl(head,shadow,a,2.319,.399,.023,.029,'z',8)
 }
}
cyl(plugs,rubber,0,3.441,.316,.03,3.44,'x')
pipe(block,polish,.025,[[1.792,.24,.576],[1.894,.439,.687],[1.913,1.36,.72],[1.935,1.653,.757],[2.005,1.779,.82]],20)
cyl(block,orange,2.005,1.796,.82,.045,.123,'y',14)
ring(block,orange,2.005,1.923,.82,.086,.027,'z',26,8)
for(const s of [-1,1]){
 pipe(block,bronze,.021,[[s*1.686,.35,.286],[s*1.689,.229,.283],[s*1.642,.186,.232],[s*1.612,.161,.147]],12,7)
 for(let j=0;j<4;j++)bolt(block,s*1.77,.194+.506*j,.641,.031,'z',silver)
}
for(const x of xs){
 
 for(const side of [-1,1])box(front,steel,x+side*.256,1.247,.682,.061,1.184,.054,.013).rotation.z=side*.151
 cyl(front,black,x,1.711,.683,.116,.065,'z',22)
 cyl(front,iron,x,1.711,.725,.096,.03,'z',22)
 ring(front,polish,x,1.711,.741,.077,.006,'z',20,5)
}
for(let i=0;i<2;i++){
 let r=.035+i*.009
 pipe(headFront,i?rubber:iron,r,[[-1.79,2.472+i*.094,.743],[-1.366,2.472+i*.094,.75],[.07,2.501+i*.094,.757],[1.41,2.473+i*.094,.729],[1.792,2.38+i*.094,.856],[1.834,2.17+i*.091,.844]],27,9)
 for(const x of xs)cyl(headFront,silver,x,2.482+i*.094,.755,r+.011,.073,'x',10)
}

// Formed turbo outlet, braided hoses, mounting clamps and wire retainers.
pipe(turbo,silver,.125,[[2.495,1.485,.566],[2.624,1.503,.566],[2.745,1.488,.566],[2.819,1.567,.548]],18,18)
for(let i=0;i<3;i++){
 const y=1.545+i*.061
 let tip=cyl(duct,i===1?rubber:steel,2.804+i*.022,y,.541-i*.012,.139,.066,'y',36)
 tip.rotation.z=-.365
}
for(let x of [-1.32,-.45,.45,1.32]){
 cyl(head,iron,x,2.82,.667,.059,.092,'x',18)
 for(let dx of [-.054,.054])cyl(head,polish,x+dx,2.82,.667,.058,.015,'x',22)
}
for(let i=0;i<12;i++){
 const a=tau*i/12
 box(roof,rubber,-1.504+.174*Math.cos(a),3.448,-.34+.174*Math.sin(a),.026,.087,.037,.005).rotation.y=-a
}
for(let i=0;i<10;i++){
 let x=-1.648+i*.362
 cyl(plugs,iron,x,3.441,.316,.041,.068,'x',12)
}
for(let i=0;i<3;i++){
 let y=-.945-i*.085
 box(pan,iron,.32,y,.604,2.711,.022,.033,.006)
}
function apply(state){
 const {angle,explosion:e,spool}=state
 for(const p of Object.values(parts)){
 const s=e*e*(3-2*e)
 p.pos=p.offset.map(x=>s*x)
 p.visible=!state.hidden.has(p.id)&&(!state.solo||state.selected===p.id)
 }
 const angleRad=angle*rad
 crank.rotation.x=fly.rotation.x=angleRad
 alternator.position.set(0,1.035,.61);alternator.rotation.x=angleRad*1.75
 pulley.position.set(0,1.88,.12);pulley.rotation.x=angleRad*2.6
 camI.position.set(0,3,-.26);camE.position.set(0,3,.26)
 camI.rotation.x=camE.rotation.x=angleRad*.5
 fan.position.set(tx,ty,.808);fan.rotation.z=spool
 for(let j=0;j<4;j++){
 let a=(angle-fire[j])*rad,sy=.425*Math.cos(a),sz=.425*Math.sin(a),pin=sy+Math.sqrt(1.4**2-sz**2)
 pistons[j].position.set(xs[j],pin,0);rods[j].position.set(xs[j],pin,0);rods[j].rotation.x=-Math.asin(sz/1.4)
 }
 for(const {v,j,s,a} of valveArr){
 const t=(angle-fire[j]-(s<0?350:170)+1440)%720
 const lift=t<210?.08*Math.sin(Math.PI*t/210)**1.5:0
 v.position.set(a,2.22-lift,s*.26)
 }
 for(const {spring,j,s,a} of springs){
 const t=(angle-fire[j]-(s<0?350:170)+1440)%720
 const lift=t<210?.08*Math.sin(Math.PI*t/210)**1.5:0
 spring.position.set(a,2.582,s*.26);spring.scale.y=(.27-lift)/.27
 }
 let n=0,L=ls.at(-1)
 for(let j=0;j<links.length;j++){
 const d=((j+1-(angle/360*9%1))%links.length)/links.length*L
 if(d<ls[n])n=0
 while(n<track.length-1&&d>=ls[n+1])n++
 let [a,b,l]=track[n];links[j].position.lerpVectors(a,b,(d-ls[n])/l);links[j].rotation.x=Math.atan2(b.z-a.z,b.y-a.y)
 }
}
return {parts,batches,apply}
}
globalThis.Motor={create,info,M,xs,fire}
})()
