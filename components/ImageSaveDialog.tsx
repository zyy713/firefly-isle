import {useEffect,useRef,useState} from 'react';

export default function ImageSaveDialog(){
 const dialog=useRef<HTMLDialogElement>(null);
 const target=useRef<HTMLImageElement|null>(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  let startX=0,startY=0;
  const cancel=()=>clearTimeout(timer);
  const open=(image:HTMLImageElement)=>{
   cancel();
   if(dialog.current?.open)return;
   target.current=image;
   setError('');
   dialog.current?.showModal();
  };
  const context=(event:MouseEvent)=>{
   if(event.target instanceof HTMLImageElement){event.preventDefault();open(event.target);}
  };
  const drag=(event:DragEvent)=>{if(event.target instanceof HTMLImageElement)event.preventDefault();};
  const down=(event:PointerEvent)=>{
   cancel();
   const image=event.target;
   if(event.pointerType==='touch' && image instanceof HTMLImageElement){
    startX=event.clientX;startY=event.clientY;
    timer=setTimeout(()=>open(image),650);
   }
  };
  const move=(event:PointerEvent)=>{if(Math.hypot(event.clientX-startX,event.clientY-startY)>8)cancel();};
  document.addEventListener('contextmenu',context,true);
  document.addEventListener('dragstart',drag,true);
  document.addEventListener('pointerdown',down,true);
  document.addEventListener('pointermove',move,true);
  document.addEventListener('pointerup',cancel,true);
  document.addEventListener('pointercancel',cancel,true);
  return ()=>{cancel();document.removeEventListener('contextmenu',context,true);document.removeEventListener('dragstart',drag,true);document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',cancel,true);document.removeEventListener('pointercancel',cancel,true);};
 },[]);
 return <dialog className="image-save-dialog" ref={dialog} aria-labelledby="image-save-title" onClose={event=>event.currentTarget.querySelector('form')?.reset()}>
  <form onSubmit={async event=>{
   event.preventDefault();
   const password=String(new FormData(event.currentTarget).get('password'));
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password));
   const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
   if(hex!=='52b5d808236ba14999c72dc85f87d5d57a4266a4e41578b03fb93ecf637731f1'){setError('密码不正确');return;}
   if(!target.current||!dialog.current?.open)return;
   const link=document.createElement('a');link.href=target.current.currentSrc||target.current.src;link.download='';link.click();dialog.current.close();
  }}>
   <h2 id="image-save-title">下载图片</h2><label>下载密码<input required name="password" type="password" autoComplete="off"/></label>
   <p role="status">{error}</p><button type="button" onClick={()=>dialog.current?.close()}>取消</button><button>下载</button>
  </form>
 </dialog>;
}
