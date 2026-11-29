/** A composed sky for the island, not a chart calculated for a place or birth time.
 * Cancer's five-star silhouette follows the IAU / Sky & Telescope reference:
 * https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx
 */
export const TELESCOPE_POSITION = {x:8.2,z:15.7} as const;
export const STARGAZING_PROFILE = {sign:'巨蟹座',personality:'INFJ',rising:'上升天蝎',birthday:'2005.7.13'} as const;
export const CANCER_STARS = [
 {id:'iota',label:'ι',x:-.08,y:.83,size:1.6},
 {id:'gamma',label:'γ',x:.01,y:.35,size:1.5},
 {id:'delta',label:'δ',x:0,y:.08,size:1.8},
 {id:'alpha',label:'α',x:-.43,y:-.43,size:1.9},
 {id:'beta',label:'β',x:.72,y:-.57,size:2.2},
] as const;
export const CANCER_CONNECTIONS = [[0,1],[1,2],[2,3],[2,4]] as const;
const normalise=(v:{x:number;y:number;z:number})=>{const n=Math.hypot(v.x,v.y,v.z);return{x:v.x/n,y:v.y/n,z:v.z/n};};
export const CANCER_CENTER = normalise({x:-.22,y:.38,z:-1});
export const STARGAZING_DEFAULT = {
 yaw:Math.atan2(CANCER_CENTER.x,-CANCER_CENTER.z),pitch:Math.asin(CANCER_CENTER.y),fov:46,
} as const;
export function cancerStarDirection(star:{x:number;y:number}){
 const yaw=STARGAZING_DEFAULT.yaw,pitch=STARGAZING_DEFAULT.pitch;
 const right={x:Math.cos(yaw),y:0,z:Math.sin(yaw)};
 const up={x:-Math.sin(yaw)*Math.sin(pitch),y:Math.cos(pitch),z:Math.cos(yaw)*Math.sin(pitch)};
 return normalise({x:CANCER_CENTER.x+right.x*star.x*.19+up.x*star.y*.19,y:CANCER_CENTER.y+up.y*star.y*.19,z:CANCER_CENTER.z+right.z*star.x*.19+up.z*star.y*.19});
}
export function projectSkyDirection(direction:{x:number;y:number;z:number},yaw:number,pitch:number,fov:number,width:number,height:number){
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const depth=direction.x*sy*cp+direction.y*sp-direction.z*cy*cp;
 if(depth<=.04)return null;
 const focal=height/(2*Math.tan(fov*Math.PI/360));
 return {x:width*(width<700?.5:.6)+(direction.x*cy+direction.z*sy)*focal/depth,y:height*.46-(-direction.x*sy*sp+direction.y*cp+direction.z*cy*sp)*focal/depth};
}
