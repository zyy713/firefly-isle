import * as THREE from 'three';
import lettering from './wall-inscriptions.json';
import {drawMottoSeal} from './motto-seal';

// The view from the square faces the motto on the left and the score on the right.
// References: https://tvs.cuc.edu.cn/2019/1107/c240a149386/page.htm
// https://zhaosheng.cuc.edu.cn/_upload/tpl/01/69/361/template361/images/new_banner_1.jpg
// https://scim.cuc.edu.cn/_upload/column/20/18/8216/picture.png
const wing=16.55,face=-5.6;
type Box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>THREE.Mesh;
type Block={minX:number,maxX:number,minZ:number,maxZ:number};

export function buildPlazaWalls(group:THREE.Group,textures:THREE.Texture[],box:Box,blocks:Block[],stone:THREE.Material,paving:THREE.Material){
  const mat=(color:string,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const ivory=mat('#f3e3c7'),shadow=mat('#b59b7c'),base=mat('#907862'),plaster=mat('#ebdcca');
  const rail=mat('#8b3830',.47,.18),bronze=mat('#4a2b21',.49,.14),recess=mat('#483634');
  const pale=mat('#ddcbb1');
  // Shallow recessed stone fields with a continuous lintel. The joins at
  // the two screens stop behind the front edge of the central wall.
  for(const [x,width,h,z] of [[0,13.6,15,-4.5],[-wing,10.8,11.95,face],[wing,10.8,11.95,face]]){
    const depth=z+12.4;
    box(width,h,depth,x,h/2,z-depth/2,stone);
    box(width-.46,h-.50,.10,x,h*.5-.04,z+.03,plaster);
    for(let i=1;i<7;i++)box(.012,h-.52,.018,x+width*(i/7-.5),h*.5,z+.08,pale);
    for(const sign of [-1,1]){
      box(.43,h,.25,x+sign*(width*.5-.215),h*.5,z+.085,ivory);
      box(.035,h-.46,.07,x+sign*(width*.5-.447),h*.5,z+.096,shadow);
      box(.25,.62,depth,x+sign*(width*.5-.125),h+.28,z-depth/2,ivory);
    }
    box(width,.49,.29,x,h-.218,z+.10,ivory);
    box(width-.86,.063,.06,x,h-.50,z+.106,shadow);
    box(width,.60,.23,x,h+.29,z+.04,ivory);
    box(width,.60,.23,x,h+.29,z-depth,ivory);
    box(width+.05,.32,depth+.35,x,.16,z-depth/2+.12,base);
    box(width+.17,.095,.45,x,.335,z+.159,ivory);
    blocks.push({minX:x-width/2-.33,maxX:x+width/2+.33,minZ:z-depth-.3,maxZ:z+.58});
  }
  for(const sign of [-1,1]){
    const x=sign*8.975,span=4.35;
    box(span,9.9,3.9,x,4.95,-10.25,recess);
    box(span,2.8,.2,x,5.78,-8.203,rail);
    for(let i=0;i<30;i++){
      const dx=(i+.5)/30-.5;
      box(.058,11.94,.22,x+span*dx,5.97,-6.63,rail);
      box(.056,.07,1.65,x+span*dx,11.84,-7.55,rail);
    }
    for(let i=0;i<9;i++)box(span,.058,.079,x,.87+i*1.35,-6.78,bronze);
    box(span,.29,.15,x,10.31,-6.87,rail);
    box(span,.16,.36,x,.08,-6.66,base);
    blocks.push({minX:x-span/2-.2,maxX:x+span/2+.2,minZ:-12.42,maxZ:-6.22});
  }
  box(44.65,.115,7.56,0,-.003,-2.9,paving);
  for(let i=-10;i<=10;i++)box(.026,.008,5.85,i*2.04,.057,-2.17,pale);

  // Outlines of the three inscriptions, typeset in Noto Sans SC Heavy and
  // Ma Shan Zheng. Build actual solid letters, one draw per line.
  function raised(lines:number[][][],name:string,width:number,height:number,x:number,y:number,z:number){
    const shapes=lines.map(([outer,...holes])=>{
      const loop=(v:number[])=>{
        const vertices:THREE.Vector2[]=[];
        for(let j=0;j<v.length;j+=2)vertices.push(new THREE.Vector2(v[j],v[j+1]));
        return vertices;
      };
      const s=new THREE.Shape(loop(outer));
      s.holes=holes.map(h=>new THREE.Path(loop(h)));
      return s;
    });
    const geo=new THREE.ExtrudeGeometry(shapes,{depth:.109,bevelEnabled:false,steps:1});
    geo.computeBoundingBox();
    const extent=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center();geo.scale(width/extent.x,height/extent.y,1);
    const letters=new THREE.Mesh(geo,bronze);
    letters.name=name;letters.position.set(x,y,z+.142);
    letters.castShadow=true;letters.receiveShadow=true;group.add(letters);
  }
  raised(lettering.virtue,'立德敬业',6.97,1.30,-wing,6.12,face);
  raised(lettering.study,'博学竞先',6.97,1.30,-wing,4.37,face);
  raised(lettering.mission,'弘道崇德  经世致用',9.62,1.12,0,3.01,-4.5);
  // Recessed service door under the motto and the rear louvres behind the screen.
  box(2,.046,.07,-wing,3.23,face+.115,pale);
  for(const s of [-1,1])box(.038,2.86,.062,-wing+s,1.79,face+.111,pale);
  box(.063,.19,.068,-wing+.79,1.59,face+.14,base);

  // Small lettering and the seal share the wall's stone surface. Keep the
  // counters transparent, with a soft cast shadow under the lacquer.
  const relief=(name:string,w:number,h:number,x:number,y:number,z:number,draw:(c:CanvasRenderingContext2D)=>void,res=1024)=>{
    const sheet=document.createElement('canvas');
    sheet.width=res;sheet.height=Math.round(res*h/w);
    const c=sheet.getContext('2d')!;
    c.scale(sheet.width/1000,sheet.height/1000);
    draw(c);
    const map=new THREE.CanvasTexture(sheet);
    textures.push(map);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    const ink=new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.57,emissiveMap:map,emissive:'#fff3e6',emissiveIntensity:.21});
    const geometry=new THREE.PlaneGeometry(w,h);
    const relief=new THREE.Mesh(geometry,ink);
    relief.name=name;relief.position.set(x,y,z+.149);relief.renderOrder=2;
    const shadow=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:'#35190d',opacity:.32}));
    shadow.position.set(x+.045,y-.025,z+.098);shadow.renderOrder=1;
    group.add(relief,shadow);
  };
  relief('校训篆印',3.46,3.46,-wing,9.02,face,drawMottoSeal);
  relief('中国传媒大学 · Since 1954',2.22,1.13,-5.04,13.22,-4.5,c=>{
    c.textAlign='center';c.fillStyle='#321f19';
    c.font='bold 350px "Kaiti SC","STKaiti","Songti SC",serif';
    c.fillText('中国传媒大学',500,394,960);
    c.font='bold 84px Georgia,serif';
    c.fillText('COMMUNICATION UNIVERSITY OF CHINA',500,548,950);
    c.font='900 275px Georgia,serif';
    c.fillText('S i n c e 1 9 5 4',500,858,940);
    c.fillRect(25,908,950,36);
  },512);
  relief('校园里有一排年轻的白杨 · 校歌墙',9.12,9.34,wing,6.46,face,drawScore,1536);
}

// A miniature of the eight rows of numbered notation, with the opening
// phrase beneath the melody. The stave is drawn once, never per frame.
function drawScore(c:CanvasRenderingContext2D){
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=c.strokeStyle='#31231f';
  const text=(str:string,x:number,y:number,px:number,weight=650)=>{
    c.font=weight+' '+px+'px Arial,"PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(str,x,y);
  };
  const bar=(x:number,y:number,x2:number,y2:number,width=2.5)=>{
    c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
  };
  const dot=(x:number,y:number)=>{c.beginPath();c.arc(x,y,2.75,0,2*Math.PI);c.fill();};
  text('校园里有一排年轻的白杨',500,37,43,700);
  text('叶  延  滨    词',861,86,27);text('刘  天  礼    曲',861,117,27);
  text('1 = D',79,114,29);text('3',137,99,23);text('4',137,128,23);
  bar(122,113,152,113);
  // Separate bars preserve the call-and-response spacing of the two halves.
  const score=[
    ['5·3 5','5––','6·4 6','6––','121653','232165','1·1 1','5 1 1','6·6 6','366'],
    ['561','2·1 6','5––','5––','561','2212','5––','5––'],
    ['366','3·2 1','6––','6––','633','2·1 6','2––','2––'],
    ['353','221','6–5','6––','633','221','6–5','5––'],
    ['553','2216','1––','1––','5––','5–3','5·3 6','5–3'],
    ['5·3 66','5––','5–6','3·2 1','6–1','2·1 65','6–2 1','605'],
    ['605612','0123','5035','6–56','1–5','3·1 2','1––','1 0 0'],
    ['5·3 5','5––','6·4 6','6––','7·5 7','7––','1·5 1','1 0 0'],
  ];
  const ties=[[1,2,3],[1,6,7],[2,2,3],[2,6,7],[3,0,1],[3,2,3],[3,6,7],[4,2,3],[4,4,5],[5,0,1],[6,3,4],[6,5,6],[6,6,7]];
  const yRows=[173,245,383,497,610,724,835,935];
  const underlines=['00:1 02:1 04:012345 05:012345 06:1 08:1','11:1 15:01','21:1 25:1','41:01 50:123 53:1 55:123 56:12','60:01234 61:123 63:23 65:1 70:1 72:1 74:1 76:1'].join(' ').split(' ');
  const lows=new Set('070 081 082 090 091 092 100 101 112 120 130 140 141 213 220 230 240 252 320 330 340 360 362 370 400 413 412 450 540 562 572 600 601 603 730'.split(' '));
  const highs=new Set('040 041 042 050 051 640 660 670 760 762 770'.split(' '));
  score.forEach((row,i)=>{
    const y=yRows[i],step=948/row.length;
    row.forEach((measure,j)=>{
      const x=24+j*step;
      const notes=Array.from(measure.replaceAll(' ','').replaceAll('·',''));
      const spacing=(step-8)/notes.length;
      notes.forEach((n,k)=>{
        const px=x+4+(k+.5)*spacing;
        const key=''+i+j+k;
        if(n==='–')bar(px-8,y,px+8,y,3.4);
        else{
          text(n,px,y,Math.min(spacing*1.44,31),700);
          if(lows.has(key))dot(px,y+23);
          if(highs.has(key))dot(px,y-22);
          if(k===0&&measure.includes('·'))dot(px+spacing*.51,y);
        }
        if(underlines.some(s=>s.startsWith(key.slice(0,2)+':')&&s.slice(3).includes(String(k))))bar(px-spacing*.47,y+16,px+spacing*.48,y+16);
      });
      bar(x+step,y-15,x+step,y+15,3);
    });
    if(i>=6)bar(980,y-15,980,y+15,6);
    for(const [line,a,b] of ties){
      if(i!==line)continue;
      const x1=24+(a+.17)*step,x2=24+(b+.17)*step;
      c.beginPath();c.lineWidth=2.6;c.moveTo(x1,y-20);
      c.quadraticCurveTo((x1+x2)/2,y-39,x2,y-20);c.stroke();
    }
  });
  const phrase=(str:string,x:number,y:number,spacing:number)=>{
    [...str].forEach((ch,i)=>text(ch,x+i*spacing,y,25,600));
  };
  phrase('校园里大路两旁',45,299,38.5);
  phrase('有一排年轻的白杨',520,299,36.5);
}
