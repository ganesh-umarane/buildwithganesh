// A trefoil swept with a circular tube. All lighting is procedural.
(()=>{
const c=$('canvas'),gl=c.getContext('webgl',{alpha:true,antialias:true});
if(!gl)return;
const p=gl.createProgram();
function shader(type,src){
 const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
 gl.attachShader(p,sh)
}
shader(gl.VERTEX_SHADER,`
attribute vec3 a,n;
uniform vec3 spin;
varying vec3 N,P;
mat2 rot(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
vec3 turn(vec3 v){v.yz=rot(spin.x)*v.yz; v.xz=rot(spin.y)*v.xz; v.xy=rot(spin.z)*v.xy;return v;}
void main(){
 P=turn(a);N=turn(n);gl_Position=vec4(P.xy*.249,-P.z*.14,1.-P.z*.038);
}`);
shader(gl.FRAGMENT_SHADER,`
precision highp float;
varying vec3 N,P;
float band(float x,float a,float w,float s){return 1.-smoothstep(w,w+s,abs(x-a));}
void main(){
 vec3 n=normalize(N),v=normalize(vec3(-P.xy,26.-P.z)),r=reflect(-v,n);
 float u=r.y+.24*r.x+.17*sin(4.*r.x+P.x*.7)+.1*P.y;
 float t=r.x+.22*sin(5.*r.y+P.z);
 float f=pow(1.-max(dot(n,v),0.),3.);
 vec3 col=vec3(.035,.041,.05)+vec3(.68,.7,.75)*smoothstep(-.1,.8,u);
 col+=vec3(.62)*band(u,.55,.05,.18);
 col*=1.-.93*band(u,.29,.065,.1);
 col+=vec3(.85,.89,.94)*band(u,-.3,.02,.18)*(.58+.45*r.z);
 col+=vec3(.5,.54,.6)*band(u,-.95,.01,.31);
 col*=1.-.82*band(t,.38,.06,.18);
 col+=vec3(.84,.86,.88)*band(t,-.76,.02,.09)*smoothstep(-.55,.15,r.z);
 col+=vec3(.69,.98,.12)*(band(u,-.65,.048,.075)*smoothstep(-.7,.3,t)+band(t,.72,.03,.09)*smoothstep(.1,-.35,u));
 col+=f*vec3(.54,.56,.5);
 col*=.72+.28*smoothstep(-1.8,1.,P.z);
 gl_FragColor=vec4(col,1.);
}`.replace('smoothstep(.1,-.35,u)','(1.-smoothstep(-.35,.1,u))'));
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return;gl.useProgram(p);
const {sin,cos,PI,hypot}=Math,path=t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.16*sin(3*t)],
unit=v=>v.map(x=>x/hypot(...v)),data=[],indices=[],M=320,K=64;
for(let i=0;i<=M;i++){
 const t=i*2*PI/M,q=path(t),r=path(t+.001),[x,y,z]=unit(path(t-.001).map((v,k)=>r[k]-v)),a=unit([-y,x,0]),b=[-z*a[1],z*a[0],x*a[1]-y*a[0]];
 for(let j=0;j<K;j++){
  const s=j*2*PI/K,n=a.map((v,k)=>v*cos(s)+b[k]*sin(s));
  data.push(...q.map((v,k)=>v+.744*n[k]),...n);
  const l=i*K+j,m=i*K+(j+1)%K;if(i<M)indices.push(l,m,l+K,m,m+K,l+K);
 }
}
function buffer(type,arr){gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,arr,gl.STATIC_DRAW)}
buffer(gl.ARRAY_BUFFER,new Float32Array(data));buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
['a','n'].forEach((key,i)=>{let loc=gl.getAttribLocation(p,key);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12)});
gl.enable(gl.DEPTH_TEST);
const spin=gl.getUniformLocation(p,'spin'),button=$('#motion');
let x=.18,y=-.22,time=0,playing=!reduce.matches,drag=null,visible=true,prev=0,id;
function draw(){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3f(spin,x+.22*sin(time*.65),y+.32*sin(time*.47),.31+time*.118);
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
}
function loop(now){
 if(!visible||!playing||document.hidden)return;
 if(now-prev>30){if(!drag)time+=Math.min(.06,(now-prev)/1000);prev=now;draw()}
 id=requestAnimationFrame(loop)
}
function sync(){
 cancelAnimationFrame(id);button.setAttribute('aria-label',playing?'Pause motion':'Play motion');
 button.innerHTML='<svg viewBox="0 0 24 24"><path stroke-width="2.5" d="'+(playing?'M8 5v14M16 5v14':'M7 5l11 7-11 7Z')+'"/></svg>';
 document.body.classList.toggle('paused',!playing);if(visible&&playing&&!document.hidden)id=requestAnimationFrame(loop)
}
button.onclick=()=>{playing=!playing;sync()};
reduce.onchange=()=>{playing=!reduce.matches;sync()};
c.onpointerdown=e=>{drag=e;c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(drag){x+=(e.clientY-drag.clientY)*.009;y+=(e.clientX-drag.clientX)*.009;drag=e;draw()}};
c.onlostpointercapture=()=>drag=null;
c.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();x+=.14*((e.key==='ArrowDown')-(e.key==='ArrowUp'));y+=.14*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));draw()};
document.addEventListener('visibilitychange',sync);
c.addEventListener('webglcontextlost',()=>{playing=false;sync();c.hidden=$('.tools').hidden=true;$('.still').hidden=false});
draw();c.hidden=$('.tools').hidden=false;$('.still').hidden=true;sync();
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(c)
})();
