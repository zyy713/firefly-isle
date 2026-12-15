import {batchMarineDetails} from './marine-craft';
import * as THREE from 'three';
import { SAILING_ISLANDS } from '../lib/sailing';

export function createSailingIslands(): {
  group: THREE.Group;
  entries: Array<{ id: number; position: THREE.Vector3; radius: number }>;
  update(time: number, litIds: readonly number[]): void;
  dispose(): void;
} {
  const group=new THREE.Group();group.name='Five quiet sailing islands';
  const time={value:0},lit={value:new Float32Array(5)};
  const stone=new THREE.MeshStandardMaterial({color:'#425651',roughness:.96});
  const sand=new THREE.MeshStandardMaterial({color:'#79836a',roughness:1});
  const lawn=new THREE.MeshStandardMaterial({color:'#426c4b',roughness:1});
  const bark=new THREE.MeshStandardMaterial({color:'#3f4a3b',roughness:1});
  const leaves=new THREE.MeshStandardMaterial({color:'#214f42',roughness:1});
  const bronze=new THREE.MeshStandardMaterial({color:'#788876',metalness:.30,roughness:.65});
  const copper=new THREE.MeshStandardMaterial({color:'#c19a64',roughness:.40,metalness:.32});
  const tips=new THREE.MeshStandardMaterial({color:'#41775a',roughness:.9});
  const petals=new THREE.MeshStandardMaterial({color:'#eaaf93',emissive:'#b37656',emissiveIntensity:.28});
  const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=128;
  const ctx=textureCanvas.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(255,242,177,.7)');gradient.addColorStop(.18,'rgba(255,226,139,.4)');gradient.addColorStop(1,'rgba(255,220,120,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const haloTexture=new THREE.CanvasTexture(textureCanvas);
  const mesh=(parent:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
    const object=new THREE.Mesh(g,m);object.position.set(x,y,z);parent.add(object);return object;
  };
  const shape=(angle:number,index:number)=>.84+.065*Math.sin(angle*3+index*.8)+.035*Math.sin(angle*5-index*.6);
  const height=(distance:number,index:number)=>-.20+Math.pow(Math.max(0,1-distance*distance),.7)*(.89+index*.025);
  const terrain=(radius:number,index:number,green:boolean)=>{
    const rings=14,segments=80,p:number[]=[],indices:number[]=[];
    for(let ring=0;ring<=rings;ring++)for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2,f=ring/rings*(green?.78:1),r=radius*shape(a,index)*f;
      p.push(Math.cos(a)*r,height(f,index)+(green?.018:0),Math.sin(a)*r);
    }
    for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const k=j*(segments+1)+i,n=k+segments+1;indices.push(k,n+1,n,k,k+1,n+1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
  };
  let seed=98023;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const grassPos:number[]=[];
  for(let blade=0;blade<4;blade++){
    const a=blade*2.399,bx=Math.cos(a)*.08,bz=Math.sin(a)*.08,w=.026,h=.40+(blade%3)*.12;
    grassPos.push(bx-w,0,bz,bx+w,0,bz,bx+.07,h*.55,bz+.04,bx+.07,h*.55,bz+.04,bx+w,0,bz,bx+.15,h,bz+.08);
  }
  const grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(grassPos,3));grassGeo.computeVertexNormals();
  const grassMat=new THREE.MeshStandardMaterial({color:'#6a9166',roughness:1,side:THREE.DoubleSide});
  grassMat.onBeforeCompile=shader=>{shader.uniforms.uIsletTime=time;shader.vertexShader='uniform float uIsletTime;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 root=instanceMatrix[3].xz;transformed.x+=sin(uIsletTime*.8+root.x*.31+root.y*.27)*.10*pow(max(position.y,0.),2.);');};
  const grass=new THREE.InstancedMesh(grassGeo,grassMat,1800*5);grass.name='Lush fine grasses on the sailing islands';
  const dummy=new THREE.Object3D(),color=new THREE.Color(),rockGeo=new THREE.IcosahedronGeometry(1,1);
  const beacons:Array<{core:THREE.Mesh;material:THREE.MeshBasicMaterial;halo:THREE.Sprite;light:THREE.PointLight}>=[];
  const firePositions:number[]=[],firePhase:number[]=[],fireIsland:number[]=[];
  const entries=SAILING_ISLANDS.map((entry,index)=>{
    const g=new THREE.Group();g.name=`Sailing island ${entry.id} — ${entry.name}`;g.position.set(entry.x,0,entry.z);g.userData.sailingIslandId=entry.id;g.userData.islandId=entry.id;group.add(g);
    mesh(g,terrain(entry.radius,index,false),sand).name='Irregular sandy islet';
    mesh(g,terrain(entry.radius,index,true),lawn).name='Living green island crown';
    for(let i=0;i<25;i++){
      const a=i/25*Math.PI*2,shapeR=entry.radius*shape(a,index),r=shapeR*(.84+rnd()*.17),rock=mesh(g,rockGeo,stone,Math.cos(a)*r,-.20+rnd()*.12,Math.sin(a)*r);
      rock.scale.set(.24+rnd()*.40,.20+rnd()*.27,.24+rnd()*.40);rock.rotation.set(rnd(),rnd()*6.28,rnd());
    }
    for(let i=0;i<1800;i++){
      const a=rnd()*Math.PI*2,f=Math.sqrt(rnd())*.76,r=entry.radius*shape(a,index)*f,x=Math.cos(a)*r,z=Math.sin(a)*r;
      dummy.position.set(entry.x+x,height(f,index)+.018,entry.z+z);dummy.rotation.set(0,rnd()*6.28,0);
      const edge=THREE.MathUtils.smoothstep(.79-f,0,.22);dummy.scale.setScalar((.62+rnd()*.65)*(.40+.60*edge));dummy.updateMatrix();grass.setMatrixAt(index*1800+i,dummy.matrix);
      color.setHSL(.26+rnd()*.12,.24+rnd()*.15,.16+rnd()*.09);grass.setColorAt(index*1800+i,color);
    }
    for(let i=0;i<2+(index%2);i++){
      const a=.7+i*2.5+index*.6,r=entry.radius*.40,x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(.40,index),h=2.4+rnd()*1.3;
      mesh(g,new THREE.CylinderGeometry(.09,.16,h*.75,7),bark,x,y+h*.375,z);
      for(let layer=0;layer<5;layer++){
        const spread=h*(.27-layer*.039);
        const tier=mesh(g,new THREE.ConeGeometry(spread,h*(.48-layer*.04),9),leaves,x,y+h*(.43+layer*.143),z);
        tier.rotation.y=layer*1.647;
        for(let branch=0;branch<7;branch++){
          const phase=branch*6.283/7+layer*2.399+index,ox=Math.cos(phase),oz=Math.sin(phase);
          const tuft=mesh(g,new THREE.ConeGeometry(spread*.37,spread*1.17,5),branch%3?leaves:tips,x+ox*spread*.72,tier.position.y-spread*.36,z+oz*spread*.72);
          tuft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-ox,1.33,-oz).normalize());
        }
      }
    }
    const baseY=height(0,index);
    mesh(g,new THREE.CylinderGeometry(.64,.83,.28,9),stone,0,baseY+.11,0);
    mesh(g,new THREE.CylinderGeometry(.18,.23,1.15,8),bronze,0,baseY+.80,0);
    const coreMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(.35,.55,.60),fog:false});
    const core=mesh(g,new THREE.SphereGeometry(.28,16,12),coreMaterial,0,baseY+1.55,0);core.name=`Island ${entry.id} beacon`;
    mesh(g,new THREE.TorusGeometry(.41,.045,6,28),bronze,0,baseY+1.55,0);
    mesh(g,new THREE.ConeGeometry(.51,.22,8),bronze,0,baseY+1.92,0);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,fog:false}));
    halo.position.set(0,baseY+1.55,0);halo.scale.set(4,4,1);g.add(halo);
    const light=new THREE.PointLight('#ffd58d',0,13,2);light.position.copy(halo.position);light.visible=false;g.add(light);beacons.push({core,material:coreMaterial,halo,light});
    for(let i=0;i<32;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*entry.radius*.74;firePositions.push(entry.x+Math.cos(a)*r,.9+rnd()*2.1,entry.z+Math.sin(a)*r);firePhase.push(rnd()*6.28);fireIsland.push(index);}
    // A small clear patch around each natural island gives the remote shallows
    // their own shoreline, independent of the main island's sandy seabed.
    const shallowGeo=new THREE.PlaneGeometry(entry.radius*2+7.5,entry.radius*2+7.5,22,22);shallowGeo.rotateX(-Math.PI/2);
    const shallowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:time,uRadius:{value:entry.radius},uIndex:{value:index}},
      vertexShader:'uniform float uTime;varying vec3 vLocal;varying vec3 vWorld;void main(){vLocal=position;vec4 w=modelMatrix*vec4(position,1.);w.y+=sin(w.x*.7+w.z*.42+uTime*.46)*.025;vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`uniform float uTime;uniform float uRadius;uniform float uIndex;varying vec3 vLocal;varying vec3 vWorld;
        void main(){float a=atan(vLocal.z,vLocal.x),r=uRadius*(.84+.065*sin(a*3.+uIndex*.8)+.035*sin(a*5.-uIndex*.6));float d=length(vLocal.xz)-r;
          if(d<-.12||d>3.6)discard;float edge=1.-smoothstep(.1,3.6,d);float caustic=pow(max(0.,sin(vWorld.x*3.6+sin(vWorld.z*2.9+uTime*.22)))*max(0.,sin(vWorld.z*4.2-sin(vWorld.x*2.1-uTime*.18))),3.);
          float wash=d-.23-sin(uTime*.51+a*4.)*.14-.05*sin(12.*a+uTime*.8);
          float lace=exp(-wash*wash*58.)+.29*exp(-24.*(wash-.55)*(wash-.55));
          vec3 c=vec3(.022,.172,.184)+vec3(.13,.25,.18)*caustic+vec3(.14,.37,.32)*lace;
          gl_FragColor=vec4(c,edge*.54);
        }`});
    const shallows=mesh(g,shallowGeo,shallowMat,0,-.17,0);shallows.name='Quiet clear water around the islet';shallows.renderOrder=2;shallows.raycast=()=>{};
    // Salvaged brass astronomy instruments give each beacon a different profile.
    const finialY=baseY+1.55;
    const band=(radius:number,width:number,y:number,tilt:number,twist:number,m:THREE.Material)=>{
      const hoop=mesh(g,new THREE.TorusGeometry(radius,width,6,36),m,0,y,0);
      hoop.rotation.set(tilt,twist,0);return hoop;
    };
    for(const y of [.28,.44,1.19,1.3])band(.245,.037,baseY+y,Math.PI/2,0,copper);
    band(.85,.046,baseY+.06,Math.PI/2,0,copper);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      const x=Math.sin(a),z=Math.cos(a);
      const rail=mesh(g,new THREE.CylinderGeometry(.022,.032,.71,5),copper,x*.36,finialY,z*.36);
      rail.scale.y=.95;
      const post=mesh(g,new THREE.CylinderGeometry(.06,.082,.21,6),bronze,x*.77,baseY+.19,z*.77);
      post.rotation.y=a;
    }
    band(.39,.025,finialY-.31,Math.PI/2,0,copper);
    band(.39,.025,finialY+.31,Math.PI/2,0,copper);
    for(let arc=0;arc<1+index%3;arc++)band(.65+arc*.105,.022,finialY,.24+arc*.71,.5*index+arc*.98,copper);
    const needle=mesh(g,new THREE.OctahedronGeometry(.115),copper,0,baseY+2.25,0);needle.scale.y=2.55;
    // Hand-cut interlocking sprays around the trunks silhouette against the sky.
    for(let n=0;n<56;n++){
      const a=n*2.39996+index,f=.59+.14*Math.sin(n*.92),r=entry.radius*f*shape(a,index);
      const x=r*Math.cos(a),z=r*Math.sin(a),y=height(f,index);
      const tuft=mesh(g,new THREE.IcosahedronGeometry(.20+.13*rnd(),0),n%4?leaves:tips,x,y+.09,z);
      tuft.scale.set(1.32,.64+.32*rnd(),.85);
      tuft.rotation.y=a;
      if(n%3===0){
        const bud=mesh(g,new THREE.IcosahedronGeometry(.05+rnd()*.037,0),petals,x+.06,y+.34,z);
        bud.scale.set(1.2,.75,1.13);
      }
    }
    batchMarineDetails(g,[core]);
    return {id:entry.id,position:new THREE.Vector3(entry.x,0,entry.z),radius:entry.radius};
  });
  group.add(grass);
  const fireGeo=new THREE.BufferGeometry();fireGeo.setAttribute('position',new THREE.Float32BufferAttribute(firePositions,3));fireGeo.setAttribute('aPhase',new THREE.Float32BufferAttribute(firePhase,1));fireGeo.setAttribute('aIsland',new THREE.Float32BufferAttribute(fireIsland,1));
  const fireflies=new THREE.Points(fireGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:time,uLit:lit},
    vertexShader:`uniform float uTime;uniform float uLit[5];attribute float aPhase;attribute float aIsland;varying float vLight;
      void main(){vec3 p=position;p.x+=sin(uTime*.27+aPhase)*.34;p.y+=sin(uTime*.41+aPhase)*.18;p.z+=cos(uTime*.31+aPhase)*.27;vec4 mv=modelViewMatrix*vec4(p,1.);
        vLight=uLit[int(aIsland)]*(.48+.3*sin(uTime*.75+aPhase));gl_PointSize=clamp(52./max(1.,-mv.z),1.,3.5);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:'varying float vLight;void main(){float a=(1.-smoothstep(.08,.5,length(gl_PointCoord-.5)))*vLight;if(a<.01)discard;gl_FragColor=vec4(vec3(1.6,1.5,.62),a);}'
  }));fireflies.name='Fireflies over visited islands';group.add(fireflies);
  let disposed=false,lastLit='';
  return {group,entries,update(elapsed,litIds){time.value=elapsed;const key=entries.filter(e=>litIds.includes(e.id)).map(e=>e.id).join(',');if(key===lastLit)return;lastLit=key;
    entries.forEach((entry,i)=>{const visited=litIds.includes(entry.id),b=beacons[i];lit.value[i]=visited?1:0;b.material.color.setRGB(visited?3.2:.35,visited?1.95:.55,visited?.65:.60);b.halo.material.opacity=visited?.52:0;b.light.visible=visited;b.light.intensity=visited?16:0;});},
    dispose(){if(disposed)return;disposed=true;const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();group.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)geos.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>mats.add(x));});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());haloTexture.dispose();}
  };
}
