import * as THREE from 'three';

const TAU = Math.PI * 2;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const polar = (a: number, r: number, y: number) => v(r*Math.cos(a),y,r*Math.sin(a));

/** Seamless strip, one tile per architectural bay. Keeping the UVs in arc
 * length lets the wood courses, carpet piping and shadows follow the bend. */
export function galleryFinishes(group: THREE.Group, textures: THREE.Texture[], random: () => number) {
  function surface(w: number,h: number,draw:(g:CanvasRenderingContext2D)=>void) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const g=c.getContext('2d')!;draw(g);
    const map=new THREE.CanvasTexture(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace;textures.push(map);return map;
  }
  const floor=surface(1024,1024,g=>{
    g.fillStyle='#321e1b';g.fillRect(0,0,1024,1024);
    // Oak boards laid radially on either side of the Aubusson runner.
    for(let i=0;i<20;i++){
      const x=i*51.2;
      g.fillStyle='hsl('+(22+8*random())+' 36% '+(37+random()*10)+'%)';
      g.fillRect(x,0,50,1024);
      g.fillStyle='#f8cb9666';g.fillRect(x,0,1.4,1024);
      for(let j=0;j<48;j++){
        const start=x+3+random()*44;
        g.beginPath();g.moveTo(start,0);
        for(let k=1;k<=24;k++)g.lineTo(start+2*Math.sin(k*.56+i)+random(),k*43);
        g.lineWidth=.4+random()*1.2;g.strokeStyle=j%3?'#3b1b161f':'#fff6c522';g.stroke();
      }
    }
    g.fillStyle='#4d2530';g.fillRect(0,314,1024,396);
    g.fillStyle='#8a4140';g.fillRect(0,334,1024,356);
    for(const y of [309,316,326,348,360,664,676,698,708,715]){
      g.fillStyle='#d4a86d';g.fillRect(0,y-1,1024,2);
    }
    function diamond(x:number,y:number,w:number,h:number,shade:string,weight:number) {
      g.strokeStyle=shade;g.lineWidth=weight;g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.closePath();g.stroke();
    }
    for(let k=0;k<8;k++){
      for(const y of [338,686])diamond(64+k*128,y,20,6,'#ebc780',2);
      diamond(64+k*128,512,64,96,'#ddb07258',2);
      diamond(64+k*128,512,47,76,'#dda76c52',2);
      diamond(64+k*128,512,10,24,'#ebbd7e88',4);
    }
    for(let j=315;j<710;j+=3){g.fillStyle='#150b1a17';g.fillRect(0,j,1024,1)}
    const pixels=g.getImageData(0,0,1024,1024);
    for(let i=0;i<pixels.data.length;i+=4){const grain=(random()-.5)*14;for(let k=i;k<i+3;k++)pixels.data[k]+=grain;}
    g.putImageData(pixels,0,0);
    const ao=g.createLinearGradient(0,0,0,1024);
    for(const [t,a] of [[0,.86],[.06,.3],[.21,.02],[.79,.02],[.94,.3],[1,.86]])ao.addColorStop(t,'rgba(14,7,14,'+a+')');
    g.fillStyle=ao;g.fillRect(0,0,1024,1024);
    for(const x of [0,1024])for(const y of [0,1024]){
      const shadow=g.createRadialGradient(x,y,0,x,y,180);
      shadow.addColorStop(0,'#190f14cf');shadow.addColorStop(1,'#190f1400');g.fillStyle=shadow;g.fillRect(0,0,1024,1024);
    }
  });
  const mesh=new THREE.PlaneGeometry(1,1,256,1);
  const pos=mesh.attributes.position,uv=mesh.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const a=TAU*uv.getX(i),r=8+4*uv.getY(i);pos.setXYZ(i,r*Math.cos(a),0,r*Math.sin(a));uv.setX(i,uv.getX(i)*16);
  }
  mesh.computeVertexNormals();
  const boards=new THREE.Mesh(mesh,new THREE.MeshStandardMaterial({map:floor,roughness:.66,side:THREE.DoubleSide}));
  boards.name='Curved parquet and woven medallion runner';group.add(boards);
  const grain=surface(256,512,g=>{
    g.fillStyle='#d29e70';g.fillRect(0,0,256,512);
    for(let j=0;j<470;j++){
      const x=random()*256;
      g.beginPath();g.moveTo(x,0);
      for(let k=1;k<=32;k++)g.lineTo(x+3*Math.sin(k*.22+x*.03)+random()*.7,k*16);
      g.lineWidth=random()*2;g.strokeStyle=j%3?'#27100a18':'#ffe4b023';g.stroke();
    }
  });
  const dark=new THREE.MeshStandardMaterial({map:grain,color:'#8a6355',roughness:.5});
  const honey=new THREE.MeshStandardMaterial({map:grain,color:'#dfb887',roughness:.56});
  const alloy=new THREE.MeshStandardMaterial({color:'#d9a65d',roughness:.36,metalness:.33});
  const wick=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.05,.31)});
  const accent=new THREE.MeshBasicMaterial({color:'#f9bb67'});
  const box=new THREE.BoxGeometry(1,1,1),pole=new THREE.CylinderGeometry(1,1,1,8),bead=new THREE.SphereGeometry(1,10,6);
  const batches=new Map<THREE.Material,Map<THREE.BufferGeometry,THREE.Matrix4[]>>();
  const obj=new THREE.Object3D();
  const place=(geo:THREE.BufferGeometry,mat:THREE.Material,parent?:THREE.Object3D)=>{
    if(!batches.has(mat))batches.set(mat,new Map());
    const byGeo=batches.get(mat)!;if(!byGeo.has(geo))byGeo.set(geo,[]);
    obj.updateMatrix();const m=obj.matrix.clone();
    if(parent){parent.updateMatrix();m.premultiply(parent.matrix)}
    byGeo.get(geo)!.push(m);
  };
  const block=(p:THREE.Vector3,w:number,h:number,d:number,material:THREE.Material,angle=0,parent?:THREE.Object3D)=>{
    obj.position.copy(p);obj.rotation.set(0,angle,0);obj.scale.set(w,h,d);place(box,material,parent)
  };
  const rod=(p:THREE.Vector3,q:THREE.Vector3,r:number,m:THREE.Material,parent?:THREE.Object3D)=>{
    obj.position.lerpVectors(p,q,.5);obj.quaternion.setFromUnitVectors(v(0,1,0),q.clone().sub(p).normalize());obj.scale.set(r,p.distanceTo(q),r);place(pole,m,parent);
  };
  const sphere=(p:THREE.Vector3,r:number,m:THREE.Material,parent?:THREE.Object3D)=>{
    obj.position.copy(p);obj.scale.setScalar(r);place(bead,m,parent)
  };
  const bloom=surface(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'rgba(255,247,192,.7)');grad.addColorStop(.15,'rgba(255,192,96,.38)');grad.addColorStop(.4,'rgba(255,159,63,.12)');grad.addColorStop(1,'rgba(255,142,37,0)');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  });
  const points:number[]=[];
  for(let k=0;k<16;k++){
    const a=k*TAU/16;
    for(const r of [8.04,11.96]){
      // Framed timber bays, stepped plinths and brass spandrels.
      const yaw=Math.PI/2-a;
      block(polar(a,r,.56),.23,1.12,.15,dark,yaw);
      block(polar(a,r,2.59),.115,3.02,.12,honey,yaw);
      for(const h of [.14,1.12,1.23,3.89,4.08])block(polar(a,r,h),.245,.05,.18,alloy,yaw);
      for(const side of [-1,1]){
        const dx=side/r;
        rod(polar(a,r,3.42),polar(a+dx*.65,r,4.12),.026,honey);
        rod(polar(a,r,3.67),polar(a+dx*.42,r,4.12),.012,alloy);
      }
      const half=TAU/32;
      for(let j=1;j<6;j++){
        const b=a+half*j/3;
        block(polar(b,r,.55),.044,.94,.045,honey,Math.PI/2-b);
      }
    }
    if(k%2===0){
      const p=polar(a,11.6,2.85);points.push(...p.toArray());
      rod(polar(a,11.6,3.05),polar(a,11.6,4.45),.014,alloy);
      for(let l=0;l<6;l++){
        const b=l*TAU/6;
        rod(polar(b,.14,-.13).add(p),polar(b,.11,.13).add(p),.01,alloy);
      }
      sphere(p.clone().add(v(0,-.2,0)),.035,alloy);
    }
    if(k%2===1){
      const h=3.84+random()*.35;
      rod(polar(a,9.2,h),polar(a,9.2,4.98),.008,alloy);
      sphere(polar(a,9.2,h),.09,wick);
      points.push(...polar(a,9.2,h).toArray());
      for(const d of [-.12,.12])sphere(polar(a,9.2,h+d),.028,alloy);
    }
  }
  // A brass orrery rises just above the meadow in the open central court.
  const core=v(0,3.28,0);
  const cradle=new THREE.Group();cradle.position.copy(core);group.add(cradle);
  for(const [r,x,z] of [[2.26,.46,.24],[1.94,-.8,.5],[1.45,.8,-.63],[.92,-.3,.86]]){
    const orbit=new THREE.Mesh(new THREE.TorusGeometry(r,.021,6,96),alloy);
    orbit.rotation.set(x,z,z);cradle.add(orbit);
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.085,12,8),wick);
    orb.position.set(r,0,0);orbit.add(orb);
  }
  const sun=new THREE.Mesh(new THREE.IcosahedronGeometry(.36,2),wick);cradle.add(sun);
  points.push(0,3.28,0);
  const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.43,1.12,1.14,12),dark);pedestal.position.y=1.6;group.add(pedestal);
  rod(v(0,2.17,0),core,.065,alloy);
  for(let i=0;i<36;i++){
    const a=i*TAU/36;
    rod(polar(a,.53,3.28),polar(a,i%3?.69:.84,3.28),.015,accent);
  }
  const flareGeometry=new THREE.BufferGeometry();flareGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const glows=new THREE.Points(flareGeometry,new THREE.PointsMaterial({size:1.7,map:bloom,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,opacity:.56}));
  glows.name='Warm light scattered in the glass';group.add(glows);
  // Flowers grow in pockets along both sides of the glass, underneath the
  // fireflies. Petals, stems and seed heads share three instanced draws.
  const petals=new THREE.MeshLambertMaterial({color:'#ffe7b0',emissive:'#492f10',side:THREE.DoubleSide});
  const leaf=new THREE.MeshLambertMaterial({color:'#66835b'});
  const petalMesh=new THREE.PlaneGeometry(1,1);
  for(let i=0;i<47;i++){
    const a=i*TAU/47+.07*random(),r=i%2?12.42:7.56;
    for(let j=0;j<5;j++){
      const root=polar(a+(random()-.5)*.17,r+(random()-.5)*.46,1.04);
      const head=root.clone().add(v((random()-.5)*.26,.7+random()*.53,(random()-.5)*.26));
      rod(root,head,.007,leaf);sphere(head,.025,accent);
      for(let k=0;k<5;k++){
        const turn=TAU*k/5+a;
        obj.position.copy(head).add(polar(turn,.043,.012));obj.rotation.set(-1.15,-turn,0,'YXZ');obj.scale.set(.062,.04,1);place(petalMesh,petals);
      }
    }
  }
  const frame=(parent:THREE.Group,index:number)=>{
    for(const s of [-1,1]){
      rod(v(.64*s,.87,-.094),v(.64*s,2.35,-.14),.009,alloy,parent);
      sphere(v(.64*s,2.35,-.14),.04,alloy,parent);
      block(v(.935*s,0,.014),.078,1.65,.12,honey,0,parent);
      block(v(.89*s,0,.075),.024,1.5,.023,alloy,0,parent);
      block(v(0,.77*s,.02),1.92,.088,.13,honey,0,parent);
      block(v(0,.715*s,.074),1.77,.017,.028,alloy,0,parent);
      for(const j of [-1,1])sphere(v(.935*s,.77*j,.093),.033,alloy,parent);
      rod(v(s*.39,.86,.02),v(s*.39,.89,.24),.014,alloy,parent);
    }
    rod(v(-.54,.89,.23),v(.54,.89,.23),.048,alloy,parent);
    rod(v(-.49,.862,.25),v(.49,.862,.25),.023,wick,parent);
    block(v(0,-.86,.012),.32,.125,.045,alloy,0,parent);
    const plaqueMap=surface(128,48,g=>{
      g.fillStyle='#503828';g.fillRect(0,0,128,48);g.fillStyle='#ffe0a6';g.font='32px Georgia, serif';g.textAlign='center';g.fillText(String(index+1).padStart(2,'0'),64,35);
    });
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.3,.109),new THREE.MeshBasicMaterial({map:plaqueMap}));
    plaque.position.set(0,-.86,.038);parent.add(plaque);
  };
  const finish=()=>{
    for(const [mat,byGeo] of batches)for(const [geo,poses] of byGeo){
      const batch=new THREE.InstancedMesh(geo,mat,poses.length);
      poses.forEach((m,j)=>batch.setMatrixAt(j,m));batch.computeBoundingSphere();group.add(batch);
    }
    batches.clear();
  };
  return {frame,finish,dark,honey,update(t:number){cradle.rotation.y=t*.065;for(let i=0;i<4;i++)cradle.children[i].rotation.z=t*.07*(i%2?1:-1)+i*.67}};
}
