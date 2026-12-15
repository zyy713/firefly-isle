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
        vec2 tile=vSite.xz*vec2(.79,1.54);
        tile.x+=mod(floor(tile.y),2.)*.5;
        vec2 edge=abs(fract(tile)-.5);
        vec2 aa=max(fwidth(tile),vec2(.0005));
        float line=max(smoothstep(.487-aa.x*.5,.50+aa.x*.5,edge.x),smoothstep(.483-aa.y*.5,.50+aa.y*.5,edge.y));
        float nearFade=1.-smoothstep(.12,.65,max(aa.x,aa.y));
        diffuseColor.rgb*=.92+.10*siteRnd(floor(tile))-.16*line*nearFade+.047*grain;
      `,
      lawn:`
        float grass=siteNoise(vSite.xz*.32)+.45*siteNoise(vSite.xz*1.67);
        diffuseColor.rgb*=mix(vec3(.52,.64,.7),vec3(1.23,1.12,.96),grass*.75);
        diffuseColor.rgb*=.91+.17*grain+.035*sin(vSite.z*.85+vSite.x*.4);
      `,
      leaves:`
        float tuft=siteNoise(vSite.xz*2.8+vSite.y*.9);
        float sunlight=smoothstep(1.3,3.8,vSite.y);
        vec3 shade=mix(vec3(.36,.52,.55),vec3(1.32,1.20,.83),tuft*.56+.46*sunlight);
        diffuseColor.rgb*=shade*(.86+.26*grain);
      `,
      road:`diffuseColor.rgb*=.84+.19*grain+.11*siteNoise(vSite.xz*.4);`,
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

// A second optical layer behind the mullions. Adjacent offices have different
// blind heights and sunlit ceilings. Subpixel details fade at overview scale.
export function officeGlass(mat:THREE.MeshStandardMaterial,curved:boolean){
  mat.customProgramCacheKey=()=>curved?'bay-office-v2':'city-office-v2';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vBay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vBay=uv*${curved?'vec2(44.,1.)':'vec2(4.,4.)'};`);
    shader.fragmentShader='varying vec2 vBay;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 cell=floor(vBay),f=fract(vBay);
      vec3 v=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
      v+=dot(v,v.yzx+19.19);
      float rnd=fract((v.x+v.y)*v.z);
      float closeUp=1.-smoothstep(.18,.87,max(fwidth(vBay.x),fwidth(vBay.y)));
      float roof=step(.74+.15*rnd,f.y);
      float slats=(.5+.5*cos(f.y*113.))*step(.41,rnd)*step(1.-rnd*.51,f.y);
      float strip=step(.15,f.x)*step(f.x,.84)*step(.80,f.y)*step(f.y,.86);
      diffuseColor.rgb*=.61+.36*rnd+.14*closeUp*slats;
      diffuseColor.rgb+=vec3(.077,.084,.089)*roof*closeUp;
      diffuseColor.rgb+=vec3(.7,.48,.19)*strip*step(.67,rnd)*closeUp;
      `).replace('#include <opaque_fragment>',`
        vec3 eyeRay=normalize(vViewPosition);
        vec3 reflectedRay=inverseTransformDirection(reflect(-eyeRay,normal),viewMatrix);
        float skyline=reflectedRay.y+.017*(rnd-.5);
        float skyBlend=smoothstep(-.14,.24,skyline);
        vec3 glassTint=mix(vec3(.025,.075,.109),vec3(.28,.49,.65),skyBlend);
        float cloudBand=sin(reflectedRay.x*17.+reflectedRay.z*13.+skyline*24.)*.033;
        float streak=exp(-abs(skyline-.18+cloudBand)*16.);
        float fres=pow(1.-clamp(dot(eyeRay,normal),0.,1.),3.);
        outgoingLight=outgoingLight*${curved?'.76':'.94'}+(glassTint+vec3(.23,.23,.20)*streak)*(.34+fres*.53);
        outgoingLight+=vec3(.22,.13,.041)*step(.939,rnd)*(.4+roof*.6)*closeUp;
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
      gl_FragColor=vec4(.065,.084,.038,.31*fade*fade);
      #include <colorspace_fragment>
    }`
  });
  const planes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),shadow,roots.length);
  const d=new THREE.Object3D();d.rotation.x=-Math.PI/2;
  roots.forEach(([x,y,z,h],i)=>{d.position.set(x,y,z);d.scale.set(h*.94,h*.78,1);d.updateMatrix();planes.setMatrixAt(i,d.matrix);});
  planes.name='Soft occlusion beneath foliage';group.add(planes);
}

// Instanced sprays of leaves break up the silhouette of the larger tree crowns.
export function leafSprays(group:THREE.Group,roots:number[][],golden=false){
  let seed=47823;const random=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
  const clusters=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({roughness:1,flatShading:false}),roots.length*20);
  const d=new THREE.Object3D(),tint=new THREE.Color();let k=0;
  roots.forEach(([x,,z,h])=>{
    const hue=(golden?.209:.235)+random()*.069;
    for(let i=0;i<20;i++){
      const a=i*2.4,level=random(),r=h*(.36-.22*level*level),size=h*(.08+.101*random());
      d.position.set(x+Math.sin(a)*r,h*(.57+level*.43),z+Math.cos(a)*r);
      d.rotation.set(a*.7,a,level);d.scale.set(size,size*.76,size*1.23);
      d.updateMatrix();clusters.setMatrixAt(k,d.matrix);
      tint.setHSL(hue-.03*level,.38+random()*.16,.073+level*.067+random()*.055);
      clusters.setColorAt(k++,tint);
    }
  });
  clusters.name='Sunlit leaf sprays';clusters.receiveShadow=true;group.add(clusters);
}
