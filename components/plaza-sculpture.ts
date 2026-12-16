import * as THREE from 'three';

/** The inscribed boulder and carved letters share a small granite atlas. */
export function addPlazaSculpture(group:THREE.Group,textures:THREE.Texture[]):void {
  const atlas=document.createElement('canvas');
  atlas.width=1024;atlas.height=640;
  const ctx=atlas.getContext('2d')!;
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const grain=tile.getContext('2d')!,pixels=grain.createImageData(128,128);
  let seed=1954;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=seed*16807%2147483647;
    const value=seed/2147483647,gray=value<.035?133:216+value*32;
    pixels.data[i]=gray+7;pixels.data[i+1]=gray;pixels.data[i+2]=gray-4;pixels.data[i+3]=255;
  }
  grain.putImageData(pixels,0,0);
  ctx.fillStyle=ctx.createPattern(tile,'repeat')!;ctx.fillRect(0,0,1024,640);
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.font='bold 67px "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", serif';
  ctx.fillStyle='#962e24';ctx.strokeStyle='#962e24';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(87,120,25,0,Math.PI*2);ctx.stroke();
  ctx.fillText('这里是终点',143,122);ctx.fillText('也是起点',316,208);
  // The three diagonal saw cuts only run across the front of each letter.
  for(const center of [136,372,608]){
    const notch=ctx.createLinearGradient(center-3,442,center+3,448);
    notch.addColorStop(0,'#856c60');notch.addColorStop(.45,'#c0aba0');notch.addColorStop(1,'#fff9ec');
    ctx.strokeStyle=notch;ctx.lineWidth=7;
    ctx.beginPath();ctx.moveTo(center-110,555);ctx.lineTo(center+110,335);ctx.stroke();
  }
  const map=new THREE.CanvasTexture(atlas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  textures.push(map);
  const stone=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.006,roughness:.81});
  const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true;group.add(m);
  };
  const carve=(profiles:THREE.Shape[],width:number,bevel:number,x:number,y:number,z:number,u:number,v:number)=>{
    const geo=new THREE.ExtrudeGeometry(profiles,{
      depth:width-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:18,
    });
    const {position,normal,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const px=position.getX(i),py=position.getY(i);
      if(normal.getZ(i)>.99)uv.setXY(i,(u+px*160)/1024,1-(v-py*160)/640);
      else uv.setXY(i,.858+px*.04,.30+py*.12-position.getZ(i)*.24);
    }
    add(geo,stone,x,y,z-width*.5+bevel);
  };

  const rock=new THREE.Shape();
  rock.moveTo(-3.01,.06);
  rock.bezierCurveTo(-3.08,.57,-3.26,1.30,-3.04,1.49);
  rock.bezierCurveTo(-2.61,1.81,-.93,1.88,-.35,1.72);
  rock.bezierCurveTo(.82,1.49,2.78,.8,3.11,.1);
  rock.lineTo(3.12,.06);rock.closePath();
  carve([rock],.85,.06,2,.44,9,512,320);

  const letterC=(x:number)=>{
    const s=new THREE.Shape(),outer=.683,inner=.27,gap=.145;
    const a=Math.asin(gap/outer),b=Math.asin(gap/inner);
    s.absarc(x,0,outer,a,2*Math.PI-a,false);
    s.absarc(x,0,inner,-b,b,true);
    s.closePath();return s;
  };
  const u=new THREE.Shape();
  u.moveTo(-.665,.683);u.lineTo(-.665,-.018);
  u.absarc(0,-.018,.665,Math.PI,2*Math.PI,false);
  u.lineTo(.665,.683);u.lineTo(.196,.683);
  u.absarc(0,-.018,.196,0,-Math.PI,true);
  u.lineTo(-.196,.683);u.closePath();
  add(new THREE.BoxGeometry(4.65,.15,.85),new THREE.MeshStandardMaterial({color:'#4c5d61',roughness:.69}),12.85,.215,4.45);
  carve([letterC(-1.475),u,letterC(1.475)],.52,.027,12.85,1,4.45,372,445);
}
