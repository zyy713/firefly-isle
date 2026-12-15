import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The pier, skiff and islets each keep a single batch per static finish.
// Dynamic lanterns, oars, visitors and their parent transforms stay independent.
export function batchMarineDetails(parent:THREE.Group,keep:THREE.Object3D[]=[]){
  const buckets=new Map<THREE.Material,THREE.Mesh[]>();
  for(const object of parent.children){
    if(!(object instanceof THREE.Mesh)||object instanceof THREE.InstancedMesh||Array.isArray(object.material)||object.material.transparent||keep.includes(object))continue;
    const batch=buckets.get(object.material)??[];
    batch.push(object);
    buckets.set(object.material,batch);
  }
  for(const [finish,items] of buckets){
    if(items.length<2)continue;
    const geometry=items.map(m=>{
      m.updateMatrix();
      const source=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      return source.applyMatrix4(m.matrix);
    });
    const aggregate=mergeGeometries(geometry);
    geometry.forEach(g=>g.dispose());
    if(!aggregate)continue;
    for(const m of items){m.removeFromParent();m.geometry.dispose();}
    const merged=new THREE.Mesh(aggregate,finish);
    merged.name=parent.name+' · '+(finish.name||'fixed details');
    parent.add(merged);
  }
}

export function timberFinish(material:THREE.MeshStandardMaterial){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vTimber;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTimber=position;');
    shader.fragmentShader='varying vec3 vTimber;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float plank=floor((vTimber.z+18.29)/.28);
      vec2 uv=abs(vTimber.x)>10.?vTimber.xz:vTimber.zx;
      float wobble=sin(uv.x*2.8+plank)*1.65+sin(uv.x*7.+plank)*.46;
      float groove=uv.y*186.+wobble+sin(uv.x*1.5+uv.y*39.);
      float visibility=1.-smoothstep(.35,3.,fwidth(groove));
      float pattern=.11*sin(groove)+.07*cos(groove*1.8);
      diffuseColor.rgb*=.97+.065*cos(plank*7.82)+pattern*visibility;
    `);
  };
}
