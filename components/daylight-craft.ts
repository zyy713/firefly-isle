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

// Curtain walls in two finishes. UVs count individual panes and storeys.
// The painted reflection is continuous across bays and follows the view, while
// the light inside the offices stays attached to each floor.
export function officeGlass(kind:'bay'|'city'){
  const bay=kind==='bay';
  const mat=new THREE.MeshStandardMaterial({
    color:bay?'#739fc0':'#a2c4d7',roughness:bay?.35:.42,metalness:bay?.32:.24,envMapIntensity:.4
  });
  mat.name=bay?'Pearl fins · blue bay glass':'Silver bands · sky glass';
  mat.customProgramCacheKey=()=>kind+'-curtain-wall-v3';
  mat.onBeforeCompile=shader=>{
    const coords='varying vec2 vPane; varying vec3 vFacade; varying float vBuilding;\n';
    shader.vertexShader=coords+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vPane=uv;
      vFacade=(modelMatrix*vec4(position,1.)).xyz;
      vBuilding=dot(modelMatrix[3].xz,vec2(.1371,.3197));`);
    shader.fragmentShader=coords+`
      float officeRand(vec2 p){
        vec3 o=fract(p.xyx*vec3(.1031,.11369,.13787));
        o+=dot(o,o.yzx+19.19);
        return fract((o.x+o.y)*o.z);
      }
      // A line fades into its average coverage at sub-pixel sizes.
      float reveal(float d,float w,float aa){
        float b=max(.001,aa*.52);
        float line=1.-smoothstep(max(0.,w-b),w+b,d);
        return line*min(1.,w/b);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 worldN=inverseTransformDirection(normal,viewMatrix);
      vec2 aa=max(fwidth(vPane),vec2(.0003)),cell=floor(vPane),pane=fract(vPane);
      vec2 fine=1.-smoothstep(vec2(.15),vec2(.9),aa);
      float detail=fine.x*fine.y;
      float room=officeRand(cell+vBuilding);
      float row=officeRand(vec2(cell.y,vBuilding));
      float strip=officeRand(vec2(floor(cell.x/3.),vBuilding+cell.y));
      float floorY=vFacade.y;
      float height=smoothstep(.0,34.,floorY);
      float edge=pow(1.-clamp(dot(eye,normal),0.,1.),2.);
      float lightSide=smoothstep(-.8,.95,dot(worldN,vec3(-.76,.0,.56)));
      float elevation=ray.y+floorY*.014;
      float bearing=dot(ray.xz,vec2(.71,.64));
      float shine=smoothstep(-.14,.38,elevation+.055*sin(bearing*6.+1.));
      float haze=exp(-abs(elevation+.18+sin(bearing*7.+.1)*.058)*6.);
      float gleam=pow(max(0.,dot(ray.xz,vec2(-.81,.58))),5.);
      // Soft clouds and a low violet reflection of distant rooflines.
      float wave=sin(12.*bearing+elevation*8.+vBuilding*.21);
      float cloud=smoothstep(.60,1.3,wave*.47+sin(elevation*14.+bearing*3.8)*.65+.33);
      float skyline=smoothstep(-.43,-.16,elevation+sin(bearing*16.)*.07+wave*.05);
      float paneSeam=reveal(min(pane.x,1.-pane.x),.017,aa.x);
      float rail=reveal(min(pane.y,1.-pane.y),.02,aa.y);
      float inset=smoothstep(.0,.25,pane.y)*smoothstep(.0,.22,1.-pane.y);
      float curtain=1.-smoothstep(.008,.07,abs(pane.y-.86));
      float lamps=smoothstep(.035,.14,min(pane.x,1.-pane.x));
      vec3 honey=vec3(1.,.64,.31);
      vec3 pearl=vec3(.75,.83,.86);
      vec3 paneColor;
      ${bay?`
      // Shenzhen: satin uprights and long folds of cool light wrapping the sea-facing towers.
      float fold=.5+.5*sin(6.2*bearing+ray.z*3.+height*1.1);
      float glint=pow(max(0.,dot(ray.xz,vec2(.93,.355))),8.);
      paneColor=mix(vec3(.017,.044,.09),vec3(.09,.237,.315),fold*.74+.2*skyline);
      paneColor+=vec3(.08,.15,.23)*(.48*height+.33*shine)+vec3(.09,.115,.14)*lightSide*lightSide;
      paneColor+=vec3(.06,.095,.122)*cloud+vec3(.14,.105,.095)*haze;
      paneColor+=vec3(.54,.41,.30)*gleam+vec3(.21,.36,.39)*glint;
      paneColor*=.68+.24*lightSide+.07*(room-.5)*detail+.07*(row-.5)*fine.y;
      paneColor*=1.-.27*rail-.14*(1.-inset)*fine.y;
      float lightBand=smoothstep(.76,.85,row)*smoothstep(.24,.57,strip);
      float glow=lightBand*.60+smoothstep(.91,1.,room)*.31;
      paneColor=mix(paneColor,vec3(.57,.40,.215),glow*(.21+.47*inset)*detail);
      paneColor+=honey*curtain*lamps*glow*.92*detail;
      float silver=reveal(min(pane.x,1.-pane.x),.07,aa.x);
      paneColor*=1.-.32*reveal(abs(pane.x-.105),.043,aa.x);
      paneColor=mix(paneColor,pearl*(.29+.38*lightSide),silver*.82);
      `:`
      // Beijing: alternating clear strips and blue-silver fritted glass between floors.
      paneColor=mix(vec3(.022,.064,.139), vec3(.174,.328,.45),.08+.79*height+.13*shine);
      paneColor+=vec3(.088,.15,.213)*lightSide*lightSide+vec3(.097,.094,.10)*haze;
      paneColor+=vec3(.038,.05,.069)*cloud+vec3(.27,.22,.205)*gleam;
      paneColor*=.45+.13*skyline+.42*lightSide+.065*(room-.5)*detail;
      float opaqueBand=smoothstep(.69-aa.y*.34,.74+aa.y*.34,pane.y)*fine.y;
      paneColor*=1.-.17*opaqueBand-.30*rail-.23*paneSeam;
      paneColor+=.095*pearl*reveal(abs(pane.y-.695),.025,aa.y);
      // A milky, sloped sky glint across the upper glass. Keep the reflection
      // independent of individual panes, even across the high bridges.
      float streak=abs(.53*ray.x+.78*ray.y+.26*ray.z+.014*floorY+.14);
      float opal=exp(-streak*5.);
      paneColor+=vec3(.28,.275,.24)*opal*lightSide;
      paneColor+=vec3(.029,.048,.062)*smoothstep(.32,.82,height)*cloud;
      paneColor+=honey*(.063*inset+.28*curtain)*lamps*step(.76,strip)*detail;
      float spandrel=reveal(abs(fract(vPane.y*.25)-.5),.055,aa.y*.25);
      paneColor=mix(paneColor,vec3(.57,.65,.68)*(.48+.33*lightSide),spandrel*.53);
      paneColor*=1.-.22*reveal(abs(fract(vPane.y*.25)-.43),.014,aa.y*.25);
      `}
      paneColor+=vec3(.13,.155,.19)*edge;
      paneColor*=.78+.22*smoothstep(.0,4.,floorY);
      // The original lighting contributes occlusion from surrounding towers and bridges.
      outgoingLight=outgoingLight*.135+paneColor*.64;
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
