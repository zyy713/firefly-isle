import * as THREE from 'three';
import {PORTALS} from '../lib/worlds';
import {WORLD_VISTAS} from '../lib/world-vistas';
import {storyBubble} from './story-bubble';

// Equal frontal area to the previous 1.38 x 1.91 oval and its outer lip.
export const BUBBLE_RADIUS=Math.sqrt(1.38*1.91)*1.145;
// A few suspended specks around the water, scattered independently of the rim.
function fireflies(radius:number,phase:number){
  const count=10;
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const a=i*2.3999632+phase,r=radius*(1.09+.54*Math.pow(Math.sin(i*73.+phase),2));
    positions.set([Math.sin(a)*r,Math.cos(a)*r,.43*radius*Math.sin(i*1.77)],i*3);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),radius*2.1);
  const time={value:phase};
  const material=new THREE.ShaderMaterial({
    uniforms:{uTime:time},transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime;
      varying float vAlpha;
      void main(){
        float i=float(gl_VertexID),t=uTime;
        vec3 pt=position+.35*vec3(sin(t*.72+i*4.),cos(t*.44+i),sin(t*.79+i*5.));
        vec4 eye=modelViewMatrix*vec4(pt,1.);
        vAlpha=.14+.68*pow(.5+.5*sin((.75+.21*sin(i))*t+4.27*i),2.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((70.+29.*sin(i*3.7))*(.7+.3*vAlpha)/max(.1,-eye.z),1.,18.);
      }`,
    fragmentShader:`
      varying float vAlpha;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        gl_FragColor=vec4(vec3(.36*exp(-d*4.)+1.3*exp(-d*23.)),vAlpha);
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
    // Conform the pool of light to the sloping forest floor, including
    // the narrow trail that ends in front of the bubble.
    const vertices=lens.shadow.geometry.getAttribute('position');
    const cos=Math.cos(group.rotation.y),sin=Math.sin(group.rotation.y);
    for(let j=0;j<vertices.count;j++){
      const u=vertices.getX(j),v=-vertices.getY(j);
      vertices.setZ(j,groundHeight(x+u*cos+v*sin,z-u*sin+v*cos)-group.position.y);
    }
    const motes=fireflies(BUBBLE_RADIUS,phase);
    lens.group.add(motes.stars);
    const lamp=new THREE.PointLight(new THREE.Color(accent).lerp(new THREE.Color(0xffffff),.75),5.1,6.3,2);
    lamp.position.set(0,1.45,.23);
    group.add(lens.root,lamp);
    const door=new THREE.Vector3(0,0,1.95).applyAxisAngle(new THREE.Vector3(0,1,0),group.rotation.y);
    door.x+=x;door.z+=z;
    return {id,group,door,update(t:number,near:boolean){
      lens.update(t,near);motes.time.value=t+phase;lamp.intensity=near?6.5:5.1;
    }};
  });
  return {entries,update(t:number,near:number|null=null){
    for(const entry of entries)entry.update(t,near===entry.id);
  }};
}
