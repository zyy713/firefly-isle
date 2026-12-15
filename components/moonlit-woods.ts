import * as THREE from 'three';
import {cellarGrassClearance} from '../lib/cellar-clearing';
type Tree={x:number;z:number;height:number}
type Ground=(x:number,z:number)=>number
const tau=Math.PI*2;
function randomSource(n:number){return ()=>((n=n*16807%2147483647)-1)/2147483646}

// A branch has a shaded keel, a ridge and a ragged fringe of smaller sprays.
// Only the three tree prototypes are built on the CPU.
function fir(seed:number,far:boolean){
 const rand=randomSource(seed),pos:number[]=[],rgb:number[]=[],idx:number[]=[];
 const ringCount=far?7:14;
 for(let tier=0;tier<ringCount;tier++){
  const t=tier/ringCount, base=.135+.82*t;
  const branches=Math.round((far?12:15)-t*6);
  for(let j=0;j<branches;j++){
   const a=(j+rand()*.5)*tau/branches+tier*2.4,s=Math.sin(a),c=Math.cos(a);
   const radius=(.186*(1-t)+.019)*(.75+rand()*.39);
   const y=base+rand()*.031,spread=radius*(far?.62:.48),brightness=.73+rand()*.5;
   function vert(r:number,w:number,h:number,light:number){
    const k=pos.length/3; pos.push(c*r-s*w,h,s*r+c*w);
    const l=brightness*light*(.78+t*.48);
    rgb.push(l*.022,l*.086,l*.082);return k;
   }
   const ridge=vert(radius*.48,0,y+.047,.93);
   const root=vert(0,0,y+.111-.056*t,.38);
   const keel=vert(radius*.35,0,y-.026,.31);
   const segments=far?4:12;
   let prev=-1;
   for(let k=0;k<=segments;k++){
    const v=2*k/segments-1, edge=(k%2===0?1:.70)+rand()*.15;
    const r=radius*(1-.7*Math.abs(v))*edge;
    const tip=vert(r,spread*v,y+.035*(1-edge)-Math.abs(v)*.018+(rand()-.5)*.035,1+rand()*.52);
    if(prev>=0)idx.push(ridge,tip,prev,keel,prev,tip);
    if(k===0||k===segments)idx.push(root,ridge,tip,root,tip,keel);
    prev=tip;
   }
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function addWoods(scene:THREE.Scene,trees:Tree[],ground:Ground){
 const rand=randomSource(8204),o=new THREE.Object3D();
 const bark=new THREE.MeshStandardMaterial({color:'#423337',roughness:1});
 const crown=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.96,emissive:'#041215'});
 const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.004,.025,1,8),bark,trees.length);
 trees.forEach(({x,z,height:h},i)=>{o.position.set(x,ground(x,z)+h*.41,z);o.scale.set(h,h*.84,h);o.updateMatrix();stems.setMatrixAt(i,o.matrix)});
 stems.castShadow=true;scene.add(stems);
 for(let n=0;n<4;n++){
  const selected=trees.filter(({x,z},i)=>(Math.hypot(x,z-8)<47?i%3:3)===n);
  if(!selected.length)continue;
  const tree=new THREE.InstancedMesh(fir(2723+n*127,n===3),crown,selected.length);
  tree.name='Coastal firs · '+n;tree.castShadow=n!==3;tree.receiveShadow=n!==3;
  selected.forEach(({x,z,height:h},i)=>{
   const w=h*(.79+rand()*.45);
   o.position.set(x,ground(x,z),z);o.scale.set(w,h,w);
   o.rotation.set(.04*(rand()-.5),rand()*tau,.08*(rand()-.5));o.updateMatrix();
   tree.setMatrixAt(i,o.matrix);tree.setColorAt(i,new THREE.Color().setRGB(.66+rand()*.5,.67+rand()*.43,.74+rand()*.49))
  });scene.add(tree)
 }
}

// Low flowers follow the soft edge of the footpaths, away from the cellar.
export function addWayside(scene:THREE.Scene,paths:THREE.CatmullRomCurve3[],ground:Ground,mask:(x:number,z:number)=>{density:number;height:number}){
 const rand=randomSource(9321),o=new THREE.Object3D();
 const make=(geo:THREE.BufferGeometry,n:number,unlit=false)=>{
  const mesh=new THREE.InstancedMesh(geo,unlit?new THREE.MeshBasicMaterial():new THREE.MeshStandardMaterial({roughness:.87}),n);
  mesh.count=0;mesh.receiveShadow=true;scene.add(mesh);
  return (x:number,y:number,z:number,w:number,h:number,d:number,angle:number,color:THREE.Color,lean=0)=>{
   if(mesh.count>=n)return;
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,angle,lean);o.updateMatrix();
   mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,color);
  }
 }
 const slateGeo=new THREE.CylinderGeometry(.89,1,.95,9);
 const pos=slateGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  const f=.93+.13*Math.sin(13*x+8*z);
  pos.setXYZ(i,x*f,pos.getY(i)+.08*Math.sin(x*3),z*f);
 }
 slateGeo.computeVertexNormals();
 const slate=make(slateGeo,700);
 const stone=new THREE.Color();
 for(const path of paths){
  const n=Math.round(path.getLength()/.64);
  for(let i=0;i<n;i++){
   const t=(i+.39)/n,p=path.getPointAt(t),dir=path.getTangentAt(t);
   const a=Math.atan2(dir.x,dir.z)+(rand()-.5)*.45;
   if(rand()<.12||cellarGrassClearance(p.x,p.z)<.1)continue;
   const shift=(rand()-.5)*.25,x=p.x+shift*dir.z,z=p.z-shift*dir.x;
   slate(x,ground(x,z)+.041,z,.36+rand()*.25,.064,.21+rand()*.12,a,stone.setHSL(.11+rand()*.06,.13,.093+rand()*.077));
  }
 }
 const stem=make(new THREE.CylinderGeometry(.006,.012,1,4),4800);
 const petals=make(new THREE.IcosahedronGeometry(1,0),20000,true);
 const pollen=make(new THREE.IcosahedronGeometry(1,0),5000,true);
 const sage=new THREE.Color('#538069'),honey=new THREE.Color('#ffcc76');
 const palette=['#98bfe1','#f4e4bc','#c2adeb','#75bcce','#fff1d4'].map(c=>new THREE.Color(c));
 for(let i=0;i<390;i++){
  const x=rand()*59-29.5,z=rand()*48-14;
  const shade=palette[Math.floor(rand()*palette.length)];
  for(let k=0;k<12;k++){
   const xx=x+(rand()-.5)*2.5,zz=z+(rand()-.5)*1.65, m=mask(xx,zz);
   if(m.density<.15||cellarGrassClearance(xx,zz)<.44)continue;
   const h=(.58+rand()*.85)*m.height, yy=ground(xx,zz)+h,r=.021+rand()*.039;
   const tint=shade.clone().multiplyScalar(.27+rand()*.54);
   stem(xx,yy-h*.5,zz,1,h,1,0,sage);
   for(let j=0;j<5;j++){
    const a=tau*j/5+k;petals(xx+r*Math.cos(a),yy,zz-r*Math.sin(a),r*.94,r*.42,r*.62,a,tint,.33);
   }
   pollen(xx,yy+.012,zz,r*.52,r*.53,r*.52,0,honey);
  }
 }
}

// Cull whole patches when walking, sailing or looking away from the island.
// Bounds include wind displacement and the local footprint of each plant.
export function partitionMeadow(scene:THREE.Scene,src:THREE.InstancedMesh){
 const bins=new Map<number,number[]>();
 const m=src.instanceMatrix.array;
 for(let i=0;i<src.count;i++){
  const id=Math.floor(m[i*16+12]/28)*256+Math.floor(m[i*16+14]/28);
  let bin=bins.get(id);
  if(!bin){bin=[];bins.set(id,bin)}
  bin.push(i);
 }
 const matrix=new THREE.Matrix4(),color=new THREE.Color();
 for(const bin of bins.values()){
  const tile=new THREE.InstancedMesh(src.geometry,src.material,bin.length);
  tile.name=src.name;tile.receiveShadow=true;
  bin.forEach((id,j)=>{
   src.getMatrixAt(id,matrix);src.getColorAt(id,color);
   tile.setMatrixAt(j,matrix);tile.setColorAt(j,color);
  });
  tile.computeBoundingSphere();tile.boundingSphere!.radius+=1.8;
  scene.add(tile);
 }
 src.dispose();
}
