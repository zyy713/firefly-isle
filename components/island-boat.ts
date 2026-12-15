import * as THREE from 'three';
import {batchMarineDetails,timberFinish} from './marine-craft';

export function createIslandBoat(groundHeight: (x: number, z: number) => number) {
  const group = new THREE.Group(); group.name = 'Quiet wooden jetty and little boat';
  const door = new THREE.Vector3(-15, 0, -16), spawn = new THREE.Vector3(-15, 0, -27);
  const wood = new THREE.MeshStandardMaterial({ color: '#8a7452', roughness: .82 });
  const edgeWood = new THREE.MeshStandardMaterial({ color: '#5a5545', roughness: .85 });
  const paleWood = new THREE.MeshStandardMaterial({ color: '#b49b70', roughness: .76 });
  const blue = new THREE.MeshStandardMaterial({ color: '#345e68', roughness: .52, metalness: .06 });
  const brass = new THREE.MeshStandardMaterial({ color: '#aa9267', metalness: .4, roughness: .48 });
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: '#a89976', roughness: 1 });
  const glowMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.05, .57) });
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const tube = (points: THREE.Vector3[], radius: number, material: THREE.Material, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(16, points.length * 5), radius, 6, false), material); parent.add(mesh); return mesh;
  };
  const beam = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, parent: THREE.Object3D = group) => {
    const direction = b.clone().sub(a), mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 7), material);
    mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); parent.add(mesh); return mesh;
  };

  const dock = new THREE.Group(); dock.name = 'Low wooden jetty at the meadow shore'; group.add(dock);
  const deckY = Math.max(.24, groundHeight(-15, -17) + .17);
  // A wide low first step meets the meadow. The pier turns a little to the
  // side, leaving the boat's full length clear of the end of the walkway.
  box(4.8, .14, 1.55, wood, -16.05, deckY, -17.5, dock);
  box(3.4, .10, .6, paleWood, -15.6, deckY - .10, -16.55, dock);
  for (let i = 0; i < 32; i++) {
    const plank = box(2.2, .13, .275, i % 5 === 0 ? paleWood : wood, -17.15, deckY, -18.15 - i * .28, dock);
    plank.rotation.y = Math.sin(i * 2.3) * .004;
    for (const x of [-18.05, -16.25]) {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .007, 5), brass); peg.position.set(x, deckY + .069, plank.position.z); dock.add(peg);
    }
  }
  for (const x of [-18.0, -16.3]) box(.13, .18, 9.2, edgeWood, x, deckY - .13, -22.5, dock);
  for (const z of [-18.1, -21.1, -24.2, -26.9]) for (const x of [-18.22, -16.08]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.085, .13, 2.05, 9), edgeWood); post.position.set(x, deckY - .42, z); dock.add(post);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .055, 10), paleWood); cap.position.set(x, deckY + .63, z); dock.add(cap);
  }
  // Rope is low and one side remains open alongside the boat for boarding.
  for (let i = 0; i < 3; i++) {
    const z = [-18.1, -21.1, -24.2][i], next = [-21.1, -24.2, -26.9][i];
    tube([new THREE.Vector3(-18.22, deckY + .48, z), new THREE.Vector3(-18.22, deckY + .32, (z + next) / 2), new THREE.Vector3(-18.22, deckY + .48, next)], .023, ropeMaterial, dock);
    if (i === 0) tube([new THREE.Vector3(-16.08, deckY + .48, z), new THREE.Vector3(-16.08, deckY + .32, (z + next) / 2), new THREE.Vector3(-16.08, deckY + .48, next)], .023, ropeMaterial, dock);
  }
  const dockLantern = new THREE.Group(); dockLantern.position.set(-18.22, deckY + .87, -24.2); dock.add(dockLantern);
  box(.15, .23, .15, glowMaterial, 0, 0, 0, dockLantern);
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(.15, .12, 8), brass); lampCap.position.y = .17; dockLantern.add(lampCap);
  const dockLight = new THREE.PointLight('#e9ce97', 1.2, 4, 2); dockLight.position.copy(dockLantern.position); dock.add(dockLight);

  const boat = new THREE.Group(); boat.name = 'Little moonlit wooden boat'; boat.userData.boat = true; group.add(boat);
  group.userData.boatMesh = boat;
  // Five points across each section form a genuinely hollow tapered hull.
  // The nose points along local +Z, matching the visitor's heading convention.
  const sections = [[-2.05, .57], [-1.55, .86], [-.65, 1.0], [.55, .94], [1.55, .63], [2.35, .035]];
  const hullPositions: number[] = [], hullIndices: number[] = [];
  sections.forEach(([z, width], row) => {
    for (const [x, y] of [[-width, .32], [-width * .75, -.58], [0, -.96], [width * .75, -.58], [width, .32]]) hullPositions.push(x, y, z);
    if (row < sections.length - 1) for (let col = 0; col < 4; col++) { const q = row * 5 + col; hullIndices.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); }
  });
  const hullGeometry = new THREE.BufferGeometry(); hullGeometry.setAttribute('position', new THREE.Float32BufferAttribute(hullPositions, 3)); hullGeometry.setIndex(hullIndices); hullGeometry.computeVertexNormals();
  const hullMaterial = new THREE.MeshStandardMaterial({ color: '#696345', roughness: .72, side: THREE.DoubleSide });
  const hull=new THREE.Mesh(hullGeometry,hullMaterial);hull.name='Watertight wooden hull';boat.add(hull);
  // Seal both ends all the way down to the keel. The old short stern board
  // left the lower hull open, and its floor was below the sea surface.
  for(const [z,width] of [sections[0],sections[sections.length-1]]){
    const cap=new THREE.Shape();cap.moveTo(-width,.32);cap.lineTo(-width*.75,-.58);cap.lineTo(0,-.96);cap.lineTo(width*.75,-.58);cap.lineTo(width,.32);cap.closePath();
    const end=new THREE.Mesh(new THREE.ShapeGeometry(cap),hullMaterial);end.name='Sealed hull end';end.position.z=z;boat.add(end);
  }
  // One solid backing under the narrow planks prevents sea showing through
  // seams. Its tapered outline follows the inside of the hull, above waves.
  const deckShape=new THREE.Shape();sections.forEach(([z,width],i)=>i?deckShape.lineTo(-width*.78,z):deckShape.moveTo(-width*.78,z));
  for(let i=sections.length-1;i>=0;i--)deckShape.lineTo(sections[i][1]*.78,sections[i][0]);deckShape.closePath();
  const dryDeck=new THREE.Mesh(new THREE.ExtrudeGeometry(deckShape,{depth:.10,bevelEnabled:false}),wood);dryDeck.name='Raised dry wooden deck';dryDeck.rotation.x=Math.PI/2;dryDeck.position.y=-.12;boat.add(dryDeck);
  boat.userData.dryDeck=dryDeck;
  for (const side of [-1, 1]) {
    tube(sections.map(([z, width]) => new THREE.Vector3(width * side, .32, z)), .065, paleWood, boat);
    tube(sections.map(([z, width]) => new THREE.Vector3(width * side * .92, .08, z)), .045, blue, boat);
    tube(sections.map(([z, width]) => new THREE.Vector3(width * side * .83, -.25, z)), .018, edgeWood, boat);
  }
  for (let i = 0; i < 7; i++) box(.16, .055, 2.75, i % 3 === 0 ? paleWood : wood, (i - 3) * .18, -.105, -.23, boat);
  for (const z of [-1.15, .65]) {
    box(1.52, .11, .39, paleWood, 0, .10, z, boat);
    for (const x of [-.56, .56]) box(.09, .45, .22, edgeWood, x, -.15, z, boat);
  }
  // A small folded cushion and quiet bow lantern make the skiff inviting.
  box(.51, .10, .32, blue, 0, .205, -1.15, boat);
  const bowLantern = new THREE.Group(); bowLantern.position.set(0, .46, 1.52); boat.add(bowLantern);
  box(.14, .19, .14, glowMaterial, 0, 0, 0, bowLantern);
  const boatLampCap = new THREE.Mesh(new THREE.ConeGeometry(.13, .1, 8), brass); boatLampCap.position.y = .145; bowLantern.add(boatLampCap);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 5, 16, Math.PI), brass); handle.position.y = .22; bowLantern.add(handle);
  const oars: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const oar = new THREE.Group(); oar.position.set(side * .92, .26, -.1); oar.rotation.z = side * -.08; boat.add(oar); oars.push(oar);
    beam(new THREE.Vector3(0, 0, -1.15), new THREE.Vector3(0, 0, 1.35), .032, paleWood, oar);
    const blade = box(.21, .055, .59, wood, 0, 0, 1.26, oar); blade.rotation.y = side * .05;
    const oarlock = new THREE.Mesh(new THREE.TorusGeometry(.075, .014, 5, 12), brass); oarlock.rotation.x = Math.PI / 2; oar.add(oarlock);
  }
  const driver=new THREE.Group();driver.name='Visitor seated inside the boat';driver.position.set(0,0,-1.15);boat.add(driver);boat.userData.driver=driver;
  const coat=new THREE.MeshStandardMaterial({color:'#c6d0b9',roughness:.88}),skin=new THREE.MeshStandardMaterial({color:'#bcae91',roughness:.8}),hatGreen=new THREE.MeshStandardMaterial({color:'#4a6057',roughness:.83}),boots=new THREE.MeshStandardMaterial({color:'#3b4848',roughness:.9});
  const torso=new THREE.Mesh(new THREE.ConeGeometry(.24,.43,9),coat);torso.position.y=.42;driver.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.145,12,9),skin);head.position.set(0,.80,.02);driver.add(head);
  const hat=new THREE.Mesh(new THREE.ConeGeometry(.235,.25,9),hatGreen);hat.position.set(0,.99,.02);driver.add(hat);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.025,12),hatGreen);brim.position.set(0,.89,.02);driver.add(brim);
  for(const side of [-1,1]){
    beam(new THREE.Vector3(side*.11,.24,.04),new THREE.Vector3(side*.15,.10,.40),.075,coat,driver);
    beam(new THREE.Vector3(side*.15,.10,.40),new THREE.Vector3(side*.15,-.045,.45),.055,coat,driver);
    const shoe=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),boots);shoe.position.set(side*.15,-.043,.49);shoe.scale.set(1,.75,1.35);driver.add(shoe);
    beam(new THREE.Vector3(side*.17,.56,.01),new THREE.Vector3(side*.32,.40,.24),.052,coat,driver);
    const hand=new THREE.Mesh(new THREE.SphereGeometry(.059,8,6),skin);hand.position.set(side*.32,.40,.24);driver.add(hand);
  }
  box(.27,.30,.12,blue,0,.44,-.17,driver);
  const tiller=box(.075,.07,.55,paleWood,.45,.30,-1.45,boat);tiller.rotation.y=-.36;
  const visitorLamp=new THREE.PointLight('#ffe3ac',.85,3.2,2);visitorLamp.position.set(-.46,.49,.29);driver.add(visitorLamp);
  // Cord lashings, brass cleats and a coil of line beside the first mooring.
  const ring=(parent:THREE.Group,x:number,y:number,z:number,r:number,t:number,m:THREE.Material)=>{
    const rope=new THREE.Mesh(new THREE.TorusGeometry(r,t,5,18),m);
    rope.rotation.x=Math.PI/2;rope.position.set(x,y,z);parent.add(rope);return rope;
  };
  for(const z of [-18.1,-21.1,-24.2,-26.9])for(const x of [-18.22,-16.08]){
    for(let i=0;i<3;i++)ring(dock,x,deckY+.395+i*.047,z,.1,.023,ropeMaterial);
    ring(dock,x,deckY+.11,z,.115,.02,brass);
  }
  for(let i=0;i<6;i++){
    const cord=ring(dock,-17.77,deckY+.093+.045*Math.floor(i/3),-25.56,.19+(i%3)*.05,.025,ropeMaterial);
    cord.scale.y=1.34;cord.rotation.z=i*.11;
  }
  for(const z of [-21.87,-25.1]){
    box(.18,.05,.38,brass,-16.23,deckY+.09,z,dock);
    for(const side of [-1,1])box(.06,.09,.07,brass,-16.23,deckY+.15,z+side*.075,dock);
    box(.084,.045,.44,brass,-16.23,deckY+.203,z,dock);
  }
  // Ornamental lamps along the approach. Shared emissive panes avoid more
  // dynamic lights for every individual post in the scene.
  for(const [x,z] of [[-18.22,-18.1],[-16.08,-18.1],[-18.22,-26.9],[-16.08,-21.1]]){
    box(.2,.062,.2,brass,x,deckY+.69,z,dock);
    box(.135,.223,.135,glowMaterial,x,deckY+.818,z,dock);
    for(const s of [-1,1])for(const t of [-1,1])box(.016,.244,.016,edgeWood,x+s*.072,deckY+.82,z+t*.072,dock);
    const shade=new THREE.Mesh(new THREE.ConeGeometry(.165,.109,6),brass);shade.position.set(x,deckY+.986,z);dock.add(shade);
  }
  dockLight.intensity=4.4;
  glowMaterial.color.setRGB(3.8,2.05,.62);
  for(const finish of [wood,paleWood,edgeWood])timberFinish(finish);
  const lacquer=new THREE.MeshStandardMaterial({color:'#296779',roughness:.30,metalness:.14});
  const leather=new THREE.MeshStandardMaterial({color:'#b86c3b',roughness:.77});
  const trim=new THREE.MeshStandardMaterial({color:'#d9af69',roughness:.34,metalness:.42});
  for(const side of [-1,1]){
    // Conform the stripe to each hull section so it follows the bow.
    for(const [height,radius,m] of [[.212,.052,lacquer],[.15,.014,trim],[-.02,.015,trim]] as const){
      const pts=sections.map(([z,w])=>new THREE.Vector3(side*(w*(1-(.32-height)*.25/.9)+.012),height,z));
      for(let i=1;i<pts.length;i++)beam(pts[i-1],pts[i],radius,m,boat);
    }
    for(const [z,w] of sections.slice(1,-1)){
      const rivet=new THREE.Mesh(new THREE.IcosahedronGeometry(.026,1),trim);
      rivet.position.set(side*w,.345,z);boat.add(rivet);
    }
    tube([new THREE.Vector3(.24*side,.32,1.96),new THREE.Vector3(.49*side,.32,1.68),new THREE.Vector3(.38*side,.31,1.33)],.023,trim,boat);
    box(.066,.08,.38,leather,.62*side,.161,.65,boat);
    for(let i=0;i<3;i++)ring(boat,.785*side,.322,-1.74+.045*i,.075,.016,ropeMaterial).rotation.x=0;
  }
  box(.65,.07,.45,wood,0,.295,1.52,boat);
  box(.28,.043,.28,brass,0,.346,1.52,boat);
  for(const s of [-1,1])for(const t of [-1,1])box(.016,.226,.016,brass,s*.076,.462,1.52+t*.076,boat);
  // Traveller's satchel, brass clasp and scarf.
  box(.296,.085,.132,leather,0,.552,-.186,driver);
  box(.058,.069,.032,trim,0,.494,-.253,driver);
  for(const x of [-.089,.089])box(.028,.27,.027,leather,x,.425,-.231,driver);
  ring(driver,0,.642,.01,.125,.041,leather);
  ring(driver,0,.922,.018,.189,.018,trim);
  const scarf=box(.083,.25,.035,leather,-.153,.54,-.083,driver);scarf.rotation.z=-.39;
  for(let i=0;i<5;i++)ring(boat,.33,-.049+i*.024,-.45,.164,.018,ropeMaterial);
  batchMarineDetails(dock);
  batchMarineDetails(boat,[hull,dryDeck]);
  box(.107,.14,.107,glowMaterial,-.344,.28,.275,driver);
  for(const y of [.20,.36])box(.147,.022,.147,brass,-.344,y,.275,driver);
  batchMarineDetails(driver);
  boat.traverse(object => { object.userData.boat = true; });

  const mooringGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  const mooring = new THREE.Line(mooringGeometry, new THREE.LineBasicMaterial({ color: '#9e967a', transparent: true, opacity: .8 })); group.add(mooring);
  const wake = new THREE.Group(); wake.name = 'Soft broken ripples behind the boat'; group.add(wake);
  const wakeMaterial = new THREE.MeshBasicMaterial({ color: '#a3c6c6', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const mesh = tube([
      new THREE.Vector3(side * .40, 0, -1.6 - i * .3),
      new THREE.Vector3(side * (1.05 + i * .1), 0, -3.1 - i * .4),
      new THREE.Vector3(side * (1.75 + i * .2), 0, -5.1 - i * .5),
    ], .012, wakeMaterial, wake); mesh.renderOrder = 2;
  }
  const mooringA = new THREE.Vector3(-16.08, deckY + .45, -26.9), mooringB = new THREE.Vector3(), mooringMid = new THREE.Vector3();
  let underway=false;
  driver.visible=false;
  let disposed = false;
  return {
    group, door, spawn,
    update(time: number, boating: boolean, position: THREE.Vector3, heading: number, speed: number) {
      const motion = Math.min(1, Math.abs(speed) / 4);
      boat.position.copy(boating ? position : spawn); const phase=(boat.position.x*.936+boat.position.z*.351)*.43-time*.61;
      const cross=(-boat.position.x*.447+boat.position.z*.894)*.76-time*.93;
      boat.position.y=.29+Math.sin(phase)*.075+Math.sin(cross)*.042;driver.visible=boating;
      if(!boating)underway=false;
      if(motion>.01)underway=true;
      const yaw=underway?heading:Math.PI;
      boat.rotation.set(Math.sin(time * .63) * .011,yaw,Math.sin(time * .83 + .9) * .016);
      oars.forEach((oar, index) => { const side = index ? 1 : -1; oar.rotation.x = boating ? Math.sin(time * 1.7) * .05 * motion : 0; oar.rotation.z = side * (-.08 + Math.sin(time * 1.7) * .08 * motion); });
      boat.updateMatrixWorld(true); mooringB.set(.80, .16, -.55).applyMatrix4(boat.matrixWorld); mooringMid.copy(mooringA).lerp(mooringB, .5); mooringMid.y -= .18;
      mooringGeometry.setFromPoints([mooringA, mooringMid, mooringB]); mooring.visible = !boating;
      wake.visible = boating && motion > .025; wake.position.copy(boat.position); wake.position.y = -.31+Math.sin(phase)*.065; wake.rotation.y = heading;
      wake.scale.set(1 + Math.sin(time * .8) * .035, 1, .72 + motion * .38); wakeMaterial.opacity = motion * (.10 + Math.sin(time * .7) * .015);
    },
    dispose() {
      if (disposed) return; disposed = true;
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      group.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.geometry) geometries.add(mesh.geometry); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => materials.add(material)); });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
    },
  };
}
