import * as THREE from 'three';
import {cellarGrassClearance} from '../lib/cellar-clearing';

export function createFineForestGround(vertexColors=true,color="#ffffff"){
 const material=new THREE.MeshStandardMaterial({vertexColors,color,roughness:.97});material.name='Fine moss, soil and mineral grain';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vSoilWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSoilWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`varying vec3 vSoilWorld;
   float soilHash(vec2 p){return fract(sin(dot(p,vec2(41.71,289.31)))*43758.5453);}
   float soilNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(soilHash(i),soilHash(i+vec2(1.,0.)),f.x),mix(soilHash(i+vec2(0.,1.)),soilHash(i+1.),f.x),f.y);}
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 soilP=vSoilWorld.xz;
   float moss=soilNoise(soilP*.54)*.65+soilNoise(soilP*1.7)*.35;
   float speck=soilNoise(soilP*19.);
   float nearGrain=1.-smoothstep(18.,65.,distance(cameraPosition,vSoilWorld));
   diffuseColor.rgb*=mix(vec3(.83,.91,.82),vec3(1.11,1.07,.92),moss);
   diffuseColor.rgb*=.91+speck*.18*nearGrain;
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 soilBump=vSoilWorld.xz*13.;
   vec2 grainSlope=vec2(soilNoise(soilBump+vec2(.08,0.))-soilNoise(soilBump-vec2(.08,0.)),soilNoise(soilBump+vec2(0.,.08))-soilNoise(soilBump-vec2(0.,.08)));
   normal=normalize(normal+mat3(viewMatrix)*vec3(-grainSlope.x,0.,-grainSlope.y)*.12);
  `);
 };
 return material;
}

export function createForestDetails(buildings:THREE.Group[],trees:readonly {x:number;z:number;height:number}[],ground:(x:number,z:number)=>number){
 const group=new THREE.Group();group.name='Quiet forest craft, mineral soil and luminous tips';
 const copper=new THREE.MeshStandardMaterial({color:'#708579',metalness:.4,roughness:.51});
 const timber=new THREE.MeshStandardMaterial({color:'#33463d',roughness:.83}),stone=new THREE.MeshStandardMaterial({color:'#788073',roughness:.94});
 const glass=new THREE.MeshPhysicalMaterial({color:'#93beb1',transparent:true,opacity:.11,roughness:.16,metalness:.06,depthWrite:false,side:THREE.DoubleSide});
 const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,parent:THREE.Object3D=group)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,parent:THREE.Object3D)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
 const beam=(a:THREE.Vector3,b:THREE.Vector3,width:number,mat:THREE.Material,parent:THREE.Object3D)=>{const d=b.clone().sub(a),mesh=add(new THREE.CylinderGeometry(width,width,d.length(),6),mat,0,0,0,parent);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return mesh;};
 for(let id=0;id<4;id++){
  const g=new THREE.Group();g.name=`Hand-finished building details ${id+1}`;g.position.copy(buildings[id].position);group.add(g);
  if(id===0){
   for(const x of [-3.16,3.16]){box(.22,.36,5.45,x,.25,0,stone,g);for(const z of [-2.6,2.6])box(.30,.09,.3,x,.48,z,copper,g);}
   for(const z of [-2.69,2.69])for(const sign of [-1,1])beam(new THREE.Vector3(sign*3.23,.31,z),new THREE.Vector3(0,6.19,z),.035,copper,g);
   for(const x of [-2.1,-1.2,1.2,2.1]){const h=5.2-Math.abs(x)*1.7;box(.025,h,.022,x,h*.5+.28,2.67,copper,g);}
   for(const y of [.8,1.55,2.3])for(const x of [-1.6,1.6])box(1.9,.022,.025,x,y,2.67,timber,g);
   box(.73,1.7,.018,.3,1.25,2.845,glass,g);
  }else if(id===1){
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2;for(const y of [1.2,2.1,3.0]){const slat=box(1.35,.025,.025,Math.sin(a)*1.86,y,Math.cos(a)*1.86,copper,g);slat.rotation.y=a;}}
   box(1.3,.075,.7,0,2.38,1.98,copper,g);for(const x of [-.5,.5])box(.05,2.13,.08,x,1.18,1.84,timber,g);
   for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;beam(new THREE.Vector3(Math.sin(a)*2.45,6.1,Math.cos(a)*2.45),new THREE.Vector3(0,7.3,0),.018,copper,g);}
  }else if(id===2){
   for(const x of [-2.7,2.7])box(.1,.2,4.8,x,.37,0,stone,g);
   for(const z of [-2.38,2.38])for(const x of [-1.9,-.95,.95,1.9]){const h=Math.sqrt(2.8*2.8-x*x);box(.022,h,.025,x,h/2+.4,z,copper,g);}
   for(const y of [.55,1.8])box(5.3,.024,.026,0,y,2.4,copper,g);
   box(.8,1.75,.018,0,1.34,2.63,glass,g);
  }else{
   for(let i=0;i<24;i++){const a=i/24*Math.PI*2,points=[];for(let j=0;j<=10;j++){const r=.88+j/10*1.78;points.push(new THREE.Vector3(Math.cos(a)*r,3.35+Math.sqrt(Math.max(0,1-(r/2.66)**2))*.59,Math.sin(a)*r));}add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),15,.018,4,false),copper,0,0,0,g);}
   for(const x of [-.61,.61])box(.045,2.15,.06,x,1.5,3.11,copper,g);
   box(1.17,.035,.06,0,2.55,3.12,copper,g);box(.13,.13,.07,.4,1.38,3.15,copper,g);
   for(let i=0;i<32;i++){const a=i/32*Math.PI*2;if(Math.cos(a)>.92)continue;const brick=box(.45,.12,.16,Math.sin(a)*3.42,.17,Math.cos(a)*3.42,stone,g);brick.rotation.y=a;}
  }
 }
 let seed=64181;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
 const litter=new THREE.InstancedMesh(new THREE.CircleGeometry(.045,5),new THREE.MeshStandardMaterial({color:'#8a8a62',roughness:1,side:THREE.DoubleSide}),2400),dummy=new THREE.Object3D();litter.name='Small fallen leaves and mineral flakes';
 let placed=0;for(let attempt=0;attempt<litter.count*3&&placed<litter.count;attempt++){const x=(rnd()-.5)*110,z=-16+rnd()*86;if(cellarGrassClearance(x,z)<.25)continue;const i=placed++;dummy.position.set(x,ground(x,z)+.02,z);dummy.rotation.set(-Math.PI/2+(rnd()-.5)*.35,0,rnd()*6.28);dummy.scale.set(.4+rnd()*1.5,.4+rnd(),1);dummy.updateMatrix();litter.setMatrixAt(i,dummy.matrix);litter.setColorAt(i,new THREE.Color().setHSL(.17+rnd()*.10,.17,.16+rnd()*.08));}litter.count=placed;group.add(litter);
 const locations:number[]=[],phases:number[]=[];
 for(let i=0;i<Math.min(190,trees.length*3);i++){const tree=trees[Math.floor(rnd()*trees.length)];if(!tree)break;const a=rnd()*Math.PI*2,r=tree.height*(.08+rnd()*.09),h=tree.height*(.3+rnd()*.35);locations.push(tree.x+Math.cos(a)*r,ground(tree.x,tree.z)+h,tree.z+Math.sin(a)*r);phases.push(rnd()*6.28);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(locations,3));geo.setAttribute('aPhase',new THREE.Float32BufferAttribute(phases,1));
 const clock={value:0};const dots=new THREE.Points(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:clock},
  vertexShader:'attribute float aPhase;uniform float uTime;varying float vLight;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(65./-p.z,1.1,3.);vLight=.15+.07*sin(uTime*.26+aPhase);}',
  fragmentShader:'varying float vLight;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*vLight;gl_FragColor=vec4(vec3(.33,.72,.62),a);}'
 }));dots.name='Subtle living light in forest tips';group.add(dots);
 return {group,update(time:number){clock.value=time;}};
}
