import crestURL from './cuc-crest.svg?url';
import * as THREE from 'three';
import { PORTALS } from '../lib/worlds';

/** Small, luminous thresholds at the edge of the existing night forest. */
export function createForestPortals(groundHeight: (x: number, z: number) => number) {
  const clock = { value: 0 };
  const particles: Array<{ geometry: THREE.BufferGeometry; phase: number; position: Float32Array }> = [];
  const stone = new THREE.MeshStandardMaterial({ color: '#495253', roughness: .84 });
  const dark = new THREE.MeshStandardMaterial({ color: '#233c40', roughness: .6, metalness: .25 });
  const entries = PORTALS.map((portal, index) => {
    const color = new THREE.Color(portal.color);
    const group = new THREE.Group();
    group.name = `${portal.title} · otherworld portal`;
    group.position.set(portal.x, groundHeight(portal.x, portal.z), portal.z);
    group.rotation.y = portal.x < 0 ? .35 : -.35;
    group.userData.buildingId = portal.id;
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); group.add(mesh); return mesh;
    };
    const pedestal = add(new THREE.CylinderGeometry(1.95, 2.1, .23, 12), stone, 0, .12, 0);
    pedestal.scale.z = .66;
    for (let step = 0; step < 3; step++) {
      const p = add(new THREE.BoxGeometry(1.5 - step * .13, .09, .57), stone, (step % 2) * .08, .05 - step * .015, .8 + step * .58);
      p.rotation.y = (step % 2 ? 1 : -1) * .045;
    }
    const rim = add(new THREE.TorusGeometry(1, .095, 10, 112), dark, 0, 2.15, 0);
    rim.scale.set(1.38, 1.91, 1);
    const outer = add(new THREE.TorusGeometry(1.11, .035, 6, 96), stone, 0, 2.15, -.025);
    outer.scale.set(1.38, 1.91, 1);
    const light = new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.65), transparent: true, opacity: .9 });
    const filament = add(new THREE.TorusGeometry(1, .019, 6, 112), light, 0, 2.15, .07);
    filament.scale.set(1.34, 1.86, 1);
    for (let i = 0; i < 18; i++) {
      const angle = i / 18 * Math.PI * 2;
      const tick = add(new THREE.BoxGeometry(.075, i % 3 === 0 ? .18 : .10, .05), i % 3 === 0 ? light : stone,
        Math.sin(angle) * 1.51, 2.15 + Math.cos(angle) * 2.08, .015);
      tick.rotation.z = -angle;
    }
    // Use the same seal on the small portal facade, with a smaller GPU texture.
    const seal = portal.worldId === 'school' ? new THREE.TextureLoader().load(crestURL, texture => {
      const thumbnail = document.createElement('canvas');
      thumbnail.width = thumbnail.height = 256;
      const ctx = thumbnail.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(texture.image, 0, 0, 256, 256);
      texture.image = thumbnail;
      texture.needsUpdate = true;
    }) : null;
    if (seal) seal.colorSpace = THREE.SRGBColorSpace;
    const fillMaterial = new THREE.ShaderMaterial({
      uniforms: { uSeal: { value: seal }, uTime: clock, uKind: { value: index }, uColor: { value: color } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        varying vec2 vUv;uniform float uTime;uniform float uKind;uniform vec3 uColor;uniform sampler2D uSeal;
        float block(vec2 p,vec2 c,vec2 halfSize){vec2 d=abs(p-c)-halfSize;return 1.-smoothstep(-.003,.003,max(d.x,d.y));}
        float ellipse(vec2 p,vec2 c,vec2 size){return 1.-smoothstep(.97,1.03,length((p-c)/size));}
        vec3 silverTower(vec3 background,vec2 uv,vec2 base,float width,float height){
          float roundness=.018;
          vec2 q=abs(uv-base-vec2(0.,height*.5))-vec2(width-roundness,height*.5-roundness);
          float distance=length(max(q,0.))+min(max(q.x,q.y),0.)-roundness;
          float mask=1.-smoothstep(-.002,.002,distance);
          float curve=sqrt(max(0.,1.-pow(clamp((uv.x-base.x)/width,-1.,1.),2.)));
          vec3 silver=mix(vec3(.36,.49,.55),vec3(.84,.87,.84),.15+curve*.8);
          silver-=vec3(.045)*step(.72,fract((uv.x-base.x)*390.));
          silver-=vec3(.045,.055,.06)*step(.78,fract(uv.y*86.));
          vec3 result=mix(background,silver,mask);
          float roof=ellipse(uv,base+vec2(0.,height-.009),vec2(width-.006,.012));
          return mix(result,vec3(.79,.84,.82),roof);
        }
        vec3 ringPavilion(vec3 background,vec2 uv,vec2 center,vec2 size){
          float drum=ellipse(uv,center-vec2(0.,.016),size*vec2(1.,1.13));
          vec3 result=mix(background,vec3(.42,.55,.56),drum);
          float roof=ellipse(uv,center,size);
          float radial=length((uv-center)/size);
          vec3 silver=mix(vec3(.76,.83,.81),vec3(.62,.72,.73),smoothstep(.7,1.,radial));
          silver=mix(silver,vec3(.32,.50,.52),1.-smoothstep(.31,.4,radial));
          return mix(result,silver,roof);
        }
        void main(){
          vec2 p=(vUv-.5)*2.;float radius=length(p);float angle=atan(p.y,p.x);
          vec2 uv=vUv+vec2(sin(vUv.y*13.+uTime*.45),cos(vUv.x*11.-uTime*.32))*.006;
          vec3 color;
          if(uKind<.5){
            color=mix(vec3(.99,.49,.22),vec3(.20,.16,.37),smoothstep(.4,1.,uv.y));
            color+=vec3(1.,.78,.27)*ellipse(uv,vec2(.72,.67),vec2(.063,.047));
            color=mix(color,vec3(.145,.265,.18),1.-smoothstep(.16,.36,uv.y));
            float wall=block(uv,vec2(.5,.4),vec2(.39,.139));
            color=mix(color,vec3(.39,.098,.063),wall);
            float wings=max(block(uv,vec2(.19,.42),vec2(.094,.158)),block(uv,vec2(.81,.42),vec2(.094,.158)));
            color=mix(color,vec3(.79,.49,.28),wings);
            color=mix(color,vec3(.93,.64,.34),block(uv,vec2(.5,.454),vec2(.124,.195)));
            vec2 sealUV=(uv-vec2(.5,.484))/vec2(.210,.1525)+.5;
            float edgeDist=length(sealUV-.5);
            vec3 ink=texture2D(uSeal,clamp(sealUV,0.,1.)).rgb;
            color=mix(color,vec3(.40,.185,.048),1.-smoothstep(.50,.54,edgeDist));
            color=mix(color,ink*vec3(1.,.95,.88),1.-smoothstep(.47,.5,edgeDist));
            color=mix(color,vec3(.84,.61,.38),ellipse(uv,vec2(.5,.212),vec2(.26,.034)));
          }else if(uKind<1.5){
            color=mix(vec3(.72,.78,.74),vec3(.30,.58,.77),smoothstep(.27,.9,uv.y));
            float cloud=exp(-pow((uv.y-.87-sin(uv.x*9.+uTime*.06)*.025)*25.,2.));
            color+=vec3(.22,.21,.18)*cloud;
            color=mix(color,vec3(.44,.58,.42),1.-smoothstep(.41,.66,uv.y));
            float streets=max(block(uv,vec2(.5,.48),vec2(.48,.012)),max(block(uv,vec2(.5,.735),vec2(.48,.011)),block(uv,vec2(.65,.70),vec2(.012,.23))));
            color=mix(color,vec3(.48,.56,.56),streets);
            vec3 blueGlass=mix(vec3(.40,.58,.68),vec3(.74,.83,.86),smoothstep(.18,.83,uv.y));
            blueGlass=mix(blueGlass,vec3(.89,.92,.89),step(.81,fract(uv.y*77.))*.8);
            blueGlass-=vec3(.04)*step(.79,fract(uv.x*82.));
            // Campus 2: front pair joined at the top, rear pair at the base.
            float pairTop=max(block(uv,vec2(.312,.56),vec2(.10,.070)),block(uv,vec2(.688,.56),vec2(.10,.070)));
            pairTop=max(pairTop,block(uv,vec2(.5,.61),vec2(.094,.020)));
            float pairBase=max(block(uv,vec2(.312,.65),vec2(.10,.055)),block(uv,vec2(.688,.65),vec2(.10,.055)));
            pairBase=max(pairBase,block(uv,vec2(.5,.61),vec2(.094,.015)));
            float wideLinks2=max(block(uv,vec2(.312,.61),vec2(.10,.034)),block(uv,vec2(.688,.61),vec2(.10,.034)));
            pairTop=max(pairTop,wideLinks2);
            // Campus 1: three solid square piers with a continuous upper bar.
            float rowRear=max(block(uv,vec2(.28,.36),vec2(.068,.104)),max(block(uv,vec2(.50,.36),vec2(.068,.104)),block(uv,vec2(.72,.36),vec2(.068,.104))));
            rowRear=max(rowRear,block(uv,vec2(.50,.44),vec2(.29,.023)));
            // Its other row consists of three separate cuboids with slim links.
            float rowFront=max(block(uv,vec2(.28,.225),vec2(.068,.085)),max(block(uv,vec2(.50,.225),vec2(.068,.085)),block(uv,vec2(.72,.225),vec2(.068,.085))));
            rowFront=max(rowFront,block(uv,vec2(.50,.215),vec2(.27,.012)));
            float wideLinks1=max(block(uv,vec2(.28,.317),vec2(.068,.029)),block(uv,vec2(.72,.317),vec2(.068,.029)));
            rowFront=max(rowFront,wideLinks1);
            // Campus 4 stands across the next intersection on a distinct corner.
            float detached=block(uv,vec2(.76,.795),vec2(.050,.033));
            color=mix(color,blueGlass,max(detached,max(pairTop,max(pairBase,max(rowRear,rowFront)))));
            float roofs=0.;
            for(int i=0;i<3;i++){
              float x=.28+float(i)*.22;
              roofs=max(roofs,block(uv,vec2(x,.309),vec2(.068,.009)));
              roofs=max(roofs,block(uv,vec2(x,.463),vec2(.068,.009)));
            }
            roofs=max(roofs,block(uv,vec2(.5,.63),vec2(.288,.008)));
            roofs=max(roofs,block(uv,vec2(.76,.828),vec2(.050,.007)));
            color=mix(color,vec3(.89,.91,.87),roofs);
            color=mix(color,vec3(.85,.09,.06),block(uv,vec2(.29,.295),vec2(.015,.006)));
          }else{
            // A small daylight glimpse of the seven-tower horseshoe, with
            // three low circular pavilions held inside its open courtyard.
            color=mix(vec3(.53,.73,.80),vec3(.29,.59,.78),smoothstep(.30,.96,uv.y));
            float water=1.-smoothstep(.20,.31,uv.y);
            color=mix(color,vec3(.07,.33,.41),water);
            float ripples=pow(.5+.5*sin(uv.y*143.+sin(uv.x*16.+uTime*.32)*1.7+uTime*.65),10.);
            color+=vec3(.10,.24,.24)*ripples*water;
            float site=ellipse(uv,vec2(.5,.37),vec2(.40,.19));
            color=mix(color,vec3(.47,.61,.52),site);
            float court=ellipse(uv,vec2(.5,.39),vec2(.235,.14));
            color=mix(color,vec3(.69,.73,.65),court);
            color=silverTower(color,uv,vec2(.50,.49),.054,.31);
            color=silverTower(color,uv,vec2(.39,.47),.056,.28);
            color=silverTower(color,uv,vec2(.61,.47),.056,.32);
            color=silverTower(color,uv,vec2(.29,.39),.060,.31);
            color=silverTower(color,uv,vec2(.71,.39),.060,.29);
            color=silverTower(color,uv,vec2(.20,.29),.064,.28);
            color=silverTower(color,uv,vec2(.80,.29),.064,.26);
            color=ringPavilion(color,uv,vec2(.39,.365),vec2(.090,.039));
            color=ringPavilion(color,uv,vec2(.61,.365),vec2(.090,.039));
            color=ringPavilion(color,uv,vec2(.50,.275),vec2(.102,.045));
          }
          float veil=.5+.5*sin(angle*3.-uTime*.50+radius*13.);
          float edge=pow(smoothstep(.65,1.,radius),2.);
          color*=.65; color=mix(color,uColor*.18,edge*.4);
          color+=uColor*edge*(.35+veil*.5);
          float motes=pow(.5+.5*sin(angle*21.+radius*27.-uTime*.7),26.)*edge;
          color+=uColor*motes*.6;
          gl_FragColor=vec4(color,.87+edge*.09);
        }`,
    });
    if (seal) fillMaterial.addEventListener('dispose', () => seal.dispose());
    const fill = add(new THREE.CircleGeometry(1, 96), fillMaterial, 0, 2.15, .025);
    fill.scale.set(1.30, 1.79, 1);
    const pool = add(new THREE.PlaneGeometry(6.2, 6.2), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;uniform vec3 uColor;void main(){float a=exp(-dot(vUv-.5,vUv-.5)*17.)*.22;gl_FragColor=vec4(uColor,a);}`,
    }), 0, .025, .35);
    pool.rotation.x = -Math.PI / 2;
    const lamp = new THREE.PointLight(color, 6.5, 5.5, 2); lamp.position.set(0, 1.65, .6); group.add(lamp);
    const positions = new Float32Array(28 * 3);
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dotColors=new Float32Array(28*3);for(let i=0;i<28;i++){const c=new THREE.Color(portal.worldId==='school'?['#ff666a','#73e89a','#72baff'][i%3]:portal.worldId==='jd'?'#ff535e':'#67b6ff');dotColors.set([c.r,c.g,c.b],i*3);}geometry.setAttribute('aLampColor',new THREE.BufferAttribute(dotColors,3));
    const sparkleMaterial = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aLampColor;varying vec3 vLampColor;void main(){vLampColor=aLampColor;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(140./-p.z,2.,8.);}`,
      fragmentShader: `varying vec3 vLampColor;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*6.);gl_FragColor=vec4(vLampColor*1.8,a);}`,
    });
    group.add(new THREE.Points(geometry, sparkleMaterial));
    particles.push({ geometry, phase: index * 1.73, position: positions });
    const door = new THREE.Vector3(0, 0, 1.95).applyAxisAngle(new THREE.Vector3(0, 1, 0), group.rotation.y);
    door.x += portal.x; door.z += portal.z;
    return { id: portal.id, group, door };
  });
  return {
    entries,
    update(time: number) {
      clock.value = time;
      particles.forEach(({ geometry, phase, position }) => {
        for (let i = 0; i < 28; i++) {
          const a = i / 28 * Math.PI * 2 + phase + time * .10;
          const r = 1.55 + Math.sin(i * 8.7 + time * .4) * .16;
          position[i * 3] = Math.sin(a) * r;
          position[i * 3 + 1] = 2.15 + Math.cos(a) * 2.1 + Math.sin(time * .5 + i) * .15;
          position[i * 3 + 2] = Math.sin(i * 2.4 + time * .25) * .4 + .25;
        }
        geometry.attributes.position.needsUpdate = true;
      });
    },
  };
}
