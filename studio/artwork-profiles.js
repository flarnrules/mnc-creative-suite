'use strict';

globalThis.MNC_ARTWORK = (() => {
  const ratios={standard:3/2,tall:4/3,wide:2};
  const cropped=new WeakMap();

  function rect(card,{x,y,w,h}) {
    if(card.artworkProfile==='full')return {x:0,y:0,w:750,h:1050};
    const ratio=ratios[card.artworkProfile];
    return {x,y,w,h:ratio?w/ratio:h};
  }

  function region(card,w,h) {
    const scale=!card.assemblyId&&card.artworkProfile==='full'
      ? (w===1650&&h===2250?1:w===825&&h===1125?.5:0)
      : 0;
    const trim=75*scale;
    return {x:trim,y:trim,w:w-2*trim,h:h-2*trim};
  }

  function filmRail(rect){
    return Math.min(rect.h*.1,19,rect.w*.05);
  }

  function fitRect(card,rect){
    if(card.template!=='Standard'||card.artShape!=='filmstrip'||card.artShapeId)return rect;
    const rail=filmRail(rect),inset=Math.min(7,rect.w*.018);
    // Reserve the actual top and bottom film rails so Contain shows the
    // entire image and photo content never sits underneath perforations.
    return {x:rect.x+inset,y:rect.y+2*rail,w:Math.max(1,rect.w-2*inset),h:Math.max(1,rect.h-4*rail)};
  }

  function flips(card){
    // Movie-specific, non-destructive transforms; never desynchronize an
    // existing linked artwork assembly.
    const enabled=card.family==='Movie'&&!card.assemblyId;
    return {flipX:enabled&&card.artFlipX===true,flipY:enabled&&card.artFlipY===true};
  }

  function image(card,source) {
    if(!source)return source;
    const {x,y,w,h}=region(card,source.width,source.height),{flipX,flipY}=flips(card);
    if(!x&&!flipX&&!flipY)return source;
    const key=[x,y,w,h,flipX,flipY].join(':');
    if(cropped.get(source)?.key!==key){
      const output=document.createElement('canvas');output.width=w;output.height=h;
      const ctx=output.getContext('2d');
      ctx.translate(flipX?w:0,flipY?h:0);ctx.scale(flipX?-1:1,flipY?-1:1);
      ctx.drawImage(source,x,y,w,h,0,0,w,h);
      cropped.set(source,{key,output});
    }
    return cropped.get(source).output;
  }

  return {rect,image,region,ratios,flips,fitRect,filmRail};
})();
