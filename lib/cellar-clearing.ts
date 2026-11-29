import {NIGHT_WORLD} from './night-world';
export const CELLAR_ANGLE=-.28;
export function cellarLocalPoint(x:number,z:number){const dx=x-NIGHT_WORLD.basement.x,dz=z-NIGHT_WORLD.basement.z,c=Math.cos(CELLAR_ANGLE),s=Math.sin(CELLAR_ANGLE);return{x:c*dx-s*dz,z:s*dx+c*dz};}
export function cellarWorldPoint(x:number,z:number){const c=Math.cos(CELLAR_ANGLE),s=Math.sin(CELLAR_ANGLE);return{x:NIGHT_WORLD.basement.x+c*x+s*z,z:NIGHT_WORLD.basement.z-s*x+c*z};}
function rectangleDistance(x:number,z:number,halfX:number,centerZ:number,halfZ:number){const dx=Math.abs(x)-halfX,dz=Math.abs(z-centerZ)-halfZ;return Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(Math.max(dx,dz),0);}
// The hatch and its landing stay bare; the narrow front lane fades naturally
// back into the meadow using the caller's shared grass-edge falloff.
export function cellarGrassClearance(x:number,z:number){const p=cellarLocalPoint(x,z);return Math.min(rectangleDistance(p.x,p.z,1.95,-.1,2.25),rectangleDistance(p.x,p.z,1.2,4.9,3.5));}
export function cellarTreeAllowed(x:number,z:number,height:number){const p=cellarLocalPoint(x,z);return rectangleDistance(p.x,p.z,2.6,3.1,6)>height*.24+.8;}
