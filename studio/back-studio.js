'use strict';

(() => {
  const backs=window.MNC_BACKS,preview=$('backPreview'),panel=$('backWorkspace');
  // Reuse original input controls; new effects inputs share the existing undo and autosave flow.
  const editor=$('backLayerEditor'),props=document.createElement('div'),effects=document.createElement('div'),tabs=document.createElement('div');
  props.id='backPropertiesFields';effects.id='backEffectsFields';effects.hidden=true;tabs.className='back-mode-tabs';
  const outline=$('backLayerOutline');
  while(editor.firstChild)props.append(editor.firstChild);
  tabs.innerHTML='<button id="backPropertiesTab" type="button" aria-pressed="true">Properties</button><button id="backEffectsTab" type="button" aria-pressed="false">Effects</button>';
  effects.innerHTML='<h4>Outline / border</h4><p class="muted tiny">Text and shape outline; image box border. Zero disables the border.</p><h4>Drop shadow</h4><label class="toggle"><input type="checkbox" data-back-layer="shadow"> Enable shadow</label><label class="label">Shadow color<input type="color" data-back-layer="shadowColor"></label><label class="label">Opacity<input type="range" data-back-layer="shadowOpacity" min="0" max="1" step=".01"></label><div class="pair"><label class="label">Blur (px)<input type="number" data-back-layer="shadowBlur" min="0" max="80"></label><label class="label">Offset X<input type="number" data-back-layer="shadowX" min="-100" max="100"></label><label class="label">Offset Y<input type="number" data-back-layer="shadowY" min="-100" max="100"></label></div>';
  effects.insertBefore(outline,effects.querySelectorAll('h4')[1]);
  const alignment=document.createElement('div');alignment.className='buttonbar';alignment.innerHTML='<button id="backCenterX" type="button">Center X</button><button id="backCenterY" type="button">Center Y</button>';props.prepend(alignment);
  editor.append(tabs,props,effects);
  const grouping=document.createElement('div');grouping.className='back-group-tools';grouping.innerHTML='<p id="backGroupStatus" class="muted tiny"></p><div class="buttonbar"><button id="backGroup" type="button">Group checked</button><button id="backUngroup" type="button">Ungroup</button><button id="backGroupSelect" type="button">Select group</button></div>';$('backLayerList').after(grouping);
  const baseTools=document.createElement('div');baseTools.className='back-base-tools';
  baseTools.innerHTML='<label class="label">Back base artwork<select id="backBaseAsset"></select></label><div class="buttonbar"><button id="backSetBase" type="button">Set as base image</button><button id="backNewBase" type="button">New back from image</button></div><p class="muted tiny">Uses existing Artwork library. Base images sit below other layers.</p>';
  $('backSelect').parentElement.after(baseTools);
  const lock=document.createElement('label');lock.className='toggle';lock.innerHTML='<input type="checkbox" data-back-layer="locked"> Lock position / size';props.prepend(lock);
  const nudge=document.createElement('div');nudge.className='buttonbar';nudge.innerHTML='<button type="button" data-nudge="-1,0" aria-label="Move left">←</button><button type="button" data-nudge="0,-1" aria-label="Move up">↑</button><button type="button" data-nudge="0,1" aria-label="Move down">↓</button><button type="button" data-nudge="1,0" aria-label="Move right">→</button><button type="button" data-size="-1">Size −</button><button type="button" data-size="1">Size +</button>';props.prepend(nudge);
  const mobile=document.createElement('div');mobile.className='back-mobile-tabs';mobile.innerHTML='<button type="button" data-back-pane="controls">Edit layers</button><button type="button" data-back-pane="drafts">Drafts / base art</button><button type="button" data-back-pane="focus">Full preview</button>';
  panel.querySelector('.back-proof').append(mobile);
  mobile.onclick=e=>{const pane=e.target.closest('[data-back-pane]')?.dataset.backPane;if(!pane)return;panel.dataset.mobilePane=panel.dataset.mobilePane==='focus'&&pane==='focus'?'controls':pane;syncMobile();};
  panel.dataset.mobilePane='controls';
  function syncMobile(){
    if(!matchMedia('(max-width:700px)').matches||activeTab!=='backs')return;
    const top=panel.getBoundingClientRect().top,available=Math.max(280,(window.visualViewport?.height||innerHeight)-Math.max(0,top)-8);
    panel.style.setProperty('--back-available',available+'px');
    for(const button of mobile.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.backPane===panel.dataset.mobilePane));
    mobile.querySelector('[data-back-pane="focus"]').textContent=panel.dataset.mobilePane==='focus'?'Back to editing':'Full preview';
  }
  window.addEventListener('resize',syncMobile);window.visualViewport?.addEventListener('resize',syncMobile);
  const projectFields=panel.querySelectorAll('[data-back-field]');
  const layerFields=panel.querySelectorAll('[data-back-layer]');
  const assetSelect=$('backLayerAsset');
  const status=$('backStatus');
  const undoStack=[],redoStack=[];
  let projectRef,selectedId='',drag=null,frame=0,updateFrame=0,turned=false;
  const checked=new Set();let inspectorMode='properties';
  const members=()=>backs.groupMembers(editDesign(),editLayer());

  const editDesign=()=>backs.byId(state,state.backEditingId);
  const editLayer=()=>editDesign()?.layers.find(layer=>layer.id===selectedId);
  const prettyValue=el=>el.type==='checkbox'?el.checked:
    ['range','number'].includes(el.type)?el.valueAsNumber:el.value;

  function putControl(el,value) {
    if(el.type==='checkbox')el.checked=!!value;
    else el.value=value??'';
  }

  function snapshot() {
    const {backDesigns,backEditingId,activeBackDesignId,backMode}=state;
    return deep({backDesigns,backEditingId,activeBackDesignId,backMode,selectedId});
  }

  function setHistoryButtons() {
    $('backUndo').disabled=!undoStack.length;
    $('backRedo').disabled=!redoStack.length;
  }

  function remember() {
    undoStack.push(snapshot());
    if(undoStack.length>60)undoStack.shift();
    redoStack.length=0;
    setHistoryButtons();
  }

  function restoreHistory(source,target) {
    if(!source.length)return;
    target.push(snapshot());
    const {selectedId:id,...properties}=source.pop();
    Object.assign(state,properties);
    selectedId=id;
    changed();
  }

  function editableInputs(fields,read,key) {
    for(const el of fields){
      const valueKey=el.dataset[key];
      el.addEventListener('input',()=>{
        const object=read();
        if(!object)return;
        if(object===editLayer()&&object.locked&&['x','y','w','h','rotation'].includes(valueKey)){putControl(el,object[valueKey]);return;}
        const value=prettyValue(el);
        if(Number.isNaN(value)||value===object[valueKey])return;
        const continuous=['range','number','color','text','textarea'].includes(el.type);
        if(!continuous||el.dataset.backChanging!=='true'){
          remember();
          if(continuous)el.dataset.backChanging='true';
        }
        const next=typeof value==='number'?clamp(value,el.min===''?-Infinity:Number(el.min),el.max===''?Infinity:Number(el.max)):value;
        if(object===editLayer()&&object.groupId&&['x','y'].includes(valueKey))backs.moveGroup(members(),valueKey==='x'?next-object.x:0,valueKey==='y'?next-object.y:0);
        else object[valueKey]=next;
        if(object===editDesign()&&['background','backgroundTo'].includes(valueKey))object.gradientMidpoint='';
        persist();
        if(valueKey==='name'){
          if(object===editDesign())updateDesignOptions();
          else renderLayers();
          updateActiveStatus();
        }else if(['visible','repeat','locked','shape'].includes(valueKey))renderLayers();
        updateControlsVisibility();
        queueRender();
      });
      for(const type of ['change','blur'])el.addEventListener(type,()=>{
        delete el.dataset.backChanging;
        const object=read();
        if(object&&el.type==='number')putControl(el,object[valueKey]);
      });
    }
  }

  function activeMessage() {
    const active=backs.active(state);
    if(state.backMode==='designed'&&active)return 'Set back in use · '+backs.name(active);
    if(state.backMode==='calibration')return 'Print mode · Calibration numbers';
    if(state.backMode==='custom'&&state.customBack)return 'Set back in use · Uploaded image';
    return 'Standard MNC back · Set back not selected';
  }

  function updateActiveStatus() {
    $('backActiveStatus').textContent=activeMessage();
    const current=editDesign();
    $('backUse').disabled=!current||state.backMode==='designed'&&state.activeBackDesignId===current.id;
  }

  function updateDesignOptions() {
    const choices=state.backDesigns.map(back=>[back.id,backs.name(back)]);
    dropDownOptions($('backSelect'),choices,editDesign()?.id||'');
  }

  function updateControlsVisibility() {
    const design=editDesign();
    if(!design)return;
    $('backGradientFields').hidden=design.fill!=='gradient';
    $('backPatternFields').hidden=design.pattern==='none';
    $('backBorderFields').hidden=design.border==='none';
    $('backInnerColor').hidden=design.border!=='double';
    const layer=editLayer();
    for(const section of panel.querySelectorAll('[data-back-kind]'))section.hidden=layer?.kind!==section.dataset.backKind;
    for(const input of layerFields)if(['x','y','w','h','rotation'].includes(input.dataset.backLayer))input.disabled=!!layer?.locked;
    for(const input of nudge.querySelectorAll('button'))input.disabled=!!layer?.locked;
    $('backCenterX').disabled=$('backCenterY').disabled=!!layer?.locked;
    $('backLayerOutline').hidden=false;props.hidden=inspectorMode!=='properties';effects.hidden=inspectorMode!=='effects';$('backPropertiesTab').setAttribute('aria-pressed',String(inspectorMode==='properties'));$('backEffectsTab').setAttribute('aria-pressed',String(inspectorMode==='effects'));
    $('backShapeRadiusField').hidden=layer?.shape!=='rounded';
    $('backSeparatePair').hidden=layer?.kind!=='shape'||!layer.repeat;
    $('backImageNotice').textContent=layer?.kind==='image'&&layer.assetId&&!window.MNC_backImageSource(layer,state)?
      'Image is unavailable. Choose a source or refresh project artwork.':'';
  }

  function renderLayers() {
    const design=editDesign(),layers=design?.layers??[];
    const list=$('backLayerList');
    list.replaceChildren();
    for(const id of [...checked])if(!layers.some(l=>l.id===id))checked.delete(id);
    for(const layer of layers.slice().reverse()){
      const row=document.createElement('div');
      row.className='back-layer-row';
      const mark=document.createElement('input');mark.type='checkbox';mark.checked=checked.has(layer.id);mark.setAttribute('aria-label','Select '+backs.layerName(layer)+' for grouping');mark.onchange=()=>{if(mark.checked)checked.add(layer.id);else checked.delete(layer.id);groupButtons();};
      const select=document.createElement('button');
      select.type='button';
      select.className='back-layer-select';
      select.setAttribute('aria-pressed',String(layer.id===selectedId));
      const title=document.createElement('strong');
      title.textContent=backs.layerName(layer);
      const details=document.createElement('span');
      details.textContent=[layer.kind==='shape'&&layer.name.trim()?backs.shapeNames[layer.shape]||'Shape':backs.layerKinds[layer.kind],layer.repeat?'180° pair':'',layer.groupId?'Group: '+(layer.groupName||layer.groupId):'',layer.baseArt?'Base': '',layer.locked?'Locked':'',layer.visible?'':'Hidden'].filter(Boolean).join(' · ');
      select.append(title,details);
      select.onclick=()=>selectLayer(layer.id);
      const visibility=document.createElement('button');
      visibility.type='button';
      visibility.textContent=layer.visible?'Hide':'Show';
      visibility.setAttribute('aria-label',(layer.visible?'Hide ':'Show ')+backs.layerName(layer));
      visibility.onclick=()=>{
        remember();
        layer.visible=!layer.visible;
        changed();
      };
      row.append(mark,select,visibility);
      list.append(row);
    }
    $('backEmptyLayers').hidden=!!layers.length;
    const index=layers.findIndex(layer=>layer.id===selectedId);
    $('backRaise').disabled=index<0||index===layers.length-1||!!layers[index]?.baseArt;
    $('backLower').disabled=index<1||!!layers[index-1]?.baseArt;
    $('backDuplicateLayer').disabled=$('backDeleteLayer').disabled=index<0;groupButtons();
  }

  function groupButtons(){
    const layer=editLayer();$('backGroup').disabled=checked.size<2;$('backUngroup').disabled=!layer?.groupId;$('backGroupSelect').disabled=!layer?.groupId;
    $('backGroupStatus').textContent=checked.size+' selected'+(layer?.groupId?' · '+(layer.groupName||'Group')+' ('+members().length+' layers)':'');
  }
  $('backGroup').onclick=()=>{
    const design=editDesign();if(!design||checked.size<2)return;
    if(design.layers.some(l=>checked.has(l.id)&&l.locked)){status.textContent='Unlock the selected layers before grouping.';return;}
    const name=prompt('Group name','Group');if(name===null)return;
    const ids=new Set(checked);for(const l of design.layers)if(ids.has(l.id)&&l.groupId)for(const m of backs.groupMembers(design,l))ids.add(m.id);
    remember();const id='G-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36));
    for(const l of design.layers)if(ids.has(l.id)){l.groupId=id;l.groupName=name.trim().slice(0,100)||'Group';}
    selectedId=design.layers.find(l=>ids.has(l.id))?.id||'';checked.clear();changed();
  };
  $('backUngroup').onclick=()=>{const list=members();if(!editLayer()?.groupId)return;remember();for(const l of list){l.groupId='';l.groupName='';}checked.clear();changed();};
  $('backGroupSelect').onclick=()=>{checked.clear();for(const l of members())checked.add(l.id);renderLayers();};
  $('backPropertiesTab').onclick=()=>{inspectorMode='properties';updateControlsVisibility();};
  $('backEffectsTab').onclick=()=>{inspectorMode='effects';updateControlsVisibility();};
  function alignGroup(axis){
    const list=members();if(!list.length||list.some(l=>l.locked))return;remember();
    const limits=list.map(l=>{const a=l.rotation*Math.PI/180,hx=(Math.abs(Math.cos(a))*l.w+Math.abs(Math.sin(a))*l.h*CH/CW)/2,hy=(Math.abs(Math.sin(a))*l.w*CW/CH+Math.abs(Math.cos(a))*l.h)/2;return axis==='x'?[l.x-hx,l.x+hx]:[l.y-hy,l.y+hy];});
    const delta=50-(Math.min(...limits.map(x=>x[0]))+Math.max(...limits.map(x=>x[1])))/2;
    backs.moveGroup(list,axis==='x'?delta:0,axis==='y'?delta:0);changed();
  }
  $('backCenterX').onclick=()=>alignGroup('x');$('backCenterY').onclick=()=>alignGroup('y');
  function syncLayerControls() {
    const layer=editLayer();
    $('backLayerEditor').hidden=!layer;
    if(!layer)return;
    const choices=[['','Choose an image'],...state.assets.map(asset=>[asset.id,asset.title||asset.originalFilename])];
    if(layer.assetId&&!choices.some(([id])=>id===layer.assetId))choices.push([layer.assetId,'Missing image']);
    dropDownOptions(assetSelect,choices,layer.assetId);
    for(const el of layerFields)putControl(el,layer[el.dataset.backLayer]);
    updateControlsVisibility();
  }

  function selectLayer(id) {
    if(id&&panel.dataset.mobilePane==='drafts'){panel.dataset.mobilePane='controls';syncMobile();}
    selectedId=id;
    renderLayers();
    syncLayerControls();
    queueRender();
  }

  function sync() {
    if(projectRef!==state){
      projectRef=state;
      undoStack.length=redoStack.length=0;
      selectedId='';checked.clear();
    }
    setHistoryButtons();
    const design=editDesign();
    if(!design&&panel.dataset.mobilePane==='controls')panel.dataset.mobilePane='drafts';
    $('backHasDesign').hidden=!design;
    $('backEmptyState').hidden=!!design;
    $('backDuplicate').disabled=$('backDelete').disabled=$('backExportPNG').disabled=$('backPreviewPrint').disabled=!design;
    updateDesignOptions();
    const baseSelect=$('backBaseAsset'),prior=baseSelect.value;
    dropDownOptions(baseSelect,[['','Choose artwork'],...state.assets.map(a=>[a.id,a.title||a.originalFilename||a.id])],design?.layers.find(l=>l.baseArt)?.assetId||prior);
    $('backSetBase').disabled=!design;
    updateActiveStatus();
    $('backStartUpload').hidden=!state.customBack;
    if(design)for(const el of projectFields)putControl(el,design[el.dataset.backField]);
    renderLayers();
    syncLayerControls();
    updateControlsVisibility();
    queueRender();requestAnimationFrame(syncMobile);
  }

  function changed() {
    persist();
    sync();
  }

  function uniqueName(base) {
    const used=new Set(state.backDesigns.map(back=>back.name.toLowerCase()));
    let name=base,index=2;
    while(used.has(name.toLowerCase()))name=base.slice(0,82)+' '+index++;
    return name;
  }

  function uploadedArtwork() {
    const existing=state.assets.find(asset=>asset.dataURI===state.customBack);
    if(existing)return existing.id;
    const id=uniqueId('ART-',state.assets);
    state.assets.push({id,title:'Uploaded back artwork',kind:'Imported artwork',
      source:'Print Sheets',dataURI:state.customBack});
    return id;
  }

  function createDesign(preset) {
    remember();
    const design=backs.newDesign(preset,uniqueId('BACK-',state.backDesigns),
      preset==='uploaded'?uploadedArtwork():'');
    design.name=uniqueName(design.name);
    state.backDesigns.push(design);
    state.backEditingId=design.id;
    selectedId='';
    panel.dataset.mobilePane='controls';
    status.textContent='Draft ready to edit.';
    changed();
    if(!matchMedia('(max-width:700px)').matches)$('backName').focus();
  }

  function useDesign(design) {
    if(state.backMode==='designed'&&state.activeBackDesignId===design.id)return;
    remember();
    state.activeBackDesignId=design.id;
    state.backMode='designed';
    status.textContent='Using '+backs.name(design)+' as the shared back for this project.';
    changed();
  }

  function addLayer(kind,assetId='') {
    const design=editDesign();
    if(!design)return null;
    const layer=backs.newLayer(kind,uniqueId('L-',design.layers));
    if(assetId)layer.assetId=assetId;
    design.layers.push(layer);
    selectedId=layer.id;
    return layer;
  }

  function moveLayer(step) {
    const layers=editDesign()?.layers;
    const index=layers?.findIndex(layer=>layer.id===selectedId);
    if(index==null||index<0||!layers[index+step]||layers[index].baseArt||layers[index+step].baseArt)return;
    remember();
    [layers[index],layers[index+step]]=[layers[index+step],layers[index]];
    changed();
  }

  function queueRender() {
    if(activeTab!=='backs')return;
    frame++;
    if(updateFrame)return;
    updateFrame=requestAnimationFrame(()=>{
      updateFrame=0;
      renderPreview(frame).catch(error=>{status.textContent=error.message;});
    });
  }

  async function renderPreview(stamp) {
    const design=editDesign(),project=state;
    const image=design?await window.MNC_renderBackDesign(deep(design),project):await backCanvas();
    if(stamp!==frame||activeTab!=='backs')return;
    const ctx=preview.getContext('2d');
    ctx.save();
    ctx.clearRect(0,0,CW,CH);
    if(turned){ctx.translate(CW,CH);ctx.rotate(Math.PI);}
    ctx.drawImage(image,0,0);
    if(design){window.MNC_backGuides(ctx,null,$('backSafeGuide').checked);for(const layer of members())window.MNC_backGuides(ctx,layer,false);}
    ctx.restore();
  }

  function pointer(event) {
    const rect=preview.getBoundingClientRect();
    const x=(event.clientX-rect.left)*CW/rect.width,y=(event.clientY-rect.top)*CH/rect.height;
    return turned?{x:CW-x,y:CH-y}:{x,y};
  }

  preview.addEventListener('pointerdown',event=>{
    const design=editDesign();
    if(event.button!==0||!design||drag)return;
    const point=pointer(event),hit=window.MNC_backHit(design,point.x,point.y);
    selectLayer(hit?.layer.id||'');
    if(!hit||members().some(l=>l.locked))return;
    drag={design,layer:hit.layer,turn:hit.turn,start:point,id:event.pointerId,
      x:hit.layer.x,y:hit.layer.y,original:members().map(layer=>({layer,x:layer.x,y:layer.y})),changed:false};
    preview.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  preview.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId||drag.design!==editDesign())return;
    const point=pointer(event),dir=drag.turn?-1:1;
    const x=Math.round(clamp(drag.x+dir*(point.x-drag.start.x)*100/CW,-50,150)*10)/10;
    const y=Math.round(clamp(drag.y+dir*(point.y-drag.start.y)*100/CH,-50,150)*10)/10;
    if(x===drag.layer.x&&y===drag.layer.y)return;
    if(!drag.changed){remember();drag.changed=true;}
    for(const p of drag.original)Object.assign(p.layer,{x:p.x,y:p.y});
    backs.moveGroup(drag.original.map(p=>p.layer),x-drag.x,y-drag.y);
    putControl($('backLayerX'),drag.layer.x);putControl($('backLayerY'),drag.layer.y);
    queueRender();
  });
  function endDrag(event) {
    if(!drag||drag.id!==event.pointerId)return;
    if(drag.changed)persist();
    drag=null;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(type,endDrag);

  $('backSelect').onchange=event=>{
    state.backEditingId=event.target.value;
    selectedId='';checked.clear();
    changed();
  };
  $('backStartBlank').onclick=()=>createDesign('blank');
  $('backStartLogo').onclick=()=>createDesign('standard');
  $('backStartUpload').onclick=()=>createDesign('uploaded');
  $('backUse').onclick=()=>{const design=editDesign();if(design)useDesign(design);};
  $('backSeparatePair').onclick=()=>{
    const design=editDesign(),layer=editLayer();
    if(!design||layer?.kind!=='shape'||!layer.repeat)return;
    remember();
    const copy=backs.separateShapePair(design,layer,uniqueId('L-',design.layers));
    if(!copy)return;
    // Select the physically lower shape so changing the bottom star is one step.
    selectedId=copy.y>=layer.y?copy.id:layer.id;
    checked.clear();
    status.textContent='Pair separated. The lower shape is selected; change its Shape independently.';
    changed();
  };
  $('backPreviewPrint').onclick=()=>{
    const design=editDesign();
    if(!design)return;
    tab('production');
    return window.MNC_showBackProof?.(state.backMode==='designed'&&state.activeBackDesignId===design.id?'':design.id);
  };
  $('backDuplicate').onclick=()=>{
    const source=editDesign();
    if(!source)return;
    remember();
    const design={...deep(source),id:uniqueId('BACK-',state.backDesigns),name:uniqueName(backs.name(source).slice(0,79)+' copy')};
    state.backDesigns.push(design);
    state.backEditingId=design.id;
    selectedId='';
    status.textContent='Draft copied.';
    changed();
  };
  $('backDelete').onclick=()=>{
    const design=editDesign();
    if(!design||!confirm('Delete '+backs.name(design)+'?'))return;
    remember();
    state.backDesigns=state.backDesigns.filter(back=>back!==design);
    if(state.activeBackDesignId===design.id){
      state.activeBackDesignId='';
      if(state.backMode==='designed')state.backMode='mnc';
    }
    state.backEditingId=backs.active(state)?.id||state.backDesigns[0]?.id||'';
    selectedId='';
    status.textContent='Back deleted. Undo is available.';
    changed();
  };
  $('backUndo').onclick=()=>restoreHistory(undoStack,redoStack);
  $('backRedo').onclick=()=>restoreHistory(redoStack,undoStack);
  $('backSafeGuide').onchange=queueRender;
  $('backTurn').onclick=()=>{
    turned=!turned;
    $('backTurn').setAttribute('aria-pressed',String(turned));
    queueRender();
  };
  $('backExportPNG').onclick=async()=>{
    const design=editDesign();
    if(!design)return;
    try{
      const rendered=await window.MNC_renderBackDesign(deep(design),state);
      canvasPNG(rendered,'MNC_Back_'+slug(backs.name(design))+'.png');
    }catch(error){status.textContent=error.message;}
  };
  for(const [id,kind] of [['backAddImage','image'],['backAddText','text'],['backAddShape','shape']]){
    $(id).onclick=()=>{
      if(!editDesign())return;
      remember();
      addLayer(kind);
      changed();
      $(kind==='image'?'backLayerAsset':kind==='text'?'backLayerText':'backShape').focus();
    };
  }
  $('backImageUpload').onchange=async event=>{
    const input=event.target,file=input.files[0],design=editDesign(),target=editLayer();
    if(!file||!design)return;
    input.disabled=true;
    status.textContent='Importing image…';
    try{
      const [id]=await importImages([file]);
      if(!id){status.textContent='Choose a supported image file.';return;}
      if(editDesign()!==design){status.textContent='Image added to Artwork.';return;}
      remember();
      if(target?.kind==='image'&&design.layers.includes(target)){
        target.assetId=id;
        selectedId=target.id;
      }else addLayer('image',id);
      status.textContent='Image added.';
      changed();
    }finally{input.disabled=false;input.value='';}
  };
  $('backRaise').onclick=()=>moveLayer(1);
  $('backLower').onclick=()=>moveLayer(-1);
  $('backDuplicateLayer').onclick=()=>{
    const source=editLayer(),layers=editDesign()?.layers;
    if(!source)return;
    remember();
    const copy={...deep(source),id:uniqueId('L-',layers),groupId:'',groupName:'',baseArt:false,locked:false,x:Math.min(150,source.x+4),y:Math.min(150,source.y+4)};
    layers.splice(layers.indexOf(source)+1,0,copy);
    selectedId=copy.id;
    changed();
  };
  $('backDeleteLayer').onclick=()=>{
    const source=editLayer(),layers=editDesign()?.layers;
    if(!source)return;
    remember();
    const index=layers.indexOf(source);
    layers.splice(index,1);
    selectedId=layers[Math.min(index,layers.length-1)]?.id||'';
    changed();
  };
  function setBase(id,create=false){
    const asset=state.assets.find(a=>a.id===id);if(!asset){status.textContent='Choose an artwork image first.';return;}
    if(projectRef!==state)sync();
    let design=editDesign();if(!design||create){
      remember();design=backs.newDesign('blank',uniqueId('BACK-',state.backDesigns));design.name=uniqueName(asset.title||'Image back');state.backDesigns.push(design);state.backEditingId=design.id;
    }else{if(design.layers.some(l=>l.baseArt)&&!confirm('Replace the base image? Other layers remain unchanged.'))return;remember();}
    const layer=backs.baseLayer(design,id,uniqueId('L-',design.layers));selectedId=layer.id;
    panel.dataset.mobilePane='controls';status.textContent='Base image ready. Use as set back when finished.';changed();
  }
  $('backSetBase').onclick=()=>setBase($('backBaseAsset').value);
  $('backNewBase').onclick=()=>setBase($('backBaseAsset').value,true);
  window.MNC_createImageBack=id=>{tab('backs');setBase(id,true);};
  nudge.onclick=e=>{
    const button=e.target.closest('button'),layer=editLayer();if(!button||!layer||layer.locked)return;
    if(button.dataset.nudge){const list=members();if(list.some(l=>l.locked))return;remember();const [dx,dy]=button.dataset.nudge.split(',').map(Number);backs.moveGroup(list,dx,dy);}
    else if(button.dataset.size){remember();const factor=button.dataset.size==='1'?1.03:1/1.03;layer.w=clamp(layer.w*factor,1,200);layer.h=clamp(layer.h*factor,1,200);}
    changed();
  };
  editableInputs(projectFields,editDesign,'backField');
  editableInputs(layerFields,editLayer,'backLayer');

  document.addEventListener('keydown',event=>{
    if(activeTab!=='backs'||event.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){
      event.preventDefault();
      if(event.shiftKey)restoreHistory(redoStack,undoStack);
      else restoreHistory(undoStack,redoStack);
    }
  });
  window.MNC_refreshBackDesigner=sync;
})();
