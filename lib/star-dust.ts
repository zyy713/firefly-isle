// Generate a diffuse star cloud once. Project its centre in the same angular
// coordinates as the constellation; leave the individual stars interactive.
export function starCloud(){
 const sprite=document.createElement('canvas');sprite.width=900;sprite.height=540;
 const c=sprite.getContext('2d')!,pixels=c.createImageData(900,540);
 let seed=32009;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const grid=Float32Array.from({length:65536},random);
 const noise=(x:number,y:number)=>{
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  const k=(i+256*j)&65535;
  return (grid[k]*(1-a)+grid[(k+1)&65535]*a)*(1-b)+(grid[(k+256)&65535]*(1-a)+grid[(k+257)&65535]*a)*b;
 };
 for(let j=0;j<540;j++)for(let i=0;i<900;i++){
  const x=i/450-1,y=j/270-1,k=4*(j*900+i);
  const w=noise(x*3+4,y*4+5)-.5;
  let n=0,amp=.58,u=x*4+w*.36+18,v=y*5+w+12;
  for(let l=0;l<7;l++){
   n+=amp*noise(u,v);amp*=.57;
   const temp=u;u=u*1.66+v*1.13;v=v*1.66-temp*1.13;
  }
  const c1=y+x*.61+.18*Math.sin(6*x)+.58*w;
  const density=Math.exp(-c1*c1*6.5)*(1-x*x)**2*(1-y*y)**2;
  const cloud=Math.max(0,n-.28)**2*density*(.68+random()*.32);
  pixels.data[k]=82+65*w+45*x;
  pixels.data[k+1]=118+49*n-50*x;
  pixels.data[k+2]=249;
  pixels.data[k+3]=Math.min(170,cloud*328);
 }
 c.putImageData(pixels,0,0);
 for(let i=0;i<7200;i++){
  const x=random()*2-1,y=-x*.61-.16*Math.sin(x*6)+(random()+random()+random()-1.5)*.61;
  if(Math.abs(y)>=1)continue;
  const alpha=(1-x*x)*(1-y*y)*random()**3;
  c.fillStyle='rgba(204,228,255,'+alpha+')';const d=.3+random()**4;
  c.fillRect(450+450*x,270+270*y,d,d)
 }
 return sprite;
}
