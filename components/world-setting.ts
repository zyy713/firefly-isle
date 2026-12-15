import {finishSurface} from './daylight-craft';
import * as THREE from 'three';
import type {WorldId} from '../lib/worlds';
export function createWorldSetting(world:WorldId){
 const group=new THREE.Group();group.name='A little context beyond the campus';const warm=world==='school';const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const ctx=canvas.getContext('2d')!;const gradient=ctx.createLinearGradient(0,0,0,512);gradient.addColorStop(0,warm?'#cbbda8':'#91b8d3');gradient.addColorStop(.42,warm?'#ffedcf':'#e9f5f5');gradient.addColorStop(.57,'#abbfbf');gradient.addColorStop(1,'#587c83');ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512);for(let i=0;i<17;i++){const x=i*69-20;ctx.fillStyle=i%3?'rgba(245,253,250,.25)':'rgba(69,108,126,.23)';ctx.fillRect(x,145+(i%4)*16,23+(i%3)*13,148+(i%5)*8);}const glow=ctx.createRadialGradient(720,130,0,720,130,150);glow.addColorStop(0,'rgba(255,249,218,.95)');glow.addColorStop(.2,'rgba(255,250,230,.5)');glow.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=glow;ctx.fillRect(500,0,500,350);const environment=new THREE.CanvasTexture(canvas);environment.mapping=THREE.EquirectangularReflectionMapping;environment.colorSpace=THREE.SRGBColorSpace;
 const leafMats=(warm?['#6c8444','#798e49','#4c703c']:['#48755d','#62825a','#4b745d']).map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));const bark=new THREE.MeshStandardMaterial({color:'#8b8170',roughness:1});const crown=new THREE.IcosahedronGeometry(1,1),trunk=new THREE.CylinderGeometry(.23,.34,1,7);let seed=5019;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646};
 const treeMatrices:Array<THREE.Matrix4[]>=[[],[],[],[]],dummy=new THREE.Object3D();
 const tree=(x:number,z:number,h:number)=>{dummy.position.set(x,h*.35,z);dummy.scale.set(1,h*.7,1);dummy.updateMatrix();treeMatrices[0].push(dummy.matrix.clone());for(let j=0;j<5;j++){const a=j*2.4;dummy.position.set(x+Math.cos(a)*h*.15,h*(.65+j*.035),z+Math.sin(a)*h*.15);dummy.scale.set(h*.25,h*.27,h*.23);dummy.updateMatrix();treeMatrices[1+j%3].push(dummy.matrix.clone());}};
 const base=world==='tencent'?-260:world==='jd'?-280:-110,span=world==='jd'?260:world==='tencent'?280:115;
 if(world==='jd'){const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),finishSurface(new THREE.MeshStandardMaterial({color:'#91aa80',roughness:1}),'lawn'));ground.rotation.x=-Math.PI/2;ground.position.y=-.35;group.add(ground);}
 if(world==='tencent'){const bank=new THREE.Mesh(new THREE.CircleGeometry(480,96),new THREE.MeshStandardMaterial({color:'#93aa8e',roughness:1}));bank.rotation.x=-Math.PI/2;bank.scale.y=.42;bank.position.set(0,-.08,-471);group.add(bank);}
 // Beyond the paths, layered groves and a quieter urban fringe give the
 // landmarks a setting while keeping the surrounding blocks out of the way.
 const wallCanvas=document.createElement('canvas');wallCanvas.width=wallCanvas.height=256;
 const fac=wallCanvas.getContext('2d')!;
 fac.fillStyle=warm?'#c39272':'#9aadb2';fac.fillRect(0,0,256,256);
 for(let floor=0;floor<9;floor++)for(let col=0;col<14;col++){
   fac.fillStyle=rnd()<.13?'#d4c399':rnd()<.5?'#627f86':'#6c8994';
   fac.fillRect(3+col*18,12+floor*27,15,18);
   fac.fillStyle='#aec1c4';fac.fillRect(3+col*18,12+floor*27,15,3);
 }
 const cityMap=new THREE.CanvasTexture(wallCanvas);cityMap.colorSpace=THREE.SRGBColorSpace;
 const facMat=new THREE.MeshStandardMaterial({map:cityMap,roughness:.7});
 const roofMat=new THREE.MeshStandardMaterial({color:'#bfc5bf'});
 const roads=new THREE.MeshStandardMaterial({color:'#88928b'});
 const boxGeo=new THREE.BoxGeometry();
 const city:THREE.Matrix4[]=[],roofs:THREE.Matrix4[]=[],streets:THREE.Matrix4[]=[];
 const add=(list:THREE.Matrix4[],x:number,y:number,z:number,w:number,h:number,d:number)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();list.push(dummy.matrix.clone());
 };
 const block=(x:number,z:number,w:number,h:number,d:number)=>{
   add(city,x,h/2-.20,z,w,h,d);add(roofs,x,h-.16,z,w+.38,.31,d+.38);
   add(roofs,x+w*.18,h+.56,z-d*.15,w*.31,1.24,d*.32);
 };
 if(world==='jd'){
   for(const side of [-1,1]){
     add(streets,side*116,-.3,-40,7,.04,430);
     add(streets,0,-.29,-48+side*154,500,.042,7);
     for(let i=0;i<12;i++){
       const z=-246+i*36;
       if(Math.abs(z-106)<16||Math.abs(z+202)<16)continue;
       block(side*(135+rnd()*12),z,20+rnd()*12,9+rnd()*17,17+rnd()*9);
       if(i%3!==0)block(side*(186+rnd()*23),z,26+rnd()*15,12+rnd()*17,23);
     }
     for(let i=0;i<11;i++)block(-195+39*i,-47+side*(189+rnd()*14),19+rnd()*12,9+rnd()*17,24);
     for(let i=0;i<76;i++){
       const z=-219+i*4.72;
       tree(side*(108+rnd()*2.5),z,4+rnd()*4.5);
       if(i%3===0)tree(side*(92+rnd()*7),z,3.3+rnd()*2.9);
       tree(-177+i*4.7,-47+side*(148+rnd()*2.5),3.7+rnd()*4);
     }
   }
 }else if(warm){
   for(let i=0;i<11;i++)block(-116+i*24,-105-rnd()*19,21,8+rnd()*6,19);
   for(let i=0;i<4;i++)block((i%2?1:-1)*95,-64+i*30,16,7+rnd()*6,23);
 }else{
   for(let i=0;i<30;i++)block(-285+20*i,-316-rnd()*42,10+8*rnd(),13+rnd()*39,18);
 }
 for(const [list,m] of [[city,facMat],[roofs,roofMat],[streets,roads]] as const){
   if(!list.length)continue;
   const mesh=new THREE.InstancedMesh(boxGeo,m,list.length);
   list.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.receiveShadow=true;group.add(mesh);
 }
 if(world!=='tencent'){
   const count=warm?350:650;
   for(let i=0;i<count;i++){
     const angle=rnd()*Math.PI*2;
     const r=warm?55+rnd()*40+Math.sin(angle*8)*8:118+rnd()*39;
     const x=Math.cos(angle)*r,z=Math.sin(angle)*r*(warm?1:1.41)-(warm?0:47);
     if(!warm&&(Math.abs(x)>111||Math.abs(z+47)>147))continue;
     tree(x,z,3.2+rnd()*(warm?6.2:6.4));
   }
 }else for(let i=0;i<100;i++)tree((rnd()-.5)*480,base-36-rnd()*26,3.5+rnd()*6.5);
 // Background trees share four draw calls while retaining every original
 // transform and leaf colour. Their generation consumes the same seeded values.
 treeMatrices.forEach((matrices,index)=>{const trees=new THREE.InstancedMesh(index===0?trunk:crown,index===0?bark:leafMats[index-1],matrices.length);trees.name=index===0?'Distant context tree trunks':`Distant context leaf canopy ${index}`;matrices.forEach((matrix,i)=>trees.setMatrixAt(i,matrix));trees.instanceMatrix.needsUpdate=true;trees.computeBoundingSphere();group.add(trees);});
 // Two distant contours replace the straight join between sky and ground.
 if(warm){
   for(let layer=0;layer<2;layer++){
     const vertices:number[]=[],indices:number[]=[];
     const radius=143+layer*39;
     for(let i=0;i<=180;i++){
       const a=i*Math.PI/90;
       const y=20+layer*13+Math.sin(a*4.0+layer*2)*7+Math.cos(a*11.+layer)*3+Math.sin(a*23.)*1.75+Math.sin(a*44.)*.8;
       const x=radius*Math.cos(a),z=radius*Math.sin(a);
       vertices.push(x,-2,z,x,y,z);
       const k=i*2;if(i<180)indices.push(k,k+1,k+2,k+1,k+3,k+2);
     }
     const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
     const hills=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:layer?'#bb9082':'#957d70',side:THREE.DoubleSide,toneMapped:false}));
     hills.name='Distant contours in sunset haze';group.add(hills);
   }
 }
 const boats:THREE.Group[]=[];if(world==='tencent')for(const [x,z]of [[-130,-65],[150,-125]]){const boat=new THREE.Group();boat.position.set(x,-.12,z);const hull=new THREE.Mesh(new THREE.CapsuleGeometry(.9,4,3,10),new THREE.MeshStandardMaterial({color:'#f0eee2',roughness:.5}));hull.rotation.x=Math.PI/2;hull.scale.y=.36;boat.add(hull);const mast=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,8,6),bark);mast.position.y=4;boat.add(mast);const sailGeo=new THREE.BufferGeometry();sailGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,1,0,0,7.8,0,3.3,1,0],3));sailGeo.computeVertexNormals();boat.add(new THREE.Mesh(sailGeo,new THREE.MeshStandardMaterial({color:'#f3efe0',roughness:.8,side:THREE.DoubleSide})));group.add(boat);boats.push(boat);}
 let disposed=false;
 return {group,environment,update(t:number){boats.forEach((b,i)=>{b.rotation.z=Math.sin(t*.31+i)*.025;b.position.y=-.12+Math.sin(t*.47+i)*.08})},dispose(){if(disposed)return;disposed=true;const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();group.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)geos.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>mats.add(x));if((m as THREE.InstancedMesh).isInstancedMesh)(m as THREE.InstancedMesh).dispose();});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());cityMap.dispose();environment.dispose();}};
}
