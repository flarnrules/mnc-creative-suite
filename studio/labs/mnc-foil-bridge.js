'use strict';

const mncEmbedded=parent!==window && new URLSearchParams(location.search).get('mnc')==='1';
let mncCard=null,mncBackVersion=0;

function mncReport(type,data={}) {
  if(mncEmbedded)parent.postMessage({type,...data},location.origin);
}
function mncImage(value) {
  return typeof value==='string'&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(value);
}
function mncTextureKey() {
  return mncCard ? 'mnc|'+mncCard.revision : null;
}
function mncComposedCard() {
  return {front:mncCard.front,mask:mncCard.mask,layers:mncCard.layers};
}
function mncAppearance() {
  if (!mncEmbedded) return;
  $('mncCardLabel').hidden=!mncCard;
  if(mncCard){
    $('mncCardLabel').textContent=mncCard.title;
    fallback.src=mncCard.front;
  }
  $('artwork').disabled=$('scheme').disabled=!!mncCard;
  for(const id of ['paletteMode','numberLayout','showArtStats'])$(id).disabled=!!mncCard;
  for(const value of [4,5]){
    const option=$('region').querySelector(`option[value="${value}"]`);
    option.hidden=option.disabled=!mncCard?.layers;
  }
  $('region').querySelector('option[value="1"]').textContent=mncCard?.mirror?'Mirror finish mask':'Artwork';
  $('region').querySelector('option[value="2"]').textContent=mncCard?.mirror?'Reverse · outside mirror mask':'Reverse · outside art';
}
function mncApplyPattern(transfer) {
  const fields=['foldX','foldY','foldGain','foldTrap','foldRadius','foldPhase','foldPanX','foldPanY','iterations','zoom','twist','scale','contrast'];
  const next={};
  for(const key of fields)if(Number.isFinite(transfer[key]))next[key]=transfer[key];
  state=validate({...state,...next,pattern:transfer.patternMap?17:8,patternMap:transfer.patternMap||'',
    foil:state.foil<.05?.65:state.foil,region:transfer.region===2?2:1});
  sync();
}
function mncSavePatternPreset(transfer) {
  if(!transfer.presetName||userPresets.length>=100)return;
  try{
    storeFinish(String(transfer.presetName).slice(0,60));
  }catch{
    status.textContent='Pattern loaded. Use Export JSON to keep this finish.';
  }
}
function mncLoaded() {
  mncReport('mnc:foil-ready',{webgl:ready});
}

if (mncEmbedded) {
  document.body.classList.add('mnc-embedded');
  $('randomCard').textContent='Random finish';
  window.addEventListener('message',async e=>{
    if(e.source!==parent||e.origin!==location.origin||!e.data)return;
    const payload=e.data;
    if (payload.type==='mnc:foil-pause') {
      window.mncFoilPaused=!payload.active;
      if(payload.active&&ready&&!raf)raf=requestAnimationFrame(tick);
      if(!payload.active&&showcase)finishShowcase(true,'Showcase stopped when the lab was hidden.');
      return;
    }
    if (payload.type==='mnc:foil-recipe' && mncCard) {
      mncReport('mnc:foil-saved',{cardId:mncCard.id,revision:mncCard.revision,recipe:{version:'prism-foil-lab-0.11',...state}});
      return;
    }
    if(payload.type==='mnc:foil-imprint'){
      const {request,cardId,revision}=payload;
      try{
        if(cardId!==mncCard?.id||revision!==mncCard.revision)throw Error('Load the selected card again before imprinting.');
        const record=mncCard;
        // Reuse the actual Random finish algorithm with an independent seed.
        // This affects only this capture, never the open Lab's chosen finish.
        const seed=Number(payload.randomSeed)>>>0;
        let rngState=seed;
        const rng=()=>{rngState^=rngState<<13;rngState^=rngState>>>17;rngState^=rngState<<5;return (rngState>>>0)/4294967296;};
        const randomized=seed&&payload.raw?randomizedCard(state,rng):null;
        const recipe=randomized?{version:'prism-foil-lab-0.11',...randomized,patternMap:'',region:4,protect:false,orbit:false,motion:false,foil:Math.max(.75,randomized.foil),power:Math.max(.65,randomized.power),randomSeed:seed}:{version:'prism-foil-lab-0.11',...state};
        let image;
        if(payload.raw){
          const cv=document.createElement('canvas');cv.width=record.width;cv.height=record.height;
          const paint=cv.getContext('2d');paint.fillStyle=/^#[0-9a-f]{6}$/i.test(payload.baseColor||'')?payload.baseColor:'#303747';
          paint.fillRect(0,0,cv.width,cv.height);
          const neutral=await texture(cv.toDataURL('image/png'));
          if(mncCard!==record||!ready){gl.deleteTexture(neutral);throw Error('The card changed during capture.');}
          const key=textureKey(),front=textures.fronts[key],previous=state;
          try{
            textures.fronts[key]=neutral;
            state={...recipe,region:0,protect:false};
            image=imprintPattern(record.width,record.height);
          }finally{
            textures.fronts[key]=front;state=previous;
            gl.deleteTexture(neutral);draw();
          }
        }else image=imprintPattern(record.width,record.height);
        mncReport('mnc:foil-imprinted',{request,cardId,revision,image,capture:payload.raw?'texture':'coverage',recipe});
      }catch(error){
        mncReport('mnc:foil-imprint-error',{request,cardId,revision,message:error.message});
      }
      return;
    }
    if(payload.type==='mnc:foil-pattern'&&payload.pattern){
      mncApplyPattern(payload.pattern);
      mncSavePatternPreset(payload.pattern);
      mncReport('mnc:foil-pattern-applied',{webgl:ready});
      return;
    }
    if(payload.type!=='mnc:foil-card'||![payload.front,payload.back,payload.mask].every(mncImage)||
      (payload.layers&&!mncImage(payload.layers)))return;
    if(showcase)finishShowcase(true,'Card changed.');
    mncCard=payload;
    state=validate(payload.recipe ? {...state,...payload.recipe} : {...state,region:payload.defaultRegion??1});
    sync();
    const rev=++mncBackVersion;
    try {
      if(ready){
        const back=await texture(payload.back);
        if(rev!==mncBackVersion){gl.deleteTexture(back);return;}
        if(textures.back)gl.deleteTexture(textures.back);
        textures.back=back;
        await loadDesign(textureKey());
        if(rev!==mncBackVersion)return;
        await ensureDesign();
      }else{
        const showFront=()=>{fallback.src=mncCard.front;};
        $('front').onclick=$('pose').onclick=showFront;
        $('flip').onclick=()=>{fallback.src=fallback.src===mncCard.back?mncCard.front:mncCard.back;};
      }
      if(rev!==mncBackVersion)return;
      if(!ready)status.textContent='2D preview · WebGL is unavailable.';
      mncReport('mnc:foil-loaded',{title:payload.title,cardId:payload.id,webgl:ready,revision:payload.revision});
    }catch(error){
      mncReport('mnc:foil-error',{message:error.message});
    }
  });
}
