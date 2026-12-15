// A split-level water view: the refracting surface, water column and sandy floor
// share the same animated wave field. No photographs or external textures.
export const LANDING_WATER_VERTEX = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const LANDING_WATER_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;

const float TAU = 6.28318530718;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + vec2(43.13, 17.71)));
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
}
float waterline(float x) {
  return 0.685 - 0.032 * sin(x * TAU * 1.15 + uTime * 0.115)
    - 0.018 * sin(x * 13.5 - uTime * 0.17)
    - 0.0055 * sin(x * 31.0 + uTime * 0.28);
}
float waves(vec2 p) {
  return sin(p.x * 1.18 + p.y * 1.61 + uTime * 0.31) * 0.48
    + sin(p.x * 2.23 - p.y * 0.83 - uTime * 0.24) * 0.27
    + sin(p.x * 4.47 + p.y * 3.18 + uTime * 0.38) * 0.15
    + sin(p.x * 8.27 - p.y * 5.13 - uTime * 0.29) * 0.065;
}
vec2 waveNormal(vec2 p) {
  return vec2(waves(p + vec2(0.025, 0.0)) - waves(p - vec2(0.025, 0.0)),
    waves(p + vec2(0.0, 0.025)) - waves(p - vec2(0.0, 0.025))) / 0.05;
}
float caustic(vec2 p, float phase) {
  p += vec2(waves(p * 0.83), waves(p.yx * 0.71 + 7.4)) * 0.47;
  vec2 cell = floor(p), f = fract(p);
  float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 seed = hash2(cell + g);
      vec2 centre = 0.5 + 0.32 * sin(seed * TAU + uTime * 0.19 + phase);
      vec2 d = g + centre - f;
      float distance = dot(d, d);
      if (distance < first) { second = first; first = distance; }
      else if (distance < second) { second = distance; }
    }
  }
  float edge = sqrt(second) - sqrt(first);
  return exp(-edge * 27.0) + exp(-edge * 7.0) * 0.17;
}
vec3 sky(vec2 p) {
  vec3 color = mix(vec3(0.022, 0.072, 0.15), vec3(0.095, 0.22, 0.31),
    1.0 - smoothstep(0.64, 1.0, p.y));
  vec2 cloudUv = vec2(p.x * 4.0 - uTime * 0.003, p.y * 7.0);
  float cloud = noise(cloudUv) * 0.6 + noise(cloudUv * 2.1 + 8.2) * 0.25;
  color += vec3(0.06, 0.11, 0.15) * pow(cloud, 3.0) * 0.55;
  float filament=noise(cloudUv*3.6+cloud*1.8)*.57+noise(cloudUv*8.+cloud*3.)*.28+noise(cloudUv*17.)*.15;
  float swellBand=exp(-abs(p.y-.77-.13*sin(p.x*5.2)-filament*.09)*13.);
  color+=vec3(.07,.18,.32)*swellBand*filament*filament;
  color+=vec3(.08,.13,.22)*smoothstep(.51,.8,cloud*.45+filament*.55);
  vec2 moonDelta = (p - vec2(0.79, 0.89)) * vec2(uResolution.x / uResolution.y, 1.0);
  float moonDistance = length(moonDelta);
  color += vec3(0.46, 0.62, 0.67) * exp(-moonDistance * 13.0) * 0.25;
  color += vec3(0.82, 0.88, 0.84) * (1.0 - smoothstep(0.012, 0.014, moonDistance)) * 0.67;
  color+=vec3(.12,.18,.21)*exp(-moonDistance*38.);
  float coast=.694+.022*noise(vec2(p.x*23.,1.))+.03*noise(vec2(p.x*9.,9.))+.005*noise(vec2(p.x*87.,3.));
  color=mix(color,vec3(.049,.113,.184),smoothstep(.24,.5,abs(p.x-.59))*(1.-smoothstep(coast,coast+.003,p.y)));
  vec2 starGrid = p * vec2(180.0, 100.0);
  vec2 id = floor(starGrid), star = fract(starGrid) - 0.5;
  float visible = step(0.988, hash(id));
  color += vec3(0.54, 0.72, 0.82) * exp(-dot(star, star) * 180.0)
    * visible * smoothstep(0.71, 0.95, p.y) * (0.5 + 0.15 * sin(uTime * 0.3 + hash(id) * TAU));
  return color;
}
vec3 water(vec2 uv, float level, float depth) {
  float aspect = uResolution.x / uResolution.y;
  float near = clamp(depth / max(0.1, level), 0.0, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, depth);
  vec2 parallax = uPointer * vec2(0.018, 0.009);
  vec3 ray = normalize(vec3(p.x * 0.91 + parallax.x, -0.13 - near * 0.72 + parallax.y, -1.35));
  vec3 origin = vec3(0.0, 0.6, 5.0);
  float distance = (4.9 + origin.y) / -ray.y;
  vec3 position = origin + ray * distance;
  vec2 floorUv = position.xz;
  float dune = noise(floorUv * 0.34) * 0.54 + noise(floorUv * 1.8) * 0.13;
  float sandRipple = sin(floorUv.y * 15.0 + sin(floorUv.x * 0.9) * 1.7 + dune * 3.0);
  float sandGrain = hash(floorUv * 120.0);
  vec3 sand = vec3(0.17, 0.34, 0.34) * (0.75 + dune * 0.45 + sandRipple * 0.035 + sandGrain * 0.025);
  float cells = caustic(floorUv * 0.62, 0.0);
  float smallCells = caustic(floorUv * 1.11 + 9.7, 1.4);
  float shaftsOnFloor = 0.48 + 0.52 * smoothstep(-0.25, 0.75, waves(floorUv * 0.3));
  sand += vec3(0.28, 0.67, 0.62) * (cells * 0.8 + smallCells * 0.14) * shaftsOnFloor;
  // Red light is absorbed first; the distant floor dissolves into clear blue.
  vec3 transmission = exp(-distance * vec3(0.20, 0.103, 0.073));
  vec3 waterColor = mix(vec3(0.055, 0.21, 0.29), vec3(0.018, 0.095, 0.17), near * 0.65);
  vec3 color = sand * transmission * 2.0 + waterColor * (1.0 - transmission);
  // Broad and fine shafts refract independently through the moving surface.
  float volume = 0.0;
  for (int i = 0; i < 8; i++) {
    float t = (float(i) + 0.5) / 8.0;
    vec3 samplePoint = origin + ray * mix(1.0, min(distance, 17.0), t);
    vec2 lightUv = samplePoint.xz * 0.34 + vec2(samplePoint.y * 0.30, samplePoint.y * 0.15);
    float beam = sin(lightUv.x * 2.4 + lightUv.y * 0.8 + waves(lightUv * 0.7) * 1.1 + uTime * 0.13);
    float fine = sin(lightUv.x * 6.2 - lightUv.y * 0.5 + uTime * 0.11);
    volume += (pow(max(0.0, beam), 9.0) * 0.8 + pow(max(0.0, fine), 20.0) * 0.15) / 8.0;
  }
  float lightFalloff = exp(-near * 2.6);
  float lightSource = exp(-pow((uv.x - 0.76 + near * 0.28) * 1.6, 2.0));
  color += vec3(0.19, 0.46, 0.46) * volume * lightFalloff * (0.45 + lightSource) * 1.15;
  color += vec3(0.10, 0.24, 0.25) * lightSource * lightFalloff * 0.28;
  // Soft fans of refracted moonlight establish the height of the water column.
  for (int fan = 0; fan < 4; fan++) {
    float f = float(fan);
    float source = 0.54 + f * 0.12 + sin(uTime * 0.11 + f * 1.7) * 0.012;
    float centre = source - depth * (0.26 + f * 0.045);
    float beamWidth = 0.009 + depth * 0.048;
    float fanLight = exp(-pow((uv.x - centre) / beamWidth, 2.0));
    float shimmer = 0.74 + 0.26 * sin(depth * 23.0 + uTime * 0.19 + f * 2.3);
    color += vec3(0.17, 0.34, 0.32) * fanLight * shimmer * exp(-depth * 4.5) * 0.48;
  }
  // The underside has depth and a wavering reflected sky, rather than a flat edge.
  float roofDistance = depth / (0.045 + 0.016 * sin(uv.x * 8.0 + uTime * 0.2));
  vec2 surfaceUv = vec2((uv.x - 0.5) * 8.0, 1.4 / (depth + 0.075));
  vec2 normal = waveNormal(surfaceUv * 0.7);
  float roof = exp(-roofDistance * 1.45);
  vec3 reflection = sky(vec2(uv.x + normal.x * 0.013, 0.83 + normal.y * 0.023));
  float silver = pow(max(0.0, 0.5 + 0.5 * sin(surfaceUv.y * 2.2 + normal.x * 1.7 + uTime * 0.22)), 14.0);
  color = mix(color, reflection * 1.2 + vec3(0.08, 0.25, 0.28), roof * 0.73);
  color += vec3(0.26, 0.57, 0.58) * silver * exp(-depth * 16.0) * 0.34;
  // Three focal depths of drifting motes and occasional hollow bubbles.
  for (int layer = 0; layer < 3; layer++) {
    float layerId = float(layer);
    float scale = 8.0 + layerId * 6.5;
    vec2 particleUv = vec2(uv.x * aspect, uv.y) * scale;
    particleUv += vec2(sin(uTime * 0.09 + layerId) * 0.16, -uTime * (0.025 + layerId * 0.012));
    vec2 id = floor(particleUv), f = fract(particleUv);
    vec2 centre = 0.18 + hash2(id + layerId * 13.0) * 0.64;
    centre.x += sin(uTime * 0.16 + hash(id) * TAU) * 0.075;
    float radius = (0.014 + hash(id + 7.8) * 0.019) * (1.0 - layerId * 0.18);
    float d = length(f - centre);
    float mote = exp(-d * d / (radius * radius));
    float bubble = exp(-pow((d - radius * 2.3) / (radius * 0.3), 2.0));
    float chosen = step(0.84, hash(id + layerId * 23.3));
    float isBubble = step(0.97, hash(id + 10.1));
    float fade = smoothstep(0.0, 0.04, depth) * (0.38 + 0.62 * lightSource);
    color += vec3(0.43, 0.73, 0.72) * mix(mote * 0.32, bubble * 0.3 + mote * 0.08, isBubble) * chosen * fade;
  }
  // Keep the copy readable without flattening the floor and side lighting.
  vec2 rays=vec2((uv.x-.78+depth*.24)/(depth+.28),depth);
  float crystal=noise(vec2(rays.x*44.+uTime*.09,rays.y*.95+uTime*.11));
  float shaft=noise(vec2(rays.x*13.,rays.y*1.65-uTime*.06));
  color+=vec3(.11,.31,.32)*pow(shaft*crystal,2.)*exp(-depth*2.7)*lightSource;
  float flicker=waves(surfaceUv*vec2(1.7,.33)+normal*.2);
  color+=vec3(.17,.39,.36)*smoothstep(.42,.98,flicker)*exp(-depth*21.);
  color+=vec3(.05,.095,.11)*smoothstep(.0,.9,near)*sin(floorUv.y*7.5+dune*17.)*.21;
  float quiet = exp(-pow((uv.x - 0.5) * 3.8, 2.0) - pow((uv.y - 0.43) * 4.0, 2.0));
  color *= 1.0 - quiet * 0.22;
  return color;
}
void main() {
  vec2 uv = vUv;
  float level = waterline(uv.x);
  float depth = level - uv.y;
  float pixel = 1.5 / uResolution.y;
  vec3 color;
  if (depth < -pixel) color = sky(uv);
  else color = water(uv, level, max(0.0, depth));
  // Light catches a thick, transparent meniscus and breaks into tiny highlights.
  float moonGlitter=exp(-abs(uv.x-.79+.02*sin(depth*168.+uTime)) * 19.);
  color+=vec3(.31,.39,.42)*moonGlitter*smoothstep(-.002,.006,depth)*exp(-abs(depth)*34.)*(.58+.42*sin(depth*615.+sin(uv.x*87.)+uTime));
  float rim = exp(-pow(depth / 0.0025, 2.0));
  float rimGlow = exp(-abs(depth) * 145.0);
  float glint = pow(max(0.0, sin(uv.x * 83.0 + uTime * 0.4) * sin(uv.x * 39.0 - uTime * 0.21)), 3.0);
  color += vec3(0.28, 0.53, 0.55) * rim * (0.50 + glint * 0.7);
  color += vec3(0.045, 0.13, 0.15) * rimGlow;
  float vignette = smoothstep(0.22, 0.82, length((uv - vec2(0.5, 0.57)) * vec2(0.8, 1.0)));
  color *= 1.0 - vignette * 0.33;
  color += (hash(gl_FragCoord.xy + fract(uTime * 0.06)) - 0.5) / 440.0;
  gl_FragColor = vec4(color, 1.0);
}
`;
