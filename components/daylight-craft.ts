import * as THREE from 'three';

// Map finishes in metres, including instanced paving strips and foliage. Keeping
// materials independent of UVs makes a curved footpath read as one stone plaza.
type Finish='limestone'|'lawn'|'leaves'|'road'|'sandstone';
export function finishSurface(material:THREE.MeshStandardMaterial,finish:Finish){
  material.customProgramCacheKey=()=> 'campus-surface-'+finish;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 sitePt=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        sitePt=instanceMatrix*sitePt;
      #endif
      vSite=(modelMatrix*sitePt).xyz;
      #include <project_vertex>`);
    const effect={
      limestone:`
        vec2 tile=vSite.xz*.67;
        float fade=1.-smoothstep(.055,.28,length(fwidth(tile)));
        diffuseColor.rgb*=.987+.026*siteRnd(floor(tile))*fade;
      `,
      lawn:`
        float patchLight=siteNoise(vSite.xz*.102+vec2(.5,0.));
        float wash=smoothstep(.38,.56,patchLight)*.54+smoothstep(.64,.71,patchLight)*.31;
        diffuseColor.rgb*=mix(vec3(.91,.94,1.01),vec3(1.08,1.04,.99),wash);
      `,
      leaves:`
        diffuseColor.rgb*=mix(vec3(.77,.87,.96),vec3(1.09,1.05,.94),smoothstep(.38,4.,vSite.y));
      `,
      road:`diffuseColor.rgb*=.98+.026*siteNoise(vSite.xz*.24);`,
      sandstone:`
        vec2 tile=vec2(vSite.x+vSite.z,vSite.y)*vec2(.65,1.25);
        vec2 aa=max(fwidth(tile),vec2(.0001));
        vec2 seams=1.-smoothstep(vec2(0.),aa+.003,min(fract(tile),1.-fract(tile)));
        diffuseColor.rgb*=.945+.055*siteRnd(floor(tile))+.062*grain-.12*max(seams.x,seams.y)*(1.-smoothstep(.04,.23,max(aa.x,aa.y)));
        diffuseColor.rgb*=.8+.2*smoothstep(.0,1.5,vSite.y);
      `
    }[finish];
    shader.fragmentShader=`
      varying vec3 vSite;
      float siteRnd(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
      float siteNoise(vec2 p){vec2 i=floor(p),d=fract(p);d=d*d*(3.-2.*d);return mix(mix(siteRnd(i),siteRnd(i+vec2(1,0)),d.x),mix(siteRnd(i+vec2(0,1)),siteRnd(i+1.),d.x),d.y);}
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 grainCoord=(vSite.xz+vSite.y*vec2(.43,.78))*68.;
      float grain=mix(siteRnd(floor(grainCoord)),.5,smoothstep(.4,3.,length(fwidth(grainCoord))));
      ${effect}`);
  };
  return material;
}

// A few planes of reflected sky, graded by the building's own height. The
// roof, entry and sun-facing corner remain readable at thumbnail scale.
export function officeGlass(kind:'bay'|'city'){
  const bay=kind==='bay';
  const mat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,toneMapped:false});
  mat.customProgramCacheKey=()=> 'porcelain-glass-'+kind;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vPane;varying vec3 vSite;varying float vSeed;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
        vPane=uv;
        vSite=(modelMatrix*vec4(transformed,1.)).xyz;
        vSeed=fract(dot(modelMatrix[3].xz,vec2(.147,.039)));
        #include <project_vertex>`);
    shader.fragmentShader='varying vec2 vPane;varying vec3 vSite;varying float vSeed;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 nw=inverseTransformDirection(normal,viewMatrix);
        vec3 ray=normalize(cameraPosition-vSite);
        float h=smoothstep(0.,${bay?'32.':'26.'},vSite.y);
        float direct=clamp(reflectedLight.directDiffuse.r*1.45,0.,1.);
        float sky=smoothstep(-.75,.77,dot(nw,normalize(vec3(${bay?'.23,.2,.92':'.70,.23,.78'}))));
        float rim=pow(1.-max(0.,dot(nw,ray)),2.);
        float cut=vSite.x*.029+vSite.z*.021+vSite.y*.055+vSeed*1.72;
        cut+=.18*dot(ray,vec3(.97,.2,.32));
        float plane=smoothstep(.59,.62,fract(cut))*(1.-smoothstep(.89,.92,fract(cut)));
        float gleam=smoothstep(.49,.51,fract(cut))*(1.-smoothstep(.535,.55,fract(cut)));
        // Three large tonal masses instead of repeated window-by-window lighting.
        vec3 base=mix(${bay?'vec3(.046,.119,.194),vec3(.165,.307,.396)':'vec3(.095,.155,.216),vec3(.316,.403,.458)'},h);
        vec3 sun=mix(${bay?'vec3(.123,.341,.426),vec3(.483,.771,.798)':'vec3(.269,.297,.354),vec3(.654,.568,.534)'},h);
        vec3 paint=mix(base,sun,sky*.84+direct*.16);
        paint*=.894+.125*vSeed;
        paint+=vec3(.50,.65,.73)*(.055*plane+.069*gleam+.068*rim);
        // Optically soft bands. Filter out secondary seams when they are subpixel.
        vec2 grid=vPane*vec2(${bay?'.25,.5':'.50,.5'});
        vec2 aa=clamp(fwidth(grid),.003,.46);
        vec2 fade=1.-smoothstep(.11,.43,aa);
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 stroke=(1.-smoothstep(vec2(.021)-aa*.52,vec2(.021)+aa*.52,edge))*fade;
        paint+=vec3(.056,.054,.048)*max(stroke.x,stroke.y);
        float sill=smoothstep(.65-aa.y,.65+aa.y,fract(grid.y));
        paint*=1.-.072*sill*fade.y;
        float glow=step(.85,fract(sin(dot(floor(grid),vec2(2.138,4.971))+vSeed)*114.23));
        glow*=smoothstep(.04,.13,edge.x)*smoothstep(.08,.17,edge.y)*(1.-sill);
        paint=mix(paint,vec3(1.,.828,.56),.50*glow*fade.x*fade.y);
        paint*=.67+.33*smoothstep(0.,4.9,vSite.y);
        outgoingLight=paint;
        #include <opaque_fragment>`);
  };
  return mat;
}

// Soft contact shadows complement the directional shadow map at the base of
// every tree. The discs share a single geometry, material and draw call.
export function treeShadows(group:THREE.Group,roots:number[][]){
  if(!roots.length)return;
  const shadow=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vCenter;void main(){vCenter=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vCenter;void main(){
      float fade=max(0.,1.-dot(vCenter,vCenter));
      gl_FragColor=vec4(.129,.155,.17,.245*fade*fade);
      #include <colorspace_fragment>
    }`
  });
  const planes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),shadow,roots.length);
  const d=new THREE.Object3D();d.rotation.x=-Math.PI/2;
  roots.forEach(([x,y,z,h],i)=>{d.position.set(x,y,z);d.scale.set(h*.94,h*.78,1);d.updateMatrix();planes.setMatrixAt(i,d.matrix);});
  planes.name='Soft occlusion beneath foliage';group.add(planes);
}

// Restrict light and shadow to a small family of tints per landscape. Keep
// photographs, lettering, enamel, the water and the glass on their own shaders.
export function paintDaylight(group:THREE.Group,world:'school'|'jd'|'tencent'){
  const handled=new Set<THREE.Material>();
  group.traverse(object=>{
    const surface=(object as THREE.Mesh).material;
    if(!surface)return;
    for(const mat of Array.isArray(surface)?surface:[surface]){
      if(!(mat instanceof THREE.MeshStandardMaterial)||handled.has(mat)||mat.map||!mat.toneMapped)continue;
      handled.add(mat);
      const compile=mat.onBeforeCompile;
      const key=mat.customProgramCacheKey();
      mat.toneMapped=false;
      mat.customProgramCacheKey=()=>key+'-paint-'+world;
      mat.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        const shadow=world==='tencent'?'.425,.603,.713':world==='school'?'.55,.675,.703':'.561,.529,.632';
        const light=world==='school'?'1.065,1.016,.885':world==='jd'?'1.04,.969,.862':'.987,1.009,1.016';
        const lift=world==='school'?'.030,.059,.056':world==='jd'?'.064,.042,.053':'.032,.061,.080';
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float illumination=clamp(dot(reflectedLight.directDiffuse,vec3(.32,.54,.14))/
            max(.008,dot(diffuseColor.rgb,vec3(.32,.54,.14))),0.,1.);
          float up=inverseTransformDirection(normal,viewMatrix).y*.5+.5;
          float level=clamp(.30*up+.62*smoothstep(.023,.61,illumination)+.12*illumination,0.,1.);
          vec3 tint=mix(vec3(${shadow}),vec3(${light}),level);
          outgoingLight=diffuseColor.rgb*tint+vec3(${lift})*(1.-level*.76)+totalEmissiveRadiance*.77;
          #include <opaque_fragment>`);
      };
    }
  });
}

// Faceted, tapered trees with forked branches and irregular little drifts of
// flowers. One shared atlas of instance colours per grove, including the bark.
export function grove(group:THREE.Group,roots:number[][],world:'jd'|'school'|'tencent'){
  if(!roots.length)return;
  const tencent=world==='tencent',school=world==='school';
  const palette=tencent?['#7cb9c6','#89c5cf','#6da4b7','#b2d7d4','#a4cecf']:
    school?['#7eab95','#98be9a','#80af95','#b6cf9e','#eed4b9']:
    ['#d99376','#f2bb8d','#e6aa87','#efd5ae','#adac96'];
  const seed=(n:number)=>Math.abs(Math.sin(n*54.031+1.41)*462.842)%1;
  const material=new THREE.MeshStandardMaterial({roughness:1});
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.64,1,1,6),material,roots.length*3);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),material,roots.length*4);
  const buds=new THREE.InstancedMesh(new THREE.OctahedronGeometry(),material,roots.length*17);
  const d=new THREE.Object3D(),color=new THREE.Color();
  let nt=0,nc=0,nb=0;
  const bark=new THREE.Color(school?'#b38f76':tencent?'#f7eee1':'#b78973');
  const blossom=new THREE.Color(tencent?'#ffcf85':school?'#ffe0a0':'#ffede1');
  roots.forEach(([x,y,z,height],i)=>{
    const h=height*(.9+seed(i)*.31),thin=seed(i+8.01)>.57;
    const tint=palette[Math.floor(seed(i*2+9)*palette.length)];
    const w=h*(thin?.192:.33),a=i*2.31;
    for(const sign of [0,-1,1]){
      d.position.set(x+sign*h*.079,y+h*(sign?.535:.31),z);
      d.scale.setScalar(sign?h*.025:h*.047); d.scale.y=h*(sign?.22:.65);
      d.rotation.set(0,0,sign*-.82);d.updateMatrix();trunks.setMatrixAt(nt,d.matrix);trunks.setColorAt(nt++,bark);
    }
    for(let j=0;j<(thin?1:3);j++){
      const theta=a+j*2.91,main=!j;
      const r=w*(main?1:.60);
      d.position.set(x+(main?0:Math.sin(theta)*w*.69),y+h*(main?.792:.62),z+(main?0:Math.cos(theta)*w*.69));
      d.rotation.set(thin?.02:.08,theta,.04+.06*j);
      d.scale.set(r,thin?h*.51:r*(main?1.17:1.06),r*.92);
      d.updateMatrix();crowns.setMatrixAt(nc,d.matrix);
      crowns.setColorAt(nc++,color.set(tint).multiplyScalar(main?1.03:.83+j*.032));
    }
    for(let j=0;j<12;j++){
      const theta=a+j*2.42,flower=j%4===0;
      const s=h*(flower?.041:.044+seed(i+j)*.049);
      const r=h*(.23+seed(i*3+j)*.15);
      d.position.set(x+Math.sin(theta)*r,y+(flower?h*.121:s*.72),z+Math.cos(theta)*r);
      d.rotation.set(.2,theta,.08); d.scale.set(s,s*(flower?1:1.36),s*.88);d.updateMatrix();buds.setMatrixAt(nb,d.matrix);
      buds.setColorAt(nb++,flower?blossom:color.set(palette[(i+j)%5]).multiplyScalar(.83));
    }
  });
  trunks.count=nt;crowns.count=nc;buds.count=nb;
  trunks.name='Forks of pale birch';crowns.name='Paper trees';buds.name='Wildflower drifts';
  for(const mesh of [trunks,crowns,buds]){mesh.castShadow=mesh!==buds;mesh.receiveShadow=true;group.add(mesh);}
}
