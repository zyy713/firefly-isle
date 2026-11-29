import {LANDING_WATER_VERTEX, LANDING_WATER_FRAGMENT} from './landing-water-shader';

export function createLandingWaterRenderer(canvas:HTMLCanvasElement, onUnavailable:()=>void):(()=>void)|null {
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return null;
 const shaders:WebGLShader[]=[];
 let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null;
 const free=()=>{if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);shaders.forEach(shader=>gl.deleteShader(shader));};
 try{
  const compile=(type:number,source:string)=>{const shader=gl.createShader(type);if(!shader)throw new Error('Shader unavailable');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Water shader unavailable');return shader;};
  const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);
  if(!precision?.precision)throw new Error('Water precision unavailable');
  const fragment=LANDING_WATER_FRAGMENT;
  program=gl.createProgram();if(!program)throw new Error('Program unavailable');
  gl.attachShader(program,compile(gl.VERTEX_SHADER,LANDING_WATER_VERTEX));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Water program unavailable');
  gl.useProgram(program);buffer=gl.createBuffer();if(!buffer)throw new Error('Buffer unavailable');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
 }catch{free();return null;}
 const resolution=gl.getUniformLocation(program!,'uResolution'),time=gl.getUniformLocation(program!,'uTime'),pointer=gl.getUniformLocation(program!,'uPointer');
 const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,last=0,lastPaint=-1,elapsed=0,disposed=false,lost=false;
 let targetX=0,targetY=0,pointerX=0,pointerY=0;
 const draw=()=>{gl.uniform1f(time,preference.matches?0:elapsed);gl.uniform2f(pointer,preference.matches?0:pointerX,preference.matches?0:pointerY);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
 const resize=()=>{
  if(disposed||lost)return;
  const width=canvas.clientWidth||window.innerWidth,height=canvas.clientHeight||window.innerHeight;
  // Cap fill rate on large screens while preserving the water's fine highlights.
  const dpr=Math.min(window.devicePixelRatio||1,1.35,Math.sqrt(1_450_000/(width*height)));
  canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
  gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(resolution,canvas.width,canvas.height);draw();
 };
 const frame=(stamp:number)=>{
  if(disposed||lost||document.hidden||preference.matches){raf=0;return;}
  if(last)elapsed+=Math.min(.1,(stamp-last)*.001);last=stamp;
  pointerX+=(targetX-pointerX)*.035;pointerY+=(targetY-pointerY)*.035;
  if(stamp-lastPaint>=1000/30){draw();lastPaint=stamp;}
  raf=requestAnimationFrame(frame);
 };
 const resume=()=>{cancelAnimationFrame(raf);raf=0;last=0;lastPaint=-1;if(disposed||lost)return;if(preference.matches){elapsed=0;draw();}else if(!document.hidden)raf=requestAnimationFrame(frame);};
 const move=(event:PointerEvent)=>{if(event.pointerType==='touch')return;targetX=Math.max(-1,Math.min(1,event.clientX/window.innerWidth*2-1));targetY=Math.max(-1,Math.min(1,1-event.clientY/window.innerHeight*2));};
 const leave=()=>{targetX=0;targetY=0;};
 const contextLost=(event:Event)=>{event.preventDefault();lost=true;cancelAnimationFrame(raf);canvas.hidden=true;onUnavailable();};
 canvas.addEventListener('webglcontextlost',contextLost);
 window.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerleave',leave);
 preference.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();resume();
 return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();canvas.removeEventListener('webglcontextlost',contextLost);window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',leave);preference.removeEventListener('change',resume);document.removeEventListener('visibilitychange',resume);free();};
}
