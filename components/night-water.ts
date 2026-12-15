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
  vec3 c = mix(vec3(.030, .095, .096), vec3(.097, .22, .15), patches);
  c *= .82 + .16 * ridges + .12 * grain;
  c += vec3(.055, .165, .123) * caustics(p, t);
  return c;
}
`;

export function createNightWater() {
  const group = new THREE.Group();
  group.name = 'Moonpath · tidal glass';
  const time = { value: 0 };
  const vessel = { value: new THREE.Vector4(-15, -27, 0, -1) };
  const speed = { value: 0 };
  // One continuous ocean grid. Keep full detail throughout the navigable area,
  // then widen the cells smoothly to the horizon without a second waterline.
  const grid = new THREE.PlaneGeometry(2,2,356,210);
  const pos = grid.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=(pos.getY(i)+1)*.5;
    const xEdge=Math.max(0,(Math.abs(x)-.81)/.19), zEdge=Math.max(0,(z-.85)/.15);
    pos.setXYZ(i,198*x+Math.sign(x)*2100*xEdge**3,-.38,-14-220*z-2000*zEdge**3);
  }
  grid.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: time, uBoat:vessel, uSpeed:speed,
      uMoon: { value: new THREE.Vector3(NIGHT_WORLD.moon.x,NIGHT_WORLD.moon.y,NIGHT_WORLD.moon.z).normalize() },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorld;
      varying vec2 vSlope;
      ${waves}
      void main() {
        vec3 p = (modelMatrix * vec4(position,1.)).xyz;
        vec3 sw = swell(p.xz,uTime);
        p.y += sw.x;
        vSlope = sw.yz;
        vWorld=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uMoon;
      uniform vec4 uBoat;
      uniform float uSpeed;
      varying vec3 vWorld;
      varying vec2 vSlope;
      ${coastline}
      ${waves}
      ${seabed}
      float bell(float x){return exp(-x*x);}
      void main(){
        vec2 p=vWorld.xz;
        float shore=shoreline(p.x)-p.y;
        if(shore<-.08)discard;
        vec3 view=cameraPosition-vWorld;
        float dist=length(view);
        vec3 V=view/dist;
        float t=uTime;
        float detail=1.-smoothstep(25.,136.,dist);
        vec2 chop=vec2(noise21(p*.48+vec2(0.,-.35*t)),noise21(p*.78+vec2(.23*t,0.)))-.5;
        vec2 q=p+.31*chop;
        vec2 slope=vSlope;
        slope+=wave(q,vec2(.42,.907),3.7,.012,-1.93,t).yz;
        slope+=wave(q,vec2(-.78,.626),5.4,.006,2.21,t).yz;
        slope+=detail*(wave(q,vec2(.204,.98),10.7,.0029,-3.09,t).yz
                       +wave(q,vec2(-.61,.79),17.6,.0013,3.8,t).yz+.044*chop);
        vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
        vec3 R=reflect(-V,N);
        float graze=pow(clamp(1.-dot(N,V),0.,1.),3.5);
        float tintNoise=noise21(p*.067+chop*.12);
        float depth=.54+.165*max(0.,shore)+.38*tintNoise;
        vec3 deep=mix(vec3(.005,.030,.068),vec3(.009,.085,.118),tintNoise);
        vec3 color=deep;
        if(shore<28.){
          vec3 ray=refract(-V,N,.7502);
          vec2 bottom=p+ray.xz*depth/max(.25,-ray.y);
          vec3 bed=sand(bottom,t);
          bed*=exp(-depth*vec3(.63,.30,.23));
          bed+=vec3(.005,.100,.138)*(1.-exp(-depth*.73));
          color=mix(deep,bed,1.-smoothstep(7.,28.,shore));
        }
        vec3 sky=mix(vec3(.045,.128,.208),vec3(.011,.031,.087),smoothstep(-.03,.52,R.y));
        color=mix(color,sky,.11+.72*graze);
        color+=vec3(.009,.062,.061)*smoothstep(.015,.125,vWorld.y+.38)*(.25+.75*detail);
        // Fine silver facets live inside a wider, broken band of moonlight.
        // The direction stays aligned with the sky even at the edge of the map.
        float alignment=dot(R,uMoon);
        vec3 H=normalize(uMoon+V);
        float nh=clamp(dot(N,H),0.,1.);
        float gleam=pow(nh,1050.)*.87+pow(nh,96.)*.055;
        float ribbon=pow(max(alignment,0.),66.)*(.023+.12*graze);
        float broken=clamp(.8+chop.y*1.8,.2,1.5);
        color+=vec3(.73,.88,1.)*(gleam+ribbon)*broken;
        if(shore<3.4){
          float s=shore+.08*chop.y+.18*sin(.38*p.x+.65*t);
          float froth=noise21(p*vec2(2.1,4.5)-vec2(.04*t,.36*t));
          float foam=bell((s-.32)/.17)+.42*bell((s-.94+.23*cos(t*.86+p.x*.4))/.22);
          color+=vec3(.105,.37,.30)*foam*smoothstep(.18,.64,froth);
          color+=vec3(.008,.041,.03)*exp(-abs(s));
        }
        // Soft shadows beneath the pier, and fragmented gold under its lamps.
        vec2 dock=p-vec2(-17.15,-24.2);
        if(abs(dock.x)<5. && abs(dock.y)<9.){
          color*=1.-.52*bell(dock.x*.81)*bell((dock.y-1.)*.25);
          vec2 shiver=dock+chop*vec2(.55,1.5);
          color+=vec3(.63,.265,.066)*bell((shiver.x+1.07)*1.72)*bell(shiver.y*.36)*(.23+.67*abs(chop.y));
        }
        vec2 rel=p-uBoat.xy;
        if(dot(rel,rel)<196.){
          float across=dot(rel,vec2(uBoat.w,-uBoat.z));
          float aft=-dot(rel,uBoat.zw);
          color*=1.-.54*bell(across*.88)*bell(aft*.45);
          float lamp=bell((across+.5*chop.x)*1.45)*bell((aft+2.22+chop.y)*.78);
          color+=vec3(.48,.185,.055)*lamp*(.46+.46*chop.y);
          float hull=length(vec2(across,aft*.46));
          float pulse=bell((hull-1.06+.06*sin(5.*aft-1.7*t))/.13);
          float d=abs(across+.18*chop.x)-.78-.32*aft;
          float wavelet=sin(aft*5.-t*6.+chop.x*6.);
          float fan=bell((d+.085*wavelet)/(.16+.035*max(aft,0.)))+.31*bell((d+.41)/.45);
          float trail=uSpeed*fan*smoothstep(-1.7,.74,aft)*(1.-smoothstep(1.,11.,aft));
          float glints=pow(noise21(q*9.+vec2(t*.6,t)),3.);
          color+=vec3(.108,.53,.44)*(.14*pulse+trail)*(.19+glints*1.87);
        }
        float fog=1.-exp(-dist*dist*.000031);
        color=mix(color,vec3(.022,.060,.126),fog*.87);
        gl_FragColor=vec4(color,1.);
      }
    `,
  });
  const sea=new THREE.Mesh(grid,mat);
  sea.name='Continuous tidal sea · refracted sand, silver ripples and luminous wakes';
  group.add(sea);
  let last=0;
  return {
    group,
    update(t:number,boat?:THREE.Object3D,moving=0){
      time.value=t;
      if(boat)vessel.value.set(boat.position.x,boat.position.z,Math.sin(boat.rotation.y),Math.cos(boat.rotation.y));
      speed.value=THREE.MathUtils.damp(speed.value,moving,3.2,Math.min(.1,Math.max(0,t-last)));
      last=t;
    },
    dispose(){grid.dispose();mat.dispose();}
  };
}
