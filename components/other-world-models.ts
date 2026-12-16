import {finishSurface,officeGlass,treeShadows,leafSprays} from './daylight-craft';
import * as THREE from 'three';
import { CAMPUS4_PHOTOS } from '../lib/campus-photos';
import { createDaylightWater } from './daylight-water';

export type WorldModel = {
  group: THREE.Group;
  spawn: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  focus: THREE.Vector3;
  camera: { position: THREE.Vector3; target: THREE.Vector3 };
  update: (time: number) => void;
  dispose?: () => void;
  collisionBoxes?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  isWalkable?: (x: number, z: number) => boolean;
  photoGallery?: {
    exhibits: Array<{ group: THREE.Group; image: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; index: number }>;
    arrival: { x: number; z: number };
    camera: { position: THREE.Vector3; target: THREE.Vector3 };
  };
};
type Box = NonNullable<WorldModel['collisionBoxes']>[number];
type Batch = { geometry: THREE.BufferGeometry; material: THREE.Material; matrices: THREE.Matrix4[]; cast: boolean };
const V = (x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const standard=(color:string,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});

class Campus {
  group = new THREE.Group();
  collisions: Box[] = [];
  private batches = new Map<string,Batch>();
  private dummy = new THREE.Object3D();
  private unit = new THREE.BoxGeometry(1,1,1);
  private treeTrunk = new THREE.CylinderGeometry(1,1.35,1,6);
  private treeCrown = new THREE.IcosahedronGeometry(1,1);
  private treeRoots:number[][]=[];
  private gardenTime={value:0};
  readonly cream=standard('#eeeee3');
  readonly pale=standard('#d6dedc');
  readonly glass=standard('#82aab5',.25,.3);
  readonly darkGlass=standard('#4b788e',.22,.32);
  readonly lawn=finishSurface(standard('#89ac61'),'lawn');
  readonly trees=finishSurface(standard('#547d45'),'leaves');
  readonly wood=standard('#aa8664');
  readonly trunk=standard('#8a7962');
  readonly paving=finishSurface(standard('#cac6b6'),'limestone');
  readonly road=finishSurface(standard('#697379'),'road');
  readonly white=standard('#faf9ee');
  readonly red=standard('#dc4040');
  box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,cast=true){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;this.group.add(mesh);return mesh;
  }
  batch(key:string,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,ry=0,cast=true){
    let b=this.batches.get(key);if(!b){b={geometry,material,matrices:[],cast};this.batches.set(key,b);}
    this.dummy.position.set(x,y,z);this.dummy.rotation.set(0,ry,0);this.dummy.scale.set(sx,sy,sz);this.dummy.updateMatrix();b.matrices.push(this.dummy.matrix.clone());
  }
  bar(key:string,w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,ry=0,cast=true){this.batch(key,this.unit,m,x,y,z,w,h,d,ry,cast);}
  tree(x:number,z:number,height=4.2){
    this.treeRoots.push([x,.135,z,height]);
    this.batch('trunks',this.treeTrunk,this.trunk,x,height*.32,z,.18,height*.64,.18);
    for(let j=0;j<7;j++){const angle=j*2.4+(x+z)*.13,r=height*(j<3?.15:.20),size=height*(.28+(j%3)*.025);this.batch(j%2?'crowns':'crown-inner',this.treeCrown,this.trees,x+Math.cos(angle)*r,height*(.67+(j%3)*.075),z+Math.sin(angle)*r,size,size*(.94+j*.03),size*.92,angle);}
    for(const side of [-1,1])this.bar('tree-branches',.10,height*.30,.10,x+side*.15,height*.52,z,this.trunk,side*.4);
  }
  hedge(x:number,z:number,w:number,d:number){this.bar('hedges',w,.65,d,x,.35,z,this.trees);}
  path(points:Array<[number,number]>,width:number,m=this.paving,y=.035){
    for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1];this.bar(`paths-${m.uuid}`,width,.07,Math.hypot(dx,dz)+.1,(a[0]+b[0])/2,y,(a[1]+b[1])/2,m,Math.atan2(dx,dz),false);}
  }
  curve(points:Array<[number,number]>,width:number,m=this.paving,closed=false){const curve=new THREE.CatmullRomCurve3(points.map(p=>V(p[0],0,p[1])),closed);this.path(curve.getPoints(points.length*7).map(p=>[p.x,p.z]),width,m);return curve;}
  bench(x:number,z:number,ry=0){
    this.bar('bench-seats',2.2,.14,.56,x,.58,z,this.wood,ry);this.bar('bench-backs',2.2,.42,.1,x+Math.sin(ry)*.28,.88,z+Math.cos(ry)*.28,this.wood,ry);
    for(const s of [-.76,.76])this.bar('bench-legs',.12,.55,.45,x+Math.cos(ry)*s,.28,z-Math.sin(ry)*s,this.pale,ry);
  }
  planter(x:number,z:number,r=1.6){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.35,12),this.cream);mesh.position.set(x,.18,z);mesh.receiveShadow=true;this.group.add(mesh);this.tree(x,z,3.2);}
  lamp(x:number,z:number){this.bar('lamp-poles',.09,3.2,.09,x,1.6,z,this.pale);this.bar('lamp-tops',.7,.12,.38,x,3.2,z,this.white);}
  bollard(x:number,z:number){this.bar('garden-bollards',.16,.65,.16,x,.325,z,this.pale);this.bar('garden-bollard-lenses',.18,.08,.18,x,.57,z,this.white);}
  flowers(x:number,z:number,w:number,d:number,count:number){
    const blade=new THREE.BufferGeometry(),points:number[]=[];
    for(let i=0;i<4;i++){const a=i*Math.PI*.77,dx=Math.cos(a)*.055,dz=Math.sin(a)*.055,h=.48+(i%3)*.14;
      points.push(-dx,0,-dz,dx,0,dz,dx*.35+.10,h*.57,dz*.35,dx*.35+.10,h*.57,dz*.35,dx,0,dz,.18,h,0);}
    blade.setAttribute('position',new THREE.Float32BufferAttribute(points,3));blade.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({color:'#85a77a',roughness:1,side:THREE.DoubleSide});
    mat.onBeforeCompile=shader=>{shader.uniforms.uGardenTime=this.gardenTime;shader.vertexShader='uniform float uGardenTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 root=instanceMatrix[3].xz;transformed.x+=sin(uGardenTime*.72+root.x*.37+root.y*.29)*.055*pow(max(position.y,0.),2.);');};
    // Fine stems fill each planting bed, then taper towards its edges.
    const mesh=new THREE.InstancedMesh(blade,mat,count);mesh.name='Fine layered ornamental meadow';
    const color=new THREE.Color();let seed=Math.round((x+200)*717+(z+200)*319);const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
    for(let i=0;i<count;i++){const px=(rnd()-.5)*w,pz=(rnd()-.5)*d,edge=Math.min(1-Math.abs(px)/(w*.5),1-Math.abs(pz)/(d*.5));
      this.dummy.position.set(x+px,.12,z+pz);this.dummy.rotation.set(0,rnd()*6.28,0);this.dummy.scale.setScalar((.5+rnd()*.65)*(.35+.65*THREE.MathUtils.smoothstep(edge,0,.28)));this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);
      color.setHSL(.23+rnd()*.13,.25+rnd()*.13,.23+rnd()*.12);mesh.setColorAt(i,color);}
    mesh.receiveShadow=true;this.group.add(mesh);
    for(let i=0;i<Math.round(w*d/6);i++){const px=x+(rnd()-.5)*w,pz=z+(rnd()-.5)*d;
      this.batch('garden-flower-heads',this.treeCrown,this.cream,px,.54+rnd()*.22,pz,.09,.07,.09,rnd()*6.28,false);}
  }
  update(t:number){this.gardenTime.value=t;}
  collision(x:number,z:number,w:number,d:number){this.collisions.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});}
  text(text:string,color:string,w:number,h:number,x:number,y:number,z:number,ry=0){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,1024,256);ctx.fillStyle=color;ctx.font='bold 150px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,139,990);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=ry;this.group.add(mesh);return mesh;
  }
  finish(){treeShadows(this.group,this.treeRoots);leafSprays(this.group,this.treeRoots);for(const [key,b] of this.batches){const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.matrices.length);b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=key;mesh.castShadow=b.cast;mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;this.group.add(mesh);}this.batches.clear();}
  dispose(){const geo=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();this.group.traverse(o=>{const m=o as THREE.Mesh;if(m instanceof THREE.InstancedMesh)m.dispose();if(m.geometry)geo.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(p=>{mats.add(p);const map=(p as THREE.MeshStandardMaterial).map;if(map)textures.add(map);});});geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
}

function jdVolume(c:Campus,g:THREE.Group,x:number,z:number,w:number,d:number,h:number,y:number,glass:THREE.Material,ry=0){
  const geo=new THREE.BoxGeometry(w,h,d),uv=geo.getAttribute('uv');
  const floors=Math.max(2,Math.round(h/1.55)),storey=h/floors;
  for(let i=0;i<uv.count;i++){
    const face=Math.floor(i/4),horizontal=face<2?d:w;
    uv.setXY(i,uv.getX(i)*Math.round(horizontal/1.34),uv.getY(i)*floors);
  }
  const mesh=new THREE.Mesh(geo,glass);mesh.position.set(x,y+h/2,z);mesh.rotation.y=ry;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
  const cap=c.box(w+.22,.22,d+.22,x,y+h+.1,z,c.cream);cap.rotation.y=ry;g.add(cap);
  // Narrow shadow gaps separate the silver bands from the glass.
  for(let floor=2;floor<floors;floor+=4){
    const at=y+storey*floor;
    c.bar('jd-metal-sill',w+.24,.135,d+.24,x,at+.21,z,c.pale,ry,false);
    c.bar('jd-smoke-gap',w+.115,.175,d+.115,x,at-.27,z,c.darkGlass,ry,false);
  }
  if(y>.5)c.bar('jd-bridge-soffit',w+.03,.13,d+.03,x,y-.018,z,c.darkGlass,ry,false);
  if(y<1){
    c.collision(x,z,w,d);
    // Brushed alloy louvers along the podium, interrupted by the entrance.
    for(let j=0;j<4;j++){
      const level=.54+j*.51;
      const length=w*.35;
      for(const side of [-1,1]){
        c.bar('plinth-louvers',length,.32,.17,x+side*(w-length)*.5,level,z+d*.5+.04,c.pale,ry,false);
        c.bar('plinth-louvers',.17,.32,d+.15,x+side*(w*.5+.035),level,z,c.pale,ry,false);
      }
      c.bar('plinth-louvers',w,.32,.17,x,level,z-d*.5-.04,c.pale,ry,false);
    }
    // Projecting canopy, slim bronze spandrel and glazed revolving-door bay.
    if(w>=18){
      c.bar('jd-entry-canopy',w*.36,.14,1.35,x,2.82,z+d/2+.64,c.pale);
      c.bar('jd-entry-underside',w*.35,.08,1.28,x,2.70,z+d/2+.64,c.darkGlass);
      for(const sign of [-1,1]){
        c.bar('jd-corner-bands',.15,h,.16,x+sign*(w/2-.10),h/2,z+d/2+.05,c.pale);
        c.bar('jd-parapet',.18,.30,d,x+sign*(w/2-.08),y+h+.36,z,c.pale);
        c.bar('jd-parapet',w,.30,.18,x,y+h+.36,z+sign*(d/2-.08),c.pale);
      }
      if(h>24.5&&x>0||h===30){
        for(const dx of [-3,0,3]){
          c.bar('jd-rooftop-plant',2.65,.61,2.25,x+dx,h+.53,z-3,c.pale);
          for(let slat=0;slat<7;slat++)c.bar('jd-hvac-grilles',2.22,.036,.112,x+dx,h+.852,z-3.78+slat*.245,c.darkGlass,0,false);
        }
      }
    }
    const entrance=c.box(w*.28,2.55,.075,x,1.30,z+d/2+.06,c.darkGlass);g.add(entrance);
    for(const dx of [-w*.14,0,w*.14])c.bar('jd-entry-frames',.065,2.58,.10,x+dx,1.3,z+d/2+.11,c.pale);
    c.bar('jd-door-handles',.035,.42,.06,x+.12,1.15,z+d/2+.17,c.cream);
  }
  return mesh;
}
function jdHelipad(c:Campus,g:THREE.Group,x:number,z:number,y:number,r=3.2){
  const pad=new THREE.Mesh(new THREE.CircleGeometry(r,64),standard('#91ac85'));
  pad.rotation.x=-Math.PI/2;pad.position.set(x,y,z);g.add(pad);
  const line=new THREE.Mesh(new THREE.RingGeometry(r*.83,r*.86,64),c.white);
  line.rotation.x=-Math.PI/2;line.position.set(x,y+.025,z);g.add(line);
  for(const dx of [-.55,.55])g.add(c.box(.13,.03,1.65,x+dx,y+.04,z,c.white,false));
  g.add(c.box(1.2,.03,.13,x,y+.04,z,c.white,false));
}
type JDConnection='corridor'|'top'|'bottom';
function jdRow(c:Campus,parent:THREE.Group,label:string,count:number,x:number,z:number,spacing:number,w:number,d:number,h:number,connection:JDConnection,glass:THREE.Material){
  const row=new THREE.Group();row.name=`JD campus ${parent.userData.campusNumber} ${label}`;row.userData.kind='jd-row';row.userData.connection=connection;row.userData.campusNumber=parent.userData.campusNumber;parent.add(row);
  const buildings:Array<{group:THREE.Group;x:number;z:number;w:number;d:number;h:number}>=[];
  for(let i=0;i<count;i++){
    const bx=x+(i-(count-1)/2)*spacing;
    const g=new THREE.Group();g.name=`${row.name} building ${i+1}`;g.userData.kind='jd-building';g.userData.campusNumber=parent.userData.campusNumber;g.userData.footprint={x:bx,z,w,d};row.add(g);
    // One straight rectangular prism per building: all corners align from the
    // ground to the roof, with no stepped cap, taper or diagonal footprint.
    jdVolume(c,g,bx,z,w,d,h,0,glass);
    buildings.push({group:g,x:bx,z,w,d,h});
  }
  const openings:Array<{x:number;z:number;w:number;d:number}>=[];
  for(let i=1;i<count;i++){
    const bx=(buildings[i-1].x+buildings[i].x)/2,gap=spacing-w;
    const link=new THREE.Group();link.name=`${row.name} ${connection} connection ${i}`;link.userData.kind='jd-connection';link.userData.connection=connection;link.userData.campusNumber=parent.userData.campusNumber;row.add(link);
    if(connection==='top'){
      // Wide, high bars connect the front and rear roof edges. Two real square
      // piers (or three in campus 1) remain visible below this continuous top.
      const depth=5.8,height=7.2,base=h-height;
      for(const side of [-1,1])jdVolume(c,link,bx,z+side*(d-depth)/2,gap+.12,depth,height,base,glass);
      openings.push({x:bx,z,w:gap-.12,d:d-depth*2});
      c.box(gap-.8,.06,d-depth*2-.5,bx,.03,z,c.lawn,false);
      c.path([[bx,z+d/2+2],[bx,z-d/2-2]],2.2);
      c.tree(bx-gap*.28,z-1.6,2.6);
    }else if(connection==='bottom'){
      // The base spans the full gap. The pair is separate above this low podium.
      jdVolume(c,link,bx,z,gap+.12,d,4.2,0,glass);
      link.userData.baseHeight=4.2;
    }else{
      jdVolume(c,link,bx,z,gap+.12,4.4,3.2,9.0,glass);
      link.userData.baseHeight=9.0;
    }
  }
  row.userData.roofOpenings=openings;
  return {group:row,buildings};
}


function jdLinkRows(c:Campus,parent:THREE.Group,first:ReturnType<typeof jdRow>,second:ReturnType<typeof jdRow>,glass:THREE.Material){
  // These wide wings fill the outer building width. Their outside face and
  // roof trim align with both endpoint facades; the ends overlap slightly.
  for(const index of [0,first.buildings.length-1]){
    const a=first.buildings[index],b=second.buildings[index];
    const nearer=a.z>b.z?a:b,further=a.z>b.z?b:a;
    const fromZ=further.z+further.d/2,toZ=nearer.z-nearer.d/2;
    const link=new THREE.Group();link.name=`JD campus ${parent.userData.campusNumber} cross-row bridge ${index===0?'west':'east'}`;
    link.userData.kind='jd-cross-row-bridge';link.userData.campusNumber=parent.userData.campusNumber;
    link.userData.connects=[a.group.name,b.group.name];parent.add(link);
    const width=Math.min(a.w,b.w);
    const outer=index===0?Math.min(a.x-a.w/2,b.x-b.w/2):Math.max(a.x+a.w/2,b.x+b.w/2);
    const centerX=outer+(index===0?width/2:-width/2);
    jdVolume(c,link,centerX,(fromZ+toZ)/2,width,toZ-fromZ+.4,3.2,9.0,glass);
  }
}

export function createJDWorld(): WorldModel {
  const c=new Campus();c.group.name='JD headquarters — square office rows on three separate street plots';
  const glass=officeGlass('city');
  c.darkGlass.color.set('#516580');
  c.pale.color.set('#ced7e1');
  c.cream.color.set('#f5f1e9');
  // The shared world setting supplies one continuous ground plane.
  c.paving.polygonOffset=true;c.paving.polygonOffsetFactor=-1;c.paving.polygonOffsetUnits=-2;
  const roadMarking=c.white.clone();roadMarking.polygonOffset=true;roadMarking.polygonOffsetFactor=-1;roadMarking.polygonOffsetUnits=-2;
  c.box(166,.8,246,0,-.5,-47,standard('#c7ccb9'),false);
  c.box(162,.10,242,0,-.04,-47,c.lawn,false);
  const makeCampus=(number:number,name:string,bounds:Box,tint:string)=>{
    const g=new THREE.Group();g.name=`JD campus ${number} — ${name}`;g.userData.kind='jd-campus';g.userData.campusNumber=number;g.userData.plotBounds=bounds;c.group.add(g);
    const w=bounds.maxX-bounds.minX,d=bounds.maxZ-bounds.minZ,x=(bounds.maxX+bounds.minX)/2,z=(bounds.maxZ+bounds.minZ)/2;
    g.add(c.box(w,.08,d,x,.015,z,finishSurface(standard(tint),'limestone'),false));
    for(const side of [-1,1]){
      c.bar('jd-plot-curbs',w,.12,.28,x,.07,z+side*d/2,c.cream);
      c.bar('jd-plot-curbs',.28,.12,d,x+side*w/2,.07,z,c.cream);
    }
    return g;
  };
  const campus1=makeCampus(1,'three corridor-linked + three top-linked',{minX:-55,maxX:55,minZ:-25,maxZ:55},'#dedbca');
  const campus2=makeCampus(2,'two top-linked + two bottom-linked',{minX:-55,maxX:55,minZ:-119,maxZ:-39},'#dce1d3');
  const campus4=makeCampus(4,'detached building at the next street corner',{minX:28,maxX:60,minZ:-158,maxZ:-131},'#e3e3d6');

  // The two main campuses have matching 110 x 80 plots on the same street
  // alignment. Campus 4 stays separate beyond the next cross street.
  c.path([[-68,-166],[68,-166],[68,61],[-68,61],[-68,-166]],6.4,c.road,.05);
  c.path([[-68,-32],[68,-32]],6.0,c.road,.05);
  c.path([[-68,-126],[68,-126]],6.0,c.road,.05);
  for(let x=-61;x<=61;x+=8)for(const z of [61,-32,-126,-166])c.bar('jd-lane-dashes',3.4,.02,.12,x,.105,z,roadMarking,0,false);
  for(let z=-159;z<57;z+=8)for(const x of [-68,68])c.bar('jd-lane-dashes',.12,.02,3.4,x,.105,z,roadMarking,0,false);
  for(const x of [-47,0,47])for(let i=-2;i<=2;i++)c.bar('jd-crosswalks',.5,.025,4.9,x+i*.85,.115,-32,roadMarking,0,false);
  for(const x of [0,44])for(let i=-2;i<=2;i++)c.bar('jd-crosswalks',.5,.025,4.9,x+i*.85,.115,-126,roadMarking,0,false);

  const front=jdRow(c,campus1,'front row',3,0,32,29,20,20,24,'corridor',glass);
  const rear=jdRow(c,campus1,'rear row',3,0,-9,29,20,23,30,'top',glass);
  jdLinkRows(c,campus1,front,rear,glass);
  // The front row remains three equal square footprints; only roof details differ.
  front.buildings.forEach((b,i)=>{
    const roofY=b.h+.27;
    if(i===0){
      const panel=c.box(18,.10,18,b.x,roofY,b.z,standard("#88afc8",.32,.32),false);b.group.add(panel);
      for(let line=0;line<5;line++){
        c.bar('jd-roof-grid',.11,.10,18,b.x-9+line*4.5,roofY+.1,b.z,c.white);
        c.bar('jd-roof-grid',18,.10,.11,b.x,roofY+.1,b.z-9+line*4.5,c.white);
      }
      c.text('京东','#f2342d',7.6,2.08,b.x,22.62,b.z+10.23);
    }else if(i===1){
      for(const dx of [-4.5,4.5])b.group.add(c.box(4.8,.5,3.4,b.x+dx,roofY+.25,b.z-4,c.pale,false));
      b.group.add(c.box(7.8,.18,6.4,b.x,roofY+.1,b.z+2,c.white,false));
    }else jdHelipad(c,b.group,b.x,b.z,roofY,3.6);
  });
  c.text('京东','#f2342d',7.4,2.02,30,27.45,2.75);
  // Campus 2 has the top-connected pair in front and the bottom-connected
  // pair behind it, following the corrected order in the user reference.
  const upper=jdRow(c,campus2,'front row',2,0,-62,50,28,20,28,'top',glass);
  const lower=jdRow(c,campus2,'rear row',2,0,-103,50,28,23,25,'bottom',glass);
  jdLinkRows(c,campus2,upper,lower,glass);
  jdHelipad(c,lower.buildings[0].group,lower.buildings[0].x,-103,25.28,3.0);
  c.text('京东','#f2342d',7.3,1.95,25,23.72,-91.26);

  const detached=new THREE.Group();detached.name='JD campus 4 single building';detached.userData.kind='jd-building';detached.userData.campusNumber=4;detached.userData.footprint={x:44,z:-145,w:20.5,d:19};campus4.add(detached);
  jdVolume(c,detached,44,-145,20.5,19,12.7,0,glass);
  detached.add(c.box(19.3,.18,17.8,44,12.99,-145,c.white,false));
  detached.add(c.box(7.8,.4,4.2,44,13.25,-146.5,c.pale,false));
  for(const dx of [-4.5,4.5])detached.add(c.box(2.4,.5,2.4,44+dx,13.3,-149.2,c.cream,false));
  c.text('京东','#f2342d',5.9,1.62,44,11.5,-135.25);

  // Three framed prints live in the forecourt of campus 4. Their image planes
  // keep each source aspect ratio; texture loading belongs to the client scene.
  const exhibits:NonNullable<WorldModel['photoGallery']>['exhibits']=[];
  CAMPUS4_PHOTOS.forEach((photo,index)=>{
    const x=44+(index-1)*7.4,z=-133.4;
    const frame=new THREE.Group();frame.name=`Campus 4 photo ${index+1}`;frame.userData.photoIndex=index;campus4.add(frame);
    frame.add(c.box(6.2,5.6,.18,x,3.35,z,c.cream));
    for(const side of [-1,1])frame.add(c.box(.12,.7,.12,x+side*2,.35,z,c.pale));
    const image=new THREE.Mesh(new THREE.PlaneGeometry(5.6,5.6*photo.height/photo.width),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));
    image.position.set(x,3.6,z+.12);frame.add(image);
    frame.add(c.text(`0${index+1}  ${photo.title}`,'#637d70',5.4,.45,x,1.02,z+.13));
    c.collision(x,z,6.2,.3);exhibits.push({group:frame,image,index});
  });
  campus4.add(c.text('4号园区 · 片刻存档','#648371',18,.85,44,6.9,-133.25));


  c.path([[-47,9],[48,9]],4.0);
  c.path([[-43,49],[43,49]],4.0);
  c.path([[0,69],[0,48],[14,45],[14,9],[14,-26]],3.2);
  c.path([[-47,49],[-47,-26]],2.4);
  c.path([[48,49],[48,-26]],2.4);
  c.path([[0,-38],[0,-82.5],[46,-82.5],[46,-120]],2.2);
  c.path([[-46,-82.5],[46,-82.5]],3.0);
  c.path([[44,-120],[44,-122]],2.0);
  c.path([[44,-130],[44,-135]],2.2);
  for(const p of [[-29,49,22,7],[29,49,22,7],[-27,9,23,7],[31,9,18,7],[0,-86,48,4],[44,-156,23,3]]){
    c.box(p[2],.10,p[3],p[0],.07,p[1],c.lawn,false);
    c.hedge(p[0],p[1]-p[3]/2,p[2],.5);
  }
  for(let z=-160;z<56;z+=5.8){c.tree(-61,z,3.4);c.tree(74,z,3.3);}
  for(let x=-51;x<=51;x+=5.5){
    if(Math.abs(x)>7)c.tree(x,55.4,3.5);
    if(Math.abs(x-13)>5)c.tree(x,-27,3.2);
    if(Math.abs(x-44)>5)c.tree(x,-121,2.8);
  }
  for(let x=-43;x<45;x+=7.5){if(Math.abs(x-14)>6)c.tree(x,9,3.0);if(Math.abs(x)>18)c.tree(x,47,3.3);}
  for(const z of [-156,-150,-138])c.tree(31,z,2.5);
  for(let i=0;i<11;i++){const x=-48+i*9.6;c.lamp(x,51.5);if(i%2===0)c.bench(x,48.5);}
  for(const p of [[-13,48],[13,48],[-45,19],[45,20],[-48,-82],[57,-133]])c.planter(p[0],p[1],1.4);
  for(const bed of [[-29,49,20,5],[29,49,20,5],[-27,9,21,5],[31,9,16,5],[0,-86,46,2.8],[44,-156,21,2.2]])c.flowers(bed[0],bed[1],bed[2],bed[3],Math.round(bed[2]*bed[3]*8));
  // Footpath joints, planted borders, bicycle stands and seating keep the
  // daytime campus as considered at walking distance as from the overview.
  for(const z of [46.5,50.5])for(let x=-45;x<46;x+=2.4)c.bar('jd-paving-joints',.025,.012,1.1,x,.094,z,c.pale,0,false);
  for(const z of [39,15,-44,-116])for(const x of [-51,51])c.bollard(x,z);
  for(let i=0;i<9;i++){
    const x=-46+i*.7;
    c.bar('jd-bicycle-stand-posts',.055,.65,.055,x,.33,41,c.pale);
    c.bar('jd-bicycle-stand-posts',.055,.65,.055,x,.33,41.9,c.pale);
    c.bar('jd-bicycle-stand-tops',.055,.055,.9,x,.66,41.45,c.pale);
  }
  for(let i=0;i<90;i++){
    const side=i%2?-1:1,x=side*(96+(i%7)*12.4),z=-260+(i*31)%430;
    c.tree(x,z,4.1+(i%5)*.47);
  }
  const sign=(parent:THREE.Group,number:number,x:number,z:number,subtitle:string,color:string,width=7.8)=>{
    const marker=c.box(width,2.25,.5,x,1.125,z,c.cream);parent.add(marker);c.collision(x,z,width,.5);
    parent.add(c.box(.17,2.05,.035,x-width/2+.4,1.15,z+.27,standard(color)));
    parent.add(c.text(`${number}号园区`,color,width-1.4,.9,x,1.48,z+.28));
    parent.add(c.text(subtitle,'#70867d',width-1.6,.36,x,.68,z+.29));
  };
  sign(campus1,1,-11,52,'三栋连廊 · 三栋顶部相连','#b96959');
  sign(campus2,2,-19,-40,'两栋顶部相连 · 两栋底部相连','#568ba4');
  sign(campus4,4,30.5,-132.6,'街角独栋','#879c59',4.4);
  c.box(.45,3.5,1.8,-6,1.75,62,c.red);c.text('JD','#fff6ea',1.4,.7,-6,2.8,62.92);
  c.box(11,.20,3.5,0,3.25,46,c.cream);for(const x of [-4.5,4.5])c.bar('jd-entry-posts',.18,3.25,.18,x,1.625,46,c.pale);
  c.finish();
  return {group:c.group,spawn:{x:0,z:65.5},bounds:{minX:-79,maxX:79,minZ:-166,maxZ:73},focus:V(0,9,-40),camera:{position:V(-114,155,188),target:V(0,8,-40)},collisionBoxes:c.collisions,photoGallery:{exhibits,arrival:{x:44,z:-130.4},camera:{position:V(44,10,-111),target:V(44,3,-133.4)}},update(t){c.update(t);},dispose:()=>c.dispose()};
}


const penguinCoast:Array<[number,number]>=[[-26,-42],[-8,-45],[14,-41],[32,-30],[39,-9],[38,22],[28,42],[8,48],[-18,46],[-36,29],[-40,2],[-37,-24]];
function inPolygon(x:number,z:number,points:Array<[number,number]>){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}return inside;}
function planShape(points:Array<[number,number]>){const s=new THREE.Shape();points.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));s.closePath();return s;}
function modelMesh(parent:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0,cast=true){const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function planSolid(parent:THREE.Group,points:Array<[number,number]>,depth:number,material:THREE.Material,y=0,bevel=.06){const geo=new THREE.ExtrudeGeometry(planShape(points),{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1});geo.rotateX(-Math.PI/2);return modelMesh(parent,geo,material,0,y,0);}
function horizontalRing(parent:THREE.Group,x:number,z:number,inner:number,outer:number,y:number,material:THREE.Material,start=0,length=Math.PI*2){const geo=new THREE.RingGeometry(inner,outer,80,1,start,length);geo.rotateX(-Math.PI/2);return modelMesh(parent,geo,material,x,y,z,false);}
function disk(parent:THREE.Group,x:number,z:number,r:number,h:number,y:number,material:THREE.Material){return modelMesh(parent,new THREE.CylinderGeometry(r,r,h,80),material,x,y+h/2,z);}
function annulus(parent:THREE.Group,x:number,z:number,inner:number,outer:number,h:number,y:number,material:THREE.Material){const s=new THREE.Shape();s.absarc(0,0,outer,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(hole);const geo=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:40,steps:1});geo.rotateX(-Math.PI/2);return modelMesh(parent,geo,material,x,y,z);}

function towerProfile(w:number,d:number,angle:number,t:number,organic:number){
  const ca=Math.cos(angle),sa=Math.sin(angle),ease=Math.pow(t,4);
  const roundedX=Math.sign(ca)*Math.pow(Math.abs(ca),.63)*w*.5;
  const roundedZ=Math.sign(sa)*Math.pow(Math.abs(sa),.63)*d*.5;
  const lobes=organic===2?.13*Math.cos(angle*2+.3)+.035*Math.sin(angle*3):.12*Math.cos(angle*3+.35)+.045*Math.sin(angle*4);
  const shape=1+ease*(organic?lobes:Math.sin(angle*2)*.025);
  const taper=1-.045*t+.022*Math.sin(t*Math.PI);
  return [roundedX*shape*taper+Math.sin(angle*2+t*3.0)*.10*t,roundedZ*shape*taper] as [number,number];
}
function roundedTower(c:Campus,label:string,x:number,z:number,w:number,d:number,h:number,organic:number,glazing:THREE.MeshStandardMaterial){
  const g=new THREE.Group();g.name=`Tencent tower ${label}`;g.userData.kind='tower';g.userData.roof=organic?'organic green':'pale rounded';g.position.set(x,0,z);c.group.add(g);
  const count=52,segments=count*2,levels=18,storeys=Math.round(h/1.58);
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  // Space the glazing by distance along the rounded facade so corners do not
  // stretch a single window into a wide stripe.
  const distance=[0],samples=360;
  let prev=towerProfile(w,d,0,.43,organic);
  for(let i=1;i<=samples;i++){
    const p=towerProfile(w,d,i/samples*Math.PI*2,.43,organic);
    distance.push(distance[i-1]+Math.hypot(p[0]-prev[0],p[1]-prev[1]));prev=p;
  }
  const angles=[0];let k=1;
  for(let i=1;i<=segments;i++){
    const s=i/segments*distance[samples];
    while(k<samples&&distance[k]<s)k++;
    angles.push((k-1+(s-distance[k-1])/(distance[k]-distance[k-1]))/samples*Math.PI*2);
  }
  for(let j=0;j<=levels;j++)for(let i=0;i<=segments;i++){
    const p=towerProfile(w,d,angles[i],j/levels,organic);
    pos.push(p[0],.12+j/levels*h,p[1]);uv.push(i/2,j/levels*storeys);
  }
  for(let j=0;j<levels;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+1,up=a+segments+1;idx.push(a,up,b,b,up,up+1);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(idx);geometry.computeVertexNormals();
  const n=geometry.getAttribute('normal');
  for(let j=0;j<=levels;j++){
    const a=j*(segments+1),b=a+segments;
    const normal=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
    n.setXYZ(a,normal.x,normal.y,normal.z);n.setXYZ(b,normal.x,normal.y,normal.z);
  }
  modelMesh(g,geometry,glazing);
  // Raised silver spines arc away from the glass at street level. Secondary
  // mullions are filtered within the material to stay soft from a distance.
  const fins:number[]=[],finIndices:number[]=[];
  for(let i=0;i<count;i+=4){
    const a=angles[i*2],base=fins.length/3;
    for(let j=0;j<=levels;j++){
      const t=j/levels;
      const p=towerProfile(w+.13,d+.13,a,t,organic);
      const near=towerProfile(w,d,a-.012,t,organic),far=towerProfile(w,d,a+.012,t,organic);
      const dir=V(far[0]-near[0],0,far[1]-near[1]).normalize();
      const sweep=.08+.23*(1.-Math.min(1.,t*4))**2;
      for(const [side,out] of [[-.045,0],[-.034,sweep],[.034,sweep],[.045,0]])
        fins.push(p[0]+dir.x*side+dir.z*out,.12+t*h,p[1]+dir.z*side-dir.x*out);
      if(j<levels)for(let col=0;col<3;col++){const m=base+j*4+col;finIndices.push(m,m+4,m+1,m+1,m+4,m+5);}
    }
  }
  const finGeometry=new THREE.BufferGeometry();finGeometry.setAttribute('position',new THREE.Float32BufferAttribute(fins,3));finGeometry.setIndex(finIndices);finGeometry.computeVertexNormals();
  modelMesh(g,finGeometry,new THREE.MeshStandardMaterial({color:'#d6e4ec',roughness:.45,metalness:.21,side:THREE.DoubleSide}),0,0,0,false);
  const roof=Array.from({length:segments},(_,i)=>towerProfile(w+.35,d+.35,i/segments*Math.PI*2,1,organic));
  planSolid(g,roof,.28,c.cream,h+.10);
  const garden=Array.from({length:segments},(_,i)=>{const p=towerProfile(w+.35,d+.35,i/segments*Math.PI*2,1,organic);return[p[0]*.86,p[1]*.86] as [number,number];});
  if(organic){
    planSolid(g,garden,.035,c.lawn,h+.45,.015);
    // Thin pale paths split the tallest double-lobed roof into two gardens while
    // keeping it one continuous building, as in the reference.
    if(organic===2){const pts=Array.from({length:21},(_,i)=>V(Math.sin(i/20*Math.PI)*1.1,h+.50,-d*.41+i/20*d*.82));modelMesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),28,.15,5,false),c.paving);}
    else{const mesh=modelMesh(g,new THREE.BoxGeometry(w*.23,.12,d*.17),c.cream,0,h+.52,-d*.22);mesh.rotation.y=.35;}
  }else{
    planSolid(g,garden,.09,c.white,h+.45,.05);
    const rooflight=modelMesh(g,new THREE.BoxGeometry(w*.32,.12,d*.32),c.pale,-w*.12,h+.63,d*.06);rooflight.rotation.y=-.2;
  }
  const footprint=Array.from({length:segments},(_,i)=>towerProfile(w+.3,d+.3,i/segments*Math.PI*2,0,organic));planSolid(g,footprint,.12,c.pale,0,.02);
  geometry.computeBoundingBox();const bb=geometry.boundingBox!;c.collision(x+(bb.min.x+bb.max.x)/2,z+(bb.min.z+bb.max.z)/2,bb.max.x-bb.min.x+.25,bb.max.z-bb.min.z+.25);
}

function balconyRail(parent:THREE.Group,points:THREE.Vector3[],closed=false){
  const handrail=new THREE.MeshStandardMaterial({color:'#d9e2df',roughness:.38,metalness:.28});
  const edge=new THREE.CatmullRomCurve3(points,closed);
  modelMesh(parent,new THREE.TubeGeometry(edge,points.length*2,.035,5,closed),handrail).name='Continuous curved balcony handrail';
  const panes:number[]=[],indices:number[]=[];
  points.forEach((p,i)=>{panes.push(p.x,p.y-.79,p.z,p.x,p.y-.07,p.z);if(i<points.length-1){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}});
  if(closed){const n=(points.length-1)*2;indices.push(n,0,n+1,n+1,0,1);}
  const glass=new THREE.BufferGeometry();glass.setAttribute('position',new THREE.Float32BufferAttribute(panes,3));glass.setIndex(indices);glass.computeVertexNormals();
  modelMesh(parent,glass,new THREE.MeshStandardMaterial({color:'#b4d9dd',transparent:true,opacity:.22,roughness:.2,metalness:.1,side:THREE.DoubleSide,depthWrite:false}),0,0,0,false);
  const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.022,.84,5),handrail,Math.ceil(points.length/5)),dummy=new THREE.Object3D();
  for(let i=0;i<points.length;i+=5){const p=points[i];dummy.position.set(p.x,p.y-.42,p.z);dummy.updateMatrix();posts.setMatrixAt(i/5,dummy.matrix);}
  posts.name='Fine balcony balusters';parent.add(posts);
}
function pavilionBalcony(c:Campus,parent:THREE.Group,x:number,z:number,r:number,y:number,kind:'front'|'middle'|'rear'){
  const terrace=annulus(parent,x,z,r-.40,r+1.15,.12,y,c.cream);
  terrace.name='Flowing pavilion balcony terrace';
  const openings=kind==='front'?[-2.412]:kind==='middle'?[2.058,-.633]:[.855];
  let points:THREE.Vector3[]=[];
  for(let i=0;i<=120;i++){
    const a=i/120*Math.PI*2,open=openings.some(v=>Math.abs(Math.atan2(Math.sin(a-v),Math.cos(a-v)))<.23);
    if(open){if(points.length>1)balconyRail(parent,points);points=[];}
    else points.push(V(x+Math.cos(a)*(r+1.08),y+.99,z+Math.sin(a)*(r+1.08)));
  }
  if(points.length>1)balconyRail(parent,points);
  horizontalRing(parent,x,z,r+.97,r+1.16,y+.135,c.white);
}
function curvingSkywalk(c:Campus,name:string,points:THREE.Vector3[]){
  const g=new THREE.Group();g.name=`Tencent curved balcony skywalk ${name}`;g.userData.kind='curved-balcony-connection';c.group.add(g);
  const curve=new THREE.CatmullRomCurve3(points),steps=80;
  const positions:number[]=[],indices:number[]=[],left:THREE.Vector3[]=[],right:THREE.Vector3[]=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=curve.getPoint(t),tangent=curve.getTangent(t),normal=V(-tangent.z,0,tangent.x).normalize();
    const width=3.0+.75*Math.pow(Math.cos(t*Math.PI),2);
    const l=p.clone().addScaledVector(normal,width/2),r=p.clone().addScaledVector(normal,-width/2);
    left.push(l.clone().add(V(0,.87,0)));right.push(r.clone().add(V(0,.87,0)));
    for(const y of [0,-.22])positions.push(l.x,l.y+y,l.z,r.x,r.y+y,r.z);
    if(i<steps){const k=i*4;indices.push(k,k+4,k+1,k+1,k+4,k+5,k+2,k+3,k+6,k+3,k+7,k+6,k,k+2,k+4,k+2,k+6,k+4,k+1,k+5,k+3,k+3,k+5,k+7);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  modelMesh(g,geometry,c.cream).name='Wide sculpted curved balcony deck';balconyRail(g,left);balconyRail(g,right);
  // Slender columns leave the ground-level garden route open below the balcony.
  for(const t of [.30,.70]){const p=curve.getPoint(t);modelMesh(g,new THREE.CylinderGeometry(.18,.27,p.y-.18,9),c.pale,p.x,(p.y-.18)/2,p.z);}
  g.userData.connects=name.split(' to ');g.userData.width=3.0;
}

function centralPavilion(c:Campus,kind:'front'|'middle'|'rear',x:number,z:number,r:number){
  const g=new THREE.Group();g.name=`Tencent pavilion ${kind}`;g.userData.kind='pavilion';g.userData.form=kind==='front'?'closed concentric dome':kind==='middle'?'open terraced atrium':'green ring with pale centre';c.group.add(g);
  // Silver radial mullions and double bronze perimeter bands articulate the low rotundas.
  const wallTop=kind==='front'?2.44:kind==='middle'?3.45:2.9;
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    c.bar('pavilion-mullions',.055,wallTop-.13,.095,x+Math.sin(a)*r,wallTop*.5+.05,z+Math.cos(a)*r,c.pale,a,false);
    if(kind==='front'&&i%2===0)c.bar('sunroof-spokes',.053,.038,2.94,x+Math.sin(a)*7.85,2.754,z+Math.cos(a)*7.85,c.pale,a,false);
  }
  const silver=standard('#d2e0eb',.43,.19),soffit=standard('#405672',.38,.22);
  const lighting=new THREE.MeshStandardMaterial({color:'#ffdfac',emissive:'#ffb970',emissiveIntensity:.48});
  for(const level of [.16,wallTop*.56,wallTop-.17]){
    annulus(g,x,z,r-.04,r+.24,.12,level-.07,soffit);
    annulus(g,x,z,r+.04,r+.29,.11,level+.05,silver);
    annulus(g,x,z,r+.1,r+.225,.045,level-.116,lighting);
  }
  if(kind==='front'){
    disk(g,x,z,r,2.35,.10,c.glass);
    for(const y of [.12,1.15,2.42])horizontalRing(g,x,z,r-.14,r+.14,y,c.cream);
    disk(g,x,z,r+.25,.25,2.46,c.white);disk(g,x,z,r*.87,.24,2.77,c.cream);disk(g,x,z,r*.70,.22,3.10,c.white);
    // A fluted silver-blue roof and a lantern of folded opal glass.
    horizontalRing(g,x,z,r*.42,r*.70,3.34,soffit);
    horizontalRing(g,x,z,r*.412,r*.438,3.36,silver);
    const ribs:number[]=[],faces:number[]=[];
    for(let i=0;i<=96;i++){
      const a=i*Math.PI/48;
      for(const [rad,alt] of [[.43,3.38],[.22,i%2?3.83:4.13],[.036,4.24]]){
        ribs.push(Math.cos(a)*rad*r,alt,Math.sin(a)*rad*r);
      }
      if(i<96)for(let j=0;j<2;j++){const k=i*3+j;faces.push(k,k+3,k+1,k+1,k+3,k+4);}
      c.bar('halo-fins',.047,.03,r*.246,x+Math.sin(a)*r*.564,3.363,z+Math.cos(a)*r*.564,silver,a,false);
    }
    const petals=new THREE.BufferGeometry();petals.setAttribute('position',new THREE.Float32BufferAttribute(ribs,3));petals.setIndex(faces);petals.computeVertexNormals();
    modelMesh(g,petals,new THREE.MeshStandardMaterial({color:'#f5ecdf',emissive:'#ffc798',emissiveIntensity:.13,side:THREE.DoubleSide,flatShading:true}),x,0,z);
    disk(g,x,z,r*.038,.095,4.205,silver);
    c.collision(x,z,(r+.35)*2,(r+.35)*2);
  }else if(kind==='middle'){
    annulus(g,x,z,7.85,r,3.35,.1,c.glass);
    annulus(g,x,z,6.0,7.85,2.42,.1,c.glass);
    annulus(g,x,z,4.15,6.0,1.52,.1,c.glass);
    annulus(g,x,z,7.85,r+.25,.26,3.45,c.white);
    annulus(g,x,z,6.0,7.85,.25,2.52,c.white);
    annulus(g,x,z,4.15,6.0,.25,1.62,c.white);
    horizontalRing(g,x,z,8.15,r-.22,3.74,c.lawn,.15,Math.PI*1.50);
    horizontalRing(g,x,z,6.28,7.48,2.80,c.lawn,.8,Math.PI*.72);
    disk(g,x,z,4.08,.06,.04,c.paving);
    const ramp:number[]=[],rampIndices:number[]=[];
    for(let i=0;i<=70;i++){const t=i/70,a=-Math.PI*.38+t*Math.PI*1.85,rr=8.7-t*4.0,y=3.72-t*2.0;for(const s of [-.50,.50])ramp.push(x+Math.cos(a)*(rr+s),y,z+Math.sin(a)*(rr+s));if(i<70){const j=i*2;rampIndices.push(j,j+1,j+2,j+1,j+3,j+2);}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(ramp,3));geo.setIndex(rampIndices);geo.computeVertexNormals();modelMesh(g,geo,new THREE.MeshStandardMaterial({color:'#f0f0e2',roughness:.75,side:THREE.DoubleSide}));
    c.collision(x,z,(r+.4)*2,(r+.4)*2);
  }else{
    disk(g,x,z,r,2.8,.1,c.glass);
    for(const y of [.14,1.45,2.9])horizontalRing(g,x,z,r-.10,r+.18,y,c.cream);
    disk(g,x,z,r+.27,.20,2.95,c.white);horizontalRing(g,x,z,r*.57,r-.14,3.19,c.lawn);
    disk(g,x,z,r*.55,.26,3.28,c.white);horizontalRing(g,x,z,r*.56,r*.59,3.57,c.pale);
    c.collision(x,z,(r+.4)*2,(r+.4)*2);
  }
  pavilionBalcony(c,g,x,z,r,kind==='front'?2.71:kind==='middle'?3.71:3.15,kind);
}

export function createTencentWorld(): WorldModel {
  const c=new Campus();c.group.name='Tencent Penguin Island — seven towers and three circular pavilions';
  const sea=createDaylightWater(penguinCoast);c.group.add(sea.group);
  const land=planSolid(c.group,penguinCoast,1.0,c.lawn,-1.0,.03);land.name='Compact waterfront garden plinth';
  // The photograph's seven-building horseshoe opens towards the three low
  // circular forms. No masterplan districts, stadium or Helix towers are added.
  const towerGlass=officeGlass('bay');
  c.glass.color.set('#698ba6');c.glass.roughness=.35;
  c.pale.color.set('#cadce5');
  c.cream.color.set('#f3f3f2');
  const towers=[
    {name:'01 left front',x:-23,z:17,w:10,d:12,h:21,roof:1},
    {name:'02 left middle',x:-24,z:-4,w:9,d:12,h:27,roof:1},
    {name:'03 left rear',x:-18,z:-23,w:11,d:13,h:31,roof:1},
    {name:'04 rear centre',x:-2,z:-33,w:14,d:14,h:39,roof:2},
    {name:'05 right rear',x:23,z:-21,w:11,d:13,h:31,roof:0},
    {name:'06 right middle',x:29,z:2,w:12,d:13,h:27,roof:0},
    {name:'07 right front',x:18,z:23,w:10,d:12,h:22,roof:0},
  ];
  for(const t of towers)roundedTower(c,t.name,t.x,t.z,t.w,t.d,t.h,t.roof,towerGlass);
  centralPavilion(c,'front',0,30,9.6);
  centralPavilion(c,'middle',-5,7,9.4);
  centralPavilion(c,'rear',4,-14,9.2);
  curvingSkywalk(c,'front to middle',[V(-7.6,2.83,23.2),V(-10.5,3.0,22.7),V(-12.6,3.45,19.1),V(-9.4,3.83,15.3)]);
  curvingSkywalk(c,'middle to rear',[V(2.9,3.83,1.2),V(7.4,3.70,1.4),V(11.6,3.43,-2.1),V(10.7,3.27,-6.3)]);
  // Pale, low podium paths weave between the round buildings; their surface
  // remains at pedestrian level so the original free-walking controller works.
  c.curve([[0,43],[-13,38],[-16.5,23],[-17,10],[-16,-4],[-9,-12],[-9,-24]],3.1);
  c.curve([[0,43],[11.6,37],[11.6,24],[11,13],[13,0],[16,-9],[16,-25]],2.4);
  c.curve([[-16,19],[-7,19],[3,20],[11.5,18]],2.1);
  c.curve([[-15,-3],[-7,-3],[3,-3],[13,-2]],2.5);
  c.curve([[-9,-26],[1,-25],[12,-26],[17,-29]],2.0);
  const coast=penguinCoast.map(p=>[p[0]*.94,p[1]*.95] as [number,number]);c.curve(coast,2.3,c.paving,true);
  const coastCurve=new THREE.CatmullRomCurve3(coast.map(p=>V(p[0],0,p[1])),true);
  for(let i=0;i<46;i++){
    const p=coastCurve.getPoint(i/46);if(p.z>37&&Math.abs(p.x)<12)continue;
    // Landscape stays below the pavilion roofs; the central trio remains legible.
    c.tree(p.x*.96,p.z*.98,2.5+(i%3)*.35);
    if(i%6===0){c.lamp(p.x,p.z);c.bench(p.x*.94,p.z*.94,Math.atan2(p.x,p.z));}
  }
  for(const p of [[-15,30],[-15,23],[-18,-12],[-9,-31],[10,-33],[18,-4],[11,15],[28,35],[-27,32]])c.tree(p[0],p[1],2.6);
  // Small garden pockets frame the front plaza without introducing more buildings.
  for(const p of [[-22,36,11,6],[22,38,10,5],[-28,-33,7,5],[27,-31,6,5]]){
    c.box(p[2],.10,p[3],p[0],.045,p[1],c.lawn,false);c.hedge(p[0],p[1]-p[3]/2,p[2],.45);c.flowers(p[0],p[1],p[2]-.5,p[3]-.6,Math.round(p[2]*p[3]*15));
  }
  // Layered stone and low salt-tolerant planting soften the waterline. The
  // coastal promenade remains a clear continuous route above the waves.
  const railMat=standard('#748c91',.32,.45);
  // Aim the rail along the pedestrian promenade and leave open access at the arrival plaza.
  for(let i=0;i<146;i++){
    const p=coastCurve.getPointAt(i/146),q=coastCurve.getPointAt((i+1)/146);
    if(p.z>39&&Math.abs(p.x)<11)continue;
    const ox=p.x*1.019,oz=p.z*1.019,angle=Math.atan2(q.x-p.x,q.z-p.z);
    c.bar('promenade-post',.052,.82,.052,ox,.475,oz,railMat,angle,false);
    for(const height of [.45,.88])c.bar('promenade-handrail',.048,.042,p.distanceTo(q)*1.022,(p.x+q.x)*.5095,height,(p.z+q.z)*.5095,railMat,angle,false);
  }
  const rockGeo=new THREE.IcosahedronGeometry(1,1),rockMat=standard('#7f9690');
  for(let i=0;i<180;i++){
    const p=coastCurve.getPoint(i/180),outward=V(p.x,0,p.z-2).normalize(),spread=(i%4)*.24;
    c.batch('waterline-stones',rockGeo,rockMat,p.x+outward.x*(2.5+spread),-.38+(i%3)*.055,p.z+outward.z*(2.5+spread),.37+(i%5)*.09,.22+(i%3)*.08,.3+(i%4)*.1,i*1.7,false);
    if(i%3===0){const q=p.clone().multiplyScalar(.975);c.bollard(q.x,q.z);}
  }
  for(const p of [[-29,20,2.4,5.5],[31,17,2.4,5.5],[-27,-15,2.3,4.2],[21,-34,5,2],[17,39,4,2]])c.flowers(p[0],p[1],p[2],p[3],Math.round(p[2]*p[3]*16));
  for(const p of [[-12,40],[12,40],[-15,1],[14,-3]])c.bench(p[0],p[1]);
  c.box(15,.10,4,0,.025,43,c.paving,false);
  c.text('企鹅岛 · 滨海花园','#587c75',11,1.15,0,1.0,43);
  c.finish();
  return {group:c.group,spawn:{x:0,z:42},bounds:{minX:-40,maxX:40,minZ:-45,maxZ:49},focus:V(0,8,0),camera:{position:V(32,63,92),target:V(0,8,0)},collisionBoxes:c.collisions,isWalkable:(x,z)=>inPolygon(x,z,penguinCoast),update(t){sea.update(t);c.update(t);},dispose:()=>c.dispose()};
}
