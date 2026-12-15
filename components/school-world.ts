import crestURL from './cuc-crest.svg?url';
import {finishSurface,leafSprays,treeShadows} from './daylight-craft';
import {schoolArt} from '../lib/school-art';
import * as THREE from 'three';
import {WORLD_LANDMARKS} from '../lib/world-landmarks';
import type {WorldModel} from './other-world-models';
export function createSchoolWorld():WorldModel{
 const group=new THREE.Group();group.name='Sunset campus landmark in an open meadow';const textures:THREE.Texture[]=[];
 const mat=(color:string,r=.8)=>new THREE.MeshStandardMaterial({color,roughness:r});const stone=mat('#e7d1a1'),cream=mat('#f5e8c9'),red=mat('#91554a'),paving=mat('#d9d7c6'),gold=mat('#b99945',.45),wood=mat('#a27549'),green=mat('#52772c');
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const cylinder=(r:number,h:number,x:number,y:number,z:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,64),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 finishSurface(stone,'sandstone');finishSurface(paving,'limestone');finishSurface(green,'leaves');
 const roots:number[][]=[];
 const grassMat=finishSurface(mat('#739548'),'lawn');
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(2200,2200),grassMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.07;ground.receiveShadow=true;ground.name='Unbroken short green grass without a diorama edge';group.add(ground);
 const collisionBoxes:Array<{minX:number;maxX:number;minZ:number;maxZ:number}>=[];
 for(const [x,w,h,d,z] of [[0,13,15,7,-8],[-14,9,11,8,-6],[14,9,10.6,8,-6]]){box(w,h,d,x,h*.5,z,stone);box(w+.18,.25,d+.18,x,h+.1,z,cream);for(const xx of [-w/2,w/2])box(.16,.9,d+.12,x+xx,h+.55,z,cream);for(const zz of [-d/2,d/2])box(w,.9,.16,x,h+.55,z+zz,cream);box(w+.8,.28,d+.7,x,.14,z,red);collisionBoxes.push({minX:x-w/2-.3,maxX:x+w/2+.3,minZ:z-d/2-.3,maxZ:z+d/2+.3});}
 for(const x of [-8.9,8.9]){box(6.2,8.2,3.5,x,4.1,-7,red);for(let i=0;i<34;i++)box(.055,8.05,.15,x-3+i*.18,4.1,-5.16,wood);collisionBoxes.push({minX:x-3.2,maxX:x+3.2,minZ:-8.8,maxZ:-5});}
 // A wall-mounted enamel disc with a metal backing and a sunlit rolled lip.
 const faceMap=new THREE.TextureLoader().load(crestURL);
 faceMap.colorSpace=THREE.SRGBColorSpace;
 faceMap.anisotropy=8;
 textures.push(faceMap);
 const radius=4.55,centreY=9.12,frontZ=-4.14;
 const brass=new THREE.MeshStandardMaterial({color:'#e6b843',metalness:.46,roughness:.32});
 const enamel=new THREE.MeshStandardMaterial({
   map:faceMap,emissiveMap:faceMap,emissive:'#fff9f3',emissiveIntensity:.48,
   bumpMap:faceMap,bumpScale:-.018,roughness:.59,toneMapped:false,
 });
 const mount=new THREE.Mesh(new THREE.CylinderGeometry(radius+.045,radius+.045,.34,144),brass);
 mount.rotation.x=Math.PI/2;
 mount.position.set(0,centreY,frontZ-.18);
 mount.castShadow=true;
 group.add(mount);
 const face=new THREE.Mesh(new THREE.CircleGeometry(radius,144),enamel);
 face.name='中国传媒大学 · Communication University of China';
 face.position.set(0,centreY,frontZ);
 group.add(face);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(radius+.007,.064,12,144),brass);
 rim.position.set(0,centreY,frontZ);
 group.add(rim);
 // Shallow gilt caps sit over the three nib terminals in the original artwork.
 const stud=new THREE.SphereGeometry(.185,24,12);
 for(const [u,v] of [[33.83,2.36],[6.52,49.83],[61.16,50.1]]){
   const cap=new THREE.Mesh(stud,brass);
   cap.position.set((u/67.779-.5)*radius*2,centreY+(.5-v/67.779)*radius*2,frontZ);
   cap.scale.z=.45;
   group.add(cap);
 }
 const text=(value:string,x:number,y:number,z:number,width:number,size=42)=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,1024,256);ctx.fillStyle='#65513a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`500 ${size}px sans-serif`;ctx.fillText(value,512,128);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;textures.push(map);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));mesh.position.set(x,y,z);group.add(mesh);};
 text('弘道崇德  经世致用',0,2.93,-4.44,11,89);text('立德敬业',-14,6,-1.94,7);text('博学竞先',-14,4.4,-1.94,7);text('中国传媒大学',14,6.3,-1.94,7,42);text('COMMUNICATION UNIVERSITY OF CHINA',14,5.55,-1.94,7,21);
 for(const [x,w,h,z] of [[0,13,15,-4.5],[-14,9,11,-2],[14,9,10.6,-2]]){
   for(const side of [-1,1]){
     box(.12,h-.25,.18,x+side*(w*.5-.29),h*.5,z+.052,cream);
     box(.04,h-.37,.12,x+side*(w*.5-.47),h*.5,z+.036,gold);
   }
   box(w-.25,.25,.25,x,h-.28,z+.1,cream);
   box(w-.25,.055,.18,x,h-.51,z+.06,gold);
   box(w-.67,.42,.36,x,.46,z+.085,red);
 }
 const stroll=new THREE.Shape();
 stroll.moveTo(-3.2,-31);stroll.bezierCurveTo(-4.2,-25,-1,-20.8,-.4,-17);
 stroll.lineTo(3.5,-17);stroll.bezierCurveTo(3.25,-21.5,.45,-26,1.7,-31);stroll.closePath();
 const spur=new THREE.Mesh(new THREE.ShapeGeometry(stroll,24),paving);spur.rotation.x=-Math.PI/2;spur.position.y=.024;spur.receiveShadow=true;group.add(spur);
 for(const side of [-1,1]){
   for(let i=0;i<6;i++)box(4.7,.075,.13,side*8.5,.87+i*1.34,-5.01,red);
 }
 
 const path=new THREE.Shape();path.moveTo(-24,-1);path.bezierCurveTo(-21,13,-13,20,0,24);path.bezierCurveTo(17,23,24,13,24,-1);path.lineTo(18,-1);path.bezierCurveTo(13,14,1,20,-13,11);path.lineTo(-18,-1);path.closePath();const pathMesh=new THREE.Mesh(new THREE.ShapeGeometry(path,48),paving);pathMesh.rotation.x=-Math.PI/2;pathMesh.scale.y=-1;pathMesh.material.side=THREE.DoubleSide;pathMesh.position.set(0,.01,0);pathMesh.receiveShadow=true;group.add(pathMesh);
 for(const [r,h,y]of [[8.8,.14,.07],[7.7,.14,.19],[6.7,.12,.30]])cylinder(r,h,2,y,9,paving);cylinder(5.8,.08,2,.4,9,cream);const memorial=box(6.3,1.4,.55,2,1.1,9,stone);memorial.rotation.z=.06;text('中国传媒大学',2,1.25,9.3,5.8,50);
 let seed=5197;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646};const trunkGeo=new THREE.CylinderGeometry(.18,.26,1,7),crownGeo=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<70;i++){const a=rnd()*6.28,r=25+rnd()*80,x=Math.cos(a)*r,z=Math.sin(a)*r,h=3+rnd()*4;if(z>0&&Math.abs(x)<21)continue;roots.push([x,-.05,z,h]);const trunk=new THREE.Mesh(trunkGeo,wood);trunk.scale.y=h*.65;trunk.position.set(x,h*.325,z);trunk.castShadow=true;group.add(trunk);for(let j=0;j<4;j++){const crown=new THREE.Mesh(crownGeo,green);crown.position.set(x+Math.sin(j*3)*h*.17,h*(.68+j*.065),z+Math.cos(j*3)*h*.14);crown.scale.setScalar(h*(.33-j*.025));crown.castShadow=true;group.add(crown);}}
 const bladeGeo=new THREE.BufferGeometry();bladeGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.025,0,0,.025,0,0,.015,.17,.03],3));bladeGeo.computeVertexNormals();const blades=new THREE.InstancedMesh(bladeGeo,new THREE.MeshStandardMaterial({color:'#92b567',side:THREE.DoubleSide,roughness:1}),18000),dummy=new THREE.Object3D();let n=0;for(let i=0;i<50000&&n<18000;i++){const x=(rnd()-.5)*140,z=(rnd()-.5)*125;if((Math.abs(x)<25&&z>-13&&z<25)||(Math.abs(x)<4.5&&z>=25&&z<31.3))continue;dummy.position.set(x,0,z);dummy.rotation.y=rnd()*6.28;dummy.scale.setScalar(.7+rnd()*.9);dummy.updateMatrix();blades.setMatrixAt(n++,dummy.matrix);}blades.count=n;group.add(blades);
 for(const x of [-12,12])for(const z of [1,18]){box(3,.15,.65,x,.65,z,wood);for(const side of [-1,1])box(.12,.6,.55,x+side,z===1?.3:.3,z,cream);}
 collisionBoxes.push({minX:-1.6,maxX:5.6,minZ:8.5,maxZ:9.6});
 const foliage=new THREE.IcosahedronGeometry(1,0);
 const garden=new THREE.InstancedMesh(foliage,new THREE.MeshStandardMaterial({roughness:.95}),2048);
 const tint=new THREE.Color();let count=0;
 const plant=(x:number,z:number,base:number,span:number)=>{
   for(let i=0;i<10;i++){
     const flower=i>6,a=i*2.4,r=rnd()*span;
     const size=flower?.042+rnd()*.046:.098+rnd()*.147;
     dummy.position.set(x+Math.cos(a)*r,base+(flower?.34+rnd()*.12:.14+rnd()*.10),z+Math.sin(a)*r);
     dummy.scale.set(size,size*(flower?.75:1.3),size);
     dummy.rotation.set(rnd(),a,rnd());dummy.updateMatrix();
     garden.setMatrixAt(count,dummy.matrix);
     tint.set(flower?(rnd()>.5?'#fcbb47':'#fff1d6'):(rnd()>.5?'#5f8631':'#789d49'));
     garden.setColorAt(count++,tint);
   }
 };
 for(const [x,z,h] of [[-21,1,6.5],[21,1,6.7],[-21,13,5.4],[22,16,5.3],[-17,25,4.6],[18,26,4.8]]){
   roots.push([x,0,z,h]);const trunk=new THREE.Mesh(trunkGeo,wood);trunk.scale.y=h*.72;trunk.position.set(x,h*.36,z);trunk.castShadow=true;group.add(trunk);
   for(let j=0;j<6;j++){
     const a=j*2.4,leaf=new THREE.Mesh(crownGeo,green);
     leaf.position.set(x+Math.cos(a)*h*.17,h*(.66+(j%3)*.075),z+Math.sin(a)*h*.17);
     leaf.scale.setScalar(h*(.23+.08*rnd()));leaf.castShadow=true;group.add(leaf);
     plant(x+Math.sin(a),z+Math.cos(a),-.04,.6);
   }
   collisionBoxes.push({minX:x-.29,maxX:x+.29,minZ:z-.29,maxZ:z+.29});
 }
 for(let i=0;i<30;i++)plant(-1.15+i*.218,8.57+Math.sin(i*.39)*.11,.44,.27);
 for(const side of [-1,1])for(let i=0;i<29;i++)plant(side*(17.4+i*.162),-1.35,.0,.33);
 for(let i=0;i<62;i++){
   const a=(.1+i/61*.8)*Math.PI;
   plant(2+Math.cos(a)*5.3,9+Math.sin(a)*5.3,.44,.39);
 }
 garden.count=count;garden.receiveShadow=true;group.add(garden);
 for(const [radius,y] of [[8.45,.147],[7.35,.267],[6.29,.369]]){
   const seam=new THREE.Mesh(new THREE.RingGeometry(radius-.076,radius,112),gold);
   seam.rotation.x=-Math.PI/2;seam.position.set(2,y,9);group.add(seam);
 }
 treeShadows(group,roots);leafSprays(group,roots,true);
 const loader=new THREE.TextureLoader();
 for(const exhibit of schoolArt)exhibit.pages.forEach((page,index)=>{
  const x=exhibit.x+(index-(exhibit.pages.length-1)/2)*3.04;
  for(const dx of [-1,1])box(.1,.7,.14,x+dx,.35,-.68,wood);
  box(2.87,1.68,.14,x,1.46,-.68,wood);
  box(2.78,1.59,.04,x,1.46,-.59,cream);
  const map=loader.load(page.src);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  textures.push(map);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.64,1.485),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  panel.position.set(x,1.46,-.56);
  panel.name=page.alt;
  panel.userData={landmarkId:exhibit.id,artPage:index};
  group.add(panel);
  collisionBoxes.push({minX:x-1.47,maxX:x+1.47,minZ:-1,maxZ:-.38});
 });
 const stones:THREE.Mesh[]=[];
 for(const landmark of WORLD_LANDMARKS){
  if(landmark.world!=='school'||!landmark.stone)continue;
  const base=cylinder(.82,.23,landmark.x,.115,landmark.z,cream);
  base.userData.landmarkId=landmark.id;
  const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.76),new THREE.MeshStandardMaterial({
   color:landmark.stone,emissive:landmark.stone,emissiveIntensity:.42,roughness:.28,flatShading:true,
  }));
  crystal.position.set(landmark.x,1.35,landmark.z);
  crystal.scale.y=1.42;
  crystal.userData.landmarkId=landmark.id;
  group.add(crystal);
  stones.push(crystal);
  collisionBoxes.push({minX:landmark.x-.65,maxX:landmark.x+.65,minZ:landmark.z-.65,maxZ:landmark.z+.65});
 }
 // Keep the art planes and interactive stones separate. Consolidate static
 // walls, bronze trims, trees and bench parts by geometry and finish.
 const batches=new Map<string,THREE.Mesh[]>(),unit=new THREE.BoxGeometry();
 for(const node of group.children.slice()){
   if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh||node.userData.landmarkId)continue;
   const geo=node.geometry;
   if(geo!==trunkGeo&&geo!==crownGeo&&!(geo instanceof THREE.BoxGeometry))continue;
   if(geo instanceof THREE.BoxGeometry){
     node.scale.set(geo.parameters.width,geo.parameters.height,geo.parameters.depth);
     node.geometry=unit;geo.dispose();
   }
   node.updateMatrix();
   const key=node.geometry.uuid+node.material.uuid;
   const batch=batches.get(key)??[];batch.push(node);batches.set(key,batch);group.remove(node);
 }
 for(const batch of batches.values()){
   const mesh=new THREE.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);
   batch.forEach((node,i)=>mesh.setMatrixAt(i,node.matrix));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
 let disposed=false;return {group,spawn:{x:0,z:29},bounds:{minX:-53,maxX:53,minZ:-36,maxZ:52},focus:new THREE.Vector3(0,4,-3),camera:{position:new THREE.Vector3(39,32,58),target:new THREE.Vector3(0,4,-3)},collisionBoxes,update(time){stones.forEach((stone,i)=>{stone.rotation.y=time*.35+i;stone.position.y=1.35+Math.sin(time*1.35+i)*.11;});},dispose(){if(disposed)return;disposed=true;const geos=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();group.traverse(o=>{const m=o as THREE.Mesh;if(m instanceof THREE.InstancedMesh)m.dispose();if(m.geometry)geos.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>materials.add(x))});geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
