import * as THREE from 'three';
import {PORTALS} from '../lib/worlds';
import {WORLD_VISTAS} from '../lib/world-vistas';
import {storyBubble} from './story-bubble';

// Equal frontal area to the previous 1.38 x 1.91 oval and its outer lip.
export const BUBBLE_RADIUS=Math.sqrt(1.38*1.91)*1.145;
const PALETTES={
  school:['#ff777d','#78f5a4','#7ca5ff'],
  tencent:['#4a9aff','#76d3ff'],
  jd:['#ff424f','#ff796b'],
};

function fireflies(radius:number,palette:string[],phase:number){
  const count=35;
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(count*3),color=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const a=i*2.3999632+phase,r=radius*(1.03+.26*Math.pow(Math.sin(i*73.),4));
    positions.set([Math.sin(a)*r,Math.cos(a)*r,Math.sin(i*1.77)*radius*.38],i*3);
    new THREE.Color(palette[i%palette.length]).toArray(color,i*3);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(color,3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),radius*1.6);
  const time={value:phase};
  const material=new THREE.ShaderMaterial({
    uniforms:{uTime:time},vertexColors:true,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime;
      varying vec3 vColor;varying float vAlpha,vBead;
      void main(){
        float i=float(gl_VertexID),t=uTime;
        float angle=.105*t+.128*sin(.6*t+i*.7),c=cos(angle),s=sin(angle);
        vec3 centre=modelViewMatrix[3].xyz;
        vec2 xy=mat2(c,s,-s,c)*position.xy;
        xy+=.075*vec2(sin(i+t*.8),cos(i*8.+t*.73));
        vec3 pt=centre+vec3(xy,position.z+.27*cos(t*.44+i));
        vAlpha=.27+.73*pow(.5+.5*sin(1.54*t+4.27*i),2.);
        vBead=step(.82,fract(i*.376));
        vColor=color;
        gl_Position=projectionMatrix*vec4(pt,1.);
        gl_PointSize=clamp((155.+210.*vBead)*(.67+.33*vAlpha)/max(.1,-pt.z),2.,48.);
      }`,
    fragmentShader:`
      varying vec3 vColor; varying float vAlpha,vBead;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=length(p);
        float glow=exp(-d*d*5.);
        float light=exp(-d*d*36.);
        float bead=(1.-smoothstep(.015,.105,abs(d-.62)))*.64;
        float shine=exp(-dot(p+vec2(.32,.35),p+vec2(.32,.35))*74.);
        vec3 rgb=mix(vColor*glow*2.+light*.66,vColor*(bead+glow*.14)+shine,vBead);
        gl_FragColor=vec4(rgb,vAlpha);
      }`
  });
  const stars=new THREE.Points(geometry,material);
  stars.raycast=()=>{};
  stars.renderOrder=3;
  return {stars,time};
}

export function createForestPortals(groundHeight:(x:number,z:number)=>number){
  const entries=PORTALS.map((portal,index)=>{
    const {x,z,worldId,id}=portal;
    const phase=index*1.73;
    const group=new THREE.Group();
    group.name=portal.title+' · story bubble';
    group.position.set(x,groundHeight(x,z),z);
    group.rotation.y=x<0?.35:-.35;
    group.userData.buildingId=id;
    const accent=worldId==='jd'?'#ff675d':worldId==='tencent'?'#4caeff':portal.color;
    const lens=storyBubble(WORLD_VISTAS[worldId],accent,BUBBLE_RADIUS,2.15,phase);
    // Conform the coloured pool to the sloping forest floor, including
    // the narrow trail that ends in front of the bubble.
    const vertices=lens.shadow.geometry.getAttribute('position');
    const cos=Math.cos(group.rotation.y),sin=Math.sin(group.rotation.y);
    for(let j=0;j<vertices.count;j++){
      const u=vertices.getX(j),v=-vertices.getY(j);
      vertices.setZ(j,groundHeight(x+u*cos+v*sin,z-u*sin+v*cos)-group.position.y);
    }
    const motes=fireflies(BUBBLE_RADIUS,PALETTES[worldId],phase);
    lens.group.add(motes.stars);
    const lamp=new THREE.PointLight(accent,9.8,6.3,2);
    lamp.position.set(0,1.45,.23);
    group.add(lens.root,lamp);
    const door=new THREE.Vector3(0,0,1.95).applyAxisAngle(new THREE.Vector3(0,1,0),group.rotation.y);
    door.x+=x;door.z+=z;
    return {id,group,door,update(t:number,near:boolean){
      lens.update(t,near);motes.time.value=t+phase;lamp.intensity=near?13:9.8;
    }};
  });
  return {entries,update(t:number,near:number|null=null){
    for(const entry of entries)entry.update(t,near===entry.id);
  }};
}
