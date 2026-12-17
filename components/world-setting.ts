import * as THREE from 'three';
import {treeShadows} from './daylight-craft';
import type {WorldId} from '../lib/worlds';

// A low, broken horizon around the walkable area. Keep the low-detail scenery in
// large masses so that the playable buildings are the first things you notice.
export function createWorldSetting(world:WorldId){
  const group=new THREE.Group();
  group.name='Layers of morning mist';
  const school=world==='school',jd=world==='jd';
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const gradient=ctx.createLinearGradient(0,0,0,128);
  gradient.addColorStop(0,school?'#feeacb':jd?'#eabf9e':'#c0dfe9');
  gradient.addColorStop(.46,'#faf4e7');
  gradient.addColorStop(1,school?'#88af9d':jd?'#ad8580':'#6b9caf');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,128);
  const environment=new THREE.CanvasTexture(canvas);
  environment.mapping=THREE.EquirectangularReflectionMapping;
  environment.colorSpace=THREE.SRGBColorSpace;
  let seed=505;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const centreZ=jd?-47:0;
  const matte=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:1});
  if(jd){
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),matte('#f0d6b9'));
    floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;floor.position.y=-.25;group.add(floor);
  }
  const d=new THREE.Object3D(),colour=new THREE.Color();
  const roots:number[][]=[];
  const clumps:Array<[THREE.Matrix4,THREE.Color]>=[],stems:typeof clumps=[],trees:typeof clumps=[],houses:typeof clumps=[];
  const place=(list:typeof clumps,color:string,x:number,y:number,z:number,w:number,h:number,depth:number,angle=0)=>{
    d.position.set(x,y,z);d.scale.set(w,h,depth);d.rotation.set(0,angle,0);
    d.updateMatrix();list.push([d.matrix.clone(),colour.set(color).clone()]);
  };
  const palette=school?['#7fa899','#9dbda0','#aacbaf','#c2cfa6']:jd?
    ['#c48872','#ddb08b','#ecbe99','#d79877']:['#86adbe','#a2c5ce','#749eb0','#9bb8c3'];
  // Paint small stands of poplars and clumps of scrub along winding contour lines.
  function copse(x:number,z:number,scale:number){
    const h=(3.4+rand()*4.8)*scale;
    const r=h*(.20+rand()*.15),color=palette[Math.floor(rand()*4)];
    const thin=rand()>.63;
    place(stems,jd?'#ae7764':'#ad9476',x,h*.27,z,.054*h,h*.62,.054*h);
    place(trees,color,x,h*.74,z,r*(thin?.78:1.21),h*(thin?.52:.39),r*(thin?.78:1.21),rand()*6.28);
    if(!thin)place(clumps,color,x-r*.77,h*.62,z+r*.38,r*.85,h*.25,r*.86);
    if(jd)roots.push([x,-.20,z,h*1.42]);
  }
  if(jd){
    for(let i=0;i<95;i++){
      const a=i*2.39996,cs=Math.cos(a),sn=Math.sin(a);
      const x=cs*147,z=centreZ+sn*206;
      // Stagger the tree line outside the bounds, including the corners.
      for(let j=0;j<8;j++){
        const px=x+rand()*84-42,pz=z+rand()*92-46;
        if(Math.abs(px)<84&&Math.abs(pz-centreZ)<126)continue;
        copse(px,pz,1.00+rand()*.84);
      }
    }
    for(let i=0;i<76;i++){
      const angle=i*2.39996,x=Math.cos(angle),z=Math.sin(angle);
      const r=1/Math.max(Math.abs(x)/89,Math.abs(z)/136);
      for(let j=0;j<4;j++){
        const px=x*r+rand()*14-7,pz=z*r+centreZ+rand()*14-7;
        copse(px,pz,.74+rand()*.79);
      }
    }
    for(let i=0;i<45;i++){
      const a=i*2.39996,x=Math.cos(a)*212,z=centreZ+Math.sin(a)*281;
      const r=24+rand()*28;
      if(z<-68||Math.abs(x)>125)place(clumps,i%2?'#dca583':'#d29c84',x,-2,z,r,9+rand()*19,r*1.35,a);
      // Keep a few distant, softly stepped silhouettes of the city.
      if(i%4===0)for(let j=0;j<3;j++){
        const px=x+17*j,h=21+rand()*29;
        place(houses,j===1?'#c5a7a0':'#c39989',px,h/2,z,15,h,19);
        place(houses,'#f9dec8',px,h,z,16,1,20);
      }
    }
  }else if(school){
    for(let i=0;i<172;i++){
      const a=i*2.39996,r=52+rand()*27;
      const x=r*Math.cos(a),z=r*Math.sin(a);
      if(z>0&&Math.abs(x)<24)continue;
      copse(x,z,.60+rand()*.59);
      if(i%10===0&&z<20)place(clumps,'#9cbea8',x,-1,z-8,15,7,11,a);
    }
  }else{
    for(let j=0;j<8;j++){
      const a=j*2.4,r=148+rand()*87;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      place(clumps,'#94b9bf',x,-6,z,31,10,19,a);
      for(let i=0;i<8;i++)copse(x+rand()*18-9,z+rand()*9-4,.83);
    }
  }
  const draw=(list:typeof clumps,shape:THREE.BufferGeometry)=>{
    if(!list.length){shape.dispose();return;}
    const batch=new THREE.InstancedMesh(shape,matte('white'),list.length);
    list.forEach(([matrix,tint],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,tint);});
    batch.castShadow=jd&&list===trees;batch.receiveShadow=list===trees;group.add(batch);
  };
  draw(clumps,new THREE.IcosahedronGeometry(1,0));
  draw(trees,new THREE.IcosahedronGeometry(1,0));
  draw(stems,new THREE.CylinderGeometry(.72,1.1,1,5));
  draw(houses,new THREE.BoxGeometry());
  if(jd)treeShadows(group,roots);
  // Two soft-edged, overlapping hills at the horizon. Vertex colour fades into
  // the same haze as the ground, also at a low camera angle.
  for(let layer=0;layer<(school?2:1);layer++){
    const near=school?['#adc8bb','#efceaf']:jd?['#eed4c1','#e4c3b6']:['#a2c6d2','#c4dce2'];
    const topColor=new THREE.Color(near[layer]),baseColor=new THREE.Color(school?'#f7e2cb':jd?'#f8e6da':'#d7edf3');
    const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
    const radius=(school?105:jd?471:347)*(1+layer*.41);
    for(let i=0;i<=144;i++){
      const a=i*Math.PI/72,x=radius*Math.cos(a),z=centreZ+radius*Math.sin(a);
      const valley=school&&layer===1?.096*Math.exp(-Math.pow((a-4.19)/.31,2)):0;
      const y=radius*((school?.105:.077)+layer*.047+.034*Math.cos(a*7+layer)+.024*Math.sin(13*a+layer*3)+.01*Math.cos(a*27)-valley);
      vertices.push(x,-.1*radius,z,x,y,z);colors.push(...baseColor.toArray(),...topColor.toArray());
      const k=i*2;if(i<144)indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);
    const ridge=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,fog:!school}));
    ridge.name='Distant contour';group.add(ridge);
  }
  if(school){
    const skyLight=new THREE.Mesh(new THREE.PlaneGeometry(46,46),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:`varying vec2 p;void main(){
        p=uv-.5;vec4 pt=modelViewMatrix[3];pt.xy+=position.xy;
        gl_Position=projectionMatrix*pt;
      }`,
      fragmentShader:`varying vec2 p;void main(){
        float d=length(p);float core=1.-smoothstep(.124,.128,d);
        gl_FragColor=vec4(mix(vec3(1.,.80,.53),vec3(1.,.977,.837),core),
          .94*core+.43*exp(-d*d*18.)*(1.-smoothstep(.39,.50,d)));
        #include <colorspace_fragment>
      }`
    }));
    skyLight.position.set(-79,26,-138);skyLight.name='Sun on the ridge';group.add(skyLight);
  }
  let disposed=false;
  return {group,environment,dispose(){
    if(disposed)return;
    disposed=true;
    const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
    group.traverse(o=>{
      const m=o as THREE.Mesh;
      if(m.geometry)geos.add(m.geometry);
      if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>mats.add(x));
      if(m instanceof THREE.InstancedMesh)m.dispose();
    });
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());environment.dispose();
  }};
}
