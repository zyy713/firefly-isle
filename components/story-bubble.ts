import * as THREE from 'three';

// The surface, the normal used by the reflections and the raycast all follow
// the same waves. Cache the spatial terms so each wave only needs one sin/cos
// pair per frame. No extra scenes, render targets or per-frame allocations.
function droplet(radius:number) {
  const geometry=new THREE.SphereGeometry(radius,72,48);
  const positions=geometry.getAttribute('position') as THREE.BufferAttribute;
  const normals=geometry.getAttribute('normal') as THREE.BufferAttribute;
  positions.setUsage(THREE.DynamicDrawUsage);
  normals.setUsage(THREE.DynamicDrawUsage);
  const rest=normals.array.slice();
  const waves=[
    [3.49, 1.16, 1.74, .053, .94, .47],
    [-2.16,3.91,  .59, .041,-.77, 1.63],
    [1.74,-2.28, 3.95, .031, .63,-.78],
    [4.16, 3.51,-2.41, .019,-1.22, 2.18],
    [-4.8, 2.68, 3.64, .013,1.37,.82],
  ].map(([x,y,z,amplitude,speed,phase])=>{
    const terms=new Float32Array(positions.count*2);
    for(let i=0;i<positions.count;i++){
      const a=x*rest[3*i]+y*rest[3*i+1]+z*rest[3*i+2]+phase;
      terms[2*i]=amplitude*Math.sin(a);
      terms[2*i+1]=amplitude*Math.cos(a);
    }
    return {x,y,z,terms,speed,s:0,c:1};
  });
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.16*radius);
  let previous=NaN;
  function deform(t:number){
    if(previous===t)return;
    previous=t;
    for(const wave of waves){
      wave.s=Math.sin(t*wave.speed);wave.c=Math.cos(t*wave.speed);
    }
    for(let i=0;i<positions.count;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
      let scale=1,gx=0,gy=0,gz=0;
      for(let j=0;j<waves.length;j++){
        const w=waves[j],a=w.terms[2*i],b=w.terms[2*i+1];
        scale+=a*w.c+b*w.s;
        const derivative=b*w.c-a*w.s;
        gx+=derivative*w.x;gy+=derivative*w.y;gz+=derivative*w.z;
      }
      const dist=radius*scale;
      positions.setXYZ(i,dist*x,dist*y,dist*z);
      // Subtract the surface gradient from the undeformed radial normal.
      const k=scale+x*gx+y*gy+z*gz;
      normals.setXYZ(i,k*x-gx,k*y-gy,k*z-gz);
    }
    positions.needsUpdate=normals.needsUpdate=true;
  }
  return {geometry,deform};
}

export function storyBubble(url:string,accent:string,radius:number,height:number,phase:number,day=false){
  const group=new THREE.Group();
  const map=new THREE.TextureLoader().load(url);
  map.colorSpace=THREE.SRGBColorSpace;
  const time={value:phase},intensity={value:1};
  const skin=new THREE.ShaderMaterial({
    uniforms:{uMap:{value:map},uRadius:{value:radius},uTime:time,uPower:intensity,uDay:{value:day?1:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vEye,vNormalView,vCentre;
      varying vec2 vTurn;
      void main(){
        vec4 P=modelViewMatrix*vec4(position,1.);
        vEye=-P.xyz;
        vNormalView=normalMatrix*normal;
        vCentre=modelViewMatrix[3].xyz;
        vec3 direction=normalize(cameraPosition-modelMatrix[3].xyz);
        vTurn=vec2(direction.x,direction.y);
        gl_Position=projectionMatrix*P;
      }`,
    fragmentShader:`
      varying vec3 vEye,vNormalView,vCentre;
      varying vec2 vTurn;
      uniform sampler2D uMap;
      uniform float uTime,uPower,uDay,uRadius;
      float streak(float d,float width){
        float z=d/max(width,fwidth(d)*.75);
        return exp(-z*z);
      }
      void main(){
        vec3 N=normalize(vNormalView),V=normalize(vEye),axis=normalize(vCentre);
        vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
        vec3 up=cross(right,axis);
        float t=uTime;
        float facing=clamp(dot(N,V),0.,1.);
        float fres=1.-facing;
        // Project from the lens centre so a waving surface does not wobble
        // the whole skyline. Refraction is strongest near the shoulders.
        float focal=sqrt(max(.01,dot(vCentre,vCentre)-uRadius*uRadius))/uRadius;
        vec2 p=-vec2(dot(vEye,right),dot(vEye,up))*focal/max(.01,-dot(vEye,axis));
        vec2 slope=vec2(dot(N,right),dot(N,up));
        float r=length(p),a=atan(p.y,p.x+.00001);
        vec2 uv=.5+p*(.398+.047*r*r)+.075*(slope-p)*smoothstep(.17,.94,r);
        uv+=vec2(.04,-.033)*(vTurn-vec2(0.,.32))*facing;
        vec3 view=texture2D(uMap,clamp(uv,.003,.997)).rgb;
        view=pow(view,vec3(1.19))*.67*mix(vec3(1.),vec3(1.42,1.68,1.89),uDay);

        // Clear water with interrupted white reflections from a soft skylight.
        // No tinted edge, glow sprite or outline around the silhouette.
        float shoulder=smoothstep(.60,1.01,r);
        float shift=.16*sin(3.*a+t*.56)+.08*cos(7.*a-.83*t);
        float sun=dot(normalize(p+vec2(.00001)),normalize(vec2(-.63,.78)));
        float terrace=dot(normalize(p+vec2(.00001)),normalize(vec2(.66,-.75)));
        float upper=smoothstep(.61,.99,sun+shift*.41);
        float lower=smoothstep(.72,1.,terrace-shift*.34);
        float angle=a+shift*.18;
        float glints=pow(.5+.5*cos(angle*26.+.48*t),8.);
        float flecks=pow(.5+.5*cos(angle*34.-.31*t),7.);
        float light=streak(facing-.53-shift*.27,.14)*upper*.29;
        float film=facing*.75+(1.-r)*.7;
        light+=streak(film-.39+shift*.21,.059)*upper*(.23+.86*glints);
        light+=streak(film-.26-shift*.24,.034)*lower*(.14+.53*flecks);
        light+=streak(film-.135,.041)*(.11*glints+.20*flecks)*(.16+upper+lower);
        light*=uPower*smoothstep(.34,.74,r);
        float clear=smoothstep(.38,.97,shoulder*.65+fres*.58);
        float alpha=mix(.89,.96,uDay)*(1.-.89*clear);
        vec3 color=mix(view,vec3(.32),clear*.65);
        color+=vec3(light+.16*fres*fres);
        gl_FragColor=vec4(color,clamp(alpha+light*.69,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  if(!day)skin.addEventListener('dispose',()=>map.dispose());
  const {geometry,deform}=droplet(radius);
  const sphere=new THREE.Mesh(geometry,skin);
  sphere.renderOrder=2;
  sphere.name='Water lens and destination';
  group.add(sphere);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(radius*3.65,radius*3.65,day?1:12,day?1:12),new THREE.ShaderMaterial({
    uniforms:{uTint:{value:new THREE.Color(accent).lerp(new THREE.Color('#edf5f9'),.83)},uPower:intensity,uTime:time},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform vec3 uTint;uniform float uPower,uTime;
      void main(){
        vec2 q=(vUv-.5)*3.65;float d=length(q);
        float ripple=cos(18.*d-1.48*uTime+sin(6.*q.y+.54*uTime)*.6);
        gl_FragColor=vec4(uTint,(.18+.047*ripple)*uPower*exp(-d*d*1.46));
        #include <colorspace_fragment>
      }`
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=day?.174:.043;
  shadow.raycast=()=>{};
  const root=new THREE.Group();
  root.add(group,shadow);
  const update=(t:number,near=false)=>{
    time.value=t+phase;
    deform(time.value);
    intensity.value=(day?.77:1)*(near?1.18:1);
    group.position.y=height+radius*((day?.05:.02)+.033*Math.sin(t*1.12+phase));
  };
  update(0);
  return {root,group,shadow,update};
}
