import * as THREE from 'three';

// A true sphere with a view-dependent meniscus. We sample a single local render
// of the destination rather than running three extra worlds on the main island.
export function storyBubble(url:string,accent:string,radius:number,height:number,phase:number,day=false){
  const group=new THREE.Group();
  const sky=new THREE.Color(accent);
  const map=new THREE.TextureLoader().load(url);
  map.colorSpace=THREE.SRGBColorSpace;
  const time={value:phase},intensity={value:1};
  const skin=new THREE.ShaderMaterial({
    uniforms:{uMap:{value:map},uTint:{value:sky},uTime:time,uPower:intensity,uDay:{value:day?1:0}},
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
      uniform vec3 uTint;
      uniform float uTime,uPower,uDay;
      float arc(float d,float width){
        float z=d/max(width,fwidth(d)*.7);
        return exp(-z*z);
      }
      void main(){
        vec3 N=normalize(vNormalView),V=normalize(vEye),axis=normalize(vCentre);
        vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
        vec3 up=cross(right,axis);
        float t=uTime;
        float facing=clamp(dot(N,V),.0,1.);
        float r=sqrt(max(0.,1.-facing*facing));
        vec2 slope=vec2(dot(N,right),dot(N,up));
        vec2 p=r*slope/max(length(slope),.00001);
        float a=atan(p.y,p.x+.00001);
        float fres=pow(1.-facing,1.55);
        float flow=sin(a*4.-t*.69+facing*5.)*.5+sin(7.*a+2.7*facing+t*.37)*.24+sin(2.*a+t*.53)*.65;
        // The rounded edge refracts more strongly than the clear centre.
        vec2 uv=.5+p*(.388+.102*r*r*r);
        uv+=vec2(.044,-.036)*(vTurn-vec2(0.,.32))*facing;
        uv+=vec2(sin(t*.52+p.y*8.),cos(t*.44+p.x*6.))*.0025*r*r;
        vec3 view=texture2D(uMap,clamp(uv,.003,.997)).rgb;
        view=pow(view,vec3(1.21))*.66;
        view*=mix(vec3(1.),vec3(1.42,1.68,1.89),uDay);
        // Soap film fringes are brightest only at a grazing angle. Leave gaps
        // between the highlights for a transparent, floating silhouette.
        float film=5.1*facing+1.6*sin(a*2.+t*.51)+.73*flow+t*.33;
        vec3 rainbow=.54+.43*cos(film+vec3(.3,2.4,4.5));
        vec3 tint=mix(uTint,rainbow,.44);
        float w=.5+.5*sin(a*3.-t*.54+flow*.86);
        vec3 color=mix(view,vec3(.016,.033,.075)+uTint*.065,smoothstep(.54,.98,r)*.95);
        color+=tint*(.038+.21*pow(r,4.)+.055*flow*r*r);
        float strand=arc(r-.878-.029*flow,.018)*(.10+.33*w);
        strand+=arc(r-.94+.012*flow,.009)*(.11+.4*(1.-w));
        color+=tint*(strand+(.34+.64*w)*fres)*uPower;
        color+=mix(tint,vec3(1.),.42)*smoothstep(.969,1.,r)*1.45*uPower;
        // Two curved softboxes in the upper hemisphere and a reflected streak
        // along the lower edge, with different angular widths.
        float high=dot(p,normalize(vec2(-.62,.78)));
        float high2=dot(p,normalize(vec2(.55,-.84)));
        float cap=arc(r-.792-.017*flow,.054)*smoothstep(.65,.785,high);
        float veil=arc(r-.721-.019*flow,.146)*smoothstep(.35,.72,high);
        float lower=arc(r-.828+.014*flow,.023)*smoothstep(.67,.81,high2);
        color+=vec3(.89,.96,1.)*(cap*1.48+veil*.24+lower*.67);
        vec2 glint=p-vec2(-.242,.772+.018*sin(t*.74));
        color+=vec3(1.8,1.93,2.)*exp(-dot(glint,glint)*820.);
        float alpha=mix(.84,.95,uDay)-.26*smoothstep(.52,.83,r)+.41*smoothstep(.865,1.,r);
        gl_FragColor=vec4(color,min(1.,alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  // Both renderers dispose scene materials. The forest uses a post-processing
  // chain and releases shader textures when the owning material is disposed.
  if(!day)skin.addEventListener('dispose',()=>map.dispose());
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(radius,64,40),skin);
  sphere.renderOrder=2;
  sphere.name='Refracting film and destination';
  group.add(sphere);

  // A very faint aureole is independent of the sphere's raycast volume.
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(radius*3.3,radius*3.3),new THREE.ShaderMaterial({
    uniforms:{uTint:{value:sky},uPower:intensity},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 q;
      void main(){
        q=(uv-.5)*3.3;
        vec4 center=modelViewMatrix[3];
        center.xy+=position.xy;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`varying vec2 q;uniform vec3 uTint;uniform float uPower;
      void main(){
        float d=abs(length(q)-1.);
        float power=.18*exp(-d*7.)+.24*exp(-d*27.);
        gl_FragColor=vec4(uTint,uPower*power);
        #include <colorspace_fragment>
      }`
  }));
  veil.raycast=()=>{};
  veil.renderOrder=1;
  group.add(veil);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(radius*3.65,radius*3.65,day?1:12,day?1:12),new THREE.ShaderMaterial({
    uniforms:{uTint:{value:sky},uPower:intensity,uTime:time},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform vec3 uTint;uniform float uPower,uTime;
      void main(){
        vec2 q=(vUv-.5)*3.65;float d=length(q);
        float ripple=cos(18.*d-1.48*uTime+sin(6.*q.y+.54*uTime)*.6);
        gl_FragColor=vec4(uTint,(.31+.066*ripple)*uPower*exp(-d*d*1.46));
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
    intensity.value=(day?.6:1)*(near?1.24:1);
    group.position.y=height+radius*.033*Math.sin(t*1.12+phase);
  };
  update(0);
  return {root,group,shadow,update};
}
