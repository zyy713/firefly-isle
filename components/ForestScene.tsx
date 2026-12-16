'use client';
import {dressTraveller} from './traveller';
import {batchMarineDetails} from './marine-craft';
import {dressCabins,lanternRoom} from './cabin-craft';
import {addWoods,addWayside,partitionMeadow} from './moonlit-woods';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {cellarGrassClearance,cellarTreeAllowed} from '../lib/cellar-clearing';
import {createForestNavigation,type WalkCollider} from './forest-navigation';
import {createFineForestGround,createForestDetails} from './forest-details';
import { createNightWater } from './night-water';
import { BUBBLE_RADIUS, createForestPortals } from './forest-portals';
import { createNightSky } from './night-sky';
import { createBasementEntrance } from './island-secrets';
import { createIslandTelescope } from './island-telescope';
import { createIslandBoat } from './island-boat';
import { createSailingIslands } from './sailing-islands';
import { NIGHT_WORLD, nightCameraLimits } from '../lib/night-world';
import { PORTALS } from '../lib/worlds';

import { BUILDINGS } from "../lib/island-map";
export { BUILDINGS } from "../lib/island-map";

export type CameraCommand = { action: 'in' | 'out' | 'reset' | 'overview' | 'immersive'; id: number };

type Props = {
  cameraCommand?: CameraCommand;
  onSecretNear?: (near:boolean)=>void; onEnterBasement?: ()=>void;
  onTelescopeNear?: (near:boolean)=>void; onUseTelescope?: ()=>void;
  boating?:boolean;boatMove?:{x:number;z:number};onBoatNear?:(near:boolean)=>void;onBoardBoat?:()=>void;
  sailingLitIds?:readonly number[];onSailingIslandNear?:(id:number|null)=>void;
  mode: 'explore' | 'travel'; destination: number | null;
  onNear: (id: number | null) => void; onTravelEnd: () => void;
  onPosition: (x: number, z: number) => void; onReady: () => void;
  onEnter: (id: number) => void; paused: boolean; reducedMotion: boolean;
  onLabels?: (labels: Array<{ id: number; x: number; y: number; visible: boolean }>) => void;
};
const groundHeight = (x: number,z: number) => Math.sin(x*.19)*Math.cos(z*.2)*.18+Math.sin(x*.44+z*.26)*.09;

export default function ForestScene(props: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const live = useRef(props); live.current = props;
  const travel = useRef<((id: number) => void) | null>(null);
  const cancelTravel = useRef<((routeOnly?: boolean) => void) | null>(null);
  const cameraAction = useRef<((command: CameraCommand) => void) | null>(null);
  const boatView = useRef<((active:boolean)=>void)|null>(null);
  const orbit = useRef<OrbitControls | null>(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => { boatView.current?.(!!props.boating); },[props.boating]);
  useEffect(() => { if(props.cameraCommand) cameraAction.current?.(props.cameraCommand); }, [props.cameraCommand]);
  useEffect(() => { if(orbit.current) orbit.current.enabled = !props.paused; if(props.paused)cancelTravel.current?.(); }, [props.paused]);
  useEffect(() => { if(props.paused)return; if(props.destination !== null) travel.current?.(props.destination); else cancelTravel.current?.(true); }, [props.destination,props.paused]);
  useEffect(() => { if(props.mode === 'explore') cancelTravel.current?.(); }, [props.mode]);
  useEffect(() => {
    if(!mount.current) return;
    const host=mount.current;
    let renderer: THREE.WebGLRenderer;
    try { renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'}); }
    catch { setFailed(true); live.current.onReady(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.17;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.setClearColor('#111e2e');
    renderer.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none;outline:none;';
    renderer.domElement.setAttribute('aria-label','夜晚森林中的四座建筑与三座异世界传送门，点击地面漫步，点击建筑或传送门抵达入口');
    renderer.domElement.tabIndex=0;
    host.appendChild(renderer.domElement);
    const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2('#142942',.0085);
    const camera=new THREE.PerspectiveCamera(NIGHT_WORLD.camera.fov,1,.1,2600);
    camera.position.set(0,16.5,52); camera.lookAt(0,1.5,-2);
    const controls=new OrbitControls(camera,renderer.domElement);orbit.current=controls;
    controls.target.set(0,1.5,-2);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.075;
    controls.rotateSpeed=.55;controls.zoomSpeed=.9;controls.minDistance=10;controls.maxDistance=nightCameraLimits(1.6).maxDistance;
    controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI/2-.1;controls.enabled=!live.current.paused;
    controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};
    controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};controls.update();
    const composer=new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene,camera));
    const bloom=new UnrealBloomPass(new THREE.Vector2(100,100),.36,.42,.96); composer.addPass(bloom);
    const outputPass=new OutputPass();composer.addPass(outputPass);
    const aa=new ShaderPass(FXAAShader);composer.addPass(aa);
    scene.add(new THREE.HemisphereLight('#a5cdee','#735a59',1.21));
    const moonlight=new THREE.DirectionalLight('#a0d9ff',2.05);moonlight.position.set(24,34,-45);scene.add(moonlight);
    moonlight.castShadow=true;
    const tile=window.innerWidth<760?1024:2048;
    moonlight.shadow.mapSize.set(tile,tile);
    Object.assign(moonlight.shadow.camera,{left:-44,right:44,top:39,bottom:-44,near:1,far:145});
    moonlight.shadow.camera.updateProjectionMatrix();moonlight.shadow.bias=-.00024;moonlight.shadow.normalBias=.038;
    const bounce=new THREE.DirectionalLight('#9ed9de',.48);bounce.position.set(-29,10,23);scene.add(bounce);
    const amber=new THREE.Color('#ffbb66');
    let seed=84271;
    const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
    const mat=(color:string,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
    const wood=mat('#2a3433'), darkwood=mat('#19282c'), stone=mat('#394644'), copper=mat('#47564f');
    const warm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.0,1.15,.40)});
    
    const bright=new THREE.MeshBasicMaterial({color:new THREE.Color(2.9,2.0,.8)});
    const box=(w:number,h:number,d:number,m:THREE.Material,x=0,y=0,z=0,parent:THREE.Object3D=scene)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    };
    const cyl=(r:number,h:number,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=scene,n=12)=>{
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,n),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    };
    const beam=(a:THREE.Vector3,b:THREE.Vector3,width:number,m:THREE.Material,parent:THREE.Object3D)=>{
      const dir=b.clone().sub(a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(width,width,dir.length(),6),m);
      mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());parent.add(mesh);return mesh;
    };
    const radial=(color:string)=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d')!;
      const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,color);g.addColorStop(.22,color);g.addColorStop(1,'rgba(255,180,70,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
      return new THREE.CanvasTexture(canvas);
    };
    const glowTexture=radial('rgba(255,179,66,0.65)');
    const glow=(x:number,z:number,r:number,parent:THREE.Object3D=scene)=>{
      const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.34}));
      m.rotation.x=-Math.PI/2;m.position.set(x,groundHeight(x,z)+.035,z);parent.add(m);
    };
    // The dark blue water occupies the far end of this little clearing.
    const nightWater=createNightWater();scene.add(nightWater.group);
    // Rolling ground, with a gently irregular shoreline instead of a hard square edge.
    const terrainGeo=new THREE.PlaneGeometry(NIGHT_WORLD.terrain.width,NIGHT_WORLD.terrain.depth,160,160);terrainGeo.rotateX(-Math.PI/2);terrainGeo.translate(0,0,NIGHT_WORLD.terrain.centerZ);
    const tp=terrainGeo.attributes.position;const tc=[];
    for(let i=0;i<tp.count;i++){const nx=tp.getX(i)/320,nz=(tp.getZ(i)-NIGHT_WORLD.terrain.centerZ)/320;const x=nx*80+Math.pow(nx,3)*240,z=nz>=0?nz*80+Math.pow(nz,3)*420:nz*50+Math.pow(nz,3)*90;const shore=-21+Math.sin(x*.16)*2+Math.cos(x*.38)*.7;
      tp.setXYZ(i,x,z<shore?-5.2:groundHeight(x,z),z);const color=new THREE.Color().setHSL(.44+(rnd()-.5)*.035,.32,.054+rnd()*.027);tc.push(color.r,color.g,color.b);}
    terrainGeo.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));terrainGeo.computeVertexNormals();
    const terrain=new THREE.Mesh(terrainGeo,createFineForestGround());terrain.receiveShadow=true;scene.add(terrain);
    // Low rocks soften the boundary between the meadow and the sea.
    const rockGeo=new THREE.DodecahedronGeometry(1,0),rocks=new THREE.InstancedMesh(rockGeo,stone,180),r=new THREE.Object3D();
    for(let i=0;i<180;i++){const x=-180+rnd()*360,z=-20+Math.sin(x*.16)*2+Math.cos(x*.38)*.7+rnd()*1.2;r.position.set(x,-.15,z);r.scale.set(.3+rnd()*.8,.18+rnd()*.32,.3+rnd()*.7);r.rotation.y=rnd()*6.28;r.updateMatrix();rocks.setMatrixAt(i,r.matrix);}scene.add(rocks);
    const nightSky=createNightSky();scene.add(nightSky.group);
    const secretEntrance=createBasementEntrance(groundHeight);secretEntrance.group.userData.secret=true;scene.add(secretEntrance.group);
    const telescope=createIslandTelescope(groundHeight);telescope.group.userData.telescope=true;scene.add(telescope.group);
    const islandBoat=createIslandBoat(groundHeight);islandBoat.group.userData.boat=true;scene.add(islandBoat.group);
    const sailingIslands=createSailingIslands();scene.add(sailingIslands.group);
    const forestPortals=createForestPortals(groundHeight);forestPortals.update(0);
    forestPortals.entries.forEach(p=>scene.add(p.group));
    // Paths follow a loose arc around the four places.
    const paths:THREE.CatmullRomCurve3[]=[];
    const path=(points:number[][],width:number)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],0,p[1])));paths.push(curve);
      const p:number[]=[],uv:number[]=[],idx:number[]=[];const n=120;
      for(let i=0;i<=n;i++){const t=i/n,v=curve.getPoint(t),d=curve.getTangent(t),normal=new THREE.Vector3(-d.z,0,d.x);
        for(const side of [-1,1]){const w=width*(.47+.042*Math.sin(5*v.x+3*v.z+side)+.047*Math.cos(7*v.z+side*2));const x=v.x+normal.x*w*side,z=v.z+normal.z*w*side;p.push(x,groundHeight(x,z)+.025,z);uv.push(side===-1?0:1,t*10);}if(i<n){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
      const m=createFineForestGround(false,'#53483c');m.side=THREE.DoubleSide;const trail=new THREE.Mesh(g,m);trail.receiveShadow=true;scene.add(trail);return curve;
    };
    path([[4,57],[1,39],[-2.3,31],[0,25],[0,17],[-3,12],[-8,10],[-11,8]],1.6);
    path([[-11,8],[-13,1],[-10,-4],[-5,-4.6]],1.25);
    path([[-5,-4.6],[0,-2],[4,-1.4],[9,-1.5]],1.3);
    path([[9,-1.5],[15,1],[17,6],[13,13]],1.2);
    path([[13,13],[8,16],[2,16],[0,17]],1.5);
    path([[-3,12],[1,7],[3,2],[4,-1.4]],.85);
    const portalDoors=forestPortals.entries.map(p=>p.door);
    path([[-13,1],[-15.7,1.5],[-18,-.1],[portalDoors[0].x,portalDoors[0].z]],1.05);
    path([[-8,10],[-13,14],[-16,16.5],[portalDoors[1].x,portalDoors[1].z]],1.05);
    path([[15,1],[17,2.5],[19,2],[portalDoors[2].x,portalDoors[2].z]],1.05);
    path([[-13,1],[-15,-5],[-14,-11],[-15,-16]],1.08);
    path([[0,-2],[1.5,-5],[2,-7.5],[2,-9.8]],.85);
    const pathSamples=paths.flatMap(p=>p.getPoints(70));
    const pathCells=new Map<string,THREE.Vector3[]>();const cellSize=2.5;
    for(const p of pathSamples){const key=`${Math.floor(p.x/cellSize)},${Math.floor(p.z/cellSize)}`;const list=pathCells.get(key)??[];list.push(p);pathCells.set(key,list);}
    const distanceToPath=(x:number,z:number)=>{let d=999;const cx=Math.floor(x/cellSize),cz=Math.floor(z/cellSize);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const p of pathCells.get(`${cx+dx},${cz+dz}`)??[])d=Math.min(d,(p.x-x)**2+(p.z-z)**2);return Math.sqrt(d);};
    const doors=BUILDINGS.map(b=>new THREE.Vector3(b.x,0,b.z+(b.id===0?3.2:b.id===1?2.8:b.id===4?2.2:3.8)));
    forestPortals.entries.forEach(p=>{doors[p.id]=p.door;});
    const buildings:THREE.Group[]=[];
    const lightAt=(group:THREE.Group,y:number,power=24)=>{const l=new THREE.PointLight('#ffc379',power,10,2);l.position.set(0,y,2.75);group.add(l);};
    const deck=(group:THREE.Group,w:number,d:number)=>{box(w,.24,d,wood,0,.1,0,group);for(let i=0;i<18;i++)box(w,.018,.028,darkwood,0,.23,-d/2+i*d/18,group);};
    for(const b of BUILDINGS){const g=new THREE.Group();g.position.set(b.x,groundHeight(b.x,b.z),b.z);g.userData.buildingId=b.id;scene.add(g);buildings.push(g);glow(b.x,b.z+2.8,6);lightAt(g,2.2,b.id===2?12:21);}
    forestPortals.entries.forEach(p=>buildings.push(p.group));
    // A slim glazed pavilion with an open entrance facing the path.
    {
      const g=buildings[4];
      const glass=new THREE.MeshPhysicalMaterial({color:0xc0e9df,transparent:true,opacity:.17,roughness:.14,depthWrite:false});
      deck(g,4.0,3.2);
      for(const x of [-1.8,1.8]){
        box(.035,2.35,2.7,glass,x,1.45,0,g);
        for(const z of [-1.35,1.35])box(.085,2.45,.085,copper,x,1.46,z,g);
      }
      box(3.6,2.35,.035,glass,0,1.45,-1.35,g);
      box(4.05,.07,3.15,glass,0,2.73,0,g);
      for(const x of [-1.97,0,1.97])box(.065,.09,3.15,copper,x,2.74,0,g);
      for(const z of [-1.55,1.55])box(4.05,.11,.08,copper,0,2.73,z,g);
      box(3.7,.035,.045,warm,0,2.65,1.52,g);
      box(1.25,.14,.55,wood,-.72,.68,-.85,g);
      for(const x of [-1.2,-.25])box(.08,.48,.4,darkwood,x,.42,-.85,g);
      box(1.35,.12,.54,stone,0,.10,1.83,g);
    }
    // 01 — a timber A-frame, open and bright towards the path.
    {
      const g=buildings[0];deck(g,7.2,6);box(4.6,.12,1,stone,0,.02,3.3,g);box(3.5,.12,.6,stone,0,-.04,4,g);
      const triangle=new THREE.Shape();triangle.moveTo(-3,0);triangle.lineTo(0,5.8);triangle.lineTo(3,0);triangle.closePath();
      const facadeGeo=new THREE.ShapeGeometry(triangle);
      const facadeUv=facadeGeo.attributes.uv;
      for(let v=0;v<facadeUv.count;v++)facadeUv.setXY(v,facadeUv.getX(v)/6+.5,facadeUv.getY(v)/5.8);
      const pane=new THREE.Mesh(facadeGeo,lanternRoom('atelier'));pane.position.set(0,.25,2.52);g.add(pane);
      const inner=new THREE.Mesh(new THREE.ShapeGeometry(triangle),new THREE.MeshBasicMaterial({color:'#e9ad62',transparent:true,opacity:.08}));inner.position.set(0,.25,2.54);g.add(inner);
      for(const z of [-2.65,2.65])for(const sign of [-1,1])beam(new THREE.Vector3(sign*3.25,.22,z),new THREE.Vector3(0,6.2,z),.12,darkwood,g);
      for(const sign of [-1,1]){const roof=box(6.84,.18,5.8,darkwood,sign*1.63,3.2,0,g);roof.rotation.z=-sign*Math.atan(6/3.25);
        for(let i=0;i<12;i++){const x=sign*(i/12*3.28),y=6.22-Math.abs(x)/3.28*6;box(.035,.045,5.9,wood,x,y,0,g);}}
      for(const x of [-2,-1,0,1,2])box(.07,5.4-Math.abs(x)*1.8,.09,darkwood,x,(5.4-Math.abs(x)*1.8)/2+.25,2.59,g);
      box(5.3,.08,.12,darkwood,0,2.15,2.62,g);box(3.5,.08,.12,darkwood,0,4,2.62,g);
      box(1.1,2,.13,darkwood,.3,1.25,2.67,g);box(.86,1.75,.14,warm,.3,1.25,2.75,g);box(.06,1.75,.16,darkwood,.3,1.25,2.84,g);
      box(.1,.1,.08,bright,.59,1.15,2.85,g);box(.35,1.4,.35,stone,1.7,3.9,-1.4,g);
      for(const x of [-2.9,2.9]){cyl(.14,.52,wood,x,.5,2.7,g);cyl(.17,.22,warm,x,.8,2.7,g);}
    }
    // 02 — an octagonal lantern tower.
    {
      const g=buildings[1];cyl(2.5,.24,stone,0,.12,0,g,10);cyl(1.85,3.38,wood,0,1.79,0,g,8);
      cyl(1.58,2.5,lanternRoom('tower'),0,4.75,0,g,8);cyl(1.52,2.2,warm,0,4.85,0,g,8);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;cyl(.095,5.8,darkwood,Math.sin(a)*1.7,3.05,Math.cos(a)*1.7,g,6);}
      for(const y of [3.5,4.7,6])cyl(1.9,.14,darkwood,0,y,0,g,8);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.2,8),copper);roof.position.y=6.7;g.add(roof);cyl(.08,.7,wood,0,7.55,0,g,6);
      box(.85,2.05,.12,warm,0,1.17,1.75,g);box(.06,2.05,.15,darkwood,0,1.17,1.83,g);
      for(let i=0;i<4;i++)box(1.6-i*.1,.16,.7,stone,0,i*.12,2.25-i*.16,g);
      for(let i=0;i<7;i++)cyl(1.88,.025,copper,0,.45+i*.4,0,g,8);
    }
    // 03 — a glass winter garden with arching ribs and plants inside.
    {
      const g=buildings[2];deck(g,6.9,5.6);
      const r=2.8;const vertices:number[]=[],indices:number[]=[];
      for(let k=0;k<=1;k++)for(let i=0;i<=32;i++){const a=i/32*Math.PI;vertices.push(Math.cos(a)*r,Math.sin(a)*r+.4,k===0?-2.35:2.35);}
      for(let i=0;i<32;i++)indices.push(i,i+1,i+33,i+1,i+34,i+33);
      const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geom.setIndex(indices);geom.computeVertexNormals();
      g.add(new THREE.Mesh(geom,new THREE.MeshPhysicalMaterial({color:'#7bafa5',metalness:.1,roughness:.16,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false})));
      for(const z of [-2.35,-1.2,0,1.2,2.35]){const curve=new THREE.EllipseCurve(0,.4,r,r,0,Math.PI,false,0);const pts=curve.getPoints(40).map(p=>new THREE.Vector3(p.x,p.y,z));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.045,5,false),copper));}
      for(const a of [.3,.9,Math.PI/2,2.25,2.85])beam(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r+.4,-2.4),new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r+.4,2.4),.04,copper,g);
      const end=new THREE.Shape();end.moveTo(-r,.4);end.absarc(0,.4,r,Math.PI,0,true);end.lineTo(-r,.4);
      const facade=new THREE.Mesh(new THREE.ShapeGeometry(end),new THREE.MeshBasicMaterial({color:'#e6b872',transparent:true,opacity:.48,side:THREE.DoubleSide}));facade.position.z=2.36;g.add(facade);
      box(1.1,2.1,.1,darkwood,0,1.32,2.45,g);box(.92,1.9,.1,warm,0,1.33,2.51,g);box(.045,1.9,.12,copper,0,1.33,2.6,g);
      const leafmat=mat('#355a3b'),ceramic=mat('#76634b');for(let i=0;i<15;i++){const x=(rnd()-.5)*4.5,z=(rnd()-.5)*3.6;cyl(.22,.42,ceramic,x,.4,z,g,8);
        for(let j=0;j<5;j++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.32,6,4),leafmat);leaf.position.set(x+(rnd()-.5)*.35,.8+rnd()*.9,z+(rnd()-.5)*.4);leaf.scale.set(.5,1.8,.5);leaf.rotation.z=(rnd()-.5)*1.5;g.add(leaf);}}
      for(const z of [-2.1,2.1]){const l=new THREE.PointLight('#ffcf86',9,6);l.position.set(0,1.3,z);g.add(l);}
    }
    // 04 — a low circular pavilion, a warm refuge among the tall grass.
    {
      const g=buildings[3];cyl(3.7,.2,stone,0,.08,0,g,48);cyl(3.35,.22,wood,0,.25,0,g,48);cyl(2.9,2.6,lanternRoom('library'),0,1.65,0,g,48);
      for(let i=0;i<28;i++){const a=i/28*Math.PI*2;cyl(.075,2.8,darkwood,Math.sin(a)*2.95,1.7,Math.cos(a)*2.95,g,5);}
      cyl(3.45,.2,darkwood,0,3.16,0,g,48);cyl(3.18,.12,copper,0,3.3,0,g,48);
      const dome=new THREE.Mesh(new THREE.SphereGeometry(2.65,36,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#997744',metalness:.27,roughness:.48}));dome.scale.y=.22;dome.position.y=3.35;g.add(dome);
      const skylight=new THREE.Mesh(new THREE.SphereGeometry(.85,24,12,0,Math.PI*2,0,Math.PI/2),warm);skylight.scale.y=.35;skylight.position.y=3.85;g.add(skylight);
      for(const y of [.47,2.85])cyl(2.99,.08,darkwood,0,y,0,g,48);
      box(1.1,2.1,.18,warm,0,1.5,3.0,g);box(.06,2.1,.2,darkwood,0,1.5,3.1,g);
      box(1.9,.17,.75,stone,0,.16,3.45,g);box(2.15,.12,.7,stone,0,.02,4,g);
    }
    // Layered pines enclose the clearing, leaving its centre open to explore.
    
    const treePlacements:Array<{x:number;z:number;height:number}>=[];
    const pine=(x:number,z:number,height:number)=>{
      if(PORTALS.some(p=>Math.hypot(x-p.x,z-p.z)<5.6)||!cellarTreeAllowed(x,z,height))return;
      treePlacements.push({x,z,height});
    };
    for(let i=0;i<83;i++){
      let x=(rnd()-.5)*88,z=-16+rnd()*49;
      if(Math.abs(x)<21&&z>-17) x=Math.sign(x||1)*(22+rnd()*18);
      if(z>20&&Math.abs(x)<25)continue;pine(x,z,6+rnd()*7);
    }
    for(const p of [[-25,17,15],[-28,25,17],[28,15,15],[31,26,18],[-22,-13,10],[22,-15,10]])pine(p[0],p[1],p[2]);
    const distantTreeCount=window.matchMedia('(max-width:700px)').matches?360:650;
    for(let i=0;i<distantTreeCount;i++){
      const side=i%2?-1:1,x=side*(37+rnd()*145),z=-17+rnd()*185,h=7+rnd()*13;
      treePlacements.push({x,z,height:h});
    }
    addWoods(scene,treePlacements,groundHeight);
    const forestDetails=createForestDetails(buildings,treePlacements,groundHeight);scene.add(forestDetails.group);
    dressCabins(buildings,forestDetails.group);
    for(const building of buildings)building.traverse(obj=>{if(obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial&&!obj.material.transparent){obj.castShadow=true;obj.receiveShadow=true}});
    // Each tapered blade bends in the breeze in its vertex shader.
    const bladeGeo=new THREE.BufferGeometry();
    bladeGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.04,0,0,0,0,.012,.04,0,0,-.028,.48,.025,0,.48,.037,.028,.48,.025,-.013,.98,.09,0,.98,.096,.013,.98,.09,.035,1.36,.18],3));
    bladeGeo.setIndex([0,1,3,1,4,3,1,2,4,2,5,4,3,4,6,4,7,6,4,5,7,5,8,7,6,7,9,7,8,9]);bladeGeo.computeVertexNormals();
    const grassMat=new THREE.MeshStandardMaterial({color:'#ccedde',side:THREE.DoubleSide,roughness:1});
    const wind={value:0},grassTimeUniform={value:0};
    const grassPlayer={value:new THREE.Vector3(0,0,15)},grassVelocity={value:new THREE.Vector2()};
    const grassTrail={value:Array.from({length:12},()=>new THREE.Vector4(999,999,-100,0))};
    let grassTime=0,lastTrailAt=-1,trailIndex=0;
    grassMat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uWind:wind,uGrassTime:grassTimeUniform,uPlayer:grassPlayer,uVelocity:grassVelocity,uTrail:grassTrail});
      shader.vertexShader=`varying float vBladeHeight;varying vec3 vMoonSheen;
        uniform float uWind;
        uniform float uGrassTime;
        uniform vec3 uPlayer;
        uniform vec2 uVelocity;
        uniform vec4 uTrail[12];
        `+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vBladeHeight=clamp(position.y/1.36,0.,1.);
        vec3 root=instanceMatrix[3].xyz;
        float glade=.5+.5*sin(.48*root.x+.35*root.z+1.4*sin(.32*root.z)+.65*sin(.17*root.x));
        float dew=.35+.65*abs(instanceMatrix[0].x);
        float pools=exp(-.17*dot((root.xz-uPlayer.xz),(root.xz-uPlayer.xz)));
        vMoonSheen=(mix(vec3(.004,.011,.016),vec3(.024,.078,.091),glade*glade)*dew+vec3(.29,.105,.018)*pools);
        transformed.x+=sin(uWind*1.2+root.x*.35+root.z*.24)*position.y*position.y*.13;
        transformed.z+=cos(uWind*.85+root.x*.22)*position.y*position.y*.07;
        vec2 away=root.xz-uPlayer.xz;
        float playerDistance=length(away);
        float speed=min(1.,length(uVelocity));
        float contact=1.-smoothstep(.2,1.25+speed*.55,playerDistance);
        vec2 worldPush=away/max(.12,playerDistance)*contact*.9+uVelocity*contact*.24;
        float press=contact;
        float strongest=0.;
        vec2 wake=vec2(0.);
        if(playerDistance<10.)for(int i=0;i<12;i++){
          float age=max(0.,uGrassTime-uTrail[i].z);
          vec2 delta=root.xz-uTrail[i].xy;
          float distanceToStep=length(delta);
          float recovery=exp(-age*1.65)*(.78+.22*cos(age*7.))*(1.-smoothstep(1.4,1.9,age));
          float influence=(1.-smoothstep(.15,1.55,distanceToStep))*recovery*uTrail[i].w;
          if(influence>strongest){strongest=influence;wake=delta/max(.12,distanceToStep)*influence*.88;}
        }
        worldPush+=wake*.7;
        float pushLength=length(worldPush);
        if(pushLength>1.1)worldPush*=1.1/pushLength;
        press=max(press,strongest);
        vec3 worldBend=vec3(worldPush.x,-press*.38,worldPush.y);
        // Instance columns include each blade's rotation and scale. Their
        // squared lengths convert world displacement back to blade-local axes.
        mat3 basis=mat3(instanceMatrix);
        vec3 localBend=vec3(dot(worldBend,basis[0])/max(.001,dot(basis[0],basis[0])),
          dot(worldBend,basis[1])/max(.001,dot(basis[1],basis[1])),
          dot(worldBend,basis[2])/max(.001,dot(basis[2],basis[2])));
        transformed+=localBend*pow(clamp(position.y/1.3,0.,1.),1.7);`);
      shader.fragmentShader='varying float vBladeHeight;varying vec3 vMoonSheen;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(.47,.61,.43),vec3(1.08,1.15,.92),smoothstep(0.,1.,vBladeHeight)); diffuseColor.rgb+=vMoonSheen*pow(vBladeHeight,3.);');
    };
    // Broad overlapping populations share one continuous meadow mask. The
    // detailed blades taper gradually into clustered blades beyond the paths.
    const smooth=THREE.MathUtils.smoothstep;
    const meadowMask=(x:number,z:number)=>{
      let clearance=Math.min(Math.max(Math.abs(x+16)-2.76,z+15.88),distanceToPath(x,z)-.52,cellarGrassClearance(x,z));
      clearance=Math.min(clearance,z-(-21+Math.sin(x*.16)*2+Math.cos(x*.38)*.7));
      for(const b of BUILDINGS){const dx=Math.abs(x-b.x)-(b.id===0?3.65:b.id===4?2.15:3.8),dz=Math.abs(z-b.z)-(b.id===0?3.4:b.id===4?1.7:3.3);clearance=Math.min(clearance,Math.max(dx,dz));}
      for(const p of PORTALS)clearance=Math.min(clearance,Math.hypot(x-p.x,z-p.z)-2.35);
      const edge=smooth(clearance,0,1.8);
      const patch=.76+.14*Math.sin(x*.065+Math.sin(z*.047)*1.8)*Math.cos(z*.055)+.08*Math.sin((x+z)*.12);
      return {density:edge*patch,height:.4+.6*smooth(clearance,0,2.5)};
    };
    addWayside(scene,paths,groundHeight,meadowMask);
    const mobileMeadow=window.matchMedia('(max-width:700px)').matches;
    const bladeCount=mobileMeadow?49000:88000;
    const grass=new THREE.InstancedMesh(bladeGeo,grassMat,bladeCount),dummy=new THREE.Object3D();grass.name='Continuous detailed meadow blades';
    let gi=0;for(let i=0;i<bladeCount*5&&gi<bladeCount;i++){
      const x=(rnd()-.5)*100,z=-22+rnd()*88,mask=meadowMask(x,z);
      const edge=1-smooth(Math.hypot(x/72,(z-25)/75),.65,1.42);
      if(mask.density<=0||rnd()>mask.density*edge)continue;
      dummy.position.set(x,groundHeight(x,z)-.02,z);dummy.rotation.set(0,rnd()*6.28,(rnd()-.5)*.22);const s=(.52+rnd()*.72)*mask.height;
      dummy.scale.set(.7+rnd()*.8,s,.7+rnd()*.5);dummy.updateMatrix();grass.setMatrixAt(gi,dummy.matrix);
      const c=new THREE.Color().setHSL(.30+rnd()*.10,.24+rnd()*.14,.16+rnd()*.10);grass.setColorAt(gi,c);gi++;
    }grass.count=gi;grass.instanceMatrix.needsUpdate=true;partitionMeadow(scene,grass);
    // Five splayed blades per tuft keep the forest margins and foreground full,
    // with no rectangular clearing boundary or abrupt change in blade height.
    const tuftPositions:number[]=[],tuftIndices:number[]=[];
    for(let blade=0;blade<5;blade++){const angle=blade*2.4,c=Math.cos(angle),si=Math.sin(angle),base=tuftPositions.length/3,spread=.10+blade*.035;for(const [x,y,z] of [[-.035,0,0],[.035,0,0],[-.018,.62,.045],[.018,.62,.045],[.025,1.27,.15]])tuftPositions.push(x*c-(z+spread)*si,y,x*si+(z+spread)*c);for(const n of [0,1,2,1,3,2,2,3,4])tuftIndices.push(base+n);}
    const tuftGeo=new THREE.BufferGeometry();tuftGeo.setAttribute('position',new THREE.Float32BufferAttribute(tuftPositions,3));tuftGeo.setIndex(tuftIndices);tuftGeo.computeVertexNormals();
    const tuftCount=mobileMeadow?35000:57000;
    const farGrass=new THREE.InstancedMesh(tuftGeo,grassMat,tuftCount);farGrass.name='Extended meadow of fine grass tufts';
    let count=0;for(let i=0;i<tuftCount*4&&count<tuftCount;i++){
      const broad=rnd()<.24,x=(rnd()-.5)*(broad?245:117),z=-22+rnd()*(broad?175:100),mask=meadowMask(x,z);
      if(mask.density<=0||rnd()>mask.density)continue;
      dummy.position.set(x,groundHeight(x,z)-.025,z);dummy.rotation.set(0,rnd()*6.28,0);const height=(.52+rnd()*.7)*mask.height;dummy.scale.set(.85+rnd()*.5,height,.85+rnd()*.5);dummy.updateMatrix();farGrass.setMatrixAt(count,dummy.matrix);farGrass.setColorAt(count,new THREE.Color().setHSL(.31+rnd()*.09,.26,.16+rnd()*.09));count++;
    }farGrass.count=count;partitionMeadow(scene,farGrass);
    // Gravel and tiny wildflower seedheads reveal the scale of the meadow.
    const pebbles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.08,0),stone,800);
    for(let i=0;i<800;i++){const p=paths[Math.floor(rnd()*paths.length)].getPoint(rnd());p.x+=(rnd()-.5)*1.1;p.z+=(rnd()-.5)*1.1;dummy.position.set(p.x,groundHeight(p.x,p.z)+.05,p.z);dummy.rotation.set(rnd()*3,rnd()*3,0);dummy.scale.setScalar(.4+rnd());dummy.updateMatrix();pebbles.setMatrixAt(i,dummy.matrix);}scene.add(pebbles);
    const flowerPos=[];for(let i=0;i<370;i++){const x=(rnd()-.5)*42,z=-14+rnd()*39;if(distanceToPath(x,z)<1||cellarGrassClearance(x,z)<.25)continue;flowerPos.push(x,groundHeight(x,z)+.6+rnd()*.4,z);}
    const flowerGeo=new THREE.BufferGeometry();flowerGeo.setAttribute('position',new THREE.Float32BufferAttribute(flowerPos,3));scene.add(new THREE.Points(flowerGeo,new THREE.PointsMaterial({color:'#b4bea3',size:.055,transparent:true,opacity:.6})));
    const pathLights=new THREE.Group();
    // Low wooden path lights point quietly to the entrances.
    for(let j=0;j<paths.length;j++){for(let i=1;i<5;i++){const p=paths[j].getPoint(i/5),d=paths[j].getTangent(i/5);p.x+=d.z*.9;p.z-=d.x*.9;
      const y=groundHeight(p.x,p.z);cyl(.057,.45,wood,p.x,y+.22,p.z,pathLights);cyl(.086,.17,warm,p.x,y+.48,p.z,pathLights,8);
      cyl(.118,.031,copper,p.x,y+.578,p.z,pathLights,8);cyl(.104,.035,darkwood,p.x,y+.39,p.z,pathLights,8);
      glow(p.x,p.z,1.15);}}
    batchMarineDetails(pathLights);scene.add(pathLights);
    const fireCount=184,fireBase:number[]=[],firePositions=new Float32Array(fireCount*3),phases:number[]=[];
    for(let i=0;i<fireCount;i++){fireBase.push((rnd()-.5)*43,.45+rnd()*2.3,-15+rnd()*40);phases.push(rnd()*6.28);}
    const fireGeo=new THREE.BufferGeometry();fireGeo.setAttribute('position',new THREE.BufferAttribute(firePositions,3));fireGeo.setAttribute('aPhase',new THREE.Float32BufferAttribute(phases,1));
    const fireMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uPixel:{value:1}},
      vertexShader:`attribute float aPhase;varying float vAlpha;uniform float uTime;uniform float uPixel;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(27.,260.*uPixel/-mv.z);vAlpha=.3+.7*pow(.5+.5*sin(uTime*1.1+aPhase),2.);}`,
      fragmentShader:`varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*7.)*vAlpha;gl_FragColor=vec4(vec3(.85,1.,.36)*(1.+exp(-d*d*95.)*3.1),a);}`});
    scene.add(new THREE.Points(fireGeo,fireMat));
    // A little cloaked visitor carries a lantern through the clearing.
    const visitor=new THREE.Group();
    const stepVisitor=dressTraveller(visitor);
    const lanternGlass=new THREE.MeshStandardMaterial({color:'#ffdb91',emissive:'#ffc467',emissiveIntensity:3.8,roughness:.2,metalness:.05,transparent:true,opacity:.76});
    const lantern=box(.14,.21,.14,lanternGlass,-.31,.54,.12,visitor);lantern.name='Hand lantern luminous glass';
    box(.19,.035,.19,wood,-.31,.665,.12,visitor);box(.18,.03,.18,wood,-.31,.42,.12,visitor);
    for(const x of [-.38,-.24])for(const z of [.05,.19])box(.012,.23,.012,wood,x,.54,z,visitor);
    beam(new THREE.Vector3(-.1,.72,0),new THREE.Vector3(-.31,.69,.12),.035,wood,visitor);
    const lanternCore=new THREE.Mesh(new THREE.SphereGeometry(.042,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(5.0,3.2,1.2),toneMapped:false}));lanternCore.scale.y=1.55;lanternCore.position.set(-.31,.54,.12);visitor.add(lanternCore);
    const lanternHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:radial('rgba(255,203,126,.64)'),color:'#ffe0ae',transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));lanternHalo.name='Hand lantern warm halo';lanternHalo.position.set(-.31,.54,.12);lanternHalo.scale.set(.85,.85,1);visitor.add(lanternHalo);
    const lanternPool=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),new THREE.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.19}));lanternPool.name='Hand lantern floor pool';lanternPool.rotation.x=-Math.PI/2;lanternPool.position.set(-.18,.045,.1);visitor.add(lanternPool);
    const lanternLight=new THREE.PointLight('#ffd090',5.6,6,1.65);lanternLight.name='Visitor lantern light';lanternLight.position.set(-.31,.57,.12);visitor.add(lanternLight);
    const footring=new THREE.Mesh(new THREE.RingGeometry(.34,.38,40),new THREE.MeshBasicMaterial({color:'#d7dca7',transparent:true,opacity:.6,side:THREE.DoubleSide}));footring.rotation.x=-Math.PI/2;footring.position.y=.03;visitor.add(footring);
    const pinCanvas=document.createElement('canvas');pinCanvas.width=100;pinCanvas.height=128;const pinCtx=pinCanvas.getContext('2d')!;
    pinCtx.fillStyle='#c29aff';pinCtx.beginPath();pinCtx.moveTo(50,116);pinCtx.bezierCurveTo(35,91,13,62,13,41);pinCtx.bezierCurveTo(13,0,87,0,87,41);pinCtx.bezierCurveTo(87,62,65,91,50,116);pinCtx.fill();pinCtx.fillStyle='#55367a';pinCtx.beginPath();pinCtx.arc(50,40,15,0,Math.PI*2);pinCtx.fill();
    const locator=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(pinCanvas),transparent:true,depthWrite:false,depthTest:false,fog:false,sizeAttenuation:false,opacity:.9}));locator.name='Visitor location pin';locator.scale.set(.025,.032,1);locator.position.y=2.3;locator.renderOrder=10;visitor.add(locator);
    const player=new THREE.Vector3(0,0,15);visitor.position.copy(player);scene.add(visitor);
    const goalMarker=new THREE.Mesh(new THREE.RingGeometry(.28,.32,32),new THREE.MeshBasicMaterial({color:'#d3d7a7',transparent:true,opacity:.5,side:THREE.DoubleSide}));goalMarker.rotation.x=-Math.PI/2;goalMarker.visible=false;scene.add(goalMarker);
    const keys=new Set<string>();const raycaster=new THREE.Raycaster();let goal:THREE.Vector3|null=null,fastTravel=false,near:number|null=null,disposed=false,raf=0,lastEmit=0;
    const clamp=(v:THREE.Vector3)=>{v.x=THREE.MathUtils.clamp(v.x,NIGHT_WORLD.walk.minX,NIGHT_WORLD.walk.maxX);v.z=THREE.MathUtils.clamp(v.z,NIGHT_WORLD.walk.minZ,NIGHT_WORLD.walk.maxZ);return v;};
    const colliders:WalkCollider[]=[...BUILDINGS.map(b=>b.id===1||b.id===3?{kind:'circle' as const,x:b.x,z:b.z,radius:b.id===1?1.93:3.2,name:b.title}:{kind:'rect' as const,x:b.x,z:b.z,halfX:b.id===0?3.35:b.id===4?1.85:3.0,halfZ:b.id===0?2.8:b.id===4?1.4:2.45,name:b.title}),...PORTALS.map(p=>({kind:'circle' as const,x:p.x,z:p.z,radius:1.48,name:'story bubble'})),...treePlacements.map(t=>({kind:'circle' as const,x:t.x,z:t.z,radius:.3,name:'tree'})),{kind:'circle',x:8.2,z:15.7,radius:.93,name:'telescope'},{kind:'rect',x:NIGHT_WORLD.basement.x,z:NIGHT_WORLD.basement.z,halfX:1.3,halfZ:1.65,angle:-.28,name:'cellar'}];
    const navigation=createForestNavigation(colliders,NIGHT_WORLD.walk);let route:THREE.Vector3[]=[];
    const setGoal=(point:THREE.Vector3,fast:boolean)=>{route=navigation.findPath(player,point).map(p=>new THREE.Vector3(p.x,0,p.z));const end=route.at(-1);goal=route.shift()??null;fastTravel=fast&&!!goal;if(end){goalMarker.position.set(end.x,groundHeight(end.x,end.z)+.06,end.z);goalMarker.visible=true;}else goalMarker.visible=false;};
    let secretNear=false,telescopeNear=false,boatNear=false,nearSailingIsland:number|null=null;
    const waterPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    const clampSea=(v:THREE.Vector3)=>{v.x=THREE.MathUtils.clamp(v.x,-140,140);const shore=-21+Math.sin(v.x*.16)*2+Math.cos(v.x*.38)*.7;v.z=THREE.MathUtils.clamp(v.z,-170,shore-2.4);for(const island of sailingIslands.entries){const dx=v.x-island.position.x,dz=v.z-island.position.z,d=Math.hypot(dx,dz),r=island.radius+1.25;if(d<r){const angle=d>.001?Math.atan2(dz,dx):Math.atan2(player.z-island.position.z,player.x-island.position.x);v.x=island.position.x+Math.cos(angle)*r;v.z=island.position.z+Math.sin(angle)*r;}}v.y=0;return v;};
    // Clearing the selected building must not erase a newer, explicit ground tap.
    // Pausing and switching modes still cancel every kind of movement.
    cancelTravel.current=(routeOnly=false)=>{if(routeOnly&&!fastTravel)return;goal=null;route=[];fastTravel=false;goalMarker.visible=false;keys.clear();};
    travel.current=(id:number)=>{if(!doors[id])return;setGoal(doors[id].clone(),true);};
    if(live.current.destination!==null)travel.current(live.current.destination);
    const keydown=(e:KeyboardEvent)=>{if(live.current.paused||(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]'))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}};
    const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());const blur=()=>keys.clear();
    window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
    let cameraPull=1,viewCustomized=false,immersiveFollow=false;
    const cameraDrift=new THREE.Vector3();
    // Pointer gestures remain distinct from a ground/door tap, including a drag
    // that returns to its origin and every finger in a multi-touch session.
    const activePointers=new Map<number,{x:number;y:number}>();
    let gestureMoved=false,gestureMulti=false;
    const pointerdown=(e:PointerEvent)=>{
      if(activePointers.size===0){gestureMoved=false;gestureMulti=false;}
      activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size>1)gestureMulti=true;
    };
    const pointermove=(e:PointerEvent)=>{
      const origin=activePointers.get(e.pointerId);if(!origin)return;
      if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>6){gestureMoved=true;if(!live.current.paused)viewCustomized=true;}
    };
    const pointercancel=(e:PointerEvent)=>{gestureMoved=true;activePointers.delete(e.pointerId);};
    const pointerup=(e:PointerEvent)=>{
      const origin=activePointers.get(e.pointerId);
      const isTap=!!origin&&activePointers.size===1&&!gestureMoved&&!gestureMulti&&e.button===0&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<=6;
      activePointers.delete(e.pointerId);
      if(live.current.paused||!isTap)return;
      controls.update();camera.updateMatrixWorld();
      const rect=renderer.domElement.getBoundingClientRect(),p=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(p,camera);
      if(live.current.boating){const point=raycaster.ray.intersectPlane(waterPlane,new THREE.Vector3());if(point){route=[];goal=clampSea(point);fastTravel=false;goalMarker.position.set(goal.x,.16,goal.z);goalMarker.visible=true;}return;}
      const hit=raycaster.intersectObjects([...buildings,secretEntrance.group,telescope.group,islandBoat.group],true)[0];
      if(hit){let object:THREE.Object3D|null=hit.object;while(object&&object.userData.buildingId===undefined&&!object.userData.secret&&!object.userData.telescope&&!object.userData.boat)object=object.parent;
        if(object?.userData.telescope){if(telescopeNear){live.current.onUseTelescope?.();return;}setGoal(telescope.door.clone(),false);return;}
        if(object?.userData.boat){if(boatNear){live.current.onBoardBoat?.();return;}setGoal(islandBoat.door.clone(),false);return;}
        if(object?.userData.secret){if(secretNear){live.current.onEnterBasement?.();return;}setGoal(secretEntrance.door.clone(),false);return;}
        const id=object?.userData.buildingId as number|undefined;if(id!==undefined){if(near===id){live.current.onEnter(id);return;}travel.current?.(id);return;}}
      const groundHit=raycaster.intersectObject(terrain)[0];if(!groundHit||groundHit.point.z<-17)return;
      const interruptedTravel=fastTravel||live.current.destination!==null;
      setGoal(clamp(groundHit.point.clone()),false);
      if(interruptedTravel)live.current.onTravelEnd();
    };
    const wheel=()=>{if(!live.current.paused)viewCustomized=true;};
    renderer.domElement.addEventListener('pointerdown',pointerdown,true);
    renderer.domElement.addEventListener('pointermove',pointermove,true);
    renderer.domElement.addEventListener('pointerup',pointerup,true);
    renderer.domElement.addEventListener('pointercancel',pointercancel,true);
    renderer.domElement.addEventListener('wheel',wheel,{passive:true});
    // Flush any remaining damping before placing a preset. A normal frame only
    // translates camera and target together, so a manually chosen orbit survives.
    const clearInertia=()=>{controls.enableDamping=false;controls.update();controls.enableDamping=true;};
    const overview=(islandTarget=false)=>{
      clearInertia();
      const target=islandTarget?new THREE.Vector3(0,NIGHT_WORLD.camera.targetY,NIGHT_WORLD.camera.targetZ):controls.target.clone();
      controls.target.copy(target);camera.position.copy(target).add(new THREE.Vector3(0,NIGHT_WORLD.camera.height*cameraPull,NIGHT_WORLD.camera.depth*cameraPull));
      controls.update();camera.updateMatrixWorld();
    };
    cameraAction.current=(command:CameraCommand)=>{
      if(live.current.boating&&(command.action==='reset'||command.action==='overview'||command.action==='immersive')){clearInertia();viewCustomized=true;immersiveFollow=true;controls.target.set(player.x,1,player.z);camera.position.copy(controls.target).add(command.action==='overview'?new THREE.Vector3(0,31,28):command.action==='immersive'?new THREE.Vector3(0,2.7,9):new THREE.Vector3(0,5.6,18));controls.update();camera.updateMatrixWorld();return;}
      if(command.action==='reset'||command.action==='overview'){viewCustomized=false;immersiveFollow=false;cameraDrift.set(player.x*.36,0,(player.z-15)*.32);overview(true);return;}
      clearInertia();viewCustomized=true;
      if(command.action==='immersive'){
        immersiveFollow=true;cameraDrift.set(player.x,0,player.z-15);
        const offset=new THREE.Vector3().setFromSpherical(new THREE.Spherical(22,1.12,controls.getAzimuthalAngle()));
        controls.target.set(player.x,groundHeight(player.x,player.z)+1,player.z);camera.position.copy(controls.target).add(offset);
      }else{
        const offset=camera.position.clone().sub(controls.target);
        const radius=THREE.MathUtils.clamp(offset.length()*(command.action==='in'?.8:1.25),controls.minDistance,controls.maxDistance);
        camera.position.copy(controls.target).add(offset.setLength(radius));
      }
      controls.update();camera.updateMatrixWorld();
    };
    let boatingWas=false;
    boatView.current=(active:boolean)=>{if(active===boatingWas)return;boatingWas=active;clearInertia();cancelTravel.current?.();viewCustomized=active;immersiveFollow=active;
      if(active){player.copy(islandBoat.spawn);player.y=0;visitor.visible=false;cameraDrift.set(player.x,0,player.z-15);controls.minDistance=7;controls.maxDistance=65;controls.target.set(player.x,1,player.z);camera.position.copy(controls.target).add(new THREE.Vector3(0,5.6,18));}
      else{player.copy(islandBoat.door);player.y=groundHeight(player.x,player.z);visitor.visible=true;visitor.position.copy(player);cameraDrift.set(player.x*.36,0,(player.z-15)*.32);controls.minDistance=10;controls.maxDistance=nightCameraLimits(camera.aspect).maxDistance;overview(true);}
      controls.update();camera.updateMatrixWorld();};
    const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);composer.setSize(w,h);aa.uniforms.resolution.value.set(1/(w*renderer.getPixelRatio()),1/(h*renderer.getPixelRatio()));camera.aspect=w/h;
      const limits=nightCameraLimits(camera.aspect);cameraPull=limits.pull;controls.maxDistance=live.current.boating?65:limits.maxDistance;
      if(!viewCustomized&&!live.current.boating)overview();
      camera.updateProjectionMatrix();camera.updateMatrixWorld();fireMat.uniforms.uPixel.value=Math.min(window.devicePixelRatio,1.7);};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    if(live.current.cameraCommand)cameraAction.current(live.current.cameraCommand);
    const clock=new THREE.Clock();let previous=0,ready=false;
    const animate=()=>{
      if(disposed)return;raf=requestAnimationFrame(animate);const t=clock.getElapsedTime(),dt=Math.min(t-previous,.05);previous=t;
      const current=live.current;controls.enabled=!current.paused;
      if(current.paused)keys.clear();
      if(!current.paused){
        const direction=new THREE.Vector3();if(keys.size||current.boating){
          const forward=camera.getWorldDirection(new THREE.Vector3());forward.y=0;forward.normalize();
          const right=forward.clone().cross(camera.up).normalize();
          if(keys.has('w')||keys.has('arrowup'))direction.add(forward);if(keys.has('s')||keys.has('arrowdown'))direction.sub(forward);
          if(keys.has('a')||keys.has('arrowleft'))direction.sub(right);if(keys.has('d')||keys.has('arrowright'))direction.add(right);
          if(current.boating&&current.boatMove){direction.addScaledVector(forward,current.boatMove.z).addScaledVector(right,current.boatMove.x);}}
        let walking=false;
        if(direction.lengthSq()>0){if(fastTravel)current.onTravelEnd();direction.normalize();if(current.boating){player.addScaledVector(direction,dt*8.5);clampSea(player);}else{const next=navigation.move(player,player.clone().addScaledVector(direction,dt*4.8));player.x=next.x;player.z=next.z;}route=[];goal=null;goalMarker.visible=false;fastTravel=false;walking=true;}
        else if(goal){direction.copy(goal).sub(player);direction.y=0;const distance=direction.length();if(distance<.12){player.x=goal.x;player.z=goal.z;goal=route.shift()??null;if(!goal)goalMarker.visible=false;if(!goal&&fastTravel){fastTravel=false;current.onTravelEnd();}}
          else{direction.normalize();const next=player.clone().addScaledVector(direction,Math.min(distance,dt*(current.boating?8.5:fastTravel?10:4.8)));if(current.boating)player.copy(clampSea(next));else{const moved=navigation.move(player,next);player.x=moved.x;player.z=moved.z;}walking=true;}}
        if(walking){const turn=Math.atan2(direction.x,direction.z)-visitor.rotation.y;visitor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10));}
        if(current.boating)clampSea(player);player.y=current.boating?0:groundHeight(player.x,player.z);visitor.position.copy(player);visitor.position.y+=walking&&!current.reducedMotion?Math.sin(t*16)*.045:0;
        let nearest:number|null=null;for(let i=0;!current.boating&&i<doors.length;i++)if(Math.hypot(player.x-doors[i].x,player.z-doors[i].z)<2.3)nearest=i;
        if(nearest!==near){near=nearest;current.onNear(near);}
        grassTime+=dt;grassTimeUniform.value=grassTime;grassPlayer.value.copy(player);
        grassVelocity.value.lerp(new THREE.Vector2(direction.x,direction.z).multiplyScalar(walking?1:0),1-Math.exp(-dt*9));
        if(walking&&grassTime-lastTrailAt>.11){grassTrail.value[trailIndex].set(player.x,player.z,grassTime,1);trailIndex=(trailIndex+1)%grassTrail.value.length;lastTrailAt=grassTime;}
        const nextSecret=!current.boating&&Math.hypot(player.x-NIGHT_WORLD.basement.x,player.z-NIGHT_WORLD.basement.z)<NIGHT_WORLD.basement.radius;
        const nextTelescope=!current.boating&&player.distanceTo(telescope.door)<3, nextBoat=!current.boating&&Math.hypot(player.x-islandBoat.door.x,player.z-islandBoat.door.z)<3.2;
        const nextIsland=current.boating?sailingIslands.entries.find(island=>Math.hypot(player.x-island.position.x,player.z-island.position.z)<island.radius+4.8)?.id??null:null;
        if(nextIsland!==nearSailingIsland){nearSailingIsland=nextIsland;current.onSailingIslandNear?.(nearSailingIsland);}
        if(nextTelescope!==telescopeNear){telescopeNear=nextTelescope;current.onTelescopeNear?.(telescopeNear);}if(nextBoat!==boatNear){boatNear=nextBoat;current.onBoatNear?.(boatNear);}
        if(nextSecret!==secretNear){secretNear=nextSecret;current.onSecretNear?.(secretNear);}
        locator.position.y=2.3+(current.reducedMotion?0:Math.sin(t*1.7)*.07);
        const motionTime=current.reducedMotion?0:t;stepVisitor(motionTime,dt,walking&&!current.boating&&!current.reducedMotion);forestDetails.update(motionTime);telescope.update(motionTime);islandBoat.update(motionTime,!!current.boating,player,visitor.rotation.y,current.boating&&walking?8.5:0);sailingIslands.update(motionTime,current.sailingLitIds??[]);wind.value=motionTime;nightWater.update(motionTime,islandBoat.group.userData.boatMesh,current.boating&&walking?1:0);forestPortals.update(motionTime,near);fireMat.uniforms.uTime.value=motionTime;
        for(let i=0;i<fireCount;i++){const j=i*3,phase=phases[i];firePositions[j]=fireBase[j]+Math.sin(motionTime*.22+phase)*.85;firePositions[j+1]=fireBase[j+1]+Math.sin(motionTime*.5+phase)*.3;firePositions[j+2]=fireBase[j+2]+Math.cos(motionTime*.2+phase)*.65;}fireGeo.attributes.position.needsUpdate=true;
        footring.scale.setScalar(1+(current.reducedMotion?0:Math.sin(t*2)*.07));
      }
      if(!current.paused){
        const nextDrift=cameraDrift.clone().lerp(new THREE.Vector3(player.x*(immersiveFollow?1:.36),0,(player.z-15)*(immersiveFollow?1:.32)),.05);
        const delta=nextDrift.clone().sub(cameraDrift);camera.position.add(delta);controls.target.add(delta);cameraDrift.copy(nextDrift);controls.update(dt);
      }
      nightSky.update(current.reducedMotion?0:t,camera.position);
      camera.updateMatrixWorld();
      if(t-lastEmit>.1&&(!current.paused||!ready)){lastEmit=t;current.onPosition(player.x,player.z);
        if(current.onLabels){
          const w=host.clientWidth,h=host.clientHeight,compact=w<640&&!immersiveFollow;
          const labels=[...BUILDINGS,...PORTALS].map(b=>{
            const height=b.id===4?3.2:b.id>=5?5.5:b.id===1?8:b.id===0?6.8:4.5;
            const p=new THREE.Vector3(b.x,groundHeight(b.x,b.z)+height,b.z).project(camera);
            return {id:b.id,x:(p.x*.5+.5)*w,y:(-p.y*.5+.5)*h+(compact?([2,-13,-12,8,6,-15,5,-3][b.id]??0):0),
              visible:p.z<1&&p.z>-1&&p.x>-1.2&&p.x<1.2&&p.y>-1.2&&p.y<1.2};
          });
          if(compact){
            // In portrait the two western bubbles can line up. Move the
            // nearer caption below its own bubble only while they overlap.
            const bubbles=PORTALS.map(b=>{
              const p=new THREE.Vector3(b.x,groundHeight(b.x,b.z)+2.15,b.z).applyMatrix4(camera.matrixWorldInverse);
              const r=h*.5*camera.projectionMatrix.elements[5]*BUBBLE_RADIUS/Math.max(.1,-p.z);
              p.applyMatrix4(camera.projectionMatrix);
              return {id:b.id,x:(p.x*.5+.5)*w,y:(.5-p.y*.5)*h,r};
            });
            for(const b of bubbles){
              const label=labels.find(l=>l.id===b.id)!;
              if(!label.visible)continue;
              const half=(b.id===5?34:22)+(near===b.id?12:0);
              label.x=THREE.MathUtils.clamp(label.x,half+6,w-half-6);
              const overlap=bubbles.some(other=>other.id!==b.id&&other.y<b.y&&
                Math.abs(label.x-other.x)<half+other.r+4&&Math.abs(label.y-15-other.y)<other.r+18);
              if(overlap&&b.y+b.r+46<h-76)label.y=b.y+b.r+41;
            }
          }
          current.onLabels(labels);
        }
      }
      if(!current.paused||!ready)composer.render();if(!ready){ready=true;current.onReady();}
    };animate();
    return()=>{disposed=true;cancelAnimationFrame(raf);travel.current=null;cancelTravel.current=null;cameraAction.current=null;boatView.current=null;orbit.current=null;controls.dispose();observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);renderer.domElement.removeEventListener('pointerdown',pointerdown,true);renderer.domElement.removeEventListener('pointermove',pointermove,true);renderer.domElement.removeEventListener('pointerup',pointerup,true);renderer.domElement.removeEventListener('pointercancel',pointercancel,true);renderer.domElement.removeEventListener('wheel',wheel);
      scene.remove(telescope.group,islandBoat.group,sailingIslands.group);telescope.dispose();islandBoat.dispose();sailingIslands.dispose();
      scene.remove(nightWater.group);nightWater.dispose();scene.remove(nightSky.group);nightSky.dispose();
      const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();scene.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh instanceof THREE.InstancedMesh)mesh.dispose();if(mesh.geometry)geometries.add(mesh.geometry);if(mesh.material){if(Array.isArray(mesh.material))mesh.material.forEach(m=>materials.add(m));else materials.add(mesh.material);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>{for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);m.dispose();});textures.forEach(t=>t.dispose());aa.dispose();outputPass.dispose();moonlight.shadow.dispose();glowTexture.dispose();bloom.dispose();composer.dispose();renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div ref={mount} style={{position:'absolute',inset:0,overflow:'hidden'}}>{failed&&
    <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',color:'#d7dfd0',padding:'120px 24px 210px',overflowY:'auto',textAlign:'center',background:'radial-gradient(ellipse at 65% 50%,#284139,#0e1b29)'}}>
      <div style={{width:'min(480px,100%)'}}>
        <p role="status" style={{fontSize:13,lineHeight:1.8,marginBottom:24,color:'#aebbb2'}}>当前浏览器无法显示 3D 场景。<br/>每一扇门依然为你敞开。</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
          {[...BUILDINGS,...PORTALS].map(b=><button key={b.id} type="button" onClick={()=>live.current.onEnter(b.id)} style={{border:'1px solid rgba(215,223,208,.25)',borderRadius:8,background:'rgba(25,43,43,.8)',color:'#e6eadc',cursor:'pointer',padding:'18px 12px',fontSize:15,textAlign:'left'}}>
            <span style={{display:'block',fontSize:10,letterSpacing:2,color:'#acb995',marginBottom:9}}>{'number' in b?b.number:'↗'} / ENTER</span>{b.title}<span aria-hidden="true" style={{float:'right',color:'#c9d69f'}}>↗</span>
          </button>)}
        </div>
      </div>
    </div>}</div>;
}
