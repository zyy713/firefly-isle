import type {WorldId} from './worlds';

// Keep the drawing buffer stable during a drag. A fixed pixel budget avoids
// large retina buffers without the flashes caused by resizing mid-gesture.
export function worldPixelRatio(world:WorldId,width:number,height:number,deviceRatio:number){
 const ratio=Math.min(deviceRatio||1,1.6);
 return world==='jd'?Math.min(ratio,Math.sqrt(2_400_000/Math.max(1,width*height))):ratio;
}

// Campus paving and roof trims are centimetres apart. Tight depth planes keep
// those surfaces distinct in the overview, while leaving room to walk close.
export function jdCameraDepth(orbitDistance:number,maxDistance:number){
 return {near:Math.min(12,Math.max(.45,orbitDistance*.008)),far:Math.max(1200,maxDistance+700)};
}
