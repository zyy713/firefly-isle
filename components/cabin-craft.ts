import * as THREE from 'three';
import {batchMarineDetails,timberFinish} from './marine-craft';

// A translucent silk shade, printed from the silhouettes of books, pots,
// pendant lights and foliage. The frames, lintels and lamps sit in front.
export function lanternRoom(kind:'library'|'atelier'|'tower'){
 const canvas=document.createElement('canvas');
 canvas.width=kind==='library'?2048:1024;canvas.height=512;
 const c=canvas.getContext('2d')!,W=canvas.width;
 let seed=5738;
 const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const grad=c.createLinearGradient(0,0,0,512);
 for(const [at,col] of [[0,'#432838'],[.19,'#c67438'],[.52,'#ffbe67'],[.85,'#db8b47'],[1,'#744339']] as const)grad.addColorStop(at,col);
 c.fillStyle=grad;c.fillRect(0,0,W,512);
 const step=kind==='library'?256:kind==='tower'?128:336;
 for(let x=0;x<W;x+=step){
  const mx=x+step*.5,h=65+rand()*120;
  let g=c.createRadialGradient(mx,h,2,mx,h,step*.84);
  g.addColorStop(0,'#fff8c9');g.addColorStop(.26,'#ffdd88ca');g.addColorStop(1,'#ff994400');
  c.fillStyle=g;c.fillRect(x-step,0,step*3,512);
  c.fillStyle='#633727';c.fillRect(mx-1.5,0,3,h);
  c.beginPath();c.moveTo(mx-27,h+11);c.lineTo(mx-10,h-10);c.lineTo(mx+10,h-10);c.lineTo(mx+27,h+11);c.fill();
  c.fillStyle='#fffbdc';c.beginPath();c.arc(mx,h+11,9,0,Math.PI);c.fill();
  if(kind==='tower')continue;
  const y=350+rand()*78;
  c.fillStyle='#582f29b0';c.fillRect(x+5,y,step-10,10);
  for(const leg of [x+15,x+step-22])c.fillRect(leg,y,7,512-y);
  if(rand()>.32){
   for(let level=0;level<(kind==='library'?2:1);level++){
    const yy=y-level*75;
    c.fillStyle='#704227';c.fillRect(x+9,yy,step*.48,6);
    for(let j=x+12;j<x+step*.45;j+=13){
     const height=25+rand()*39;c.fillStyle=['#7a4024','#995132','#532d2c','#b36732','#53382f'][Math.floor(rand()*5)];
     c.fillRect(j,yy-height,11,height);c.fillStyle='#d29952';c.fillRect(j,yy-height+7,10,2);
    }
   }
  }
  const px=x+step*.74;
  c.fillStyle='#643528';c.fillRect(px-18,y-38,36,38);
  for(let j=0;j<12;j++){
   c.save();c.translate(px,y-35);c.rotate((rand()-.5)*2.45);const l=22+rand()*70;
   c.fillStyle='#53342aaf';c.fillRect(-1,-l,2,l);c.beginPath();c.ellipse(0,-l,5+rand()*6,17+rand()*15,0,0,Math.PI*2);c.fill();c.restore();
  }
 }
 for(let i=0;i<19000;i++){c.fillStyle=rand()>.5?'#fff7ce10':'#39132b10';c.fillRect(rand()*W,rand()*512,1.2,2);}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=THREE.RepeatWrapping;texture.anisotropy=4;
 return new THREE.MeshBasicMaterial({map:texture,color:new THREE.Color(1.43,1.02,.76),side:THREE.DoubleSide});
}

export function dressCabins(houses:THREE.Group[],details:THREE.Group){
 const ink=new THREE.MeshStandardMaterial({color:'#563c30',roughness:.71});
 timberFinish(ink);
 const metal=new THREE.MeshStandardMaterial({color:'#b58653',metalness:.32,roughness:.42});
 const tile=new THREE.MeshStandardMaterial({color:'#395864',roughness:.63,metalness:.16});
 const silk=new THREE.MeshBasicMaterial({color:new THREE.Color(2.3,1.13,.33)});
 const wax=new THREE.MeshBasicMaterial({color:new THREE.Color(.74,.32,.082)});
 const green=new THREE.MeshStandardMaterial({color:'#4e9273',roughness:.75});
 const v=(...p:[number,number,number])=>new THREE.Vector3(...p);
 for(const [i,g] of houses.slice(0,5).entries()){
  function add(geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number){
   const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;
  }
  function bar(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material=metal){
   const d=b.clone().sub(a),c=a.clone().lerp(b,.5);
   const o=add(new THREE.CylinderGeometry(r,r,d.length(),6),m,c.x,c.y,c.z);
   o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o;
  }
  function rim(radius:number,y:number,r:number,m:THREE.Material=metal,n=48){
   add(new THREE.TorusGeometry(radius,r,5,n),m,0,y,0).rotation.x=Math.PI/2;
  }
  function lamp(x:number,y:number,z:number,length=.33){
   bar(v(x,y,z),v(x,y+length,z),.012,ink);
   add(new THREE.CylinderGeometry(.105,.125,.23,8),silk,x,y-.11,z);
   for(const yy of [y-.24,y])add(new THREE.CylinderGeometry(.13,.14,.04,8),metal,x,yy,z);
   add(new THREE.ConeGeometry(.15,.11,8),ink,x,y+.055,z);
  }
  if(i===0){
   for(const s of [-1,1]){
    for(let k=1;k<=15;k++){
     const x=s*k*.212;
     const slate=add(new THREE.BoxGeometry(.53,.09,5.96),tile,x,6.37-Math.abs(x)*1.846,0);
     slate.rotation.z=-s*1.03;
    }
    bar(v(0,6.37,3),v(3.32*s,.25,3),.1,ink);
    bar(v(0,6.31,3.06),v(3.28*s,.25,3.06),.024,wax);
    for(let j=0;j<5;j++){
     const x=s*(.54+.53*j);
     add(new THREE.SphereGeometry(.048,7,5),silk,x,6.14-1.85*Math.abs(x),3.085);
    }
    lamp(s*1.38,2.83,2.84,.53);
   }
   bar(v(0,6.38,-3.08),v(0,6.38,3.08),.108,metal);
   add(new THREE.CylinderGeometry(.335,.335,.12,12),ink,1.7,4.66,-1.4);
   add(new THREE.ConeGeometry(.42,.21,8),tile,1.7,4.85,-1.4);
   add(new THREE.TorusGeometry(.47,.045,8,32),metal,0,4.54,2.82);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;bar(v(0,4.54,2.82),v(.46*Math.cos(a),4.54+.46*Math.sin(a),2.82),.023,ink);
   }
  }else if(i===1){
   for(const y of [3.47,3.62,4.26,5.68,6.05])rim(y<4?2.24:1.78,y,.048,metal,8);
   add(new THREE.CylinderGeometry(2.29,2.19,.16,8),ink,0,3.48,0);
   rim(2.23,4.18,.045,ink,8);
   for(let j=0;j<32;j++){
    const a=j*Math.PI/16,rad=2.22*.924/Math.cos(a%(Math.PI/4)-Math.PI/8);
    bar(v(Math.sin(a)*rad,3.53,Math.cos(a)*rad),v(Math.sin(a)*rad,4.18,Math.cos(a)*rad),.024);
   }
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
    bar(v(2.36*s,6.02,2.36*c),v(.01,7.34,0),.055);
    lamp(1.92*s,3.04,1.92*c,.41);
    if(j!==0&&j!==7){
     const angle=a+.393;
     for(let k=-1;k<=1;k++){
      const xx=1.723*Math.sin(angle)+k*.193*Math.cos(angle),zz=1.723*Math.cos(angle)-k*.193*Math.sin(angle);
      add(new THREE.BoxGeometry(.145,.72,.032),wax,xx,1.92,zz).rotation.y=angle;
     }
    }
   }
   add(new THREE.SphereGeometry(.135,12,8),silk,0,7.94,0);
   bar(v(-.54,7.66,0),v(.54,7.66,0),.03);
   add(new THREE.ConeGeometry(.16,.34,4),metal,.58,7.66,0).rotation.z=-Math.PI/2;
  }else if(i===2){
   for(const z of [-2.39,2.39]){
    const pts=Array.from({length:31},(_,j)=>v(2.86*Math.cos(j*Math.PI/30),.4+2.86*Math.sin(j*Math.PI/30),z));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.049,6),metal,0,0,0)
   }
   for(let j=0;j<9;j++)lamp(Math.cos(j*.74)*1.46,1.7+(j%4)*.18,-1.8+j*.42,.66);
   for(const s of [-1,1]){
    for(let j=0;j<8;j++){
     const x=s*(1.23+j*.144),z=2.55+.09*Math.sin(j*1.6);
     add(new THREE.CylinderGeometry(.168,.12,.32,9),ink,x,.42,z);
     for(let h=0;h<5;h++){
      const leaf=add(new THREE.SphereGeometry(1,6,5),green,x+.07*Math.sin(h*2),.74+.16*Math.sin(j*.7+h),z);
      leaf.scale.set(.076,.28,.039);leaf.rotation.z=(h-2)*.51;
     }
    }
   }
   bar(v(0,3.22,-2.4),v(0,3.22,2.4),.057);
  }else if(i===3){
   for(const [r,y] of [[3.37,.35],[3,1],[3,2.64],[3.44,3.23],[3.18,3.38],[.91,3.93]])rim(r,y,.043);
   rim(3.3,3.09,.02,wax);
   for(let j=0;j<14;j++){
    const a=(j+.5)*Math.PI/7;
    lamp(3.14*Math.sin(a),2.72,3.14*Math.cos(a),.37);
   }
   for(let j=0;j<28;j++){
    const a=j*Math.PI/14;
    const point=(h:number,r:number)=>v(Math.sin(a)*r,h,Math.cos(a)*r);
    bar(point(2.71,2.97),point(3.12,3.34),.058,ink);
    bar(point(3.36,3.15),point(3.39,2.65),.025);
   }
  }else{
   for(const x of [-1.83,1.83])for(let j=0;j<9;j++){
    bar(v(x,.3,j*.31-1.24),v(x,.95,j*.31-1.24),.023);
   }
   for(let j=0;j<9;j++)bar(v(j*.433-1.73,2.78,-1.53),v(j*.433-1.73,2.78,1.53),.022);
   for(let j=0;j<4;j++)lamp(j*.8-1.2,1.88+.26*Math.sin(j*2),.15, .84-.26*Math.sin(j*2));
   // A brass orrery in the small glass travel pavilion.
   for(let j=0;j<3;j++)add(new THREE.TorusGeometry(.48,.017,6,36),metal,.56,1.24,.49).rotation.set(.6*j,.8*j,.11);
   add(new THREE.SphereGeometry(.23,18,12),wax,.56,1.24,.49);
   bar(v(.56,.25,.49),v(.56,.85,.49),.047,ink);
  }
  batchMarineDetails(g);
 }
 for(const group of details.children)if(group instanceof THREE.Group)batchMarineDetails(group);
}
