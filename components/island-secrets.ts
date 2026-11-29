import * as THREE from 'three';
import {createGroundLamp} from './ground-lamp';
import {CELLAR_ANGLE,cellarWorldPoint} from '../lib/cellar-clearing';
import { NIGHT_WORLD } from '../lib/night-world';
export function createBasementEntrance(ground:(x:number,z:number)=>number){
 const group=new THREE.Group();group.name='Unlabelled cellar entrance in the grass';group.position.set(NIGHT_WORLD.basement.x,ground(NIGHT_WORLD.basement.x,NIGHT_WORLD.basement.z),NIGHT_WORLD.basement.z);group.rotation.y=CELLAR_ANGLE;
 const stone=new THREE.MeshStandardMaterial({color:'#46534a',roughness:1}),wood=new THREE.MeshStandardMaterial({color:'#3c4335',roughness:.93}),metal=new THREE.MeshStandardMaterial({color:'#79806b',roughness:.68,metalness:.3});
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);group.add(b);return b;};
 box(2.6,.18,3.3,0,.12,0,stone);box(1.9,.11,2.7,0,.24,0,new THREE.MeshBasicMaterial({color:'#101b19'}));
 for(const x of [-1.1,1.1])box(.23,.5,3.0,x,.36,0,stone);
 const lid=box(2.0,.12,2.8,0,.66,-.1,wood);lid.rotation.x=-.28;
 for(let i=0;i<8;i++){const plank=box(.028,.025,2.7,-.88+i*.25,.74,-.1,metal);plank.rotation.x=-.28;}
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.12,.025,5,16,Math.PI),metal);handle.position.set(.5,.64,1.0);group.add(handle);
 const glow=new THREE.Mesh(new THREE.BoxGeometry(.16,.23,.16),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.1,.48)}));glow.position.set(-1.05,.6,1.22);group.add(glow);
 const light=new THREE.PointLight('#e1c08a',1.4,2.8,2);light.position.copy(glow.position);group.add(light);
 group.add(createGroundLamp(-1.7,1.6));
 const approach=cellarWorldPoint(0,2.25);
 return {group,door:new THREE.Vector3(approach.x,ground(approach.x,approach.z),approach.z)};
}
