import * as THREE from 'three';
import {createGroundLamp} from './ground-lamp';
import {CANCER_CENTER,TELESCOPE_POSITION} from '../lib/stargazing';

export function createIslandTelescope(ground:(x:number,z:number)=>number){
 const group=new THREE.Group();group.name='Brass telescope beside the About me pavilion';group.userData.telescope=true;
 const {x,z}=TELESCOPE_POSITION;group.position.set(x,ground(x,z),z);
 const brass=new THREE.MeshStandardMaterial({color:'#b7a16e',metalness:.68,roughness:.36});
 const wood=new THREE.MeshStandardMaterial({color:'#6a5440',roughness:.8});
 const metal=new THREE.MeshStandardMaterial({color:'#233e45',metalness:.45,roughness:.4});
 const stone=new THREE.MeshStandardMaterial({color:'#52605a',roughness:.96});
 const lens=new THREE.MeshStandardMaterial({color:'#091d2e',metalness:.55,roughness:.13,emissive:'#24667c',emissiveIntensity:.26});
 const mesh=(geo:THREE.BufferGeometry,mat:THREE.Material,parent:THREE.Object3D=group,px=0,py=0,pz=0)=>{const obj=new THREE.Mesh(geo,mat);obj.position.set(px,py,pz);parent.add(obj);return obj;};
 const rod=(a:THREE.Vector3,b:THREE.Vector3,r:number,mat:THREE.Material)=>{const obj=mesh(new THREE.CylinderGeometry(r,r,b.distanceTo(a),8),mat);obj.position.copy(a).add(b).multiplyScalar(.5);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return obj;};
 mesh(new THREE.CylinderGeometry(1.35,1.5,.1,14),stone,group,0,.04,0);
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3+.3;
  rod(new THREE.Vector3(Math.cos(a)*.16,1.35,Math.sin(a)*.16),new THREE.Vector3(Math.cos(a)*.88,.12,Math.sin(a)*.88),.055,wood);
  rod(new THREE.Vector3(0,.72,0),new THREE.Vector3(Math.cos(a)*.58,.43,Math.sin(a)*.58),.018,brass);
 }
 mesh(new THREE.CylinderGeometry(.14,.2,.3,16),brass,group,0,1.4,0);
 rod(new THREE.Vector3(0,1.5,0),new THREE.Vector3(0,1.85,0),.07,metal);
 const axle=mesh(new THREE.CylinderGeometry(.2,.2,.48,16),brass,group,0,1.77,0);axle.rotation.z=Math.PI/2;
 const tube=new THREE.Group();tube.position.set(0,1.95,0);tube.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(CANCER_CENTER.x,CANCER_CENTER.y,CANCER_CENTER.z));group.add(tube);
 mesh(new THREE.CylinderGeometry(.23,.21,1.68,24),metal,tube);
 for(const py of [-.65,.6])mesh(new THREE.CylinderGeometry(.247,.247,.065,24),brass,tube,0,py,0);
 mesh(new THREE.CylinderGeometry(.265,.265,.16,24),brass,tube,0,.87,0);
 mesh(new THREE.CylinderGeometry(.225,.225,.014,24),lens,tube,0,.96,0);
 mesh(new THREE.CylinderGeometry(.11,.15,.35,16),brass,tube,0,-.98,0);
 mesh(new THREE.CylinderGeometry(.085,.085,.17,12),metal,tube,0,-1.2,0);
 const finder=mesh(new THREE.CylinderGeometry(.055,.055,.5,12),brass,tube,.3,.1,0);
 const dial=mesh(new THREE.CylinderGeometry(.09,.09,.06,12),brass,tube,.28,-.6,0);dial.rotation.z=Math.PI/2;
 const lampMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(1.3,1.4,.9)});
 const lamp=mesh(new THREE.SphereGeometry(.035,8,6),lampMaterial,group,-.48,.13,.72);
 const light=new THREE.PointLight('#d4dbaf',.6,2.8,2);light.position.copy(lamp.position);group.add(light);
 group.add(createGroundLamp(-1.65,.95));
 return {group,door:new THREE.Vector3(x,ground(x,z+1.6),z+1.6),update(t:number){lens.emissiveIntensity=.24+Math.sin(t*.6)*.025;},dispose(){
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  group.traverse(obj=>{const m=obj as THREE.Mesh;if(m.geometry)geometries.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(value=>materials.add(value));});
  geometries.forEach(value=>value.dispose());materials.forEach(value=>value.dispose());
 }};
}
