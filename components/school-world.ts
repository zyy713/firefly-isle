import {schoolArt} from '../lib/school-art';
import * as THREE from 'three';
import {WORLD_LANDMARKS} from '../lib/world-landmarks';
import type {WorldModel} from './other-world-models';
export function createSchoolWorld():WorldModel{
 const group=new THREE.Group();group.name='Sunset campus landmark in an open meadow';const textures:THREE.Texture[]=[];
 const mat=(color:string,r=.8)=>new THREE.MeshStandardMaterial({color,roughness:r});const stone=mat('#e7d1a1'),cream=mat('#f5e8c9'),red=mat('#91554a'),paving=mat('#d9d7c6'),gold=mat('#b99945',.45),wood=mat('#a27549'),green=mat('#7fa75d');
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const cylinder=(r:number,h:number,x:number,y:number,z:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,64),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const grassMat=mat('#95b96d');grassMat.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=(modelMatrix*vec4(position,1.)).xyz;');shader.fragmentShader='varying vec3 vGround;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat grain=fract(sin(dot(floor(vGround.xz*38.),vec2(71.7,29.3)))*43758.54);diffuseColor.rgb*=.88+.17*grain+.045*sin(vGround.x*.4)*cos(vGround.z*.38);');};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(2200,2200),grassMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.07;ground.receiveShadow=true;ground.name='Unbroken short green grass without a diorama edge';group.add(ground);
 const collisionBoxes:Array<{minX:number;maxX:number;minZ:number;maxZ:number}>=[];
 for(const [x,w,h,d,z] of [[0,13,15,7,-8],[-14,9,11,8,-6],[14,9,10.6,8,-6]]){box(w,h,d,x,h*.5,z,stone);box(w+.18,.25,d+.18,x,h+.1,z,cream);for(const xx of [-w/2,w/2])box(.16,.9,d+.12,x+xx,h+.55,z,cream);for(const zz of [-d/2,d/2])box(w,.9,.16,x,h+.55,z+zz,cream);box(w+.8,.28,d+.7,x,.14,z,red);collisionBoxes.push({minX:x-w/2-.3,maxX:x+w/2+.3,minZ:z-d/2-.3,maxZ:z+d/2+.3});}
 for(const x of [-8.9,8.9]){box(6.2,8.2,3.5,x,4.1,-7,red);for(let i=0;i<34;i++)box(.055,8.05,.15,x-3+i*.18,4.1,-5.16,wood);collisionBoxes.push({minX:x-3.2,maxX:x+3.2,minZ:-8.8,maxZ:-5});}
 const logo=document.createElement('canvas');logo.width=logo.height=768;const c=logo.getContext('2d')!;c.fillStyle='#f4edce';c.beginPath();c.arc(384,384,370,0,Math.PI*2);c.fill();c.strokeStyle='#b6983a';c.lineWidth=7;for(const r of [366,297]){c.beginPath();c.arc(384,384,r,0,Math.PI*2);c.stroke();}c.fillStyle='#8b7734';c.textAlign='center';c.textBaseline='middle';c.font='25px sans-serif';const label='COMMUNICATION UNIVERSITY OF CHINA';Array.from(label).forEach((ch,i)=>{c.save();c.translate(384,384);c.rotate(-Math.PI*.93+i/(label.length-1)*Math.PI*1.86);c.translate(0,-329);c.fillText(ch,0,0);c.restore()});c.font='40px sans-serif';c.fillText('中国传媒大学',384,714);
 for(const [i,color]of ['#c94632','#3e8051','#2f7b9a'].entries()){c.save();c.translate(384,388);c.rotate(i*Math.PI*2/3);c.beginPath();c.moveTo(0,-267);c.bezierCurveTo(45,-160,134,-31,32,35);c.bezierCurveTo(-33,66,-38,-61,0,-267);c.closePath();c.fillStyle=color;c.fill();c.lineWidth=6;c.stroke();c.restore();}
 const texture=new THREE.CanvasTexture(logo);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);const emblem=new THREE.Mesh(new THREE.CircleGeometry(4.25,80),new THREE.MeshBasicMaterial({map:texture}));emblem.position.set(0,9,-4.45);group.add(emblem);
 const text=(value:string,x:number,y:number,z:number,width:number,size=42)=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,1024,256);ctx.fillStyle='#65513a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`500 ${size}px sans-serif`;ctx.fillText(value,512,128);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;textures.push(map);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));mesh.position.set(x,y,z);group.add(mesh);};
 text('弘道崇德  经世致用',0,3.05,-4.44,11);text('立德敬业',-14,6,-1.94,7);text('博学竞先',-14,4.4,-1.94,7);for(let i=0;i<6;i++)text('传 媒 · 知 行 · 创 新',14,3.4+i*.75,-1.94,7,25);
 const path=new THREE.Shape();path.moveTo(-24,-1);path.bezierCurveTo(-21,13,-13,20,0,24);path.bezierCurveTo(17,23,24,13,24,-1);path.lineTo(18,-1);path.bezierCurveTo(13,14,1,20,-13,11);path.lineTo(-18,-1);path.closePath();const pathMesh=new THREE.Mesh(new THREE.ShapeGeometry(path,48),paving);pathMesh.rotation.x=-Math.PI/2;pathMesh.position.set(0,.01,0);pathMesh.receiveShadow=true;group.add(pathMesh);
 for(const [r,h,y]of [[8.8,.14,.07],[7.7,.14,.19],[6.7,.12,.30]])cylinder(r,h,2,y,9,paving);cylinder(5.8,.08,2,.4,9,cream);const memorial=box(6.3,1.4,.55,2,1.1,9,stone);memorial.rotation.z=.06;text('中国传媒大学',2,1.25,9.3,5.8,50);
 let seed=5197;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646};const trunkGeo=new THREE.CylinderGeometry(.18,.26,1,7),crownGeo=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<70;i++){const a=rnd()*6.28,r=25+rnd()*80,x=Math.cos(a)*r,z=Math.sin(a)*r,h=3+rnd()*4;if(z>0&&Math.abs(x)<21)continue;const trunk=new THREE.Mesh(trunkGeo,wood);trunk.scale.y=h*.65;trunk.position.set(x,h*.325,z);trunk.castShadow=true;group.add(trunk);for(let j=0;j<4;j++){const crown=new THREE.Mesh(crownGeo,green);crown.position.set(x+Math.sin(j*3)*h*.17,h*(.68+j*.065),z+Math.cos(j*3)*h*.14);crown.scale.setScalar(h*(.33-j*.025));crown.castShadow=true;group.add(crown);}}
 const bladeGeo=new THREE.BufferGeometry();bladeGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.025,0,0,.025,0,0,.015,.17,.03],3));bladeGeo.computeVertexNormals();const blades=new THREE.InstancedMesh(bladeGeo,new THREE.MeshStandardMaterial({color:'#92b567',side:THREE.DoubleSide,roughness:1}),18000),dummy=new THREE.Object3D();let n=0;for(let i=0;i<50000&&n<18000;i++){const x=(rnd()-.5)*140,z=(rnd()-.5)*125;if(Math.abs(x)<25&&z>-13&&z<25)continue;dummy.position.set(x,0,z);dummy.rotation.y=rnd()*6.28;dummy.scale.setScalar(.7+rnd()*.9);dummy.updateMatrix();blades.setMatrixAt(n++,dummy.matrix);}blades.count=n;group.add(blades);
 for(const x of [-12,12])for(const z of [1,18]){box(3,.15,.65,x,.65,z,wood);for(const side of [-1,1])box(.12,.6,.55,x+side,z===1?.3:.3,z,cream);}
 collisionBoxes.push({minX:-1.6,maxX:5.6,minZ:8.5,maxZ:9.6});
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
 let disposed=false;return {group,spawn:{x:0,z:29},bounds:{minX:-53,maxX:53,minZ:-36,maxZ:52},focus:new THREE.Vector3(0,4,-3),camera:{position:new THREE.Vector3(39,32,58),target:new THREE.Vector3(0,4,-3)},collisionBoxes,update(time){stones.forEach((stone,i)=>{stone.rotation.y=time*.35+i;stone.position.y=1.35+Math.sin(time*1.35+i)*.11;});},dispose(){if(disposed)return;disposed=true;const geos=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();group.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)geos.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>materials.add(x))});geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
