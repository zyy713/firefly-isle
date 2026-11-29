export type WalkPoint={x:number;z:number};
export type WalkCollider=({kind:'circle';radius:number}|{kind:'rect';halfX:number;halfZ:number;angle?:number})&WalkPoint&{name:string};
type Bounds={minX:number;maxX:number;minZ:number;maxZ:number};

/** Foot-level geometry shared by keyboard sliding and automatic walking. */
export function createForestNavigation(colliders:readonly WalkCollider[],bounds:Bounds,step=.65){
 const padding=.32,cellSize=4,columns=Math.floor((bounds.maxX-bounds.minX)/step)+1,rows=Math.floor((bounds.maxZ-bounds.minZ)/step)+1;
 const buckets=new Map<string,WalkCollider[]>(),flags=new Int8Array(columns*rows);
 for(const shape of colliders){const r=shape.kind==='circle'?shape.radius+padding:Math.hypot(shape.halfX,shape.halfZ)+padding;for(let x=Math.floor((shape.x-r)/cellSize);x<=Math.floor((shape.x+r)/cellSize);x++)for(let z=Math.floor((shape.z-r)/cellSize);z<=Math.floor((shape.z+r)/cellSize);z++){const key=`${x},${z}`,list=buckets.get(key)??[];list.push(shape);buckets.set(key,list);}}
 const clamp=(p:WalkPoint):WalkPoint=>({x:Math.max(bounds.minX,Math.min(bounds.maxX,p.x)),z:Math.max(bounds.minZ,Math.min(bounds.maxZ,p.z))});
 const isFree=(p:WalkPoint)=>{
  if(p.x<bounds.minX||p.x>bounds.maxX||p.z<bounds.minZ||p.z>bounds.maxZ)return false;
  for(const shape of buckets.get(`${Math.floor(p.x/cellSize)},${Math.floor(p.z/cellSize)}`)??[]){const dx=p.x-shape.x,dz=p.z-shape.z;if(shape.kind==='circle'){if(dx*dx+dz*dz<(shape.radius+padding)**2)return false;}else{const c=Math.cos(shape.angle??0),s=Math.sin(shape.angle??0),x=dx*c-dz*s,z=dx*s+dz*c;if(Math.abs(x)<shape.halfX+padding&&Math.abs(z)<shape.halfZ+padding)return false;}}
  return true;
 };
 const distance=(a:WalkPoint,b:WalkPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
 const lineClear=(a:WalkPoint,b:WalkPoint)=>{const n=Math.max(1,Math.ceil(distance(a,b)/.16));for(let i=0;i<=n;i++){const t=i/n;if(!isFree({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))return false;}return true;};
 const nearestFree=(input:WalkPoint)=>{const p=clamp(input);if(isFree(p))return p;for(let r=.22;r<8;r+=.22){const n=Math.ceil(r*18);for(let j=0;j<n;j++){const a=j/n*Math.PI*2,q=clamp({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r});if(isFree(q))return q;}}return null;};
 const point=(id:number):WalkPoint=>({x:bounds.minX+(id%columns)*step,z:bounds.minZ+Math.floor(id/columns)*step});
 const open=(x:number,z:number)=>{if(x<0||z<0||x>=columns||z>=rows)return false;const id=z*columns+x;if(flags[id]===0)flags[id]=isFree(point(id))?1:-1;return flags[id]===1;};
 const nearestNode=(p:WalkPoint)=>{const x=Math.round((p.x-bounds.minX)/step),z=Math.round((p.z-bounds.minZ)/step);for(let r=0;r<15;r++){let best=-1,d=Infinity;for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(r>0&&Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;if(!open(x+dx,z+dz))continue;const id=(z+dz)*columns+x+dx,q=point(id),dd=distance(p,q);if(dd<d&&lineClear(p,q)){best=id;d=dd;}}if(best!==-1)return best;}return -1;};
 const findPath=(from:WalkPoint,to:WalkPoint):WalkPoint[]=>{
  const start=nearestFree(from),end=nearestFree(to);if(!start||!end)return [];
  if(lineClear(start,end))return [end];
  const a=nearestNode(start),b=nearestNode(end);if(a<0||b<0)return [];
  const previous=new Int32Array(columns*rows);previous.fill(-1);const cost=new Float64Array(columns*rows);cost.fill(Infinity);cost[a]=0;
  const visited=new Uint8Array(columns*rows),heap:Array<{id:number;score:number}>=[];
  const push=(id:number,score:number)=>{let at=heap.length;heap.push({id,score});while(at>0){const parent=(at-1)>>1;if(heap[parent].score<=score)break;heap[at]=heap[parent];at=parent;}heap[at]={id,score};};
  const pop=()=>{const root=heap[0],last=heap.pop()!;if(heap.length){let at=0;while(at*2+1<heap.length){let child=at*2+1;if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;if(heap[child].score>=last.score)break;heap[at]=heap[child];at=child;}heap[at]=last;}return root.id;};
  push(a,distance(point(a),point(b)));let found=false;
  while(heap.length){const id=pop();if(visited[id])continue;visited[id]=1;if(id===b){found=true;break;}const x=id%columns,z=Math.floor(id/columns);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz||!open(x+dx,z+dz)||dx&&dz&&(!open(x+dx,z)||!open(x,z+dz)))continue;const next=(z+dz)*columns+x+dx;if(visited[next])continue;const g=cost[id]+step*Math.hypot(dx,dz);if(g>=cost[next])continue;cost[next]=g;previous[next]=id;push(next,g+distance(point(next),point(b)));}
  }
  if(!found)return [];
  const raw:WalkPoint[]=[end];for(let id=b;id!==a;id=previous[id]){if(id<0)return [];raw.push(point(id));}raw.push(point(a));raw.reverse();
  const smooth:WalkPoint[]=[];let current=start,index=0;
  while(index<raw.length){let far=index;while(far+1<raw.length&&lineClear(current,raw[far+1]))far++;smooth.push(raw[far]);current=raw[far];index=far+1;}
  return smooth;
 };
 const move=(from:WalkPoint,to:WalkPoint):WalkPoint=>{
  let p={...from};const target=clamp(to),n=Math.max(1,Math.ceil(distance(from,target)/.12)),dx=(target.x-from.x)/n,dz=(target.z-from.z)/n;
  for(let i=0;i<n;i++){const both={x:p.x+dx,z:p.z+dz};if(isFree(both)){p=both;continue;}const horizontal={x:p.x+dx,z:p.z};if(isFree(horizontal))p=horizontal;const vertical={x:p.x,z:p.z+dz};if(isFree(vertical))p=vertical;}
  return p;
 };
 return {isFree,lineClear,findPath,move,nearestFree,colliders};
}
