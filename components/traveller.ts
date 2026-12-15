import * as THREE from 'three';

// The two boot pivots animate independently of the camera and navigation root.
export function dressTraveller(visitor:THREE.Group){
 const wool=new THREE.MeshStandardMaterial({color:'#38515d',roughness:.96});
 const trim=new THREE.MeshStandardMaterial({color:'#ca914c',roughness:.55,metalness:.25});
 const scarf=new THREE.MeshStandardMaterial({color:'#b85536'});
 const sole=new THREE.MeshStandardMaterial({color:'#33242a'});
 const face=new THREE.MeshStandardMaterial({color:'#e3b891'});
 const cloth=new THREE.MeshStandardMaterial({color:'#7eac97',side:THREE.DoubleSide});
 function attach(parent:THREE.Group,shape:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number){
  const o=new THREE.Mesh(shape,m);o.position.set(x,y,z);parent.add(o);return o;
 }
 const legs=[-1,1].map(sign=>{
  const pivot=new THREE.Group();pivot.position.set(.095*sign,.39,0);visitor.add(pivot);
  attach(pivot,new THREE.CylinderGeometry(.061,.055,.24,10),wool,0,-.105,0);
  attach(pivot,new THREE.CylinderGeometry(.07,.068,.15,12),sole,0,-.26,0);
  attach(pivot,new THREE.CylinderGeometry(.077,.077,.026,12),trim,0,-.207,0);
  attach(pivot,new THREE.SphereGeometry(.079,10,6),sole,0,-.317,.035).scale.set(1,.76,1.56);
  return pivot;
 });
 const folds=new THREE.CylinderGeometry(.128,.274,.492,48,6, true);
 const pos=folds.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),t=.5-pos.getY(i)/.492,a=Math.atan2(x,z),r=1+t*(Math.sin(a*9)*.051+Math.cos(a*5)*.035);
  pos.setXYZ(i,x*r,pos.getY(i)+t*t*(.012*Math.cos(9*a)+z*.13),z*r-.045*t);
 }
 folds.computeVertexNormals();attach(visitor,folds,cloth,0,.58,0);
 attach(visitor,new THREE.CylinderGeometry(.154,.206,.128,20),wool,0,.75,0);
 attach(visitor,new THREE.CylinderGeometry(.167,.19,.087,20),scarf,0,.82,0);
 const tail=attach(visitor,new THREE.BoxGeometry(.094,.332,.036),scarf,.115,.68,-.177);tail.rotation.x=.5;
 attach(visitor,new THREE.SphereGeometry(.169,20,16),wool,0,1,0);
 attach(visitor,new THREE.SphereGeometry(.136,18,12),face,0,.992,.061);
 for(const sign of [-1,1])attach(visitor,new THREE.SphereGeometry(.015,8,6),sole,sign*.052,1.002,.184);
 attach(visitor,new THREE.CylinderGeometry(.29,.304,.028,28),wool,0,1.113,0);
 attach(visitor,new THREE.ConeGeometry(.206,.292,24),wool,0,1.267,0);
 attach(visitor,new THREE.CylinderGeometry(.155,.19,.05,24),trim,0,1.18,0);
 attach(visitor,new THREE.SphereGeometry(.029,10,8),trim,0,1.41,0);
 attach(visitor,new THREE.BoxGeometry(.25,.221,.102),sole,0,.596,-.211);
 attach(visitor,new THREE.BoxGeometry(.25,.09,.114),trim,0,.64,-.216);
 attach(visitor,new THREE.BoxGeometry(.033,.053,.018),wool,0,.614,-.28);
 attach(visitor,new THREE.CapsuleGeometry(.052,.185,4,8),wool,.18,.615,.014).rotation.z=.35;
 let stride=0,amount=0;
 return (t:number,dt:number,moving:boolean)=>{
  amount=THREE.MathUtils.damp(amount,moving?1:0,12,dt);
  stride+=dt*10*amount;
  legs[0].rotation.x=Math.sin(stride)*amount*.64;legs[1].rotation.x=-legs[0].rotation.x;
  tail.rotation.x=.48+amount*.48+Math.sin(t*2.2)*.08;
 };
}
