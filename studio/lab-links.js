'use strict';

(() => {
  const fullFractal=$('fullFractal'),fullFoil=$('fullFoil');
  const controls={fractal:$('fullFractalArt'),prism:$('fullFoilCard')};
  const notice={fractal:$('fractalBridgeStatus'),prism:$('foilBridgeStatus')};
  const useMask=$('foilUseFinishMask');
  const imprintButton=$('imprintFoilPattern'), imprintTarget=$('foilImprintTarget');
  const foilSurfaces=new Set(['background','border','art','cutout','overlay','shade','copyRule','footerLine','footerPanel']);
  const http=location.protocol==='http:'||location.protocol==='https:';
  let fractalReady=false,foilReady=false,fractalRequest=0,foilRequest=0;
  let pendingPattern=null,savePending=false,loadedFoilId='',fractalCardId='',foilWebgl=false;
  let imprintRequest=0,imprintPending=null,loadedTargets=[],requestedTarget=null,targetByCard=new Map();
  const selected=()=>cardById(currentId);

  function post(frame,type,data={}) {
    frame.contentWindow.postMessage({type,...data},location.origin);
  }

  function readyMessage(which,detail) {
    notice[which].textContent=detail;
  }

  async function sendArt() {
    if(!fractalReady)return;
    const id=controls.fractal.value,asset=artById(id);
    if(!asset)return;
    const stamp=++fractalRequest;
    readyMessage('fractal','Loading '+asset.title+'…');
    try{
      const im=await imgLoad(assetURI(asset));
      if(!im)throw Error('Could not open the selected artwork.');
      if(stamp!==fractalRequest)return;
      const cv=document.createElement('canvas');
      const scale=Math.min(1,512/Math.max(im.naturalWidth,im.naturalHeight));
      cv.width=Math.max(1,Math.round(im.naturalWidth*scale));
      cv.height=Math.max(1,Math.round(im.naturalHeight*scale));
      const ctx=cv.getContext('2d');
      ctx.fillStyle='#10191d';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.drawImage(im,0,0,cv.width,cv.height);
      post(fullFractal,'mnc:fractal-art',{id,title:asset.title,image:cv.toDataURL('image/jpeg',.91)});
    }catch(error){readyMessage('fractal',error.message);}
  }

  function channelCanvas() {
    return MNC_FRONT_EFFECTS.canvas(CW,CH).getContext('2d',{willReadFrequently:true});
  }

  function cover(ctx,canvas,add) {
    ctx.globalCompositeOperation=add?'source-over':'destination-out';
    ctx.drawImage(canvas,0,0);
  }

  function foilLayerMask(background,text) {
    const result=channelCanvas(), pixels=result.createImageData(CW,CH);
    const paper=background.getImageData(0,0,CW,CH).data, letters=text.getImageData(0,0,CW,CH).data;
    for(let offset=0;offset<pixels.data.length;offset+=4){
      pixels.data[offset]=paper[offset+3];
      pixels.data[offset+1]=letters[offset+3];
      pixels.data[offset+3]=255;
    }
    result.putImageData(pixels,0,0);
    return result.canvas.toDataURL('image/png');
  }

  function foilMask(c,ink) {
    const cv=MNC_FRONT_EFFECTS.canvas(CW,CH);
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#ff0000';ctx.fillRect(0,0,CW,CH);
    ctx.fillStyle='#ffff00';
    fillArtworkRegion(ctx,c);
    const pixels=ctx.getImageData(0,0,CW,CH);
    const layers=ink.getImageData(0,0,CW,CH).data;
    // The shader reads artwork coverage from green and ink protection from red.
    for(let offset=0;offset<pixels.data.length;offset+=4)pixels.data[offset]=255-layers[offset+3];
    ctx.putImageData(pixels,0,0);
    return cv.toDataURL('image/png');
  }

  function loadedCard() {
    return controls.prism.value===loadedFoilId?cardById(loadedFoilId):null;
  }

  // Use the same Prism randomizer and raw-texture capture as the individual
  // Add holo imprint workflow. Batch captures are serial, cancellable and
  // skip every already-unique numbered background.
  const rulesEditorButton=document.createElement('button'),rulesBatchButton=document.createElement('button'),rulesStopButton=document.createElement('button');
  for(const b of [rulesEditorButton,rulesBatchButton,rulesStopButton]){b.type='button';b.hidden=true;}
  rulesEditorButton.textContent='Edit rules wording';
  rulesBatchButton.textContent='Generate missing rules holos';rulesBatchButton.className='accent-btn';
  rulesStopButton.textContent='Stop after current';
  imprintButton.after(rulesEditorButton,rulesBatchButton,rulesStopButton);
  let rulesBatch=null,rulesCapture=null;
  const R=globalThis.MNC_RULES_CARD;
  async function holoDigest(image){
    if(globalThis.crypto?.subtle){
      const bytes=new TextEncoder().encode(image);
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    }
    let a=2166136261,b=0x9e3779b9;
    for(let i=0;i<image.length;i++){const ch=image.charCodeAt(i);a=Math.imul(a^ch,16777619);b=Math.imul(b+ch,2246822519);}
    return [image.length,a>>>0,b>>>0].map(n=>n.toString(16)).join('-');
  }
  function syncRulesActions(){
    const card=loadedCard(),m=R?.master(state,card),linked=m&&R.linked(state)===m&&m.rulesInsert.version===2;
    rulesEditorButton.hidden=!R?.is(card);
    rulesBatchButton.hidden=!linked&&!rulesBatch;
    rulesStopButton.hidden=!rulesBatch;
    rulesEditorButton.disabled=!!rulesBatch;
    let todo=0,problem='';
    if(linked&&!rulesBatch){
      try{
        const entries=R.packCopies(state,m);
        if(!entries.length||entries.some(x=>!x.card))problem='Open the rules editor and save the numbered copies first.';
        else todo=R.batchPending(state,m).length;
      }catch(e){problem=e.message;}
    }
    rulesBatchButton.textContent=rulesBatch?'Generating rules holos…':todo?'Generate '+todo+' missing rules holos':problem?'Prepare numbered rules first':'All rules holos ready';
    rulesBatchButton.disabled=!!rulesBatch||!!imprintPending||!linked||!foilWebgl||!todo||!!problem;
    rulesBatchButton.title=problem||'Randomize a separate saved background for each unfinished numbered rules copy. Existing finished copies remain unchanged.';
    rulesStopButton.disabled=!!rulesBatch?.stop;
    controls.prism.disabled=$('sendFoilCard').disabled=!!rulesBatch;
    $('savePrismRecipe').disabled ||= !!rulesBatch;
    imprintButton.disabled ||= !!rulesBatch;
    imprintTarget.disabled ||= !!rulesBatch;
    $('removeFoilImprint').disabled ||= !!rulesBatch;
  }
  rulesEditorButton.onclick=()=>{const c=loadedCard();if(R?.is(c)&&!rulesBatch)void window.MNC_RULES_UI?.open(c,{link:R.linked(state)===R.master(state,c)});};
  rulesStopButton.onclick=()=>{if(rulesBatch){rulesBatch.stop=true;syncRulesActions();readyMessage('prism','Stopping after the current capture is saved…');}};
  function settleRulesCapture(payload){
    const c=rulesCapture;
    if(!c||payload.request!==c.request)return false;
    if(payload.revision!==c.revision||payload.cardId!==c.sourceId)return true;
    clearTimeout(c.timer);rulesCapture=null;
    if(payload.type==='mnc:foil-imprint-error')c.reject(Error(payload.message||'Foil capture failed.'));
    else c.resolve(payload);
    return true;
  }
  function randomRulesCapture(run,card){
    return new Promise((resolve,reject)=>{
      const request=++imprintRequest,revision=run.revision,sourceId=run.source.id;
      let randomSeed=(Math.random()*0xffffffff)>>>0;
      if(globalThis.crypto?.getRandomValues)randomSeed=crypto.getRandomValues(new Uint32Array(1))[0];
      randomSeed ||= 1;
      const timer=setTimeout(()=>{
        if(rulesCapture?.request!==request)return;
        rulesCapture=null;reject(Error('Foil capture timed out. Keep Foil Lab visible and try again.'));
      },90000);
      rulesCapture={request,revision,sourceId,resolve,reject,timer};
      post(fullFoil,'mnc:foil-imprint',{cardId:sourceId,request,revision,raw:true,randomSeed,baseColor:'#526579'});
    });
  }
  function checkRulesRun(run,c){
    if(state!==run.project||R.linked(state)?.id!==run.masterId||R.copyForPack(state,c.rulesCopy.packId)!==c)
      throw Error('Rules project or pack plan changed. Completed captures are retained; reopen the editor.');
    if(foilRequest!==run.revision)throw Error('The selected Foil Lab card changed. Continue the run after reloading it.');
  }
  async function storeRulesAsset(run,c,payload,seen){
    if(payload.capture!=='texture'||!payload.recipe||typeof payload.image!=='string'||payload.image.length>5000000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(payload.image))throw Error('Foil Lab did not return a card-sized randomized PNG. Reload the suite.');
    checkRulesRun(run,c);
    const digest=await holoDigest(payload.image);
    if(seen.has(digest))return false;
    if(MNC_FOIL_IMPRINTS.list(c).length>=MNC_FOIL_IMPRINTS.LIMIT)throw Error(R.number(c,state)+' has too many imprint layers. Remove an unused layer first.');
    const name='Rules holo '+slug(c.id)+' '+Date.now()+' '+digest.slice(0,12)+'.png';
    let asset;
    if(window.MNC_DISK?.connected){
      const blob=await (await fetch(payload.image)).blob();
      asset=await window.MNC_DISK.upload(blob,name,'art');
    }else{
      asset={id:uniqueId('IMPRINT-',state.assets),title:'Rules holo · '+R.number(c,state),kind:'Foil imprint',originalFilename:name,dataURI:payload.image,w:CW,h:CH};
      state.assets.push(asset);
    }
    checkRulesRun(run,c);
    const saved=state.assets.find(a=>a.id===asset?.id);
    if(!saved)throw Error('The captured texture could not be found in the project.');
    saved.rulesHoloDigest=digest;
    MNC_FOIL_IMPRINTS.add(c,saved.id,{target:'background',capture:'texture',name:'Random holo · '+R.number(c,state),opacity:1});
    c.prismRecipe=payload.recipe;
    c.rulesCopy.independentHolo=true;
    seen.add(digest);
    return true;
  }
  async function generateRulesHolos(){
    if(rulesBatch||imprintPending||!foilWebgl)return;
    const source=loadedCard(),m=R?.master(state,source);
    if(!m||R.linked(state)!==m)return;
    let entries;
    try{
      if(R.packCopies(state,m).some(x=>!x.card))throw Error('Save the numbered rules copies in the rules editor first.');
      entries=R.batchPending(state,m);
      if(!entries.length)return;
    }catch(e){readyMessage('prism',e.message);return;}
    const run=rulesBatch={project:state,source,masterId:m.id,revision:foilRequest,stop:false,done:0};
    const seen=new Set(state.assets.map(a=>a.rulesHoloDigest).filter(Boolean));
    syncFoilActions();
    let failure='',unsaved=0;
    try{
      for(const {card:c} of entries){
        if(run.stop)break;
        checkRulesRun(run,c);
        readyMessage('prism','Generating '+R.number(c,state)+' · '+run.done+'/'+entries.length+' finished. Keep Foil Lab visible.');
        let stored=false;
        for(let attempt=0;attempt<3&&!stored;attempt++){
          const payload=await randomRulesCapture(run,c);
          stored=await storeRulesAsset(run,c,payload,seen);
        }
        if(!stored)throw Error('The randomizer returned duplicate textures three times. Try Generate missing holos again.');
        run.done++;unsaved++;
        // Local references are small; save each. Browser projects can be
        // large, so checkpoint every four images and at the end.
        if(window.MNC_DISK?.connected||unsaved>=4){
          if(!await saveImportedProject())throw Error('Project save failed. Export a backup before leaving.');
          unsaved=0;
        }
      }
    }catch(e){failure=e.message||String(e);}
    finally{
      if(unsaved&&state===run.project){
        try{if(!await saveImportedProject())failure=(failure?failure+' ':'')+'Project save failed. Export Project JSON.';}catch(e){failure=(failure?failure+' ':'')+e.message;}
      }
      rulesBatch=null;syncFoilActions();window.MNC_SET_ORGANIZER_UI?.refresh();
      readyMessage('prism',failure?'Stopped after '+run.done+'/'+entries.length+' captures. '+failure:
        run.stop?'Paused: '+run.done+'/'+entries.length+' new backgrounds saved. Generate missing holos to resume.':
        run.done+' unique rules backgrounds saved. Edit wording or inspect individual copies; then build print sheets.');
      if(!failure&&state===run.project&&activeTab==='prism')$('viewFoilImprint').hidden=!MNC_FOIL_IMPRINTS.latest(loadedCard());
    }
  }
  rulesBatchButton.onclick=()=>{void generateRulesHolos();};
  function syncFoilActions() {
    const card=loadedCard(),records=MNC_FOIL_IMPRINTS.list(card),latest=records.at(-1),on=latest&&!MNC_FOIL_IMPRINTS.hidden(card,latest.id);
    $('savePrismRecipe').disabled=!card||savePending;
    imprintButton.disabled=!card||!foilWebgl||!!imprintPending||records.length>=MNC_FOIL_IMPRINTS.LIMIT;
    imprintTarget.disabled=!card||!!imprintPending;
    imprintButton.textContent='Add holo imprint'+(records.length?' ('+records.length+' saved)':'');
    $('viewFoilImprint').hidden=$('removeFoilImprint').hidden=!latest;
    $('removeFoilImprint').disabled=!!imprintPending;
    $('removeFoilImprint').textContent='Latest holo: '+(on?'On':'Off');
    $('removeFoilImprint').setAttribute('aria-pressed',String(!!on));
    syncRulesActions();
  }

  async function sendCard() {
    if(!foilReady||rulesBatch)return;
    const c=cardById(controls.prism.value);
    if(!c)return;
    const snapshot=deep(c),revision=++foilRequest;let targetLayers=[];
    loadedFoilId='';syncFoilActions();
    readyMessage('prism','Loading '+snapshot.title+'…');
    try{
      const custom=useMask.checked&&MNC_MIRROR_MASK.hasMask(snapshot.mirrorMask);
      const ink=custom?null:channelCanvas(), background=channelCanvas(), text=channelCanvas();
      const onLayer=(id,canvas,lettering)=>{
        if(ink)cover(ink,canvas,!foilSurfaces.has(id));
        cover(background,canvas,id==='background');
        if(lettering!==canvas)cover(text,canvas,false);
        if(lettering)cover(text,lettering,true);
      };
      const [front,back,alpha]=await Promise.all([
        cardCanvas(snapshot,{onLayer,onLayout:ls=>{targetLayers=MNC_FOIL_IMPRINTS.targets(ls);},includeImprint:false}),backCanvas(),custom?MNC_MIRROR_MASK.render(snapshot):null
      ]);
      if(revision!==foilRequest)return;
      loadedTargets=targetLayers;
      const desired=requestedTarget?.cardId===snapshot.id?requestedTarget.target:targetByCard.get(snapshot.id)||(snapshot.family==='Season'||R?.is(snapshot)?'background':'coverage');
      dropDownOptions(imprintTarget,R?.is(snapshot)?[['background','Rules holo background']]:[['coverage','Lab coverage (as previewed)'],['free','New free layer'],...loadedTargets.map(l=>[l.id,l.label+(l.hidden?' (hidden)':'')])],
        R?.is(snapshot)?'background':['coverage','free',...loadedTargets.map(l=>l.id)].includes(desired)?desired:'coverage');
      if(requestedTarget?.cardId===snapshot.id)requestedTarget=null;
      targetByCard.set(snapshot.id,imprintTarget.value);
      const defaultRegion=custom?1:imprintTarget.value==='background'?4:snapshot.foilRecipe?.mask==='reverse'?2:snapshot.foilRecipe?.mask==='whole'?0:1;
      const initial=snapshot.family==='Season'||R?.is(snapshot)?{version:'prism-foil-lab-0.11',pattern:8,region:4,foil:.82,gold:0,contrast:1.1}:undefined;
      const recipe=custom&&snapshot.prismRecipe?{...snapshot.prismRecipe,region:1}:snapshot.prismRecipe||initial;
      const mask=alpha?MNC_MIRROR_MASK.coverage(alpha,{foil:true}).toDataURL('image/png'):foilMask(snapshot,ink);
      post(fullFoil,'mnc:foil-card',{id:snapshot.id,title:snapshot.title,revision,recipe,
        defaultRegion,front:front.toDataURL('image/png'),back:back.toDataURL('image/png'),mask,
        layers:foilLayerMask(background,text),mirror:custom,width:CW,height:CH});
    }catch(error){readyMessage('prism',error.message);}
  }

  $('sendFractalArt').onclick=()=>{fractalCardId=selected()?.sourceAssetId===controls.fractal.value?currentId:'';sendArt();};
  $('sendFoilCard').onclick=sendCard;
  function pickMask() {
    const card=cardById(controls.prism.value);
    const available=MNC_MIRROR_MASK.hasMask(card?.mirrorMask);
    $('foilFinishMaskRow').hidden=!available;
    useMask.checked=available;
    syncFoilActions();
  }
  controls.prism.onchange=pickMask;
  imprintTarget.onchange=()=>{const card=loadedCard();if(card)targetByCard.set(card.id,imprintTarget.value);};
  window.MNC_openFoilForLayer=(card,target='coverage')=>{if(!card||!cardById(card.id))return;requestedTarget={cardId:card.id,target};currentId=card.id;tab('prism');};
  useMask.onchange=sendCard;
  $('artToFractal').onclick=()=>{
    const c=selected();
    if(!c?.sourceAssetId)return;
    fractalCardId=c.id;
    tab('fractal');
    controls.fractal.value=c.sourceAssetId;
    sendArt();
  };
  $('savePrismRecipe').onclick=()=>{
    if(!foilReady||!loadedCard()||savePending)return;
    savePending=true;syncFoilActions();post(fullFoil,'mnc:foil-recipe');
  };

  imprintButton.onclick=()=>{
    const card=loadedCard();
    if(!card||!foilWebgl||imprintPending||rulesBatch)return;
    const request=++imprintRequest, revision=foilRequest;
    const selectedTarget=imprintTarget.value||'coverage',target=['coverage','free'].includes(selectedTarget)?'':selectedTarget;
    if(target&&!loadedTargets.some(l=>l.id===target)){readyMessage('prism','Load the card again before attaching to a layer.');return;}
    imprintPending={card,project:state,request,revision,target,capture:selectedTarget==='coverage'?'coverage':'texture',targetLabel:loadedTargets.find(l=>l.id===target)?.label||'Free layer'};
    syncFoilActions();
    readyMessage('prism','Capturing the pattern straight-on…');
    post(fullFoil,'mnc:foil-imprint',{cardId:card.id,request,revision,raw:imprintPending.capture==='texture',baseColor:imprintPending.target==='background'&&MNC_FRONT.hex(card.mainColor)?card.mainColor:'#303747'});
  };
  $('viewFoilImprint').onclick=()=>{
    const card=loadedCard();
    if(card){currentId=card.id;tab('layoutDesigner');window.MNC_openImprintLayer?.(MNC_FOIL_IMPRINTS.latest(card)?.id);}
  };
  $('removeFoilImprint').onclick=()=>{
    const card=loadedCard();
    if(!card||imprintPending)return;
    const r=MNC_FOIL_IMPRINTS.latest(card);if(!r)return;
    const show=MNC_FOIL_IMPRINTS.toggle(card,r.id);persist();syncFoilActions();
    readyMessage('prism',r.name+(show?' visible.':' hidden; click Latest holo to restore it.'));
  };

  async function saveImprint(payload) {
    const job=imprintPending;
    if(!job||job.saving||payload.request!==job.request||payload.revision!==job.revision||payload.cardId!==job.card.id)return;
    if(payload.type==='mnc:foil-imprint-error'){
      imprintPending=null;syncFoilActions();readyMessage('prism',payload.message);
      return;
    }
    job.saving=true;
    const {card}=job;
    try{
      if(state!==job.project||cardById(card.id)!==card)throw Error('The project changed; no imprint was attached.');
      if(typeof payload.image!=='string'||payload.image.length>5000000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(payload.image)){
        throw Error('Foil Lab did not return a card-sized PNG.');
      }
      const digest=R?.isCopy(card)?await holoDigest(payload.image):'';
      if(state!==job.project||cardById(card.id)!==card)throw Error('The project changed before the imprint could be attached.');
      const name='Foil imprint '+slug(card.id)+' '+Date.now()+'.png';
      let asset;
      if(window.MNC_DISK?.connected){
        const blob=await (await fetch(payload.image)).blob();
        asset=await window.MNC_DISK.upload(blob,name,'art');
      }else{
        asset={id:uniqueId('IMPRINT-',state.assets),title:'Foil imprint · '+card.title,kind:'Foil imprint',
          originalFilename:name,dataURI:payload.image,w:CW,h:CH};
        state.assets.push(asset);
      }
      if(state!==job.project||cardById(card.id)!==card||!asset?.id)throw Error('The card changed before the imprint could be attached.');
      if(job.capture==='texture'&&payload.capture!=='texture')throw Error('Foil Lab is out of date. Reload the suite before attaching a layer.');
      const record=MNC_FOIL_IMPRINTS.add(card,asset.id,{target:job.target,capture:job.capture,opacity:R?.is(card)&&job.target==='background'?1:undefined,name:'Holo '+(MNC_FOIL_IMPRINTS.list(card).length+1)});
      if(R?.isCopy(card)){
        const saved=state.assets.find(a=>a.id===asset.id);
        if(saved)saved.rulesHoloDigest=digest;
        card.rulesCopy.independentHolo=true;
      }
      if(payload.recipe)card.prismRecipe=payload.recipe;
      persist();
      readyMessage('prism',record.name+' added '+(job.target?'to '+job.targetLabel:'as a separate layer')+'. Existing artwork and earlier imprints are unchanged. Open View layers to edit the stack.');
    }catch(error){readyMessage('prism',error.message);}
    finally{imprintPending=null;syncFoilActions();}
  }

  function start(which) {
    if(!http){
      $(which==='fractal'?'fractalFileNotice':'foilFileNotice').hidden=false;
      return;
    }
    if(which==='fractal'){
      const previous=controls.fractal.value;
      dropDownOptions(controls.fractal,state.assets.map(a=>[a.id,a.title]),
        state.assets.some(a=>a.id===previous)?previous:selected()?.sourceAssetId||state.assets[0]?.id);
      if(!fullFractal.hasAttribute('src'))fullFractal.src='labs/fractal-lab.html?mnc=1&v=0.9.27';
      else if(fractalReady)post(fullFractal,'mnc:fractal-pause',{active:true});
    }else{
      dropDownOptions(controls.prism,state.cards.map(c=>[c.id,c.title]),currentId);
      pickMask();
      if(!fullFoil.hasAttribute('src'))fullFoil.src='labs/foil-lab.html?mnc=1&v=0.10.18';
      else if(foilReady){post(fullFoil,'mnc:foil-pause',{active:true});sendCard();}
    }
  }

  function receiveFractal(payload) {
    switch(payload.type){
      case 'mnc:fractal-ready':
        fractalReady=true;post(fullFractal,'mnc:fractal-pause',{active:activeTab==='fractal'});
        readyMessage('fractal',payload.webgl?'Choose artwork or work with a built-in study.':'WebGL is unavailable in this browser.');
        if(activeTab==='fractal')sendArt();
        break;
      case 'mnc:fractal-loaded':
        readyMessage('fractal',payload.title+(payload.webgl?' loaded':' · WebGL unavailable'));
        break;
      case 'mnc:open-foil': tab('prism');break;
      case 'mnc:fractal-pattern': {
        const source=cardById(fractalCardId);
        if(source?.sourceAssetId===payload.sourceAssetId)currentId=source.id;
        pendingPattern=payload.recipe;tab('prism');break;
      }
      case 'mnc:fractal-frame': {
        if(typeof payload.image!=='string'||!payload.image.startsWith('data:image/png;base64,'))return;
        const title='Fractal study · '+String(payload.title||'Untitled');
        const asset={id:uniqueId('ART-',state.assets),title,originalFilename:slug(title)+'.png',
          dataURI:payload.image,kind:'Fractal study',source:'Fractal Lab',sourceAssetId:payload.sourceAssetId||'',reviewStatus:'study',accent:'#a48b63'};
        state.assets.push(asset);persist();readyMessage('fractal',title+' saved to Artwork.');
        break;
      }
    }
  }

  function receiveFoil(payload) {
    switch(payload.type){
      case 'mnc:foil-ready':
        foilReady=true;
        post(fullFoil,'mnc:foil-pause',{active:activeTab==='prism'});
        if(activeTab==='prism')sendCard();
        break;
      case 'mnc:foil-loaded':
        if(payload.revision!==foilRequest)break;
        loadedFoilId=payload.cardId;
        foilWebgl=payload.webgl;
        syncFoilActions();
        readyMessage('prism',payload.title+(payload.webgl?' · Prism v0.11':' · 2D preview'));
        if(pendingPattern){
          post(fullFoil,'mnc:foil-pattern',{pattern:pendingPattern});
          pendingPattern=null;
        }
        break;
      case 'mnc:foil-pattern-applied':
        readyMessage('prism',payload.webgl?'Fractal pattern applied. Save the finish to keep it with this card.':'Fractal pattern loaded. WebGL is needed to preview it.');
        break;
      case 'mnc:foil-saved': {
        savePending=false;
        syncFoilActions();
        const card=cardById(payload.cardId);
        if(!card||!payload.recipe)return;
        card.prismRecipe=payload.recipe;persist();
        readyMessage('prism','Prism finish saved to '+card.title+'.');
        break;
      }
      case 'mnc:foil-imprinted':
      case 'mnc:foil-imprint-error': if(!settleRulesCapture(payload))saveImprint(payload);break;
      case 'mnc:foil-error': savePending=false;syncFoilActions();readyMessage('prism',payload.message);break;
    }
  }

  window.addEventListener('message',e=>{
    if(!http||e.origin!==location.origin||!e.data||typeof e.data.type!=='string')return;
    if(e.source===fullFractal.contentWindow)receiveFractal(e.data);
    if(e.source===fullFoil.contentWindow)receiveFoil(e.data);
  });
  const olderTab=window.MNC_tabChanged;
  window.MNC_tabChanged=name=>{
    if(rulesBatch&&name!=='prism')rulesBatch.stop=true;
    if(olderTab)olderTab(name);
    if(http&&fractalReady&&name!=='fractal')post(fullFractal,'mnc:fractal-pause',{active:false});
    if(http&&foilReady&&name!=='prism')post(fullFoil,'mnc:foil-pause',{active:false});
    if(name==='fractal'||name==='prism')start(name);
    if(name==='rules')window.MNC_renderGamePage();
    if(name==='viewer')window.MNC_renderCardView();
  };
  async function startProject(){
    document.body.inert=true;
    await window.MNC_DISK?.init();
    const restored=await initializeAutosave();
    if(!state.cards.some(inWorkingCatalog))$('cardScope').value='all';
    refreshAll();
    void window.MNC_PROJECT_MANAGER?.refresh();
    if(!restored&&!window.MNC_DISK?.hasSave&&storageMode!=='blocked'){persist();void writeAutosave();}
    document.body.inert=false;
  }
  startProject().catch(error=>{
    document.body.inert=false;
    $('saveStatus').textContent=error.message;
    refreshAll();
  });
})();
