'use strict';

globalThis.MNC_ART_CUTOUT = (() => {
  const maxPoints=160;
  const normalizeCoordinate=value=>Math.round(clamp(value,0,1)*100000)/100000;

  function normalize(value){
    if(typeof value?.assetId!=='string'||!value.assetId||value.assetId.length>250)return undefined;
    const {width,height}=value;
    if(![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=100000))return undefined;
    if(!Array.isArray(value.points)||value.points.length<3||value.points.length>maxPoints)return undefined;
    if(value.points.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return undefined;
    const points=value.points.map(p=>({x:normalizeCoordinate(p.x),y:normalizeCoordinate(p.y)}));
    const area=points.reduce((sum,p,i)=>{
      const next=points[(i+1)%points.length];
      return sum+p.x*next.y-next.x*p.y;
    },0);
    if(Math.abs(area)<.00001)return undefined;
    return {assetId:value.assetId,width,height,points};
  }

  function active(card){
    const mask=card.artCutout;
    return mask?.assetId===card.sourceAssetId&&artById(mask?.assetId)?mask:null;
  }

  function placement(card,width,height) {
    const region=MNC_ARTWORK.region(card,width,height);
    const image=imagePlacement(region.w,region.h,MNC_ASSEMBLY.rect(card,MNC_ARTWORK.fitRect(card,imgBox(card))),card.fit||'cover',
      Number(card.zoom)||1,Number(card.panX)||0,Number(card.panY)||0);
    const sx=image.w/region.w, sy=image.h/region.h,{flipX,flipY}=MNC_ARTWORK.flips(card);
    // Signed source coordinates preserve the original trace points when the
    // source is reflected. The destination image box is always positive.
    const source={x:flipX?image.x+image.w+region.x*sx:image.x-region.x*sx,
      y:flipY?image.y+image.h+region.y*sy:image.y-region.y*sy,w:width*sx*(flipX?-1:1),h:height*sy*(flipY?-1:1)};
    return {region,image,source,flipX,flipY};
  }

  function bounds(points,source){
    const xs=points.map(point=>source.x+point.x*source.w),ys=points.map(point=>source.y+point.y*source.h);
    const left=Math.min(...xs),top=Math.min(...ys);
    return {x:left,y:top,w:Math.max(...xs)-left,h:Math.max(...ys)-top};
  }

  function drawSource(ctx,image,placement){
    const region=placement.region, out=placement.image;
    ctx.save();
    ctx.translate(out.x+(placement.flipX?out.w:0),out.y+(placement.flipY?out.h:0));
    ctx.scale(placement.flipX?-1:1,placement.flipY?-1:1);
    ctx.drawImage(image,region.x,region.y,region.w,region.h,0,0,out.w,out.h);
    ctx.restore();
  }

  function fixedPlacement(card,mask){
    const asset=artById(mask.assetId), loaded=imageSizes.get(assetURI(asset));
    return placement(card,loaded?.w||mask.width,loaded?.h||mask.height);
  }

  function outlineFor(ctx,card,mask,fit){
    const base=bounds(mask.points,fit.source);
    MNC_LAYOUT.transform(ctx,base,MNC_LAYOUT.geometry(card,'cutout',base));
    const cover=new Path2D();
    cover.rect(fit.image.x,fit.image.y,fit.image.w,fit.image.h);
    ctx.clip(cover);
    return MNC_SHAPES.polygonPath(mask.points,fit.source);
  }

  function addLayer(scene,card) {
    const mask=active(card);
    if(!mask)return;
    const fit=fixedPlacement(card,mask), box=bounds(mask.points,fit.source);
    scene.add('cutout',box,async ctx=>{
      const image=await imgLoad(assetURI(artById(mask.assetId)));
      if(!image)return;
      const actual=placement(card,image.width,image.height);
      ctx.clip(MNC_SHAPES.polygonPath(mask.points,actual.source),'evenodd');
      drawSource(ctx,image,actual);
    });
  }

  function visible(card){
    return !!active(card)&&!MNC_LAYOUT.hidden(card,'cutout');
  }

  function fill(ctx,card){
    const mask=active(card);
    if(!mask||MNC_LAYOUT.hidden(card,'cutout'))return;
    ctx.save();
    try{
      const fit=fixedPlacement(card,mask);
      ctx.fill(outlineFor(ctx,card,mask,fit),'evenodd');
    }finally{ctx.restore();}
  }

  return {maxPoints,normalize,active,placement,drawSource,addLayer,visible,fill};
})();
