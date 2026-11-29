import * as THREE from 'three';
import { NIGHT_WORLD } from '../lib/night-world';
import {CANCER_STARS,CANCER_CONNECTIONS,cancerStarDirection} from '../lib/stargazing';

export function createNightSky() {
  const group=new THREE.Group();group.name='Infinite night sky, clouds and luminous moon';
  const time={value:0};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1450,40,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uTime:time},
    vertexShader:'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vDirection;uniform float uTime;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=noise(p)*a;p=mat2(.8,-.6,.6,.8)*p*2.03+13.7;a*=.5;}return v;}
      void main(){vec3 d=normalize(vDirection);float h=max(d.y,0.);
        vec3 color=mix(vec3(.020,.050,.128),vec3(.004,.012,.061),smoothstep(-.03,.8,d.y));
        vec2 p=d.xz/max(.16,d.y+.32)*1.3;
        float cloud=fbm(p*2.1+vec2(uTime*.0025,0.));
        float wisps=fbm(p*5.4+vec2(0.,-uTime*.0018));
        float veil=smoothstep(.46,.76,cloud*.8+wisps*.2)*smoothstep(-.06,.14,d.y);
        color=mix(color,vec3(.045,.077,.151),veil*.44);
        float band=exp(-pow((dot(d,normalize(vec3(.5,.8,.35)))-.28)*7.,2.));
        color+=vec3(.014,.024,.055)*band*fbm(d.xz*13.+6.);
        color+=vec3(.009,.019,.040)*exp(-h*12.);
        color=mix(vec3(.006,.019,.068),color,smoothstep(-.06,.025,d.y));
        gl_FragColor=vec4(color,1.);
      }`,
  }));sky.renderOrder=-10;group.add(sky);
  let seed=71813;const rnd=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const positions:number[]=[],phases:number[]=[],sizes:number[]=[];
  const moonDirection=new THREE.Vector3(NIGHT_WORLD.moon.x,NIGHT_WORLD.moon.y,NIGHT_WORLD.moon.z).normalize();
  for(let i=0;i<1600;i++){const az=rnd()*Math.PI*2,y=.025+Math.pow(rnd(),1.3)*.96,r=Math.sqrt(1-y*y),d=new THREE.Vector3(Math.cos(az)*r,y,Math.sin(az)*r);if(d.dot(moonDirection)>.9993)continue;positions.push(d.x*1300,d.y*1300,d.z*1300);phases.push(rnd()*6.28);sizes.push(.55+rnd()*1.4);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('aPhase',new THREE.Float32BufferAttribute(phases,1));geo.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));
  const stars=new THREE.Points(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{uTime:time},
    vertexShader:'attribute float aPhase;attribute float aSize;uniform float uTime;varying float vLight;void main(){vLight=.32+.25*sin(uTime*.25+aPhase);gl_PointSize=aSize;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float vLight;void main(){float a=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(.7,.83,1.)*vLight,a);}'
  }));stars.renderOrder=-8;group.add(stars);
  const cancer=new THREE.Group();cancer.name='Cancer constellation · 巨蟹座';
  const cancerDirections=CANCER_STARS.map(star=>cancerStarDirection(star));
  const cancerGeo=new THREE.BufferGeometry();cancerGeo.setAttribute('position',new THREE.Float32BufferAttribute(cancerDirections.flatMap(d=>[d.x*1240,d.y*1240,d.z*1240]),3));
  const cancerStars=new THREE.Points(cancerGeo,new THREE.PointsMaterial({color:'#d8e9ff',size:3.3,sizeAttenuation:false,transparent:true,opacity:.88,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));cancerStars.name='Five main stars of Cancer';cancerStars.renderOrder=-7;cancer.add(cancerStars);
  const cancerLines=new THREE.BufferGeometry();cancerLines.setAttribute('position',new THREE.Float32BufferAttribute(CANCER_CONNECTIONS.flatMap(([a,b])=>[cancerDirections[a],cancerDirections[b]].flatMap(d=>[d.x*1240,d.y*1240,d.z*1240])),3));
  const figure=new THREE.LineSegments(cancerLines,new THREE.LineBasicMaterial({color:'#9bb7d9',transparent:true,opacity:.22,depthWrite:false,fog:false}));figure.renderOrder=-7;cancer.add(figure);group.add(cancer);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(12,48,32),new THREE.ShaderMaterial({fog:false,uniforms:{},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;float n(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5453);}void main(){float maria=sin(vUv.x*25.+sin(vUv.y*19.))*sin(vUv.y*21.)*.07;float grain=n(floor(vUv*400.))*.025;gl_FragColor=vec4(vec3(2.8,2.92,2.68)*(.88+maria+grain),1.);}`
  }));moon.position.copy(moonDirection).multiplyScalar(1000);moon.name='Bright moon in the sky';moon.renderOrder=-6;group.add(moon);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!;const gradient=ctx.createRadialGradient(128,128,0,128,128,128);gradient.addColorStop(0,'rgba(200,226,242,.55)');gradient.addColorStop(.23,'rgba(176,211,235,.18)');gradient.addColorStop(1,'rgba(160,200,230,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  const haloMap=new THREE.CanvasTexture(canvas);const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,opacity:.55}));halo.scale.set(95,95,1);halo.position.copy(moon.position);halo.renderOrder=-5;group.add(halo);
  return {group,update(t:number,eye:THREE.Vector3){time.value=t;group.position.copy(eye);},dispose(){const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();group.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)geometries.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>materials.add(x));});geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());haloMap.dispose();}};
}
