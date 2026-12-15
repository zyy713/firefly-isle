import * as THREE from 'three';
import { createNightSky } from './night-sky';
import { galleryFinishes } from './gallery-craft';

/** A shallow, glazed archive set into a meadow. The walking ring stays 8–12m. */
export function createBasementEnvironment() {
  const group = new THREE.Group();
  group.name = 'The quiet archive under a glass canopy';
  const textures: THREE.Texture[] = [];
  const sky = createNightSky();
  group.add(sky.group);
  const skylight = new THREE.HemisphereLight('#b8d1e6', '#a08a69', 1.05);
  const moonlight = new THREE.DirectionalLight('#b3d0df', .62);
  moonlight.position.set(25, 60, -50); group.add(skylight, moonlight);
  const time = { value: 0 };
  let seed = 53291;
  const rnd = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const ring = (inner: number, outer: number, y: number, material: THREE.Material) => {
    const geometry = new THREE.RingGeometry(inner, outer, 160);
    geometry.rotateX(-Math.PI / 2);
    return add(geometry, material, 0, y, 0);
  };
  const trim = (radius: number, y: number, width: number, material: THREE.Material) => {
    const mesh = add(new THREE.TorusGeometry(radius, width, 6, 160), material, 0, y, 0);
    mesh.rotation.x = Math.PI / 2; return mesh;
  };

  const wallCanvas = document.createElement('canvas'); wallCanvas.width = 512; wallCanvas.height = 256;
  const wc = wallCanvas.getContext('2d')!;
  wc.fillStyle = '#ad9d80'; wc.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 9; col++) {
    wc.fillStyle = `hsl(38 19% ${65 + (row * 7 + col * 11 + 90) % 7}%)`;
    wc.fillRect(col * 64 + (row % 2) * 32 + 1, row * 32 + 1, 62, 30);
  }
  const wallMap = new THREE.CanvasTexture(wallCanvas);
  wallMap.colorSpace = THREE.SRGBColorSpace; wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;
  wallMap.repeat.set(12, .8); textures.push(wallMap);
  const stone = new THREE.MeshStandardMaterial({ map: wallMap, color: '#e8ddc4', roughness: .91, side: THREE.DoubleSide });
  let materialSeed=5157;
  const finishes=galleryFinishes(group,textures,()=>((materialSeed=materialSeed*16807%2147483647)-1)/2147483646);
  const wood=finishes.honey,darkWood=finishes.dark;
  const brass = new THREE.MeshStandardMaterial({ color: '#b69b65', metalness: .48, roughness: .37 });
  const warmGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.25, .62) });
  const glass = new THREE.MeshStandardMaterial({
    color: '#b6d4d1', transparent: true, opacity: .05,
    roughness: .14, metalness: .13, side: THREE.DoubleSide, depthWrite: false,
  });
  glass.name = 'Clear low-opacity night garden glass';
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edgeGlow=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      diffuseColor.a+=.16*edgeGlow;
      outgoingLight+=vec3(.18,.39,.53)*edgeGlow;
      #include <opaque_fragment>
    `);
  };

  // Pale limestone, a quiet woven runner and slender inlaid edges keep the old
  // gallery welcoming, without closing off the night above it.
  // The runner and floor now share radial UVs so they meet without z-fighting.
  for (const radius of [9.25, 10.75]) trim(radius, .024, .012, brass);
  for (const radius of [8, 12]) {
    add(new THREE.CylinderGeometry(radius, radius, 1.08, 160, 1, true), stone, 0, .54, 0);
    trim(radius, .15, .09, darkWood);
    trim(radius, .25, .028, brass);
    trim(radius, 1.008, .05, darkWood);
    trim(radius, 1.055, .02, warmGlow);
    trim(radius, 4.08, .06, darkWood);
    trim(radius, 1.1, .055, wood);
    const glazing = add(new THREE.CylinderGeometry(radius, radius, 3.05, 160, 1, true), glass, 0, 2.625, 0);
    glazing.name = radius === 8 ? 'Glass wall looking into the firefly courtyard' : 'Glass wall looking into the meadow';
    trim(radius, 4.15, .045, brass);
  }

  // An actual curved transparent surface, rather than a solid ceiling tinted
  // blue. Exterior grass, drifting lights and stars are rendered behind it.
  const roofGeometry = new THREE.BufferGeometry();
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  const around = 160, across = 14;
  for (let j = 0; j <= across; j++) {
    const v = j / across, radius = 8 + 4 * v, y = 4.15 + Math.sin(v * Math.PI) * 1.05;
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2;
      positions.push(Math.cos(a) * radius, y, Math.sin(a) * radius); uv.push(i / around, v);
      if (j < across && i < around) {
        const q = j * (around + 1) + i;
        indices.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
      }
    }
  }
  roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roofGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); roofGeometry.setIndex(indices); roofGeometry.computeVertexNormals();
  const roof = add(roofGeometry, glass); roof.name = 'Vaulted glass roof open to the night';
  for (const radius of [8.85, 10, 11.15]) trim(radius, 4.15 + Math.sin((radius - 8) / 4 * Math.PI) * 1.05, .026, brass);

  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const radius of [8.035, 11.965]) {
      add(new THREE.CylinderGeometry(.035, .048, 4.12, 8), wood, c * radius, 2.06, s * radius);
    }
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 19 }, (_, j) => {
      const v = j / 18, radius = 8 + v * 4;
      return new THREE.Vector3(c * radius, 4.15 + Math.sin(v * Math.PI) * 1.05, s * radius);
    }));
    add(new THREE.TubeGeometry(curve, 30, .037, 6, false), wood);
    if (i % 2 === 0) {
      // Small shaded lanterns illuminate the frames without filling the glass
      // with bright opaque fixtures or a low hanging ceiling.
      const lamp = new THREE.Group(); lamp.position.set(c * 11.6, 2.85, s * 11.6); group.add(lamp);
      add(new THREE.CylinderGeometry(.11, .14, .23, 8), warmGlow, 0, 0, 0, lamp);
      add(new THREE.ConeGeometry(.22, .13, 12), brass, 0, .19, 0, lamp);
      add(new THREE.CylinderGeometry(.17, .17, .035, 12), brass, 0, -.14, 0, lamp);
      const light = new THREE.PointLight('#ffdfaf', 7.8, 9, 2); light.position.set(c * 10.9, 2.8, s * 10.9); group.add(light);
    }
  }

  // Follow the walking direction from the entrance. All twelve original
  // locations remain, with three more frames in gaps along the outer wall.
  const frameSlots = [
    [90, false], [60, true], [45, true], [30, false], [0, true],
    [330, false], [300, true], [285, true], [270, false], [240, true],
    [210, false], [180, true], [165, true], [150, false], [120, true],
  ] as const;
  const loader = new THREE.TextureLoader();
  let disposed = false;
  const photoWidth = 1.52, photoHeight = 1.14;
  const matte = new THREE.MeshBasicMaterial({ color: '#eee3c8' });

  frameSlots.forEach(([degrees, outer], index) => {
    const a = THREE.MathUtils.degToRad(degrees);
    const radius = outer ? 11.84 : 8.16;
    const display = new THREE.Group();
    display.name = `Gallery frame ${index + 1}`;
    display.position.set(Math.cos(a) * radius, 1.8, Math.sin(a) * radius);
    display.rotation.y = outer ? -a - Math.PI / 2 : Math.PI / 2 - a;
    group.add(display);
    finishes.frame(display,index);

    add(new THREE.BoxGeometry(2.12, 1.87, .12), stone, 0, -.05, -.10, display);
    add(new THREE.BoxGeometry(1.8, 1.45, .10), darkWood, 0, 0, 0, display);
    add(new THREE.BoxGeometry(1.64, 1.29, .07), brass, 0, 0, .07, display);
    add(new THREE.PlaneGeometry(photoWidth, photoHeight), matte, 0, 0, .115, display);

    const material = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
    const picture = add(new THREE.PlaneGeometry(1, 1), material, 0, 0, .116, display);
    picture.visible = false;
    const file = `${import.meta.env.BASE_URL}photos/basement/hall-${String(index + 1).padStart(2, '0')}.webp`;
    const texture = loader.load(file, loaded => {
      if (disposed) { loaded.dispose(); return; }
      const { width, height } = loaded.image as HTMLImageElement;
      if (!width || !height) return;
      const scale = Math.min(photoWidth / width, photoHeight / height);
      picture.scale.set(width * scale, height * scale, 1);
      material.map = loaded;
      material.needsUpdate = true;
      picture.visible = true;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    textures.push(texture);
  });

  finishes.finish();
  const door = new THREE.Group(); door.name = 'Starting door back to the forest'; group.add(door);
  add(new THREE.BoxGeometry(1.8, 2.65, .13), wood, 0, 1.325, 11.82, door);
  add(new THREE.BoxGeometry(1.35, 2.28, .04), new THREE.MeshStandardMaterial({ color: '#a18962', roughness: .8 }), 0, 1.35, 11.73, door);
  add(new THREE.SphereGeometry(.055, 8, 6), brass, .56, 1.25, 11.67, door);
  for (const x of [-.32,.32]) for (const y of [.65,1.42,2.07]) {
    add(new THREE.BoxGeometry(.55,.53,.04),darkWood,x,y,11.695,door);
    add(new THREE.BoxGeometry(.49,.47,.045),wood,x,y,11.676,door);
  }
  for (const x of [-.75,.75]) add(new THREE.BoxGeometry(.05,2.42,.06),brass,x,1.33,11.69,door);
  const exitLight = new THREE.PointLight('#ffe5ba', 8, 6, 2); exitLight.position.set(0, 2.8, 10.9); group.add(exitLight);
  const exitCanvas = document.createElement('canvas'); exitCanvas.width = 512; exitCanvas.height = 128;
  const ec = exitCanvas.getContext('2d')!; ec.fillStyle = '#ead9ae'; ec.font = '42px sans-serif'; ec.textAlign = 'center'; ec.fillText('出发点 · 返回林间', 256, 80);
  const exitMap = new THREE.CanvasTexture(exitCanvas); exitMap.colorSpace = THREE.SRGBColorSpace; textures.push(exitMap);
  add(new THREE.PlaneGeometry(2.3, .58), new THREE.MeshBasicMaterial({ map: exitMap, transparent: true, side: THREE.DoubleSide }), 0, 2.98, 11.72, door).rotation.y = Math.PI;

  // The archive is sunk slightly into a living garden. The open central garden
  // and the outer meadow give both sides of the glass something close to see.
  const earth = new THREE.MeshStandardMaterial({ color: '#263e32', roughness: 1 });
  const courtyard = add(new THREE.CircleGeometry(7.96, 96), earth, 0, 1.04, 0); courtyard.rotation.x = -Math.PI / 2;
  courtyard.name = 'Living meadow in the open courtyard';
  const meadow = ring(12.04, 95, 1.04, earth); meadow.name = 'Meadow beyond the gallery glass';
  const bladeGeometry = new THREE.BufferGeometry();
  bladeGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -.035, 0, 0, 0, 0, .014, .035, 0, 0,
    -.025, .44, .018, 0, .44, .037, .025, .44, .018,
    -.011, .78, .066, 0, .78, .077, .011, .78, .066,
    0, 1, .13,
  ], 3));
  bladeGeometry.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8, 6, 9, 7, 7, 9, 8]); bladeGeometry.computeVertexNormals();
  const greens:number[]=[];
  for(let i=0;i<bladeGeometry.attributes.position.count;i++){
    const h=bladeGeometry.attributes.position.getY(i);
    greens.push(.25+h*.76,.34+h*.7,.35+h*.45);
  }
  bladeGeometry.setAttribute('color',new THREE.Float32BufferAttribute(greens,3));
  const grassMaterial = new THREE.MeshLambertMaterial({ color: '#88a982', vertexColors:true, side: THREE.DoubleSide });
  grassMaterial.onBeforeCompile = shader => {
    shader.uniforms.uGardenTime = time;
    shader.vertexShader = `uniform float uGardenTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 gardenRoot=vec3(instanceMatrix[3].x,instanceMatrix[3].y,instanceMatrix[3].z);
      float sway=sin(uGardenTime*.48+gardenRoot.x*.43+gardenRoot.z*.27)*.025;
      transformed.x+=sway*position.y*position.y;
      transformed.z+=sin(uGardenTime*.39+gardenRoot.z*.6)*.018*position.y*position.y;
    `);
  };
  const grass = new THREE.InstancedMesh(bladeGeometry, grassMaterial, 34000);
  grass.name = 'Fine meadow grass visible through the gallery glass'; grass.frustumCulled = false;
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  for (let i = 0; i < grass.count; i++) {
    const inside = i < 10000;
    const radius = inside ? Math.sqrt(rnd()) * 7.85 : Math.sqrt(12.15 ** 2 + rnd() ** 1.65 * (41 ** 2 - 12.15 ** 2));
    const a = rnd() * Math.PI * 2;
    dummy.position.set(Math.cos(a) * radius, 1.03, Math.sin(a) * radius);
    dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - .5) * .12);
    const height = (.32 + rnd() ** .6 * .72)*(.91+.18*Math.sin(a*15+radius*.45));
    dummy.scale.set(.65 + rnd() * .55, height, .65 + rnd() * .5); dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix);
    grass.setColorAt(i, color.setHSL(.30 + rnd() * .09, .21 + rnd() * .16, .22 + rnd() * .14));
  }
  group.add(grass);

  const treeTrunk = new THREE.MeshStandardMaterial({ color: '#334139', roughness: 1 });
  const treeCrown = new THREE.MeshStandardMaterial({ color: '#253b35', roughness: 1 });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .22, 1, 7), treeTrunk, 64);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), treeCrown, 64 * 3);
  trunks.name = 'Woodland around the glazed archive'; crowns.name = 'Night forest canopy beyond the meadow';
  for (let i = 0; i < trunks.count; i++) {
    const a = i / trunks.count * Math.PI * 2 + rnd() * .13, radius = 29 + rnd() * 37, height = 5 + rnd() * 6;
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    dummy.position.set(x, 1 + height * .38, z); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(1, height * .76, 1); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    for (let layer = 0; layer < 3; layer++) {
      dummy.position.set(x, 1 + height * (.45 + layer * .18), z); dummy.scale.set(height * (.26 - layer * .045), height * (.55 - layer * .07), height * (.26 - layer * .045)); dummy.updateMatrix(); crowns.setMatrixAt(i * 3 + layer, dummy.matrix);
    }
  }
  group.add(trunks, crowns);

  const fireflyPositions: number[] = [], phases: number[] = [];
  for (let i = 0; i < 170; i++) {
    const a = rnd() * Math.PI * 2, radius = i < 65 ? Math.sqrt(rnd()) * 7.3 : 12.8 + rnd() * 15;
    fireflyPositions.push(Math.cos(a) * radius, 1.7 + rnd() * 2.6, Math.sin(a) * radius); phases.push(rnd() * Math.PI * 2);
  }
  const fireflyGeometry = new THREE.BufferGeometry();
  fireflyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fireflyPositions, 3));
  fireflyGeometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  const fireflies = new THREE.Points(fireflyGeometry, new THREE.ShaderMaterial({
    uniforms: { uTime: time }, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aPhase;uniform float uTime;varying float vGlow;
      void main(){vec3 p=position;p.x+=sin(uTime*.27+aPhase)*.3;p.y+=sin(uTime*.43+aPhase*1.7)*.14;p.z+=cos(uTime*.31+aPhase)*.3;
      vec4 mv=modelViewMatrix*vec4(p,1.);vGlow=.4+.4*pow(.5+.5*sin(uTime*.65+aPhase),2.);gl_PointSize=clamp(89./max(1.,-mv.z),5.,18.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vGlow;void main(){float d=length(gl_PointCoord-.5);float a=(exp(-d*d*85.)+.22*exp(-d*d*13.))*(1.-smoothstep(.36,.5,d));gl_FragColor=vec4(vec3(1.1,1.14,.47)*vGlow,a*vGlow);}`,
  }));
  fireflies.name = 'Fireflies outside the glass gallery'; fireflies.frustumCulled = false; group.add(fireflies);

  return {
    group,
    update(elapsed: number, eye: THREE.Vector3, reducedMotion: boolean) {
      const t = reducedMotion ? 0 : elapsed;
      time.value = t; sky.update(t, eye); finishes.update(t);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      // The sky factory owns its resources; remove it before collecting ours.
      group.remove(sky.group); sky.dispose();
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      group.traverse(object => {
        const mesh = object as THREE.Mesh;
        if(mesh instanceof THREE.InstancedMesh)mesh.dispose();
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => materials.add(material));
      });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture.dispose());
    },
  };
}
