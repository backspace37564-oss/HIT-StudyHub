// 只加载用户点开的那一幅图，正文与打印继续使用课件原图。
(()=>{
 let layer,mat,box,line,ratio,src,focusTarget;
 function fit(){
   if(!src||!layer.open)return;
   const a=src.viewBox?.baseVal,b=focusTarget;
   const w=a?.width||b.naturalWidth||630,h=a?.height||b.naturalHeight||440;
   const actual=Math.max(90,Math.min(mat.clientWidth-24,(mat.clientHeight-24)*w/h));
   src.style.width=Math.round(actual*ratio)+'px';
   src.style.height='auto';
   layer.querySelector('[data-reset]').textContent=Math.round(100*ratio)+'%';
   layer.querySelector('[data-plus]').disabled=ratio>=4;
   layer.querySelector('[data-minus]').disabled=ratio<=1;
 }
 function scale(next){
   const x=(mat.scrollLeft+mat.clientWidth/2)/Math.max(1,mat.scrollWidth);
   const y=(mat.scrollTop+mat.clientHeight/2)/Math.max(1,mat.scrollHeight);
   ratio=Math.min(4,Math.max(1,next));fit();
   mat.scrollLeft=x*mat.scrollWidth-mat.clientWidth/2;
   mat.scrollTop=y*mat.scrollHeight-mat.clientHeight/2;
 }
 function dismiss(){if(layer&&layer.open){if(layer.close)layer.close();else layer.removeAttribute('open');box.replaceChildren();releaseGraphic();src=null;focusTarget?.focus({preventScroll:true})}}
 let graphicUrl=null;
 function releaseGraphic(){
   if(graphicUrl){URL.revokeObjectURL(graphicUrl);graphicUrl=null}
 }
 // The original image stays visible while the vector detail is decoded.
 async function upgradeGraphic(base,source){
   if(!source||!source.dataset.zoom)return;
   let url;
   try{
     const response=await fetch(source.dataset.zoom);
     if(!response.ok)return;
     const bytes=new Uint8Array(await response.arrayBuffer());
     let blob=new Blob([bytes],{type:'image/svg+xml'});
     if(bytes[0]===31&&bytes[1]===139){
       if(typeof DecompressionStream==='undefined')return;
       const svg=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
       blob=new Blob([svg],{type:'image/svg+xml'});
     }
     if(src!==base||!layer.open)return;
     const upgraded=new Image();
     url=URL.createObjectURL(blob);
     upgraded.alt=base.alt;upgraded.src=url;
     await upgraded.decode();
     if(src!==base||!layer.open)return;
     releaseGraphic();graphicUrl=url;url=null;
     src=upgraded;box.replaceChildren(src);fit();
   }catch{ /* Keep the pixel-identical WebP on older browsers or offline cache misses. */ }
   finally{if(url)URL.revokeObjectURL(url)}
 }
 function view(img){
   if(!layer){
    layer=document.createElement('dialog');layer.id='lens';layer.setAttribute('aria-label','放大查看课件原图');
    layer.innerHTML='<div class="lensbar"><button type="button" data-minus aria-label="缩小">−</button><button type="button" data-reset aria-label="恢复整图">100%</button><button type="button" data-plus aria-label="放大">＋</button><button type="button" data-close>关闭</button></div><div class="lensmat"><div class="lensbox"></div></div><div class="lensline"></div>';
    document.body.append(layer);
    mat=layer.querySelector('.lensmat');box=layer.querySelector('.lensbox');line=layer.querySelector('.lensline');
    layer.querySelector('[data-close]').onclick=dismiss;layer.querySelector('[data-plus]').onclick=()=>scale(ratio+.5);
    layer.querySelector('[data-minus]').onclick=()=>scale(ratio-.5);layer.querySelector('[data-reset]').onclick=()=>scale(1);
    layer.addEventListener('cancel',ev=>{ev.preventDefault();dismiss()});
    layer.addEventListener('click',ev=>{if(ev.target===layer)dismiss()});
    window.addEventListener('resize',fit)
   }
   const source=document.getElementById('orig-'+img.dataset.graphic);
   releaseGraphic();
   focusTarget=img;src=document.createElement('img');
   src.alt=img.alt;src.onload=fit;src.src=img.src;
   line.textContent=img.alt;ratio=1;box.replaceChildren(src);
   if(layer.showModal)layer.showModal();else layer.setAttribute('open','');
   fit();upgradeGraphic(src,source);mat.scrollTo?.(0,0);layer.querySelector('[data-close]').focus({preventScroll:true})
 }
 document.addEventListener('click',ev=>{if(ev.target.matches('img[data-graphic]'))view(ev.target)});
 document.addEventListener('keydown',ev=>{
   if(layer?.open){if(ev.key==='Escape'){ev.preventDefault();dismiss()}else if(ev.key==='+'||ev.key==='=')scale(ratio+.5);else if(ev.key==='-')scale(ratio-.5);return}
   if(ev.target.matches?.('img[data-graphic]')&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();view(ev.target)}
 })
})();
