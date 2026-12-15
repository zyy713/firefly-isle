import * as THREE from 'three';

// World-space waves and analytic normals stay continuous as the view changes.
// The real campus outline determines depth, refraction and the quiet wash of foam.
export function createDaylightWater(coast: Array<[number, number]>) {
  const group = new THREE.Group();
  group.name = 'Clear daylight sea around Penguin Island';
  const time = { value: 0 };
  const shore = coast.map(([x, z]) => new THREE.Vector2(x, z));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uCoast: { value: shore } },
    fog: false,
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
      vec3 wave(vec2 p,vec2 d,float f,float a,float speed){float q=dot(p,d)*f+uTime*speed;return vec3(sin(q)*a,d*cos(q)*f*a);}
      vec3 waves(vec2 p){return wave(p,vec2(.94,.342),.31,.085,-.48)+wave(p,vec2(-.45,.893),.57,.046,-.71)+wave(p,vec2(.20,.98),1.12,.022,-1.06);}
      float caustic(vec2 p){p*=.77;p+=vec2(sin(p.y*.6+uTime*.19),cos(p.x*.75-uTime*.14))*.19;
        vec2 cell=floor(p),f=fract(p);float first=8.,second=8.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),id=cell+g;
          vec2 seed=vec2(hash(id),hash(id+27.3));vec2 q=.5+.34*sin(uTime*.18+6.28318*seed);
          float d=length(g+q-f);if(d<first){second=first;first=d;}else second=min(second,d);}
        return pow(1.-smoothstep(.016,.10,second-first),2.);}
      void main(){
        vec2 p=vWorld.xz;float d=shoreDistance(p),eye=length(cameraPosition-vWorld);
        float fine=1.-smoothstep(60.,240.,eye);vec3 w=waves(p);
        w+=wave(p,vec2(.857,-.514),3.4,.009*fine,1.43)+wave(p,vec2(.6,.8),7.1,.003*fine,-2.03);
        vec3 N=normalize(vec3(-w.y,1.,-w.z)),V=normalize(cameraPosition-vWorld);
        float fresnel=.022+.978*pow(1.-max(dot(N,V),0.),5.);
        vec3 R=reflect(-V,N);float h=clamp(R.y,0.,1.);
        vec3 reflected=mix(vec3(.48,.67,.75),vec3(.20,.42,.62),pow(h,.65));
        reflected+=vec3(.09,.095,.085)*smoothstep(.64,.88,noise(R.xz/max(.24,R.y+.35)*4.+uTime*.001));
        float depth=.72+d*.22;vec3 deep=vec3(.012,.115,.185),water=deep;
        if(d<42.){
          vec3 ray=refract(-V,N,.7502);vec2 bottom=p+ray.xz*depth/max(.27,-ray.y);
          float sandRidges=sin(bottom.y*8.+sin(bottom.x*.57)*2.1);
          vec3 bed=mix(vec3(.32,.36,.27),vec3(.49,.49,.34),noise(bottom*.38));
          bed*=.9+.045*sandRidges+.04*noise(bottom*19.);
          bed+=vec3(.24,.29,.16)*caustic(bottom)*exp(-depth*.08);
          vec3 transmission=exp(-vec3(.40,.12,.075)*depth);
          water=mix(bed*transmission+deep*(1.-transmission),deep,smoothstep(15.,42.,d));
          water*=mix(vec3(.54,1.03,1.15),vec3(1.),smoothstep(0.,26.,d));
        }
        vec3 color=mix(water,reflected,min(.92,fresnel+.07));
        vec3 L=normalize(vec3(-67.,87.,40.)),H=normalize(L+V);
        float sparkle=pow(max(dot(N,H),0.),400.)*1.8+pow(max(dot(N,H),0.),85.)*.075;
        float ripple=noise(p*vec2(1.7,4.3)+uTime*.37);
        color+=vec3(.064,.114,.133)*(ripple-.38)*fine;
        color+=vec3(.12,.21,.24)*pow(max(.0,w.z*9.),2.)*fine;
        color+=vec3(1.,.93,.75)*(sparkle+.39*smoothstep(.84,.99,ripple)*fine);
        color*=.78+.22*smoothstep(.0,3.,d);
        float drift=sin(p.x*.34+uTime*.23)*.32+noise(p*.22-uTime*.025)*.7;
        float wash=1.-smoothstep(.03,.25,abs(d-(.37+drift)));
        float foam=wash*(.21+.48*noise(p*4.+uTime*.13))*exp(-d*.62);
        color=mix(color,vec3(.75,.83,.75),foam);
        color=mix(color,vec3(.30,.47,.56),smoothstep(120.,630.,eye)*.87);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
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
  surface.name = 'Refracting sea with shore caustics and sun glints';
  surface.frustumCulled = false;
  group.add(surface);
  return { group, update(t: number) { time.value = t; } };
}
