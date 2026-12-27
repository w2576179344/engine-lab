(function(){
const {cos,sin,abs,sqrt,min,max,round,floor,exp,pow,PI}=Math
const D=PI/180
// Matcap atlas, generated locally with strip lights and different metal finishes.
const metals=[
 [72,79,88,.68,.52],[139,146,151,.75,.43],[188,191,192,.87,.33],[216,222,229,.97,.17],
 [37,45,54,.48,.45],[198,125,64,.88,.32],[253,95,20,.52,.38],[234,169,69,.76,.29],
 [33,38,44,.18,.58],[10,15,22,.08,.65],[45,106,141,.7,.31],[207,132,72,.74,.43],
 [156,94,59,.81,.53],[225,222,204,.19,.31],[208,51,17,.46,.32],[49,176,160,.5,.35],
 [248,105,24,.37,.38],[159,131,220,.4,.4],[72,158,248,.42,.36],[56,208,176,.41,.34],
 [242,133,53,.61,.29],[76,178,247,.43,.49],[134,115,187,.36,.56],[61,180,159,.35,.32]
]
const pack=(r,g,b)=>255<<24|min(255,max(0,b))<<16|min(255,max(0,g))<<8|min(255,max(0,r))|0
function atlas(){
 const a=new Uint32Array(256*256*metals.length)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 let X=x/127.5-1,Y=y/127.5-1,Z=sqrt(max(0,1-X*X-Y*Y)),u=2*X*Z,v=2*Y*Z,w=2*Z*Z-1
 let key=max(0,-.48*X+.78*Y+.39*Z),fill=max(0,X*.76+Y*.26+Z*.55),edge=pow(1-Z,3)
 let env=.132+.5*max(0,v)+.15*max(0,-v)+.29*(.5+.5*cos(v*8.7-.4))+.12*max(0,u)
 let softbox=exp(-((v+.24-u*.16)**2)*145)*.37+exp(-((v-.83-u*.17)**2)*85)*.81
 let panel=.18+.42*max(0,-v)+.52*max(0,-u)
 for(let i=0;i<metals.length;i++){
 const [r,g,b,k,s]=metals[i],tight=1/(s*s+.007)
 let strip=exp(-((v-.5+.18*u)**2)*tight*3.8)*.88+exp(-((v+.56+.11*u)**2)*tight*10)*.42
 let side=exp(-((u+.77)**2)*tight*12)*max(0,w+.4)*1.65+exp(-((u-.8)**2)*tight*5)*.79
 let light=(.18+.79*key+.18*fill+.085*Y)*(1-k)+(.66*env+.51*key+.1*fill+.044)*k
 let shine=(strip*.85+side*.88+softbox*(1-s)*.87+.64*edge)*(.48+.73*k)*(1.14-s)
 let spec=shine*(8+81*k+max(0,r-80)*.38),rim=edge*25
 if(i>=16&&i<=19){light=.76+.34*Z;spec*=.44}
 a[i*65536+y*256+x]=pack(r*light+spec*(i===5||i===7?1.13:.96+panel*.1)+rim*.7,g*light+spec*.995+rim*.89,b*light+spec*(i===5||i===7?.72:1.08-panel*.08)+rim)
 }
 }
 return a
}
function batchData(batch){
 let vtx=0,idx=0
 for(const obj of batch.children){let g=obj.geometry;vtx+=g.attributes.position.count;idx+=g.index?.count||g.attributes.position.count}
 let data=new Float32Array(vtx*7),indices=new Uint32Array(idx),n=0,k=0
 for(const obj of batch.children){
 obj.updateMatrix();let e=obj.matrix.elements,g=obj.geometry,attr=g.attributes,pos=attr.position.array,nor=attr.normal.array
 for(let j=0;j<(g.index?.count||attr.position.count);j++)indices[k++]=n+(g.index?g.index.array[j]:j)
 for(let j=0;j<pos.length;j+=3){
 let x=pos[j],y=pos[j+1],z=pos[j+2],a=nor[j],b=nor[j+1],c=nor[j+2],o=n++*7
 for(let p=0;p<3;p++){data[o+p]=x*e[p]+y*e[p+4]+z*e[p+8]+e[p+12];data[o+p+3]=a*e[p]+b*e[p+4]+c*e[p+8]}
 data[o+6]=obj.mat
 }
 }
 batch.children.length=0
 return {data,indices,batch,vtx,xf:new Float32Array(12)}
}
function camera(w,h,state){
 const {yaw:y,pitch:p,zoom,explosion:e}=state,s=sin(y),c=cos(y),v=sin(p),u=cos(p)
 const ww=5.52+3.09*e,hh=4.86+4.19*e,dd=2.48+1.95*e
 const width=abs(c)*ww+abs(s)*dd,height=u*hh+abs(v)*(abs(c)*dd+abs(s)*ww)
 const f=state.frame||{width:1,height:1,x:0,y:0}
 const scale=min(w*f.width*.978/width,h*f.height*.965/height)*zoom
 const cx=w*(.5+f.x+state.panX),cy=h*(.5+f.y+state.panY)
 const center=[.25+.24*e,1.12+.15*e,-.05-.18*e]
 let rows=[[c,0,-s],[-s*v,u,-c*v],[s*u,v,c*u]]
 function project(x,y,z){
 x-=center[0];y-=center[1];z-=center[2]
 return [cx+(x*c-z*s)*scale,cy-(-x*s*v+y*u-z*c*v)*scale,x*s*u+y*v+z*c*u]
 }
 return {cx,cy,scale,project,rows,center,w,h}
}
function setup(a,cam,state){
 const b=a.batch,p=b.parentPart
 const closed=state.mode!=='cut'||state.solo
 if(!p.visible||!b.visible||(b.show===1&&!closed)||(b.show===2&&closed))return false
 b.updateMatrix()
 let E=b.matrix.elements,m=a.xf
 for(let r=0;r<3;r++){
 let [x,y,z]=cam.rows[r],o=r*4
 m[o]=E[0]*x+E[1]*y+E[2]*z
 m[o+1]=E[4]*x+E[5]*y+E[6]*z
 m[o+2]=E[8]*x+E[9]*y+E[10]*z
 m[o+3]=(E[12]+p.pos[0]-cam.center[0])*x+(E[13]+p.pos[1]-cam.center[1])*y+(E[14]+p.pos[2]-cam.center[2])*z
 }
 return true
}
function soft(canvas,batches,colors){
 let ctx=canvas.getContext('2d',{alpha:true}),w=0,h=0,image,pixels,depth,ids,base,baseDepth,baseIds,verts=new Float32Array(0),last=''
 function draw(a,cam,state){
 if(!setup(a,cam,state))return
 const {data,indices,vtx,xf:m,batch}=a,{scale:S,cx,cy}=cam
 if(verts.length<vtx*5)verts=new Float32Array(vtx*5)
 const v=verts,p=batch.parentPart,id=p.index,sel=p.id===state.selected,stage=state.phases
 for(let j=0,k=0;j<data.length;j+=7,k+=5){
 let x=data[j],y=data[j+1],z=data[j+2],nx=data[j+3],ny=data[j+4],nz=data[j+5]
 v[k]=cx+S*(m[0]*x+m[1]*y+m[2]*z+m[3]);v[k+1]=cy-S*(m[4]*x+m[5]*y+m[6]*z+m[7]);v[k+2]=(m[8]*x+m[9]*y+m[10]*z+m[11])*S
 v[k+3]=127.5*(1+m[0]*nx+m[1]*ny+m[2]*nz)
 v[k+4]=127.5*(1+m[4]*nx+m[5]*ny+m[6]*nz)
 }
 for(let t=0;t<indices.length;t+=3){
 let i=indices[t]*5,j=indices[t+1]*5,k=indices[t+2]*5
 let x=v[i],y=v[i+1],bx=v[j],by=v[j+1],cx1=v[k],cy1=v[k+1]
 let ux=bx-x,uy=by-y,vx=cx1-x,vy=cy1-y,det=ux*vy-uy*vx
 if(det>=-.001)continue
 const left=max(0,Math.ceil(min(x,bx,cx1))),right=min(w-1,floor(max(x,bx,cx1))),top=max(0,Math.ceil(min(y,by,cy1))),bottom=min(h-1,floor(max(y,by,cy1)))
 if(right<left||bottom<top)continue
 const inv=1/det,ax=vy*inv,ay=-vx*inv,dx=-uy*inv,dy=ux*inv
 const z=v[i+2],uz=v[j+2]-z,vz=v[k+2]-z, X=v[i+3],Y=v[i+4],uX=v[j+3]-X,vX=v[k+3]-X,uY=v[j+4]-Y,vY=v[k+4]-Y
 let material=data[indices[t]*7+6]
 if(material>=16)material=16+(state.overrun&&stage[material-16]<180?1:floor(stage[material-16]/180))
 const offset=(sel&&!state.solo?20:material)<<16
 for(let py=top;py<=bottom;py++){
 let aa=(left-x)*ax+(py-y)*ay,bb=(left-x)*dx+(py-y)*dy
 let ix=py*w+left
 for(let px=left;px<=right;px++,ix++,aa+=ax,bb+=dx){
 if(aa<-.00001||bb<-.00001||aa+bb>1.00001)continue
 let dep=z+aa*uz+bb*vz
 if(dep<depth[ix])continue
 depth[ix]=dep;ids[ix]=id
 const a1=min(255,max(0,(X+aa*uX+bb*vX+.5)|0)),b1=min(255,max(0,(Y+aa*uY+bb*vY+.5)|0))
 pixels[ix]=colors[offset+(b1<<8)+a1]
 }
 }
 }
 }
 function render(cam,state,key){
 if(cam.w!==w||cam.h!==h){
 w=canvas.width=cam.w;h=canvas.height=cam.h;image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer)
 depth=new Float32Array(w*h);ids=new Uint8Array(w*h);base=new Uint32Array(w*h);baseDepth=new Float32Array(w*h);baseIds=new Uint8Array(w*h);last=''
 }
 if(key!==last){
 last=key;pixels.fill(0);depth.fill(-1e5);ids.fill(0)
 for(const a of batches)if(!a.batch.moves)draw(a,cam,state)
 base.set(pixels);baseDepth.set(depth);baseIds.set(ids)
 }else{pixels.set(base);depth.set(baseDepth);ids.set(baseIds)}
 for(const a of batches)if(a.batch.moves)draw(a,cam,state)
 // Screen-space contact shading from nearby surfaces and a narrow machined edge.
 let ultra=state.quality==='ultra',d=max(2,round(cam.scale*.026)),dy=d*w
 let spread=max(3,round(cam.scale*.078)),stride=spread*w
 const pistonID=batches.find(a=>a.batch.idKey==='piston').batch.parentPart.index

 for(let i=dy;i<w*h-dy;i++){
 let z=depth[i];if(z<-1e4)continue
 let ao=0,dd=depth[i-d]-z;if(dd>d&&dd<cam.scale)ao+=21
 dd=depth[i+d]-z;if(dd>d&&dd<cam.scale)ao+=21
 dd=depth[i-dy]-z;if(dd>d&&dd<cam.scale)ao+=33
 dd=depth[i+dy]-z;if(dd>d&&dd<cam.scale)ao+=16
 let occ=0
 let diff=depth[i-stride+spread]-z
 if(diff>spread&&diff<cam.scale*1.5)occ+=29
 diff=depth[i-stride-spread]-z;if(diff>spread*.7&&diff<cam.scale*1.5)occ+=46
 diff=depth[i+stride]-z;if(diff>spread&&diff<cam.scale*1.1)occ+=13
 if(ultra){
 for(let j=1;j<=4;j++){
 const v=j*spread,delta=depth[i-(v*w)+(v>>1)]-z
 if(delta>v&&delta<cam.scale*1.8)occ+=11
 }
 }
 const grain=((Math.imul(i^i>>>8,0x45d9f3b)>>>25)-64)*(ultra?.12:.055)
 let c=pixels[i],q=max(.33,1-(ao+occ)/256)
 let line=ids[i]===pistonID&&ultra?Math.sin((i/w|0)*1.64)*3:0
 const v1=grain+line
 pixels[i]=pack((c&255)*q+v1,((c>>>8)&255)*q+v1,((c>>>16)&255)*q+v1)
 }
 ctx.putImageData(image,0,0)
 }
 return {render,pick:(x,y)=>ids[round(y)*w+round(x)],name:'软件 3D'}
}

// Two passes: render a depth map from the key light, then shade in camera space.
function gpu(canvas,batches,colors){
 const g=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false})
 if(!g)return null
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 norm;
 layout(location=2) in float mat;
 uniform vec4 row[3],view,lightRow[3];
 uniform float span;
 out vec3 nrm,local,lightPos,eye;
 flat out float idx;
 vec3 transformPoint(vec4 m[3],vec4 p){return vec3(dot(m[0],p),dot(m[1],p),dot(m[2],p));}
 void main(){
  vec4 p=vec4(pos,1.);
  eye=transformPoint(row,p);
  gl_Position=vec4(view.xy+view.zw*eye.xy,-eye.z*.05,1.);
  nrm=vec3(dot(row[0].xyz,norm),dot(row[1].xyz,norm),dot(row[2].xyz,norm));
  local=pos;
  vec3 fromLight=transformPoint(lightRow,p);
  lightPos=vec3(fromLight.xy*(.5/span)+.5,.5-.025*fromLight.z);
  idx=mat;
 }`
 const fragment=`#version 300 es
 precision highp float;
 precision highp sampler2DArray;
 precision highp sampler2DShadow;
 uniform sampler2DArray shades;
 uniform sampler2DShadow shadows;
 uniform float pick,chosen,quality,texel,part,flame;
 uniform vec3 lightDir;
 uniform vec4 heat;
 uniform float assembled;
 in vec3 nrm,local,lightPos,eye;
 flat in float idx;
 out vec4 color;
 float hash(vec3 p){
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
 }
 float pattern(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 d=vec3(1.,0.,0.);
  return mix(mix(mix(hash(i),hash(i+d),f.x),mix(hash(i+d.yxz),hash(i+vec3(1.,1.,0.)),f.x),f.y),
   mix(mix(hash(i+d.yzx),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+1.),f.x),f.y),f.z);
 }
 float visibility(float lambert){
  if(quality<.5)return 1.;
  vec3 p=lightPos;
  p.z-=.00032+.00062*(1.-lambert);
  float total=texture(shadows,p);
  if(quality>=2.){
   for(int i=0;i<8;i++){
    float fi=float(i)+.5;
    vec2 delta=vec2(cos(fi*2.4),sin(fi*2.4))*texel*sqrt(fi)*.94;
    total+=texture(shadows,p+vec3(delta,0.));
   }
   return total/9.;
  }
  vec2 r=texel*vec2(.91,.42);
  return (total+texture(shadows,p+vec3(r,0.))+texture(shadows,p-vec3(r,0.))+
    texture(shadows,p+vec3(-r.y,r.x,0.))+texture(shadows,p+vec3(r.y,-r.x,0.)))*.2;
 }
 void main(){
  if(pick>0.){color=vec4(pick/255.,0.,0.,1.);return;}
  vec3 n=normalize(nrm);
  bool castMetal=idx==0.||idx==1.||idx==12.;
  bool turned=idx==3.||idx==2.||idx==11.;
  float grain=hash(floor(local*495.))-.5;
  float machine=local.y*1680.+local.x*7.;
  float detail=1.-smoothstep(1.1,5.5,fwidth(machine));
  float brushed=(sin(machine)+.47*sin(machine*1.63))*detail;
  float mottling=0.;
  if(quality>=1.){
   if(castMetal){
    mottling=pattern(local*40.)-.5;
    n=normalize(n+vec3(grain,mottling,-grain)*.061);
   }
   if(turned)n=normalize(n+vec3(grain*.013,brushed*.013,grain*.008));
   if(quality>=2.){
    mottling+=(pattern(local*13.)-.5)*.59;
    float swirl=length(local.xz)*1190.;
    if(part==8.&&n.y>.35)brushed+=sin(swirl)*(1.-smoothstep(.8,4.,fwidth(swirl)));
   }
  }
  float nl=clamp(dot(n,lightDir),0.,1.),vis=visibility(nl);
  float shadow=mix(.54,1.,vis);
  vec3 col=texture(shades,vec3(n.xy*.496+.5,idx)).rgb;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float fresnel=pow(1.-clamp(n.z,0.,1.),3.);
  float line=exp(-pow(abs(r.y-.59+.16*r.x)*12.,2.));
  float edge=exp(-pow(abs(r.x+.86+.11*r.y)*15.,2.));
  float metal=idx==8.||idx==9.?0.:idx==4.?.29:castMetal?.54:.94;
  float micro=1.+(grain*.105+mottling*.19)*(castMetal?1.:.43)+(turned?.034*brushed:0.);
  col*=micro*vec3(.955+.079*nl,.982+.052*nl,1.02+.006*nl);
  col=col*shadow*(.86+.18*nl)+metal*vec3(.18,.195,.218)*(line+edge+fresnel*.4)*(.48+.52*vis);
  col+=metal*vec3(1.,.87,.69)*pow(max(dot(n,normalize(lightDir+vec3(0.,0.,1.))),0.),castMetal?16.:60.)*.41*vis;
  if(part==8.){
   col*=.85+.15*smoothstep(-.22,.28,local.y);
   col+=vec3(1.,.41,.058)*flame*smoothstep(-.07,.29,local.y)*(.32+.32*max(n.y,0.));
  }
  if((part==7.||part==6.||part==5.)&&assembled>0.){
   vec4 dx=local.x-vec4(-1.275,-.425,.425,1.275);
   float power=dot(heat,exp(-dx*dx*7.8));
   col+=vec3(1.,.36,.054)*power*exp(-abs(local.y-2.1)*4.)*.59;
  }
  col=mix(col,col*vec3(1.18,.84,.45)+vec3(.32,.104,.016),chosen);
  color=vec4(clamp(col,0.,1.),1.);
 }`
 const depthVS=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 uniform vec4 lightRow[3]; uniform float span;
 void main(){
  vec4 p=vec4(pos,1.);
  gl_Position=vec4(dot(lightRow[0],p)/span,dot(lightRow[1],p)/span,-dot(lightRow[2],p)*.05,1.);
 }`
 const depthFS=`#version 300 es
 precision highp float;
 void main(){}`
 function link(v,f){
 const program=g.createProgram()
 for(const [type,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
 const shader=g.createShader(type);g.shaderSource(shader,src);g.compileShader(shader)
 if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
 g.attachShader(program,shader);g.deleteShader(shader)
 }
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 return program
 }
 const main=link(vertex,fragment),caster=link(depthVS,depthFS)
 const u={}
 for(const k of ['row[0]','view','span','pick','chosen','part','lightRow[0]','quality','texel','lightDir','heat','flame','assembled','shadows','shades'])u[k]=g.getUniformLocation(main,k)
 const depthRow=g.getUniformLocation(caster,'lightRow[0]'),depthSpan=g.getUniformLocation(caster,'span')
 g.useProgram(main)
 const tex=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D_ARRAY,tex)
 g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.RGBA8,256,256,metals.length,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(colors.buffer))
 for(const id of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D_ARRAY,id,g.LINEAR)
 for(const id of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D_ARRAY,id,g.CLAMP_TO_EDGE)
 g.uniform1i(u.shades,0);g.uniform1i(u.shadows,1)
 const buffer=g.createFramebuffer(),depth=g.createTexture()
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,depth)
 for(const id of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,id,g.LINEAR)
 for(const id of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,id,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)
 let dimension=0
 function allocate(n){
  g.bindFramebuffer(g.FRAMEBUFFER,buffer)
  g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,n,n,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depth,0)
  g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Shadow map unavailable')
  g.bindFramebuffer(g.FRAMEBUFFER,null);dimension=n
 }
 allocate(1024)
 let piston=0
 for(const a of batches){
 a.light=new Float32Array(12);if(a.batch.idKey==='piston')a.fire=piston++
 a.vao=g.createVertexArray();g.bindVertexArray(a.vao);let v=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,a.data,g.STATIC_DRAW)
 for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===2?1:3,g.FLOAT,false,28,i*12)}
 let t=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,t);g.bufferData(g.ELEMENT_ARRAY_BUFFER,a.indices,g.STATIC_DRAW)
 }
 g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE)
 let latest,lastState
 function draw(a){g.bindVertexArray(a.vao);g.drawElements(g.TRIANGLES,a.indices.length,g.UNSIGNED_INT,0)}
 const sun=camera(1,1,{yaw:-.63,pitch:.79,zoom:1,explosion:0,panX:0,panY:0})
 const maxShadow=Math.min(3072,g.getParameter(g.MAX_TEXTURE_SIZE))
 function render(cam,state,key,ids=false){
 latest=cam;lastState=state
 if(canvas.width!==cam.w||canvas.height!==cam.h){canvas.width=cam.w;canvas.height=cam.h}
 const q=state.quality==='ultra'?2:state.quality==='low'?0:1
 const n=min(maxShadow,q===2?3072:state.quality==='high'?2048:state.quality==='medium'?1024:1536)
 const span=3.84+state.explosion*3
 if(!ids&&q){
  if(n!==dimension)allocate(n)
  g.bindFramebuffer(g.FRAMEBUFFER,buffer);g.viewport(0,0,n,n);g.useProgram(caster)
  g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.4,2)
  g.uniform1f(depthSpan,span)
  for(const a of batches){
   if(!setup(a,sun,state))continue
   a.light.set(a.xf);g.uniform4fv(depthRow,a.light);draw(a)
  }
  g.disable(g.POLYGON_OFFSET_FILL);g.bindFramebuffer(g.FRAMEBUFFER,null)
 }
 g.useProgram(main)
 g.viewport(0,0,cam.w,cam.h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 g.uniform4f(u.view,cam.cx*2/cam.w-1,1-cam.cy*2/cam.h,cam.scale*2/cam.w,cam.scale*2/cam.h)
 g.uniform1f(u.span,span);g.uniform1f(u.quality,q);g.uniform1f(u.texel,1/dimension)
 const [x,y,z]=sun.rows[2]
 g.uniform3fv(u.lightDir,cam.rows.map(row=>row[0]*x+row[1]*y+row[2]*z))
 const lit=state.mode==='cut'&&!state.solo&&!state.overrun&&state.explosion<.025&&!state.hidden.has('head')&&!state.hidden.has('block')&&!state.hidden.has('piston')
 const pulse=state.phases.map(t=>!lit?0:t>700||t<160?Math.exp(-(((t>700?t-720:t)-36)**2)/2400)*(.24+.76*state.load):0)
 g.uniform4fv(u.heat,pulse);g.uniform1f(u.assembled,lit?1:0)
 for(const a of batches){
 if(!setup(a,cam,state))continue
 g.uniform4fv(u['row[0]'],a.xf);g.uniform4fv(u['lightRow[0]'],a.light)
 g.uniform1f(u.chosen,a.batch.idKey===state.selected&&!state.solo?1:0)
 g.uniform1f(u.pick,ids?a.batch.parentPart.index:0);g.uniform1f(u.part,a.batch.parentPart.index)
 g.uniform1f(u.flame,pulse[a.fire]||0)
 draw(a)
 }
 }
 return {render,name:'WebGL 2',pick(x,y){
 let rgb=new Uint8Array(4);render(latest,lastState,null,true);g.readPixels(floor(x),canvas.height-1-floor(y),1,1,g.RGBA,g.UNSIGNED_BYTE,rgb);render(latest,lastState);return rgb[0]
 }}
}
function create(canvas,model){
 const batches=model.batches.map(batchData),colors=atlas()
 let r
 try{r=gpu(canvas,batches,colors)}catch(error){console.warn(error);let el=canvas.cloneNode();canvas.replaceWith(el);canvas=el}
 if(!r)r=soft(canvas,batches,colors)
 return {...r,canvas,camera}
}
globalThis.Viewport={create,camera}
})()
