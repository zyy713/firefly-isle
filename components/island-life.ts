import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Point = [number, number, number];
const ivory = '#fffbef', lagoon = '#72b7bc', apricot = '#f7b482', slate = '#50718b';

// Bake a gentle highlight and a cool underside into the miniature. Each rigid
// part draws once, irrespective of how many colours or details it carries.
class Miniature {
  private positions: number[] = [];
  private colors: number[] = [];
  add(shape: THREE.BufferGeometry, tint: string, x = 0, y = 0, z = 0) {
    const {position: p, normal: n} = shape.attributes;
    const c = new THREE.Color(tint);
    for (let i = 0; i < (shape.index?.count ?? p.count); i++) {
      const k = shape.index ? shape.index.getX(i) : i;
      const light = n ? .78 + .23 * n.getY(k) + .09 * n.getZ(k) : 1;
      this.positions.push(x + p.getX(k), y + p.getY(k), z + p.getZ(k));
      this.colors.push(c.r * light, c.g * light, c.b * (.78 * light + .22));
    }
    shape.dispose();
  }
  face(tint: string, a: Point, b: Point, c: Point, d?: Point) {
    const color = new THREE.Color(tint);
    for (const p of (d ? [a,b,c,a,c,d] : [a,b,c])) {
      this.positions.push(...p);
      this.colors.push(color.r, color.g, color.b);
    }
  }
  mesh(name: string) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      vertexColors: true, toneMapped: false, side: THREE.DoubleSide
    }));
    mesh.name = name;
    return mesh;
  }
}

function sailboat(accent: string) {
  const boat = new Miniature();
  // Sections along the keel, from the squared-off stern to the pointed bow.
  const sections = [[-3.35,.62],[-2.15,1.09],[.1,1.22],[2,.84],[3.72,0]];
  for (let i = 1; i < sections.length; i++) {
    const [x,w] = sections[i-1], [u,v] = sections[i];
    boat.face('#ffedce',[x,.82,-w],[u,.82,-v],[u,.82,v],[x,.82,w]);
    for (const s of [-1,1]) {
      boat.face(lagoon,[x,-.38,s*w*.55],[u,-.38,s*v*.55],[u,.31,s*v*.9],[x,.31,s*w*.9]);
      boat.face(ivory,[x,.31,s*w*.9],[u,.31,s*v*.9],[u,.82,s*v],[x,.82,s*w]);
    }
  }
  boat.face('#dbe7e6',[-3.35,-.38,-.34],[-3.35,.82,-.62],[-3.35,.82,.62],[-3.35,-.38,.34]);
  boat.add(new RoundedBoxGeometry(1.85,.52,1.4,1,.14),ivory,-.68,1.04);
  boat.add(new THREE.BoxGeometry(1.32,.21,1.42),slate,-.68,1.12);
  boat.add(new THREE.CylinderGeometry(.048,.083,7.25,6),'#b9896c',0,4.45);
  boat.face(accent,[0,8.05,0],[-1.47,7.77,.1],[0,7.52,0]);

  // Curved cloth panels share a mast but billow by different amounts.
  for (const side of [-1,1]) {
    const main = side < 0;
    const point = (u: number,v: number): Point => [
      side * (.13 + (main ? 3.23 : 2.93) * u * (1-v)),
      1.59 + (main ? 5.7 : 4.84) * v + .18*u*(1-v),
      Math.sin(u*Math.PI) * (main ? .67 : .46) * (1-v)
    ];
    const layers = [0,.08,.13,.18,.53,1];
    for (let j = 1; j < layers.length; j++) {
      const a = layers[j-1], b = layers[j];
      for (let i = 0; i < 6; i++) {
        const u = i/6, v = (i+1)/6;
        const color = j===2 ? accent : i<2 ? '#edece2' : ivory;
        boat.face(color, point(u,a),point(v,a),point(v,b),point(u,b));
      }
    }
  }
  return boat.mesh('Breezy · two cloth sails');
}

function bay(group: THREE.Group) {
  const foam = new Miniature();
  for (const s of [-1,1]) {
    foam.face('#e6fbfa',[1,0,s],[-3,0,1.3*s],[-7.6,0,2.6*s],[-3,0,1.68*s]);
    foam.face(ivory,[-4,0,s],[-7,0,1.39*s],[-10,0,2.2*s],[-7,0,1.64*s]);
  }
  const wakeMesh = foam.mesh('Salt spray');
  wakeMesh.material.transparent = true;
  wakeMesh.material.depthWrite = false;
  wakeMesh.material.opacity = .8;
  const boats = [apricot,lagoon].map((color,i) => {
    const pivot = new THREE.Group(), ship = sailboat(color), wake = i ? wakeMesh.clone() : wakeMesh;
    pivot.add(ship,wake);
    group.add(pivot);
    return {pivot,ship,wake};
  });

  const gull = new Miniature(), feather = new Miniature();
  gull.add(new THREE.IcosahedronGeometry(.25,1).scale(.95,.88,2.7),ivory);
  gull.add(new THREE.IcosahedronGeometry(.205,1),ivory,0,.12,.52);
  gull.add(new THREE.ConeGeometry(.097,.29,5).rotateX(Math.PI/2),apricot,0,.1,.8);
  gull.face('#e9eff2',[-.28,.03,-.91],[0,0,-.28],[.28,.03,-.91]);
  feather.face(ivory,[0,0,-.21],[0,0,.28],[.94,.39,.24],[1.1,.33,-.24]);
  feather.face('#f9fbfc',[.94,.39,.24],[1.1,.33,-.24],[1.91,.15,-.45]);
  feather.face('#a9c0d1',[1.55,.24,-.19],[1.54,.23,-.36],[2.15,.05,-.65]);
  const core = gull.mesh('Gliding gull'), wing = feather.mesh('Folded wing');
  const flock = [1,.78,.88].map((scale,i) => {
    const bird = i ? core.clone(false) : core;
    const wings = [wing.clone(),wing.clone()];
    wings[0].scale.x = -1;
    bird.scale.setScalar(scale);
    bird.add(...wings);
    group.add(bird);
    return {bird,wings};
  });

  return (t: number) => {
    boats.forEach(({pivot,ship,wake},i) => {
      const angle = t*(i ? .055 : .064) + i*Math.PI;
      pivot.position.set((i ? 56 : -52) + 6*Math.sin(angle),-.38,(i ? -23 : 17) + 9*Math.cos(angle));
      pivot.rotation.y = Math.atan2(9*Math.sin(angle),6*Math.cos(angle));
      ship.position.y = .07*Math.sin(1.28*t+i);
      ship.rotation.x = .05*Math.sin(t*.89+2*i);
      ship.rotation.z = .035*Math.cos(t*.78+i);
      wake.position.y = .16;
      wake.scale.x = 1+.12*Math.sin(1.33*t+i);
    });
    flock.forEach(({bird,wings},i) => {
      const a = Math.PI + .1 + .059*t - .087*i;
      const r = 57 + (i===1 ? 3 : -i);
      bird.position.set(r*Math.cos(a),22-1.6*i+1.2*Math.sin(t*.75+i),r*Math.sin(a));
      bird.rotation.y = -a;
      bird.rotation.z = .21*Math.sin(t*.7+i);
      const beat = .55*Math.sin(6.3*t+i)*THREE.MathUtils.smoothstep(Math.sin(t*1.28+i),-.5,.55);
      wings[0].rotation.z = -beat;
      wings[1].rotation.z = beat;
    });
  };
}

function deliveries(group: THREE.Group) {
  const van = new Miniature();
  van.add(new RoundedBoxGeometry(4.65,.57,1.95,1,.18),slate,0,.63);
  van.add(new RoundedBoxGeometry(3,2.17,2.08,1,.18),ivory,-.88,1.71);
  van.add(new RoundedBoxGeometry(1.75,1.81,1.97,1,.24),apricot,1.51,1.39);
  van.add(new RoundedBoxGeometry(1.53,.84,1.99,1,.17),'#7ca5b7',1.67,1.72);
  van.add(new RoundedBoxGeometry(1.62,.21,2.02,1,.09),ivory,1.46,2.23);
  van.add(new THREE.BoxGeometry(.16,.2,1.92),ivory,2.38,.64);
  van.add(new THREE.BoxGeometry(.12,.24,.72),slate,2.38,.95);
  for (const s of [-1,1]) {
    van.add(new THREE.BoxGeometry(.15,.23,.39),'#fff1b5',2.36,.99,.68*s);
    van.add(new THREE.BoxGeometry(.11,.25,.28),'#e8816b',-2.35,.93,.78*s);
    van.add(new THREE.BoxGeometry(2.94,.24,.05),'#ed957d',-.87,1.17,1.03*s);
    van.add(new THREE.BoxGeometry(.74,.64,.05),apricot,-.85,1.93,1.03*s);
    van.add(new THREE.BoxGeometry(.14,.32,.05),ivory,-.85,2.09,1.06*s);
    for (const x of [-1.55,1.55]) {
      van.add(new THREE.CylinderGeometry(.42,.42,.28,12).rotateX(Math.PI/2),slate,x,.42,.91*s);
      van.add(new THREE.CylinderGeometry(.22,.22,.06,10).rotateX(Math.PI/2),ivory,x,.42,1.06*s);
    }
  }

  // Follow the inner lane of the perimeter road, rounding all four corners.
  const road = new THREE.Path();
  road.moveTo(62,59.5);
  road.lineTo(-62,59.5).quadraticCurveTo(-66.5,59.5,-66.5,55);
  road.lineTo(-66.5,-160).quadraticCurveTo(-66.5,-164.5,-62,-164.5);
  road.lineTo(62,-164.5).quadraticCurveTo(66.5,-164.5,66.5,-160);
  road.lineTo(66.5,55).quadraticCurveTo(66.5,59.5,62,59.5);
  const length = road.getLength();
  const truck = van.mesh('Courier');
  truck.material.side = THREE.FrontSide;
  const fleet = new THREE.InstancedMesh(truck.geometry,truck.material,4);
  fleet.name = 'Apricot couriers';
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fleet.frustumCulled = false;
  group.add(fleet);
  const temp = new THREE.Object3D(), offsets = [38,184,317,603];
  return (t: number) => {
    offsets.forEach((offset,i) => {
      const u = ((offset + 4.6*t) % length)/length;
      const p = road.getPoint(u), ahead = road.getPoint((u+.001)%1);
      temp.position.set(p.x,.09,p.y);
      temp.rotation.y = Math.atan2(p.y-ahead.y,ahead.x-p.x);
      temp.updateMatrix();
      fleet.setMatrixAt(i,temp.matrix);
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}

function petals(group: THREE.Group) {
  const shape = new Miniature();
  shape.face('#fff6e4',[0,0,-.17],[-.105,.05,.015],[-.066,.025,.133],[0,0,.11]);
  shape.face('#ffdfc9',[0,0,-.17],[.105,.05,.015],[.066,.025,.133],[0,0,.11]);
  const petal = shape.mesh('Petal');
  const breeze = new THREE.InstancedMesh(petal.geometry,petal.material,24);
  breeze.name = 'Windfall';
  breeze.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  breeze.frustumCulled = false;
  group.add(breeze);
  const temp = new THREE.Object3D();
  return (t: number) => {
    for (let i=0; i<breeze.count; i++) {
      const u = (t/(12+i%4) + i*.618)%1;
      const phase = i*2.4 + t*1.53;
      const side = i%2 ? -1 : 1;
      const height = 4.7 + .87*(i%3);
      temp.position.set(side*(21-10*u)+1.22*Math.sin(phase),height*(1-u)+.18*Math.sin(2*phase),
        2+i%5*4+u*4+1.42*Math.cos(phase*.78));
      temp.rotation.set(phase,2.3*u,Math.sin(phase*1.5));
      temp.scale.setScalar((.68+.19*(i%3))*Math.min(1,u*9,(1-u)*8));
      temp.updateMatrix();
      breeze.setMatrixAt(i,temp.matrix);
    }
    breeze.instanceMatrix.needsUpdate = true;
  };
}

export function addIslandLife(group: THREE.Group, world: 'jd' | 'tencent' | 'school') {
  const update = world==='tencent' ? bay(group) : world==='jd' ? deliveries(group) : petals(group);
  update(0);
  return update;
}
