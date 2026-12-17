import * as THREE from 'three';

// World-space swells and glints stay anchored as the view changes.
// The real campus outline determines depth, shallows and the quiet wash of foam.
export function createDaylightWater(coast: Array<[number, number]>) {
  const group = new THREE.Group();
  group.name = 'Clear daylight sea around Penguin Island';
  const time = { value: 0 };
  const shore = coast.map(([x, z]) => new THREE.Vector2(x, z));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uCoast: { value: shore } },
    fog: false,
    toneMapped: false,
    vertexShader: `
      uniform float uTime; varying vec3 vWorld;
      vec3 wave(vec2 p,vec2 d,float f,float a,float speed){
        float q=dot(p,d)*f+uTime*speed;
        return vec3(sin(q)*a,d*cos(q)*f*a);
      }
      vec3 waves(vec2 p){
        return wave(p,vec2(.94,.342),.31,.085,-.48)
             + wave(p,vec2(-.45,.893),.57,.046,-.71)
             + wave(p,vec2(.20,.98),1.12,.022,-1.06);
      }
      void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=waves(w.xz).x;vWorld=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;}
    `,
    fragmentShader: `
      uniform float uTime; uniform vec2 uCoast[${coast.length}]; varying vec3 vWorld;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      float shoreDistance(vec2 p){float d=10000.;
        for(int i=0;i<${coast.length};i++){vec2 a=uCoast[i],b=uCoast[(i+1)%${coast.length}];
          vec2 e=b-a;float t=clamp(dot(p-a,e)/dot(e,e),0.,1.);d=min(d,length(p-a-t*e));}
        return d;}
      float stroke(float offset,float width,float aa){
        return 1.-smoothstep(width*.4,width+aa,abs(offset));
      }
      // A jittered brush mark lives on each patch of water. Only some catch the sun.
      float glints(vec2 p,float t,float aa){
        vec2 cell=vec2(6.6,4.8);
        vec2 id=floor(p/cell);
        float seed=hash(id+15.3);
        vec2 q=(fract(p/cell)-.5)*cell;
        q-=vec2(hash(id),hash(id+12.)) * vec2(3.,2.8)-vec2(1.5,1.4);
        q.x+=.33*sin(t*.58+seed*55.);
        q.y+=.18*cos(t*.61+seed*32.);
        float pulse=.5+.5*sin(seed*65.+t*(.85+seed*.5));
        float size=.33+.55*pulse;
        float fleck=stroke(q.y,.1,aa)*stroke(q.x,size,aa);
        float star=stroke(abs(q.x*q.y)+.024*length(q),.027,aa*.11)
                  *stroke(length(q),size,aa);
        return mix(fleck,star,step(.81,seed))*smoothstep(.32,.94,pulse)
              *smoothstep(.34,.67,seed);
      }
      void main(){
        vec2 p=vWorld.xz;
        float t=uTime, d=shoreDistance(p), aa=max(.02,length(fwidth(p))*.46);
        float fine=1.-smoothstep(.16,.65,aa);
        float rolling=noise(p*.068+vec2(.027*t,0.));
        float shoal=noise(p*.14-vec2(.018,.033)*t);
        float tide=sin(.52*t+p.x*.29+2.1*shoal);
        float curve=d+smoothstep(.0,16.,d)*(10.*(rolling-.5)+3.8*(shoal-.5)+tide);
        // Paint the lagoon as overlapping washes with a few harder pigment edges.
        vec3 water=mix(vec3(.786,.909,.894),vec3(.45,.732,.80),
          .67*smoothstep(1.,19.,curve)+.14*smoothstep(5.,5.7,curve)+.19*smoothstep(10.,11.,curve));
        water=mix(water,vec3(.323,.538,.645),
          .71*smoothstep(12.,55.,curve)+.16*smoothstep(18.,19.3,curve)+.13*smoothstep(28.,30.,curve));
        float wash=noise(p*vec2(.036,.092)+.32*shoal+vec2(.032*t,0.));
        water+=vec3(.095,.048,.025)*(wash-.44+.4*smoothstep(.66,.72,wash));
        vec3 cream=vec3(1.,1.,.945);
        if(d<22.){
          // A clear shallows layer under the waves, offset by the viewing angle.
          vec3 viewDir=normalize(cameraPosition-vWorld);
          vec2 bed=p-.68*viewDir.xz+vec2(.2*tide,vWorld.y);
          float sand=noise(bed*.6+shoal*.57);
          water=mix(water,cream,.18*smoothstep(.30,.68,sand)*(1.-smoothstep(2.,10.,d)));
          water=mix(water,vec3(.36,.632,.781),.68*(1.-smoothstep(.5,3.+rolling,d)));
          float edge=.74*tide+.9*(shoal-.5)+.24*sin(p.y*1.3+t*.6);
          float crest=d-2.5-edge;
          float breaker=stroke(crest,.26,aa)*smoothstep(.14,.42,rolling);
          breaker+=stroke(crest-.56,.078,aa)*smoothstep(.48,.67,shoal);
          breaker+=stroke(curve-6.7-.46*tide,.17,aa)*smoothstep(.42,.58,shoal);
          water=mix(water,cream,.74*min(1.,breaker));
        }
        // Broad interrupted horizontal flares, occasional four-point glints.
        float skim=noise(p*vec2(.28,1.21)+vec2(-.115*t,.22*tide));
        float strokes=.35*smoothstep(.845,.98,skim);
        float spark=glints(p+vec2(11.7,7.1),t,aa);
        water=mix(water,cream,fine*max(strokes,spark));
        water=mix(water,vec3(.842,.914,.93),smoothstep(36.,205.,d));
        gl_FragColor=vec4(pow(water,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const geometry = new THREE.PlaneGeometry(4000, 4000, 192, 192);
  geometry.rotateX(-Math.PI / 2);
  const positions=geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++)for(const axis of ['x','z'] as const){
    const v=axis==='x'?positions.getX(i):positions.getZ(i),mapped=Math.sign(v)*Math.pow(Math.abs(v)/2000,3)*2000;
    if(axis==='x')positions.setX(i,mapped);else positions.setZ(i,mapped);
  }
  geometry.computeBoundingSphere();
  const surface = new THREE.Mesh(geometry, material);
  surface.position.y = -.38;
  surface.name = 'Painted sea with tidal washes and sun glints';
  surface.frustumCulled = false;
  group.add(surface);
  return { group, update(t: number) { time.value = t; } };
}
