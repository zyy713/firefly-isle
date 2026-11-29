import * as THREE from 'three';
import { NIGHT_WORLD } from '../lib/night-world';

// All detail is measured in world units: the water stays coherent while orbiting
// or getting close, and no repeating normal-map image is needed.
const coastline = `
float shoreline(float x) {
  return -21.0 + sin(x * .16) * 2.0 + cos(x * .38) * .7;
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise21(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), f.x),
             mix(hash21(i + vec2(0., 1.)), hash21(i + 1.), f.x), f.y);
}
`;
const waves = `
// Height and its two analytic derivatives avoid faceted wave lighting.
vec3 wave(vec2 p, vec2 dir, float frequency, float amplitude, float speed, float t) {
  float phase = dot(p, dir) * frequency + t * speed;
  return vec3(sin(phase) * amplitude, dir * cos(phase) * frequency * amplitude);
}
vec3 swell(vec2 p, float t) {
  return wave(p, vec2(.936, .351), .43, .075, -.61, t)
       + wave(p, vec2(-.447, .894), .76, .042, -.93, t)
       + wave(p, vec2(.196, .981), 1.41, .018, -1.35, t)
       + wave(p, vec2(.857, -.514), 2.32, .008, 1.61, t);
}
`;
const seabed = `
// A slowly moving cellular light network, concentrated in the clear shallows.
float caustics(vec2 p, float t) {
  p *= .83;
  p += vec2(sin(p.y * .8 + t * .24), cos(p.x * .7 - t * .18)) * .17;
  vec2 cell = floor(p), local = fract(p);
  float first = 8., second = 8.;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 id = cell + g;
      vec2 seed = vec2(hash21(id), hash21(id + 19.71));
      vec2 point = .5 + .35 * sin(t * .22 + 6.28318 * seed);
      float d = dot(g + point - local, g + point - local);
      if (d < first) { second = first; first = d; }
      else second = min(second, d);
    }
  }
  float edge = sqrt(second) - sqrt(first);
  return pow(1.0 - smoothstep(.018, .105, edge), 2.0);
}
vec3 sand(vec2 p, float t) {
  float ridges = sin(p.y * 7.5 + sin(p.x * .47) * 2.1 + sin(p.x * 1.6) * .5);
  float grain = noise21(p * 16.0);
  float patches = noise21(p * .54);
  vec3 c = mix(vec3(.073, .123, .099), vec3(.148, .197, .139), patches);
  c *= .82 + .16 * ridges + .12 * grain;
  c += vec3(.105, .215, .173) * caustics(p, t);
  return c;
}
`;

export function createNightWater(): {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Clear moonlit sea';
  const time = { value: 0 };
  const floorGeometry = new THREE.PlaneGeometry(230, 160, 128, 96);
  floorGeometry.rotateX(-Math.PI / 2);
  const floorMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: `
      varying vec3 vWorld;
      ${coastline}
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        float shoreDistance = max(0., shoreline(world.x) - world.z);
        world.y = -.86 - min(shoreDistance, 24.) * .095;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorld;
      ${coastline}
      ${seabed}
      void main() {
        float d = shoreline(vWorld.x) - vWorld.z;
        if (d < 0.) discard;
        vec3 color = vec3(.032, .089, .099);
        if (d < 38.) color = sand(vWorld.xz, uTime);
        color *= exp(-d * .023);
        float distanceToEye = length(cameraPosition - vWorld);
        float fog = 1. - exp(-distanceToEye * distanceToEye * .000055);
        color = mix(color, vec3(.022, .068, .089), fog);
        gl_FragColor = vec4(color, 1.);
      }
    `,
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.name = 'Sand and drifting caustics';
  floor.position.z = -82;
  group.add(floor);

  const surfaceGeometry = new THREE.PlaneGeometry(230, 160, 320, 224);
  surfaceGeometry.rotateX(-Math.PI / 2);
  const surfaceMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: time,
      uMoon: { value: new THREE.Vector3(NIGHT_WORLD.moon.x, NIGHT_WORLD.moon.y, NIGHT_WORLD.moon.z) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorld;
      ${waves}
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        world.y += swell(world.xz, uTime).x;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uMoon;
      varying vec3 vWorld;
      ${coastline}
      ${waves}
      ${seabed}
      void main() {
        float shoreDistance = shoreline(vWorld.x) - vWorld.z;
        if (shoreDistance < -.06) discard;
        float eyeDistance = length(cameraPosition - vWorld);
        // Tiny wind ripples gradually soften with distance to prevent aliasing.
        float fine = 1.0 - smoothstep(45., 170., eyeDistance);
        vec3 w = swell(vWorld.xz, uTime);
        w += wave(vWorld.xz, vec2(.94, .342), 4.8, .009 * fine, -2.1, uTime);
        w += wave(vWorld.xz, vec2(-.6, .8), 8.7, .004 * fine, 2.8, uTime);
        w += wave(vWorld.xz, vec2(.38, .925), 13.1, .0018 * fine, -3.4, uTime);
        vec3 N = normalize(vec3(-w.y, 1., -w.z));
        vec3 V = normalize(cameraPosition - vWorld);
        float NoV = max(dot(N, V), .001);
        float fresnel = .025 + .975 * pow(1. - NoV, 5.);
        vec3 R = reflect(-V, N);
        vec3 reflectedSky = mix(vec3(.104, .188, .202), vec3(.026, .078, .112),
                                smoothstep(-.05, .7, R.y));

        float depth = .52 + max(0., shoreDistance) * .115;
        float clear = exp(-depth * .17);
        vec3 refractedRay = refract(-V, N, .7502);
        vec2 bottomPoint = vWorld.xz + refractedRay.xz * depth / max(.25, -refractedRay.y);
        // Refraction bends the sand and its caustics with each passing ripple.
        vec3 throughWater = vec3(.031, .132, .152);
        if (shoreDistance < 38.) {
          vec3 bed = sand(bottomPoint, uTime);
          vec3 transmission = exp(-vec3(.40, .115, .085) * depth);
          throughWater = bed * transmission + vec3(.033, .130, .142) * (1. - transmission);
        }
        vec3 color = mix(vec3(.023, .090, .125), throughWater, clear);
        color = mix(color, reflectedSky, min(.70, fresnel + .07));
        // The water carries a low, soft glow instead of becoming a black sheet.
        // Fine caustic edges glow gently; open water remains transparent enough
        // for the ruby and sapphire fish below the surface to stay readable.
        float livingLight = (.035 + caustics(vWorld.xz * .57, uTime * .7) * .075)
                          * exp(-max(0., shoreDistance) * .012);
        color += vec3(.18, .44, .35) * livingLight;

        // A narrow bright reflection sits inside a broader, broken silver trail.
        vec3 L = normalize(uMoon - vWorld);
        vec3 H = normalize(L + V);
        float NoH = max(dot(N, H), 0.);
        float sparkle = pow(NoH, 420.) * 1.85 + pow(NoH, 95.) * .065;
        float moonVisibility = smoothstep(.015, .10, L.y);
        color += vec3(.68, .82, .86) * sparkle * moonVisibility;
        float glancingLight = pow(max(dot(R, L), 0.), 18.) * .025;
        color += vec3(.14, .23, .25) * glancingLight;

        float shoreNoise = noise21(vec2(vWorld.x * 2.8, uTime * .22));
        float wash = .23 + sin(uTime * .6 + vWorld.x * .24) * .12;
        float edge = exp(-pow((shoreDistance - wash + shoreNoise * .13) / .10, 2.));
        float lace = smoothstep(.26, .65, noise21(vWorld.xz * 5. + vec2(0., uTime * .16)));
        float foam = edge * (.22 + .78 * lace);
        color += vec3(.22, .38, .32) * foam * .58;

        float fog = 1. - exp(-eyeDistance * eyeDistance * .000055);
        color = mix(color, vec3(.022, .068, .089), fog * .67);
        float alpha = mix(.30, .62, 1. - exp(-max(shoreDistance, 0.) * .048));
        alpha = mix(alpha, .73, fresnel * .72);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
  const surface = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
  surface.name = 'Layered ripples and moon reflections';
  surface.position.set(0, -.38, -82);
  surface.renderOrder = 1;
  group.add(surface);

  // The detailed original shallows remain intact. A separate broad surface
  // continues beyond them into a fog-softened horizon without a visible edge.
  const farGeometry=new THREE.PlaneGeometry(2200,2000,140,128);farGeometry.rotateX(-Math.PI/2);
  const farMaterial=surfaceMaterial.clone();farMaterial.uniforms.uTime=time;
  farMaterial.fragmentShader=farMaterial.fragmentShader.replace('float shoreDistance = shoreline(vWorld.x) - vWorld.z;', 'if(abs(vWorld.x)<114.95 && vWorld.z> -161.95) discard;\n float shoreDistance = shoreline(vWorld.x) - vWorld.z;');
  const farSurface=new THREE.Mesh(farGeometry,farMaterial);farSurface.name='Sea continuing to the distant horizon';farSurface.position.set(0,-.38,-970);farSurface.renderOrder=1;group.add(farSurface);
  const farFloorGeometry=new THREE.PlaneGeometry(2200,2000);farFloorGeometry.rotateX(-Math.PI/2);
  const farFloorMaterial=new THREE.MeshBasicMaterial({color:'#173d4b'});const farFloor=new THREE.Mesh(farFloorGeometry,farFloorMaterial);farFloor.position.set(0,-4.5,-970);group.add(farFloor);

  let disposed = false;
  return {
    group,
    update(elapsed) { time.value = elapsed; },
    dispose() {
      if (disposed) return;
      disposed = true;
      farGeometry.dispose();farMaterial.dispose();farFloorGeometry.dispose();farFloorMaterial.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      surfaceGeometry.dispose();
      surfaceMaterial.dispose();
    },
  };
}
