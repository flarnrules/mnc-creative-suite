'use strict';
/* MNC Card Lab v0.3. Standalone local HTML application; no server or external JS dependencies. */
const $=id=>document.getElementById(id);
const CW=750,CH=1050;
const deep=x=>JSON.parse(JSON.stringify(x));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const safe=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const ascii=s=>String(s||'').normalize('NFKD').replace(/[^\x20-\x7e]/g,'?');
const slug=s=>String(s||'file').replace(/[^a-z0-9_-]+/gi,'_').slice(0,70);
const storageKey = window.MNC_EDITION?.storageKey||'mnc-creative-suite-v09';
const cardSelectionKey=storageKey+':active-card';
const projectVersion=9;
const catalog = window.MNC_CATALOG;
const game = window.MNC_GAME;
const backs = window.MNC_BACKS;
const shapes = window.MNC_SHAPES;
const front = window.MNC_FRONT;
const newPrintSheet = (number, slots=[], cutMode='slit') => ({
  id:'S-'+String(number).padStart(2,'0'), finish:'Standard',cutMode:cutMode==='slit'?'slit':'gaps',
  slots:Array.from({length:8}, (_, i)=>slots[i]||'')
});
const baseDefaults = () => ({
  version:projectVersion, typeGlyphs:{},fractal:{sourceAssetId:game.ashArt.id,mode:'kaleido',folds:7,iterations:3,distortion:.36,preserve:.55,color:.72,zoom:1,rotation:0,duration:12},
  templates:[], cardShapes:[], villainSubtypes:[], cardAssemblies:[], assets:[deep(game.ashArt),...deep(window.MNC_STARTER_ASSETS)],
  cards:[deep(game.ashman),...deep(window.MNC_STARTER_CARDS)], sheets:[newPrintSheet(1,[game.ashman.id])],
  customBack:null,backMode:'mnc',backDesigns:[],activeBackDesignId:'',backEditingId:'',
  duplex:'mirrorColumns',includeFinishPreview:false,bleed:true,
  backOffsetX:0,backOffsetY:0,typeOverrides:{},setTotals:{},packPlan:null,catalogCollections:{},catalogFileName:''
});
function getDefaults() {
  const project=baseDefaults();
  const starter=window.MNC_CATALOG_STARTER;
  const result=starter?{...catalog.nextProject(project,catalog.plan(project,starter)),catalogFileName:'Starter catalog'}:project;
  MNC_SET_PLAN.restore(result);MNC_SYMBOLS.restore(result);MNC_TYPE_DESIGN.restore(result);MNC_ASSEMBLY.restore(result);
  return result;
}
function restoreProject(saved) {
  if (!Array.isArray(saved?.cards) || !Array.isArray(saved?.assets) || !Array.isArray(saved?.sheets)) {
    throw Error('The backup needs cards, artwork, and print sheets.');
  }
  for (const list of [saved.cards,saved.assets]) {
    const ids=list.map(item=>item?.id);
    if (ids.some(id=>typeof id!=='string'||!id) || new Set(ids).size!==ids.length) throw Error('Each card and artwork source must have a unique ID.');
  }
  if (saved.sheets.some(sheet=>!Array.isArray(sheet?.slots))) throw Error('Every print sheet needs a slot list.');
  const next={...baseDefaults(),...saved,version:Math.max(Number(saved.version)||0,projectVersion)};
  // Old projects used same-position backs; with landscape short-edge this
  // creates orphan faces on partial sheets. Preserve explicitly confirmed
  // manual layouts only. No card or queue data is changed.
  if(next.duplex==='same'&&saved.duplexConfirmed!==true){next.duplex='mirrorColumns';next.duplexMigrated=true;}
  if(!['same','mirrorColumns','mirrorRows','rotate'].includes(next.duplex))next.duplex='mirrorColumns';
  if (Number(saved.version||0)<7 && !next.cards.some(card=>card.id===game.ashman.id)) {
    const ashAsset=next.assets.find(asset=>asset.originalFilename?.toLowerCase()==='ashman.png');
    const sourceAssetId=ashAsset?.id || (next.assets.some(asset=>asset.id===game.ashArt.id) ? uniqueId('ART-',next.assets) : game.ashArt.id);
    if(!ashAsset)next.assets.unshift({...deep(game.ashArt),id:sourceAssetId});
    next.cards.unshift({...deep(game.ashman),sourceAssetId});
  }
  for(const key of ['typeOverrides','typeGlyphs','setTotals','catalogCollections']){
    if(!next[key]||typeof next[key]!=='object'||Array.isArray(next[key]))next[key]={};
  }
  // Older backups deliberately retain their original sheet spacing.
  next.sheets=next.sheets.map((sheet,index)=>({...newPrintSheet(index+1,sheet.slots,printCutMode(sheet)),finish:sheet.finish||'Standard',...(typeof sheet.holoGroup==='string'&&sheet.holoGroup?{holoGroup:sheet.holoGroup.slice(0,100)}:{})}));
  next.templates=Array.isArray(next.templates)?next.templates.filter(t=>typeof t?.id==='string'&&typeof t.name==='string'):[];
  next.cards=next.cards.map(value=>{
    const card={...MNC_CARD_METADATA.migrate(game.migrateCharacter(value),next.catalogCollections[value.collectionId])};
    if (card.frontLayout) card.frontLayout=front.settings(card.frontLayout);
    if (card.layoutDesign) card.layoutDesign=MNC_LAYOUT.normalize(card.layoutDesign);
    globalThis.MNC_FOIL_IMPRINTS?.restore(card);
    MNC_OUTER_BORDER.setJoin(card,card.joinedBorder);
    if (card.artCutout) card.artCutout=MNC_ART_CUTOUT.normalize(card.artCutout);
    if (card.mirrorMask) card.mirrorMask=MNC_MIRROR_MASK.normalize(card.mirrorMask);
    delete card.shapePreview;
    if(['Mega','Jupie Award'].includes(card.family))card.parentFamily=game.parentFamily(card.family);
    return card;
  });
  MNC_ASSEMBLY.restore(next);
  MNC_SET_PLAN.restore(next);
  MNC_SYMBOLS.restore(next);
  MNC_TYPE_DESIGN.restore(next);
  next.villainSubtypes=game.villainSubtypeOptions(next);
  shapes.restore(next);
  backs.restore(next);
  MNC_SET_ORGANIZER.restoreProjectSlots(next);
  return next;
}
let state=getDefaults();
let savedCardId='',legacyReadError=null;
try {
  const saved=localStorage.getItem(storageKey)||localStorage.getItem('mnc-creative-suite-v08')||localStorage.getItem('mnc-creative-suite-v07')||localStorage.getItem('mnc-creative-suite-v05')||localStorage.getItem('mnc-creative-suite-v04')||localStorage.getItem('mnc-card-lab-v03');
  if(saved) state=restoreProject(JSON.parse(saved));
  savedCardId=localStorage.getItem(cardSelectionKey)||'';
} catch(error) {legacyReadError=error;console.warn('Could not read legacy autosave',error);}
let currentId=state.cards.find(c=>c.id===savedCardId)?.id||state.cards.find(c=>c.id===game.ashman.id)?.id||state.cards.find(inWorkingCatalog)?.id||state.cards[0]?.id||null;
let activeTab='visualLanguage';
let pendingCardDesign=null;
const compactWorkspace=window.matchMedia?.('(max-width:700px), (max-width:1000px) and (max-height:600px) and (orientation:landscape)');
const fallbackImageData=window.MNC_IMAGE_DATA||{};
const imageCache=new Map();
const imageSizes=new Map();
function artById(id){return id?state.assets.find(x=>x.id===id):undefined}
function cardById(id){return id?state.cards.find(x=>x.id===id):undefined}
function assetURI(a){if(!a)return ''; if(a.dataURI)return a.dataURI;const key=a.file?.split('/').pop().split('-')[0];return a.file||fallbackImageData[key]}
function imgLoad(uri){if(!uri)return Promise.resolve(null);if(imageCache.has(uri))return imageCache.get(uri);const promise=new Promise(resolve=>{let im=new Image();im.onload=()=>{imageSizes.set(uri,{w:im.naturalWidth||im.width,h:im.naturalHeight||im.height});resolve(im);};im.onerror=()=>resolve(null);im.src=uri;});imageCache.set(uri,promise);return promise}
let activeProjectId='original',activeProjectName='Original workspace';
let saveTimer=null,storageMode='opening',saveRevision=0,savedRevision=0,saveInFlight=null,storageProblem=null;
function cardSaveStatus(message) {
  for(const id of ['cardSaveStatus','designSaveStatus']){
    const status=$(id);
    if(status&&status.textContent!==message)status.textContent=message;
  }
}
function browserSaveStatus(short,long=short){
  if(window.MNC_DISK?.connected)return;
  cardSaveStatus(short);
  if($('saveStatus'))$('saveStatus').textContent=long;
}
function storageErrorDetail(error=storageProblem){
  if(!error)return storageMode==='legacy'?'IndexedDB is unavailable in this browser.':'Project storage has not finished opening.';
  const detail=error.name==='QuotaExceededError'?'Browser storage is full. Free device space or export a backup.':(error.message||String(error));
  return (error.name&&error.name!=='Error'?error.name+': ':'')+detail;
}
function showStorageError(error){
  const detail=storageErrorDetail(error);
  // Local disk mode must not hide a failed browser project slot. Do not claim
  // an autosave succeeded, or save a fallback state over an unreadable project.
  cardSaveStatus('Not saved — export a project backup.');
  if($('saveStatus'))$('saveStatus').textContent='Autosave failed: '+detail+' Your current edits are still open; export JSON before leaving.';
  console.warn('Project autosave failed',error);
}
function showSaved(){
  browserSaveStatus('Saved in this browser',storageMode==='indexeddb'?'Project saved locally (IndexedDB): '+activeProjectName+'. Artwork and cards are included.':'Project saved in legacy browser storage.');
}
async function initializeAutosave(){
  browserSaveStatus('Opening saved project…');
  if(!globalThis.indexedDB){
    storageMode=legacyReadError?'blocked':'legacy';
    if(legacyReadError){storageProblem=legacyReadError;showStorageError(storageProblem);}
    return false;
  }
  try{
    const library=await MNC_PROJECT_LIBRARY.library(storageKey);
    activeProjectId=library.active;activeProjectName=library.slots.find(s=>s.id===activeProjectId).name;
    const record=await MNC_PROJECT_STORAGE.read(MNC_PROJECT_LIBRARY.slotKey(storageKey,activeProjectId));
    if(!record&&activeProjectId!=='original')throw Error('Active project snapshot is missing');
    if(record){
      // Never replace an unreadable database snapshot with defaults.
      const next=restoreProject(record.project);
      state=next;
      currentId=state.cards.find(c=>c.id===record.activeCardId)?.id||state.cards.find(c=>c.id===savedCardId)?.id||state.cards.find(inWorkingCatalog)?.id||state.cards[0]?.id||null;
      imageCache.clear();imageSizes.clear();
      storageMode='indexeddb';showSaved();return true;
    }
    if(legacyReadError){storageMode='blocked';storageProblem=legacyReadError;showStorageError(storageProblem);return false;}
    storageMode='indexeddb';
    return false;
  }catch(error){
    storageMode='blocked';storageProblem=error;showStorageError(error);return false;
  }
}
async function writeAutosave(){
  clearTimeout(saveTimer);saveTimer=null;
  if(storageMode==='opening')return false;
  if(storageMode==='blocked'){showStorageError(storageProblem);return false;}
  if(saveInFlight)return saveInFlight;
  const revision=saveRevision;
  const task=(async()=>{
    try{
      if(storageMode==='indexeddb'){
        await MNC_PROJECT_STORAGE.write(MNC_PROJECT_LIBRARY.slotKey(storageKey,activeProjectId),state,currentId);
      }else{
        localStorage.setItem(storageKey,JSON.stringify(state));
      }
      savedRevision=Math.max(savedRevision,revision);
      if(savedRevision===saveRevision)showSaved();
      return true;
    }catch(error){showStorageError(error);return false;}
    finally{window.MNC_DISK?.save();}
  })();
  saveInFlight=task;
  const success=await task;
  saveInFlight=null;
  // If another edit arrived during the transaction, write the latest snapshot.
  if(saveRevision>revision&&saveTimer===null)return writeAutosave();
  return success;
}
function persist(){
  saveRevision++;
  if(storageMode==='opening')return;
  clearTimeout(saveTimer);
  browserSaveStatus('Saving…');
  saveTimer=setTimeout(writeAutosave,250);
}
async function saveImportedProject(){
  // Never reset blocked storage and overwrite its unreadable active snapshot
  // just because an unrelated key can be read. New-project imports are isolated.
  if(storageMode==='blocked'){showStorageError(storageProblem);return false;}
  persist();
  if(saveInFlight)await saveInFlight;
  return writeAutosave();
}
function editCardFields(card,fields) {
  const assemblyBefore=state.cards.includes(card)&&MNC_ASSEMBLY.groupFor(state,card)?.kind==='mega'?deep(card):null;
  if(card.family==='Jupie Award'&&Object.hasOwn(fields,'film')&&!Object.hasOwn(fields,'episode')&&card.film!==fields.film){
    const matches=(globalThis.MNC_FILM_INDEX||[]).filter(entry=>entry.film===fields.film);
    fields={...fields,episode:matches.length===1?matches[0].episode:''};
  }
  Object.assign(card,fields);
  if(catalogCard(card))Object.assign(card.catalogEdits??={},fields);
  if(MNC_ASSEMBLY.filmKeys.some(key=>Object.hasOwn(fields,key)))MNC_ASSEMBLY.updateFilm(state,card,fields);
  if(assemblyBefore)MNC_ASSEMBLY.propagate(state,card,assemblyBefore);
}
function setCardArtwork(card,id) {
  const asset=artById(id);
  const fields={sourceAssetId:asset?.id||'',artworkFilename:asset?catalog.filenameFor(asset):''};
  if(MNC_ASSEMBLY.updateArtwork(state,card,fields))return;
  editCardFields(card,fields);
  card.artworkChosen=true;
  if(asset&&!game.isGameCard(card))card.accent=asset.accent||card.accent;
}
function setCardCrop(card,fields) {
  if(card.family==='Movie'&&(Object.hasOwn(fields,'panX')||Object.hasOwn(fields,'panY')))card.movieFreePan=true;
  if(!MNC_ASSEMBLY.updateArtwork(state,card,fields))Object.assign(card,fields);
}
window.addEventListener('pagehide',()=>{if(saveTimer!==null)void writeAutosave();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer!==null)void writeAutosave();});
window.addEventListener('beforeunload',event=>{if(saveRevision!==savedRevision){event.preventDefault();event.returnValue='';}});
function dl(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function downloadText(text,name,mime='text/plain'){dl(new Blob([text],{type:mime}),name)}
function canvasPNG(cv,name){cv.toBlob(blob=>{if(blob)dl(blob,name)},'image/png')}
function tab(name,options){
  if(activeTab==='layoutDesigner'&&name!=='layoutDesigner'&&window.MNC_closeLayoutTrace?.()===false)return;
  if(activeTab==='library'&&name!=='library')pendingCardDesign=null;
  activeTab=name;
  document.querySelectorAll('[data-tab]').forEach(button=>button.classList.toggle('active',button.dataset.tab===name));
  document.querySelectorAll('.page').forEach(page=>page.classList.toggle('active',page.id===name));
  const track=$('suiteTabs'), visible=track.querySelector('button.active');
  if(visible){
    const area=track.getBoundingClientRect(), item=visible.getBoundingClientRect();
    if(item.right>area.right)track.scrollLeft+=item.right-area.right;
    else if(item.left<area.left)track.scrollLeft+=item.left-area.left;
  }
  if(compactWorkspace?.matches)syncSuiteTool();
  if(name==='studio'){
    if(compactWorkspace?.matches)showStudioCards(options?.chooseCard===true||!cardById(currentId));
    refreshStudio();
  }
  if(name==='library'){refreshAssetsFilter();renderLibrary();}
  if(name==='layoutDesigner')window.MNC_refreshLayoutDesigner?.();
  if(name==='foil'){refreshFoilCardOptions();renderFoil();}
  if(name==='production')renderSheets();
  if(name==='backs')window.MNC_refreshBackDesigner?.();
  if(name==='shapes')window.MNC_refreshShapeDesigner?.();
  if(name==='mirror')window.MNC_refreshMirrorFinish?.();
  if(name==='setDesigner')window.MNC_refreshSetDesigner?.();
  if(name==='visualLanguage')window.MNC_refreshVisualLanguage?.(options);
  if(name==='typeDesigner')window.MNC_refreshTypeDesigner?.();
  if(name==='data')renderSummary();
  window.MNC_tabChanged?.(name);
}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>tab(btn.dataset.tab,btn.id==='openSavedCards'?{chooseCard:true}:undefined)));
function syncSuiteTool(){
  if(window.MNC_syncGroupedTools){window.MNC_syncGroupedTools(activeTab);return;}
  const items=Array.from($('suiteTabs').querySelectorAll('button[data-tab]'),button=>[button.dataset.tab,button.textContent.trim()]);
  if(!items.some(([id])=>id===activeTab)){
    const heading=$(activeTab)?.querySelector('h2');
    items.push([activeTab,heading?.textContent||activeTab]);
  }
  dropDownOptions($('suiteTool'),items,activeTab);
}
function showStudioCards(open){
  $('studio').dataset.choosingCard=String(open);
  $('studioToggleCards').setAttribute('aria-expanded',String(open));
  $('studioToggleCards').textContent=open?'Edit card':'Saved cards';
}
if(compactWorkspace){
  const syncCompactWorkspace=()=>{if(compactWorkspace.matches)syncSuiteTool();};
  compactWorkspace.addEventListener('change',syncCompactWorkspace);
  syncCompactWorkspace();
  $('suiteTool').onchange=event=>{
    const next=event.target.value;
    if(next==='projectHome'){window.MNC_openProjectHome?.();event.target.value=activeTab;return;}
    if(next!==activeTab)tab(next);
    event.target.value=activeTab;
  };
  $('studioToggleCards').onclick=()=>showStudioCards($('studio').dataset.choosingCard!=='true');
  const viewport=window.visualViewport;
  if(viewport){
    const fitVisualViewport=()=>{
      const keyboard=compactWorkspace.matches&&viewport.scale===1&&viewport.height+16<document.documentElement.clientHeight;
      if(keyboard)document.body.style.setProperty('--mobile-height',`${Math.floor(viewport.height)}px`);
      else document.body.style.removeProperty('--mobile-height');
    };
    viewport.addEventListener('resize',fitVisualViewport);
    compactWorkspace.addEventListener('change',fitVisualViewport);
    fitVisualViewport();
  }
}
{
 const tray=$('suiteTray'), button=$('suiteTrayToggle'), key='mnc-suite-header-open';
 function show(open){
   tray.hidden=!open;
   button.setAttribute('aria-expanded',String(open));
   button.title=open?'Hide suite header':'Show suite header';
 }
 try{show(localStorage.getItem(key)==='true');}catch{show(false);}
 button.onclick=()=>{
   const open=tray.hidden;
   show(open);
   try{localStorage.setItem(key,String(open));}catch{}
 };
}
function uniqueId(prefix,existing){let i=1;while(existing.some(x=>x.id===`${prefix}${String(i).padStart(3,'0')}`))i++;return `${prefix}${String(i).padStart(3,'0')}`}
function catalogCard(card) {
  return Boolean(card?.catalogId&&!card.catalogUnlisted);
}
function inWorkingCatalog(card) {
  return Boolean(card&&!card.catalogUnlisted&&(catalogCard(card)||game.isGameCard(card)||['Movie','Season'].includes(card.family)));
}
function collectionFor(card) {
  return catalogCard(card)?state.catalogCollections?.[card.collectionId]:undefined;
}
function dropDownOptions(select,items,value){select.innerHTML='';for(const [v,t] of items){let op=document.createElement('option');op.value=v;op.textContent=t;select.append(op)}if(value!=null)select.value=value}

const presetAppearanceFields=[
  'fit','zoom','panX','panY','accent','useTypeColor','surface','mainColor','backgroundLightness','frameColor','borderColor',
  'frameStyle','frameWidth','frameRadius','cutRadius','artHeight','artInset','filmTheme','nameplatePreset','fontId','glyphSeed','glyphVariantMode',
  'showIcons','showMatchupNames','showTiming','showPower','showQuote','showStats','episodeBadge','setGlyph','setGlyphAsset',
  'typeIconGlyph','typeIconAsset','typeSymbol','collectionSymbol','typeSymbolMode','collectionSymbolMode','collectionFooterMode',
  'artworkProfile','overlayAssetId','overlayOpacity','foilRecipe','prismRecipe'
];

function designPreset(c,id,name,{typeDefaultFor}={}) {
  const appearance=Object.fromEntries(presetAppearanceFields.map(key=>[key,c[key]??null]));
  appearance.setGlyph=c.setGlyph??collectionFor(c)?.glyph??(game.isGameCard(c)?'✦':'');
  appearance.setGlyphAsset=c.setGlyphAsset||'';
  appearance.typeIconGlyph=MNC_CARD_METADATA.customIcon(c)||null;
  appearance.collectionFooterMode=front.footerMode(c);
  for(const [place,key] of [['type','typeSymbol'],['collection','collectionSymbol']]){
    const mode=MNC_SYMBOLS.cardMode(c,place);
    appearance[key+'Mode']=mode;
    appearance[key]=mode==='custom'?MNC_SYMBOLS.cardSymbol(state,c,place).symbol:null;
  }
  const frontLayout=typeDefaultFor?front.settings(front.values({...c,collectionFooterMode:'custom'})):c.frontLayout||null;
  if(typeDefaultFor&&frontLayout.text.matchLabel){
    const heading=frontLayout.text.matchLabel;
    for(const key of ['font','style','size','color']){
      if(!Object.hasOwn(c.frontLayout?.text?.matchLabel||{},key))delete heading[key];
    }
    if(!Object.keys(heading).length)delete frontLayout.text.matchLabel;
  }
  return deep({
    id,name,template:c.template,typeDefaultFor,symbolSnapshot:true,designFamily:c.family,designType:MNC_SET_PLAN.profileFor(c),
    titlePosition:c.titlePosition||[.075,.075],creditPosition:c.creditPosition||[.07,.958],
    microPosition:c.microPosition||[.93,.958],layers:c.layers||[],useHandGlyphs:!!c.useHandGlyphs,
    artWindow:c.artWindow||{x:.07,y:.14,w:.86,h:.52},artShape:c.artShape||'rounded',
    artBorder:c.artBorder||'solid',artRadius:c.artRadius??24,nameplate:c.nameplate||'solid',
    artShapeId:c.artShapeId||'',nameplateShapeId:c.nameplateShapeId||'',
    frontLayout,
    layoutDesign:MNC_FOIL_IMPRINTS.withoutImprints(c.layoutDesign)||null,
    appearance
  });
}

function writeDesignPreset(template) {
  const index=state.templates.findIndex(entry=>entry.id===template.id);
  if(index>=0)state.templates[index]=template;
  else state.templates.push(template);
  renderTemplateOptions(template.id);
  persist();
}

function saveDesignPreset(c,{defaultName,name:enteredName,id}={}) {
  const name=(enteredName??prompt('Name this layout preset:',defaultName||(c.title||'Untitled')+' layout'))?.trim();
  if(!name)return;
  const original=id&&state.templates.find(t=>t.id===id);
  const collision=state.templates.find(t=>!t.typeDefaultFor&&t.id!==id&&t.name.toLowerCase()===name.toLowerCase());
  if(collision&&(original||!confirm('Replace the design “'+collision.name+'”?')))return;
  const template=designPreset(c,original?.id||collision?.id||uniqueId('LAY-',state.templates),name,{typeDefaultFor:original?.typeDefaultFor});
  writeDesignPreset(template);
  $('presetStatus').textContent='Saved design “'+name+'”.';
  return template;
}

function applyDesignPreset(c,t,{refresh=true}={}) {
  const gameTemplate=['Game Frame','Game Full Art'].includes(t.template);
  if(gameTemplate&&!game.role(c)){alert('Choose a playable card role to use this layout.');return false;}
  const footerMode=front.footerMode(c);
  const keepSharedFooter=footerMode==='character'||footerMode==='shared'&&state.sharedFooter.useForNewCards;
  if(gameTemplate&&!game.isGameCard(c))window.MNC_enableGameFrame?.(c);
  Object.assign(c,{
    template:t.template,titlePosition:deep(t.titlePosition||[.075,.075]),
    creditPosition:deep(t.creditPosition||[.07,.958]),microPosition:deep(t.microPosition||[.93,.958]),
    useHandGlyphs:!!t.useHandGlyphs,artWindow:deep(t.artWindow||{x:.07,y:.14,w:.86,h:.52}),
    artShape:t.artShape||'rounded',artBorder:t.artBorder||'solid',artRadius:t.artRadius??24,
    nameplate:t.nameplate||'solid',artShapeId:t.artShapeId||'',nameplateShapeId:t.nameplateShapeId||''
  });
  if(t.layers)c.layers=deep(t.layers);
  if(t.frontLayout)c.frontLayout=front.settings(t.frontLayout);
  else delete c.frontLayout;
  const nextLayout=MNC_FOIL_IMPRINTS.withImprints(c,t.layoutDesign?MNC_LAYOUT.normalize(t.layoutDesign):undefined);
  if(nextLayout)c.layoutDesign=nextLayout;else delete c.layoutDesign;
  if(t.appearance){
    for(const key of presetAppearanceFields){
      if(!Object.hasOwn(t.appearance,key))continue;
      if(c.assemblyId&&MNC_ASSEMBLY.cropKeys.includes(key))continue;
      if(key==='collectionFooterMode'&&keepSharedFooter)continue;
      const value=t.appearance[key];
      if(['typeIconGlyph','typeIconAsset','typeSymbol','collectionSymbol','typeSymbolMode','collectionSymbolMode'].includes(key)){
        if(value!==null||t.symbolSnapshot&&['typeSymbol','collectionSymbol'].includes(key))editCardFields(c,{[key]:value});
      }
      else if(['setGlyph','setGlyphAsset','episodeBadge'].includes(key))editCardFields(c,{[key]:value??''});
      else if(value===null)delete c[key];
      else c[key]=deep(value);
    }
    if(c.family!=='Character'&&!Object.hasOwn(t.appearance,'typeIconGlyph')){
      const legacyIcon=MNC_CARD_METADATA.customIcon(t.appearance);
      if(legacyIcon)editCardFields(c,{typeIconGlyph:legacyIcon,typeIconAsset:''});
    }
  }else{
    if(t.gameLayout)Object.assign(c,deep(t.gameLayout));
    if(!catalogCard(c)){
      c.effectText=t.effectText||c.effectText||'';
      c.subtype=t.subtype||c.subtype||'';
    }
  }
  MNC_ASSEMBLY.applyToCard(state,c);
  if(refresh){
    persist();refreshStudio();
    $('presetStatus').textContent='Applied '+t.name+' to '+c.title+'.'+
      (t.appearance?'':' Save this preset again to include the current set icon.');
  }
  return true;
}

function designProfileIds(card,id=MNC_SET_PLAN.profileFor(card)){
  if(card.family!=='Character')return [id];
  return [...new Set(['character',...(game.categoryFor(card.characterCategory)?.id==='creature'?['creature']:[]),id].filter(Boolean))];
}

function designFitsFamily(design,family){
  return !!design&&!!family&&(!['Game Frame','Game Full Art'].includes(design.template)||Object.hasOwn(game.roles,family));
}

function playableDesignType(id){
  const profile=MNC_SET_PLAN.profile(id);
  return id==='creature'?{...profile,family:'Character',category:'Creature'}:id==='character'?{...profile,family:'Character'}:profile;
}

function designPreviewContext(design,previewType){
  const profile=playableDesignType(previewType||design?.designType);
  if(profile?.family&&(!design||designFitsFamily(design,profile.family)))return {profile,family:profile.family};
  const family=design?.designFamily||(design?.template==='Archive'?'Archive':'Character');
  const fallback=family==='Character'?playableDesignType('hero'):MNC_TYPE_DESIGN.profiles().find(type=>type.family===family);
  return {profile:fallback,family};
}

function typeDesignVariants(id){
  const profile=playableDesignType(id),setting=state.visualLanguage.profiles[id];
  if(!profile||!setting)return [];
  return (setting.variantIds||[]).map(key=>state.templates.find(design=>design.id===key))
    .filter(design=>designFitsFamily(design,profile.family)&&design.id!==setting.presetId);
}

function assignDesign(design,typeId,assignment){
  const profile=playableDesignType(typeId),setting=state.visualLanguage.profiles[typeId];
  if(!setting||!state.typeDesigns.profiles[typeId]||!designFitsFamily(design,profile?.family))return false;
  const variants=setting.variantIds??=[];
  if(assignment==='default'){
    if(setting.presetId===design.id)return true;
    if(setting.presetId&&state.templates.some(item=>item.id===setting.presetId))variants.push(setting.presetId);
    setting.presetId=design.id;
    setting.palette={};
    setting.border=null;
  }else if(assignment==='variant'){
    if(setting.presetId===design.id)return true;
    variants.push(design.id);
  }else return false;
  setting.variantIds=[...new Set(variants)].filter(id=>id!==setting.presetId);
  persist();
  return true;
}

function typeDesignPreset(card,id=MNC_SET_PLAN.profileFor(card)){
  const profiles=state.visualLanguage?.profiles||{};
  const presetId=designProfileIds(card,id).reverse().map(key=>profiles[key]?.presetId).find(Boolean);
  return state.templates.find(item=>item.id===presetId);
}

function applyTypeDesignPreset(card,id=MNC_SET_PLAN.profileFor(card),{followSymbols=false,designId}={}){
  const chosen=state.templates.find(item=>designId&&item.id===designId);
  const variant=designFitsFamily(chosen,card.family);
  const preset=variant?chosen:typeDesignPreset(card,id);
  const compatible=designFitsFamily(preset,card.family);
  if(compatible)applyDesignPreset(card,preset,{refresh:false});
  const profiles=variant?[]:designProfileIds(card,id).map(key=>state.visualLanguage.profiles[key]);
  const border=profiles.map(profile=>profile?.border).filter(Boolean).at(-1);
  if(border)MNC_OUTER_BORDER.applyStandard(card,border);
  const palette=Object.assign({},...profiles.map(profile=>profile?.palette));
  MNC_TYPE_DESIGN.applyPalette(card,palette);
  if(followSymbols||compatible&&!preset.symbolSnapshot){
    editCardFields(card,{typeSymbol:null,collectionSymbol:null,typeSymbolMode:'standard',collectionSymbolMode:'standard'});
  }
  MNC_ASSEMBLY.applyToCard(state,card);
  return !!compatible||!!border||Object.keys(palette).length>0;
}

function applyStartingDesign(card,id,designId){
  const mode=front.startingFooterMode(state,card);
  card.collectionFooterMode='shared';
  MNC_OUTER_BORDER.applyStartingBand(card);
  applyTypeDesignPreset(card,id,{designId});
  const footer=front.footerSettingsFor(state,mode);
  if(front.footerMode(card)!=='custom'||footer.useForNewCards)card.collectionFooterMode=mode;
  if(footer.newCardPolicy&&!footer.useForNewCards&&front.usesSharedFooter(card))front.setFooterMode(card,'custom',{copyShared:true});
}

const cardTypeDefaultLayout=['template','titlePosition','creditPosition','microPosition','layers','useHandGlyphs',
  'artWindow','artShape','artBorder','artRadius','nameplate','artShapeId','nameplateShapeId','frontLayout','layoutDesign'];
const cardTypeDefaultAppearance=presetAppearanceFields.filter(key=>!['fit','zoom','panX','panY',
  'showTiming','showPower','showQuote','episodeBadge','overlayAssetId','overlayOpacity','foilRecipe','prismRecipe'].includes(key));

function cardTypeDefault(card){
  const profile=playableDesignType(MNC_SET_PLAN.profileFor(card));
  return profile&&profile.family===card?.family?profile:null;
}

function typeDefaultEdits(card){
  const profile=cardTypeDefault(card);
  if(!profile)return [];
  const draft=cardDraft(card.sourceAssetId,card.family,profile);
  const preset=designPreset(draft,'','');
  const edits=[];
  const catalogEdits=card.catalogEdits&&{...card.catalogEdits};
  function record(key,value){
    const previous=card[key];
    if(JSON.stringify(previous)!==JSON.stringify(value))edits.push({key,before:previous===undefined?undefined:deep(previous),after:value});
  }
  for(const [fields,source] of [[cardTypeDefaultLayout,preset],[cardTypeDefaultAppearance,preset.appearance]]){
    for(const key of fields){
      const value=key==='layoutDesign'?MNC_FOIL_IMPRINTS.withImprints(card,source[key]):source[key]??undefined;
      record(key,value);
      if(catalogEdits&&Object.hasOwn(catalogEdits,key)){
        if(value===undefined)delete catalogEdits[key];
        else catalogEdits[key]=value;
      }
    }
  }
  if(catalogEdits)record('catalogEdits',catalogEdits);
  return edits;
}

function writeTypeDefaultEdits(card,edits,direction){
  for(const edit of edits){
    const value=edit[direction];
    if(value===undefined)delete card[edit.key];
    else card[edit.key]=deep(value);
  }
  MNC_ASSEMBLY.applyToCard(state,card);
}

function captureTypeDesign(card,id){
  const setting=state.visualLanguage.profiles[id],type=MNC_SET_PLAN.profile(id);
  if(!setting||!type||!MNC_TYPE_DESIGN.matching(card,id))return null;
  const previous=state.templates.find(item=>item.id===setting.presetId&&item.typeDefaultFor===id);
  const template=designPreset(card,previous?.id||uniqueId('LAY-',state.templates),type.name+' · starting layout',{typeDefaultFor:id});
  setting.palette={};
  setting.border=null;
  if(setting.presetId&&setting.presetId!==template.id&&state.templates.some(item=>item.id===setting.presetId)){
    setting.variantIds=[...new Set([...(setting.variantIds||[]),setting.presetId])];
  }
  setting.presetId=template.id;
  writeDesignPreset(template);
  return template;
}

function attachListeners(){
 $('catalogStarterLink').hidden=!window.MNC_EDITION?.starterWorkbook;
 $('assetSearch').oninput=renderLibrary;$('assetFilter').onchange=renderLibrary;
 $('artworkWithoutImage').onclick=()=>finishCardArtwork();
 $('newArtwork').addEventListener('change', async e=>{const fs=[...e.target.files];await importImages(fs);e.target.value=''});
 $('cardSearch').oninput=renderCardList; $('cardScope').onchange=renderCardList;
 $('addCard').onclick=()=>openCardDesigns();
 $('cloneCard').onclick=duplicateCard;
 $('saveCardPNG').onclick=async()=>{
   const c=cardById(currentId);
   if(!c)return;
   const canvas=await cardCanvas(deep(c),{rounded:true});
   canvasPNG(canvas,slug(c.id)+'_'+slug(c.title)+'.png');
 };
 $('pngBack').onclick=async()=>{
   const design=state.backMode==='designed'?backs.active(state):null;
   const cv=await backCanvas();
   canvasPNG(cv,'MNC_Back_'+slug(design?backs.name(design):state.backMode)+'.png');
 };
 $('saveTemplate').onclick=()=>{const c=cardById(currentId);if(c)saveDesignPreset(c);};
 $('layoutPresets').onchange=event=>{$('applyTemplate').disabled=!event.target.value||!cardById(currentId);};
 $('applyTemplate').onclick=()=>{
   const c=cardById(currentId), t=(state.templates||[]).find(layout=>layout.id===$('layoutPresets').value);
   if(t&&c)applyDesignPreset(c,t);
 };
 $('resetTextPositions').onclick=()=>{const c=cardById(currentId);if(!c)return;c.titlePosition=[.075,.075];c.creditPosition=[.07,.958];c.microPosition=[.93,.958];persist();refreshStudio()};
 $('useArt').onclick=()=>tab('library');
 const cardFields=['title','family','rarity','symbols','artist','lore','template','fit','zoom','panX','panY','tags','showStats'];
 const linkedFields=new Set(['title','family','rarity','lore']);
 for(const key of cardFields){
   const el=$('c_'+key);
   const event=['zoom','panX','panY','title','artist','lore'].includes(key)?'input':'change';
   el.addEventListener(event,()=>{
     const c=cardById(currentId);
     if(!c)return;
     const assemblyBefore=MNC_ASSEMBLY.groupFor(state,c)?.kind==='mega'?deep(c):null;
     const value=key==='tags'?el.value.split(',').map(x=>x.trim()).filter(Boolean):
       key==='showStats'?el.checked:['zoom','panX','panY'].includes(key)?Number(el.value):el.value;
     if(key==='artist'){
       const [first='',...last]=value.trim().split(/\s+/);
       const metadata=MNC_CARD_METADATA;
       const legacy=metadata.creditType(c)==='Actor';
       const actor=legacy?{actorCredit:metadata.attribution(c).actor,creditType:'Art'}:{};
       editCardFields(c,{artist:value,artistFirst:first,artistLast:last.join(' '),...actor});
       $('artistFirst').value=c.artistFirst;
       $('artistLast').value=c.artistLast;
       $('gameCreditFields').hidden=false;
     }else if(linkedFields.has(key))editCardFields(c,{[key]:value});
     else if(MNC_ASSEMBLY.cropKeys.includes(key))setCardCrop(c,{[key]:value});
     else c[key]=value;
     if(key==='lore')editCardFields(c,{quote:c.lore});
     if(key==='family'){
       c.parentFamily=game.parentFamily(c.family);
       if(c.family==='Season'&&!c.seasonNumber)MNC_SEASON_CARD.init(c,1,{rename:false});
       if(['Mega','Jupie Award'].includes(c.family)){
         const defaults=game.newFields(c.family);
         // A deliberate role change enables the new role without silently
         // creating or renumbering companion cards.
         for(const [field,base] of Object.entries(defaults))if(c[field]===undefined)c[field]=base;
         if(c.family==='Mega'&&!c.assemblyId){c.template='Game Full Art';c.artworkProfile='full';c.artBorder='none';c.artShape='square';}
         if(!game.isGameCard(c))c.template=defaults.template;
         if(!game.roles[c.family].timing.includes(c.timing))c.timing=defaults.timing;
       }
       if(game.role(c)&&game.isGameCard(c))game.changeRole(c,c.family);
       if(!game.role(c)&&['Game Frame','Game Full Art'].includes(c.template))c.template='Standard';
       if(catalogCard(c))editCardFields(c,{timing:c.timing||''});
     }
     if(key==='template'&&['Game Frame','Game Full Art'].includes(c.template)){
       if(!game.role(c))c.template='Standard';
       else window.MNC_enableGameFrame?.(c);
     }
     if(assemblyBefore)MNC_ASSEMBLY.propagate(state,c,assemblyBefore);
     persist();
     if(['family','template'].includes(key))refreshStudio();
     else {
       if(key==='title'){setPreviewTitle(c);window.MNC_syncTypeIcon?.(c);}
       window.MNC_updateCatalogCardLabel?.(c);drawStudioPreview();renderCardList();
     }
   });
 }
 $('c_overlayAssetId').onchange=()=>{let c=cardById(currentId);c.overlayAssetId=$('c_overlayAssetId').value;persist();drawStudioPreview()};
 $('c_overlayOpacity').oninput=()=>{let c=cardById(currentId);c.overlayOpacity=+$('c_overlayOpacity').value;persist();drawStudioPreview()};
 $('c_asset').onchange=()=>{let c=cardById(currentId);if(!c)return;setCardArtwork(c,$('c_asset').value);persist();refreshStudio()};
 $('c_accent').oninput=()=>{let c=cardById(currentId);c.accent=$('c_accent').value;persist();drawStudioPreview()};
 for(const k of ['presence','influence','chaos','hp','attack','defense'])$('c_'+k).oninput=e=>{let c=cardById(currentId);c.gameData??={};c.gameData[k]=Number(e.target.value)||0;persist();drawStudioPreview()};
 $('foilCard').onchange=()=>{currentId=$('foilCard').value;populateFoil();renderFoil()};
 for(const k of ['Mode','Mask','Strength','Scale','Angle'])$('foil'+k).addEventListener('input',renderFoil);
 $('foilApply').onclick=()=>{let c=cardById($('foilCard').value);if(!c)return;c.foilRecipe=readFoil();persist();alert('Foil recipe stored with '+c.id+' (artwork itself is unchanged).')};
 $('foilExport').onclick=()=>downloadText(JSON.stringify({cardId:$('foilCard').value,recipe:readFoil()},null,2),'mnc_foil_recipe.json','application/json');
 $('foilPNG').onclick=async()=>{const c=cardById($('foilCard').value);if(!c)return;canvasPNG(await cardCanvas(deep(c),{rounded:true,foil:true,recipe:readFoil()}),slug(c.id)+'_foil_preview.png')};
 $('foilMaskPNG').onclick=()=>{let c=cardById($('foilCard').value);if(!c)return;canvasPNG(makeFoilMask(c,$('foilMask').value),slug(c.id)+'_foil_mask.png')};
 $('addSheet').onclick=()=>{state.sheets.push(newPrintSheet(state.sheets.length+1));persist();renderSheets();window.MNC_chooseProofSheet(state.sheets.length-1)};
 $('resetSheets').onclick=()=>{if(!confirm('Replace the print queue with the legacy sample sheets?'))return;const ids=state.cards.filter(c=>!game.isGameCard(c)).slice(0,16).map(c=>c.id);state.sheets=[newPrintSheet(1,ids.slice(0,8),'gaps'),newPrintSheet(2,ids.slice(8,16),'gaps')];persist();renderSheets()};
 $('duplexMode').onchange=()=>{state.duplex=$('duplexMode').value;state.duplexConfirmed=true;state.duplexMigrated=false;persist();updateDuplexNotice();};
 $('backMode').onchange=()=>{state.backMode=$('backMode').value;persist();syncPrintBack()};
 $('bleedOn').onchange=()=>{state.bleed=$('bleedOn').checked;persist()};
 $('includeFinishPreview').onchange=()=>{state.includeFinishPreview=$('includeFinishPreview').checked;persist()};
 MNC_PRINT_FINISH.bind(()=>state,()=>{persist();window.MNC_renderProof?.();});
 $('customBackUpload').onchange=async event=>{
   const input=event.target,file=input.files[0];
   if(!file)return;
   input.disabled=true;
   try{
     state.customBack=await fileToData(file,1800);
     state.backMode='custom';
     persist();syncPrintBack();
     if(activeTab==='production')window.MNC_showBackProof?.();
   }catch(error){alert('Could not load the card back. '+error.message);}
   finally {input.disabled=false;input.value='';}
 };
 $('pdfExport').onclick=exportPDF;
 $('printManifest').onclick=downloadManifest;
 $('exportProject').onclick=()=>downloadText(JSON.stringify(state,null,2),'mnc_creative_suite_backup_'+new Date().toISOString().slice(0,10)+'.json','application/json');
 $('importProject').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(window.MNC_PROJECT_MANAGER){e.target.value='';window.MNC_PROJECT_MANAGER.importFile(f);return;}try{const loaded=JSON.parse(await f.text());const next=restoreProject(loaded);if(!confirm('Replace current project with this backup?'))return;state=next;currentId=state.cards.find(inWorkingCatalog)?.id||state.cards[0]?.id;imageCache.clear();window.MNC_clearCatalogImport?.();await window.MNC_DISK?.refreshAssets();refreshAll();const saved=await saveImportedProject();alert(saved?'Project restored and saved in this browser.':'Project restored for this session, but browser autosave failed. Export a JSON backup before closing.')}catch(err){alert('Cannot import project: '+err.message)}finally{e.target.value=''}};
 $('exportCardsCSV').onclick=()=>{
   const keys=['id','title','family','parentFamily','rarity','rarityGlyph','symbols','sourceAssetId','artist','creditType','conceptCredit','actorCredit',
     'typeIconGlyph','typeIconAsset',
     'lore','edition','set','template','accent','tags','gameType','timing','ruleTitle','ruleText','episode','episodeBadge',
     'picker','film','artistFirst','artistLast','collectorNumber','setGlyph','setGlyphAsset','releaseReady','catalogId',
     'collectionId','collectionCode','classification','catalogStatus','artworkFilename','characterCategory','characterType','characterSubtype',
     'sidekickPartner','quote','notes','roleSubtype','jupieSeason','assemblyId','assemblyPosition'];
   const rows=state.cards.map(c=>({...c,creditType:MNC_CARD_METADATA.creditType(c),episodeBadge:c.episodeBadge||'Auto',
     actorCredit:MNC_CARD_METADATA.attribution(c).actor,typeIconGlyph:MNC_CARD_METADATA.customIcon(c),
     collectionCode:MNC_CARD_METADATA.collectionCode(c,collectionFor(c)),
     sidekickPartner:c.characterCategory==='Sidekick'?game.partnerRef(c):'',assemblyPosition:MNC_ASSEMBLY.placement(c)?.position||'',tags:(c.tags||[]).join('|')}));
   downloadCSV('mnc_cards.csv',keys,rows);
 };
 $('exportAssetsCSV').onclick=()=>{let keys=['id','title','originalFilename','kind','credit','source','reviewStatus','sha256','w','h'];downloadCSV('mnc_assets.csv',keys,state.assets)};
 // Canvas editing handled by the Creative Suite layer editor.
}
function csvEscape(v){return '"'+String(v??'').replace(/"/g,'""')+'"'}
function downloadCSV(name,keys,rows){downloadText('\ufeff'+[keys.map(csvEscape).join(','),...rows.map(row=>keys.map(k=>csvEscape(row[k])).join(','))].join('\r\n'),name,'text/csv;charset=utf-8')}
function dataDecodeCanvas(file,limit,preservePanorama=false){return new Promise((resolve,reject)=>{let r=new FileReader();r.onerror=()=>reject(new Error('File unreadable'));r.onload=()=>{const im=new Image();im.onload=()=>{const ratio=im.width/im.height,cap=preservePanorama&&(ratio>=2.02||ratio<=.39)?Math.max(4500,limit):limit;const sf=Math.min(1,cap/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*sf));cv.height=Math.max(1,Math.round(im.height*sf));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);resolve(cv.toDataURL('image/webp',.9))};im.onerror=()=>reject(new Error('Unsupported image'));im.src=r.result};r.readAsDataURL(file)})}
async function fileToData(file,limit=1700,preservePanorama=false){if(file.type==='image/gif')return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});return await dataDecodeCanvas(file,limit,preservePanorama)}
async function importImages(files) {
  const imported=[];
  for(const file of files){
    if(!file.type.startsWith('image/'))continue;
    try {
      const disk=window.MNC_DISK;
      const stored=disk?.connected&&/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name)
        ? await disk.upload(file,file.name,'art'):null;
      if(stored){
        imported.push(stored.id);
        continue;
      }
      const linked=cardById(currentId);
      const uri=await fileToData(file,pendingCardDesign?.family==='Mega'||linked?.family==='Mega'||linked?.assemblyId?4500:1700,true);
      const id=uniqueId('ART-',state.assets);
      const image=await imgLoad(uri);
      state.assets.push({id,title:file.name.replace(/\.[^.]+$/,''),file:'',dataURI:uri,originalFilename:file.name,
        kind:file.type==='image/gif'?'Animation':'Imported artwork',credit:'Unverified - assign before release',
        source:'Browser import',reviewStatus:'candidate',accent:'#d6af80',w:image?.width||0,h:image?.height||0});
      imported.push(id);
    }catch(error){alert('Could not import '+file.name+': '+error.message);}
  }
  persist();refreshAll();
  return imported;
}
function renderLibrary() {
  const request=pendingCardDesign;
  $('artworkForDesign').hidden=!request;
  if(request)$('artworkDesignName').textContent=(request.movieRecord?'Step 2 of 2 · Choose artwork for ':'Choose artwork for ')+request.name;
  const q=$('assetSearch').value.trim().toLowerCase(),kind=$('assetFilter').value;
  const assets=state.assets.filter(a=>(!q||[a.title,a.originalFilename,a.id].join(' ').toLowerCase().includes(q))&&(!kind||a.kind===kind));
  $('assetCount').textContent=assets.length+' / '+state.assets.length+' sources';
  const empty=$('assetEmpty');
  empty.hidden=assets.length>0;
  empty.textContent=state.assets.length?'No artwork matches the search and type filter.':'Import images or refresh the project artwork to get started.';
  const grid=$('assetGrid');
  grid.replaceChildren();
  for(const asset of assets) {
    const tile=document.createElement('div');
    tile.className='asset-card';
    const thumb=document.createElement('img');
    thumb.className='asset-thumb';
    thumb.loading='lazy';
    thumb.decoding='async';
    const source=assetURI(asset);
    if(source)thumb.src=source;
    thumb.alt=asset.title;
    const info=document.createElement('div');
    info.className='asset-info';
    info.innerHTML=`<div class="asset-title" title="${safe(asset.title)}">${safe(asset.title)}</div><div class="asset-sub">${safe(asset.id)} · ${safe(asset.kind)}<br>${asset.w||'–'}×${asset.h||'–'} · ${safe(asset.credit||'Credit pending')}</div>`;
    const actions=document.createElement('div');
    actions.className='asset-actions';
    const use=document.createElement('button');
    use.textContent='Use on selected card';
    use.onclick=()=>{
      const c=cardById(currentId);
      if(!c){openCardDesigns(asset.id);return;}
      setCardArtwork(c,asset.id);
      persist();tab('studio');
    };
    const create=document.createElement('button');
    create.className='accent-btn';
    create.textContent=request?'Use this artwork':'New card with this art';
    create.setAttribute('aria-label',request?'Use artwork '+asset.title:'New card with this art');
    create.onclick=()=>request?finishCardArtwork(asset.id):openCardDesigns(asset.id);
    actions.append(create);
    if(!request){actions.append(use);const back=document.createElement('button');back.type='button';back.textContent='New back from this art';back.onclick=()=>window.MNC_createImageBack?.(asset.id);actions.append(back);}
    info.append(actions);tile.append(thumb,info);grid.append(tile);
  }
}
function openCardDesigns(assetId='') {
  tab('visualLanguage',{assetId});
  $('currentDesignsTitle').focus({preventScroll:true});
}

// Reusable local fuzzy search: normalized fields, exact/prefix priority,
// compact subsequences and bounded typo tolerance. No network per keystroke.
const MNC_SEARCH=(()=>{
  const normalize=v=>String(v??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  function distance(a,b){
    if(Math.abs(a.length-b.length)>2)return 3;
    let prev=Array.from({length:b.length+1},(_,i)=>i),older;
    for(let i=1;i<=a.length;i++){
      const cur=[i];
      for(let j=1;j<=b.length;j++){
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
        if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cur[j]=Math.min(cur[j],older[j-2]+1);
      }
      older=prev;prev=cur;
    }
    return prev[b.length];
  }
  function tokenScore(q,t,words){
    if(!t)return -Infinity;
    if(t===q)return 120;
    if(t.startsWith(q))return 106;
    if(words.includes(q))return 99;
    if(words.some(w=>w.startsWith(q)))return 94;
    const pos=t.indexOf(q);if(pos>=0)return 84-Math.min(15,pos*.25);
    if(q.length<2||/^\d+$/.test(q))return -Infinity;
    const compact=t.replace(/ /g,''),initials=words.map(w=>w[0]).join('');
    if(initials.startsWith(q))return 79;
    let best=-Infinity;
    for(let start=0;start<compact.length;start++){
      if(compact[start]!==q[0])continue;
      let p=start+1,j=1;
      while(j<q.length&&p<compact.length){if(compact[p]===q[j])j++;p++;}
      if(j===q.length){const gap=p-start-q.length;if(gap<=Math.max(4,q.length*2))best=Math.max(best,65-gap*2-start*.3);}
    }
    if(q.length>=3){
      const max=q.length>=7?2:1;
      for(const w of words){const d=distance(q,w);if(d<=max)best=Math.max(best,58-d*9);}
    }
    return best;
  }
  function index(records,fields){
    return records.map((record,i)=>({record,i,fields:fields.map(f=>{
      const text=normalize(f.read(record));return {text,words:text.split(' ').filter(Boolean),weight:f.weight??1};
    })}));
  }
  function search(idx,query,limit=30){
    const q=normalize(query).slice(0,120),tokens=q.split(' ').filter(Boolean);
    if(!tokens.length)return {total:idx.length,records:idx.slice(0,limit).map(e=>e.record)};
    const hits=[];
    for(const e of idx){
      let sum=0,valid=true;
      for(const token of tokens){
        const score=Math.max(...e.fields.map(f=>tokenScore(token,f.text,f.words)*f.weight));
        if(!Number.isFinite(score)){valid=false;break;}sum+=score;
      }
      if(!valid)continue;
      if(e.fields[0]?.text===q)sum+=80;
      else if(e.fields[0]?.text.startsWith(q))sum+=25;
      hits.push({e,score:sum});
    }
    hits.sort((a,b)=>b.score-a.score||a.e.i-b.e.i);
    return {total:hits.length,records:hits.slice(0,limit).map(h=>h.e.record)};
  }
  return {index,search};
})();

async function chooseMovieForNewCard(initialQuery=""){
  const dialog=document.createElement('dialog');
  dialog.className='panel';dialog.style.cssText='width:min(94vw,520px);max-height:85dvh;overflow:auto;padding:16px;color:var(--text);background:var(--panel,#20252a);';
  dialog.setAttribute('aria-labelledby','moviePickerHeading');
  dialog.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><h3 id="moviePickerHeading">Choose film</h3><button type="button" data-action="cancel" aria-label="Cancel movie creation">×</button></div><p class="muted tiny">Movie Scorecard · Step 1 of 2</p><label class="label">Search MNC films<input type="search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="moviePickerResults" placeholder="Title, year or episode" autocomplete="off" spellcheck="false"></label><div id="moviePickerResults" role="listbox" aria-label="Matching films" style="display:grid;gap:4px;max-height:min(42dvh,340px);overflow-y:auto;overscroll-behavior:contain"></div><p class="muted tiny" role="status"></p><div class="inspector-subsection"><p class="muted tiny" data-private-status></p><button type="button" data-action="import">Import full private scores (JSON / workbook)</button><input type="file" accept=".xlsm,.xlsx,.json" hidden></div>';
  document.body.append(dialog);
  const search=dialog.querySelector('input[type=search]'),list=dialog.querySelector('[role=listbox]'),status=dialog.querySelector('[role=status]'),file=dialog.querySelector('input[type=file]');
  let lib=MNC_MOVIE_DATA.library(state),project=state,idx=[],hits=[],active=-1,rows=[];
  const fields=[{read:r=>r.film,weight:1.35},{read:r=>r.year,weight:1},{read:r=>'ep episode '+r.episode,weight:1},{read:r=>'season s'+r.season+' '+r.season,weight:.8}];
  function reindex(){idx=MNC_SEARCH.index(lib.episodes||[],fields);}
  function highlight(i,scroll=false){
    active=i;
    rows.forEach((row,j)=>{
      row.setAttribute('aria-selected',String(i===j));
      row.style.background=i===j?'var(--surface, #334239)':'';
      row.style.outline=i===j?'1px solid var(--accent, #dac28c)':'';
    });
    if(rows[i]){search.setAttribute('aria-activedescendant',rows[i].id);if(scroll)rows[i].scrollIntoView({block:'nearest'});}
    else search.removeAttribute('aria-activedescendant');
  }
  let result=null;
  function choose(row){
    if(!row||state!==project)return;
    result={movieRecord:deep(row),movieSource:lib.source};dialog.close();
  }
  function rebuild(){
    const found=MNC_SEARCH.search(idx,search.value,30);hits=found.records;rows=[];list.replaceChildren();
    hits.forEach((row,i)=>{
      const button=document.createElement('button');button.type='button';button.id='moviePickerResult'+i;
      button.setAttribute('role','option');button.tabIndex=-1;
      button.style.cssText='text-align:left;display:grid;gap:2px;min-height:48px;padding:9px 12px;width:100%;white-space:normal';
      const title=document.createElement('strong');title.textContent=row.film+(row.year?' ('+row.year+')':'');
      const detail=document.createElement('span');detail.className='muted tiny';detail.textContent='Episode '+row.episode+(row.season?' · Season '+row.season:'');
      button.append(title,detail);button.onclick=()=>choose(row);rows.push(button);list.append(button);
    });
    list.scrollTop=0;highlight(hits.length?0:-1);
    status.textContent=found.total?(found.total>hits.length?'Showing '+hits.length+' of '+found.total+' films · Type to narrow':found.total+' matching films'):'No matching films';
    if(!idx.length)status.textContent='Loading films… or import your MNC workbook.';
    dialog.querySelector('[data-private-status]').textContent=MNC_MOVIE_DATA.libraryStatus(state);
  }
  const chosen=new Promise(resolve=>{
    dialog.addEventListener('close',()=>{dialog.remove();resolve(result);},{once:true});
    dialog.querySelector('[data-action=cancel]').onclick=()=>dialog.close();
    dialog.querySelector('[data-action=import]').onclick=()=>file.click();
    file.onchange=async()=>{if(!file.files[0])return;try{await MNC_MOVIE_DATA.importFile(file.files[0]);if(state===project&&dialog.isConnected){lib=MNC_MOVIE_DATA.library(state);reindex();rebuild();}}catch(e){status.textContent=e.message;}finally{file.value='';}};
    search.oninput=rebuild;
    search.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(hits.length)highlight(Math.max(0,Math.min(hits.length-1,active+(e.key==='ArrowDown'?1:-1))),true);}
      else if(e.key==='Enter'){e.preventDefault();choose(hits[active]);}
    };
  });
  search.value=initialQuery;reindex();rebuild();dialog.showModal();search.focus();search.select();
  MNC_MOVIE_DATA.refreshPublic().then(()=>{if(dialog.isConnected&&state===project){lib=MNC_MOVIE_DATA.library(state);reindex();rebuild();}}).catch(()=>{if(dialog.isConnected&&!idx.length)status.textContent='Public database unavailable. Import your private episode JSON or workbook.';});
  return chosen;
}

async function beginCardArtwork(family,profile,{designId,characterSubtype,assetId,movieTitle="",organizerTitle="",onCreated}={}){
  const project=state;let movie={};
  if(family==='Season'){
    const seasonNumber=await MNC_SEASON_CARD.choose(profile?.seasonNumber||1);if(!seasonNumber||state!==project)return;
    const card=createCard('',family,profile,{designId,seasonNumber});onCreated?.(card);return card;
  }
  if(family==='Movie'){
    movie=await chooseMovieForNewCard(movieTitle.replace(/\s*\(\d{4}\)$/,""));if(!movie||state!==project)return;
    // Film selection still comes first when a movie card is created.
    // Reuse artwork already chosen on the photo-to-card path.
  }
  if(assetId&&artById(assetId)){const card=createCard(assetId,family,profile,{designId,characterSubtype,...movie});onCreated?.(card);return card;}
  const design=state.templates.find(item=>designId&&item.id===designId);
  const name=[profile?.type||profile?.category||profile?.name||family,characterSubtype,design?.name].filter(Boolean).join(' · ');
  pendingCardDesign={family,profile,designId,characterSubtype,onCreated,name:movie.movieRecord?(designId?design?.name||'Movie':'Movie Scorecard')+' · '+movie.movieRecord.film:organizerTitle||name,...movie};
  $('assetSearch').value=$('assetFilter').value='';
  $('assetScroll').scrollTop=0;
  tab('library');
}

function finishCardArtwork(assetId=''){
  const request=pendingCardDesign;
  if(!request||assetId&&!artById(assetId))return;
  pendingCardDesign=null;
  const card=createCard(assetId,request.family,request.profile,request);request.onCreated?.(card);return card;
}

function cardDraft(assetId,family='Character',profile,{designId,characterSubtype,seasonNumber}={}) {
  const asset=artById(assetId);
  const gameplay=Object.hasOwn(game.roles,family);
  const card={
    title:asset?.title||'Untitled',
    family, parentFamily:game.parentFamily(family), rarity:'Unassigned',rarityGlyph:'·',symbols:'',
    sourceAssetId:asset?.id||'',artworkFilename:asset?catalog.filenameFor(asset):'',artist:'',lore:'',sourceRef:asset?'Asset: '+asset.originalFilename:'',
    edition:'2026 Preview',set:game.release,fit:'cover',zoom:1,panX:0,panY:0,
    typeSymbolMode:'standard',collectionSymbolMode:'standard',
    template:['Movie','Season'].includes(family)?'Standard':family==='Archive'?'Archive':'Full Art',artworkProfile:'standard',accent:asset?.accent||'#bbac8b',
    titlePosition:[.075,.075],creditPosition:[.07,.958],microPosition:[.93,.958],
    showStats:false,gameData:{},tags:[],foilRecipe:{mode:'None',strength:.45,scale:1,angle:0,mask:'whole'}
  };
  if(gameplay)Object.assign(card,game.newFields(family));
  if(profile)Object.assign(card,{
    characterCategory:profile.category||'',characterType:profile.type||'',roleSubtype:profile.subtype||''
  });
  applyStartingDesign(card,profile?.id,designId);
  if(family==='Season')MNC_SEASON_CARD.init(card,seasonNumber||profile?.seasonNumber||1,{style:!designId&&!front.hex(card.mainColor)});
  if(family==='Movie'&&!designId){
    if(!MNC_MOVIE_DATA.active(card)||MNC_MOVIE_DATA.design(card)?.variant!=='scorecard')MNC_MOVIE_DATA.applyPreset(card,'scorecard',{movieEpisodeLibrary:{episodes:[]}});
    else if(MNC_MOVIE_DATA.design(card)?.scorecardRevision<3)MNC_MOVIE_DATA.upgradeScorecard(card);
  }
  if(state.setPlan?.code&&state.setPlan.code!=='LX26'){
    Object.assign(card,{collectionCode:state.setPlan.code,set:state.setPlan.name,edition:state.setPlan.edition||'01'});
    if(!designId)card.collectionFooterMode='shared';
  }
  if(!designId)globalThis.MNC_RELEASE_DESIGN?.applyDefaults(state,card);
  if(characterSubtype){card.characterSubtype=characterSubtype;card.subtype=characterSubtype;}
  if(asset?.id===game.ashArt.id){
    for(const field of ['artist','artistFirst','artistLast','sourceRef','episode','picker','fit','zoom','panX','panY'])card[field]=game.ashman[field];
  }
  return card;
}

function openNewCard(card) {
  if(!state.cards.includes(card))state.cards.push(card);
  currentId=card.id;
  $('cardSearch').value='';
  $('cardScope').value='all';
  $('rightPane').scrollTop=0;
  persist();
  refreshAll();
  tab('studio');
  window.MNC_editCardSection?.('content');
  if(card.family==='Movie'){const p=$('movieDataCardPanel');if(p)p.open=true;const project=state;const original=card.title;MNC_MOVIE_DATA.refreshPublic().then(()=>{if(state!==project||!state.cards.includes(card)||card.movieData?.source||card.title!==original||!card.movieAutoTitle)return;const row=MNC_MOVIE_DATA.findRecord(card,state);if(row){MNC_MOVIE_DATA.link(card,row,MNC_MOVIE_DATA.library(state).source);persist();if(currentId===card.id)refreshStudio();}}).catch(()=>{});}
  if(card.family==='Season')$('seasonDataCardPanel').open=true;
  if(!compactWorkspace?.matches){
    $('c_title').focus({preventScroll:true});
    $('c_title').select();
  }
  return card;
}

function assemblyCloneFactory(){
  const reserved=[...state.cards];
  return (source,tile,index,group)=>{
    if(!reserved.some(item=>item.id===source.id))reserved.push(source);
    const card=deep(source);
    card.id=uniqueId(game.role(card)?'MNC-LX':'MNC-P',reserved);
    reserved.push(card);
    const label=tile.label==='Middle'&&group.arrangement==='horizontal'?'Center':tile.label;
    card.title=(group.name||source.title||'Joined artwork')+' · '+label;
    card.collectorNumber='';card.releaseReady=false;card.catalogStatus='Draft';
    if(group.kind==='mega'){card.family='Mega';card.parentFamily='Character';}
    for(const key of ['catalogId','catalogUnlisted','collectionId','classification','conceptId','catalogEdits','catalogSource','slotCopy','slotEpisodeSource',
      'assemblyId','joinedBorder','foilImprintAssetId','foilImprints','artCutout','shapePreview'])delete card[key];
    return card;
  };
}

function createLinkedAssembly(card,{layoutId='h3',position,kind=card.family==='Mega'?'mega':'artwork'}={}){
  return MNC_ASSEMBLY.create(state,card,{layoutId,position,kind,cloneMember:assemblyCloneFactory()});
}

function createCard(assetId,family='Character',profile,options) {
  const card=cardDraft(assetId,family,profile,options);
  // New cards receive a private copy of the cohesive footer, never a write to
  // the shared footer used by previously created cards.
  if(!options?.designId&&(!state.setPlan?.code||state.setPlan.code==='LX26')){
    if(front.usesSharedFooter(card))front.setFooterMode(card,'custom',{copyShared:true});
    const layout=front.editable(card),stock=front.sharedFooterSettings(null);
    layout.independentFooter={...layout.independentFooter,fixedBoxes:true,autoContrast:true};
    layout.footerTreatment=front.footerTreatment(stock.treatment);
    layout.creditLayout=front.creditLayoutSettings({...stock.creditLayout,enabled:true,autoFit:true,autoFitExplicit:true,verticalAlign:'center'});
    card.footerAutoLayout=true;
    front.centerHeader(card);
    globalThis.MNC_RELEASE_DESIGN?.applyDefaults(state,card);
  }
  card.id=uniqueId(game.role(card)?'MNC-LX':'MNC-P',state.cards);
  if(family==='Movie'){
    card.movieAutoTitle=true;
    const record=options?.movieRecord||MNC_MOVIE_DATA.findRecord(card,state);if(record)MNC_MOVIE_DATA.link(card,record,options?.movieSource||MNC_MOVIE_DATA.library(state).source);
  }
  if(family==='Mega'){
    // New Mega is a complete three-piece group, with the middle selected.
    // Keep the type's chosen visual design; the stock Mega is edge-to-edge.
    Object.assign(card,{fit:'cover',zoom:1,panX:0,panY:0});
    const group=createLinkedAssembly(card,{layoutId:'h3',position:'middle',kind:'mega'});
    card.title=group.name+' · Center';
  }
  return openNewCard(card);
}

function duplicateCard() {
  const source=cardById(currentId);
  if(!source)return;
  const card=deep(source);
  card.id=uniqueId(game.isGameCard(card)?'MNC-LX':'MNC-P',state.cards);
  card.title=(source.title||'Untitled')+' (copy)';
  if(game.isGameCard(card)||catalogCard(card)||MNC_CARD_METADATA.isPromo(card,collectionFor(card))){
    card.collectorNumber='';
    card.releaseReady=false;
  }
  for(const key of ['catalogId','catalogUnlisted','catalogStatus','collectionId','classification','conceptId','catalogEdits','catalogSource','slotCopy','slotEpisodeSource'])delete card[key];
  if(card.assemblyId){delete card.assemblyId;MNC_OUTER_BORDER.setJoin(card,null);}
  return openNewCard(card);
}
function refreshAssetsFilter(){let current=$('assetFilter').value;dropDownOptions($('assetFilter'),[['','All artwork types'],...Array.from(new Set(state.assets.map(a=>a.kind))).sort().map(t=>[t,t])],current)}
function renderCardList() {
  const query=$('cardSearch').value.trim().toLowerCase(), scope=$('cardScope').value;
  const list=$('cardList');
  list.replaceChildren();
  const assigned=scope==='assigned'?MNC_SET_ORGANIZER.activeIds(state):null;
  for (const c of state.cards) {
    const working=inWorkingCatalog(c);
    if ((scope==='game'&&!working)||(scope==='archive'&&working)||(scope==='assigned'&&!assigned.has(c.id))||(scope==='pile'&&MNC_SET_ORGANIZER.isSlotCopy(c))) continue;
    const type=game.visualFor(c,state.typeOverrides)?.name||'';
    if (query && ![c.title,c.id,c.catalogId,c.family,c.characterCategory,c.characterType,type,MNC_ASSEMBLY.groupFor(state,c)?.name].join(' ').toLowerCase().includes(query)) continue;
    const row=document.createElement('button');
    row.type='button';
    row.className='card-tile'+(c.id===currentId?' active':'');
    row.setAttribute('aria-pressed',String(c.id===currentId));
    const asset=artById(c.sourceAssetId);
    const thumb=document.createElement(asset?'img':'span');
    thumb.className='card-thumb';
    if(asset){thumb.src=assetURI(asset)||'';thumb.alt='';thumb.loading='lazy';}
    const labels=document.createElement('span');
    const variant=c.characterCategory==='Creature'?c.characterType:!c.characterCategory?type:'';
    labels.innerHTML=`<b>${safe(c.title)}</b><span>${safe([globalThis.MNC_RULES_CARD?.is(c)?'Rules insert':c.family,c.characterCategory,variant,MNC_ASSEMBLY.partLabel(c),c.slotCopy?(c.slotCopy.number?'Set copy #'+c.slotCopy.number:'Previous set copy'):c.catalogStatus].filter(Boolean).join(' · '))}</span>`;
    row.append(thumb,labels);
    row.onclick=()=>{
      if(globalThis.MNC_RULES_CARD?.is(c)&&window.MNC_RULES_UI){
        void MNC_RULES_UI.open(c,{link:state.setOrganizerProduction?.rulesId===c.id});return;
      }
      currentId=c.id;
      if(compactWorkspace?.matches)showStudioCards(false);
      $('rightPane')?.scrollTo(0,0);refreshStudio();
    };
    list.append(row);
  }
  if(!list.childElementCount)list.textContent='No cards match.';
}
function renderTemplateOptions(selected=$('layoutPresets').value){
 const presets=state.templates.filter(t=>!t.typeDefaultFor).map(t=>[t.id,t.name]);
 const value=presets.some(([id])=>id===selected)?selected:'';
 dropDownOptions($('layoutPresets'),[['',presets.length?'Choose a saved layout':'No saved layouts yet'],...presets],value);
 $('layoutPresets').disabled=!presets.length;
 $('applyTemplate').disabled=!value||!cardById(currentId);
}
function setPreviewTitle(card) {
  const label=$('activeCardTitle');
  label.textContent=card?.title||(card?'Untitled':'No card selected');
  label.title=card?(card.catalogId||card.id)+' · '+label.textContent:'';
}
function refreshStudio(){
  const c=cardById(currentId);
  const pane=$('rightPane'), cardId=c?.id||'';
  const switched=pane.dataset.cardId!==cardId;
  pane.dataset.cardId=cardId;
  if(switched)$('presetStatus').textContent='';
  for(const id of ['cloneCard','saveCardPNG','openCardView','cardEditLayout','cardOpenFoil'])$(id).disabled=!c;
  pane.hidden=$('cardPreview').hidden=!c;
  const moviePanel=$('movieDataCardPanel');
  if(moviePanel){moviePanel.hidden=c?.family!=='Movie';if(c?.family==='Movie')MNC_MOVIE_DATA.renderPanel($('movieDataCardBody'),c,{mutate:fn=>{fn(c);persist();refreshStudio();},refresh:()=>refreshStudio(),openLayout:()=>{tab('layoutDesigner');window.MNC_openMovieData?.();},openLayer:id=>{tab('layoutDesigner');window.MNC_openMovieLayer?.(id);}});}
  const seasonPanel=$('seasonDataCardPanel');
  if(seasonPanel){seasonPanel.hidden=c?.family!=='Season';if(c?.family==='Season')MNC_SEASON_CARD.renderPanel($('seasonDataCardBody'),c,{mutate:fn=>{fn(c);persist();refreshStudio();},refresh:()=>refreshStudio(),openLayout:()=>{tab('layoutDesigner');window.MNC_openSeasonGrid?.();},openFoil:()=>window.MNC_openFoilForLayer?.(c,'background')});}
  $('cardPreviewEmpty').hidden=!!c;
  renderCardList();
  setPreviewTitle(c);
  renderTemplateOptions(switched?'':undefined);
  if(!c){
    studioFrame++;
    window.MNC_ASSEMBLY_UI?.prepare(null);
    $('cardPreview').getContext('2d').clearRect(0,0,CW,CH);
    return;
  }
  if(activeTab==='studio'&&savedCardId!==c.id){
    savedCardId=c.id;
    try{localStorage.setItem(cardSelectionKey,savedCardId);}catch{}
  }
  for(const key of ['title','family','rarity','symbols','artist','lore','template','fit','zoom','panX','panY'])$('c_'+key).value=c[key]??'';
  $('c_rarity').disabled=!!(state.setOrganizerProduction&&c.slotCopy?.number);
  if($('collectorNumber')){$('collectorNumber').readOnly=!!c.slotCopy?.number;}
  $('c_accent').value=/^#[0-9a-fA-F]{6}$/.test(c.accent)?c.accent:'#c3a470';
  $('c_tags').value=(c.tags||[]).join(', ');
  $('c_showStats').checked=!!c.showStats;
  window.MNC_refreshLayers?.();
  for(const key of ['presence','influence','chaos','hp','attack','defense'])$('c_'+key).value=c.gameData?.[key]??0;
  dropDownOptions($('c_asset'),[['','Choose artwork'],...state.assets.map(a=>[a.id,a.title+' ['+a.id+']'])],c.sourceAssetId||'');
  dropDownOptions($('c_overlayAssetId'),[['','No overlay'],...state.assets.map(a=>[a.id,a.title])],c.overlayAssetId||'');
  $('c_overlayOpacity').value=c.overlayOpacity??.8;
  drawStudioPreview();
}
function refreshFoilCardOptions(){dropDownOptions($('foilCard'),state.cards.map(c=>[c.id,c.title+' ['+c.id+']']),currentId);populateFoil()}
function readFoil(){return {mode:$('foilMode').value,mask:$('foilMask').value,strength:+$('foilStrength').value,scale:+$('foilScale').value,angle:+$('foilAngle').value,textureAssetId:cardById($('foilCard').value)?.foilRecipe?.textureAssetId||''}}
function populateFoil(){let c=cardById($('foilCard').value);let r=c?.foilRecipe||{};$('foilMode').value=r.mode||'None';$('foilMask').value=r.mask||'whole';$('foilStrength').value=r.strength??.45;$('foilScale').value=r.scale??1;$('foilAngle').value=r.angle??0}
function renderSummary(){window.MNC_showCatalogStatus?.();let p=state;$('projectSummary').innerHTML=`<div><b>${p.assets.length}</b><small>Images / GIFs</small></div><div><b>${p.cards.length}</b><small>Card designs</small></div><div><b>${p.sheets.reduce((n,s)=>n+s.slots.filter(id=>cardById(id)).length,0)}</b><small>Queued print slots</small></div>`}
function refreshAll(){refreshAssetsFilter();renderLibrary();refreshStudio();refreshFoilCardOptions();renderFoil();renderSheets();renderSummary();if(activeTab==='backs')window.MNC_refreshBackDesigner?.();if(activeTab==='layoutDesigner')window.MNC_refreshLayoutDesigner?.();if(activeTab==='visualLanguage')window.MNC_refreshDesigns?.();window.MNC_SET_ORGANIZER_UI?.refresh();}
/* Shared canvas rendering for the designers, labs, and exports. */
function cardCutRadius(c){
 const radius=Number(c.cutRadius??38);
 return Number.isFinite(radius)?clamp(radius,0,80):38;
}
function baseImgBox(c){
 if(game.isGameCard(c)&&window.MNC_artBox)return window.MNC_artBox(c);
 if(c.template==='Standard'&&window.MNC_standardArtBox)return window.MNC_standardArtBox(c);
 switch(c.template){
   case 'Archive':return {x:48,y:176,w:654,h:704};
   case 'Minimal':return {x:17,y:106,w:716,h:825};
   default:return {x:0,y:0,w:CW,h:CH};
 }
}
function imgBox(c) {
 return MNC_LAYOUT.geometry(c,'art',baseImgBox(c));
}
function frontArtworkPath(c) {
 if(MNC_LAYOUT.hidden(c,'art'))return new Path2D();
 const rect=imgBox(c);
 if(game.isGameCard(c)&&window.MNC_gameArtworkPath)return window.MNC_gameArtworkPath(c,rect);
 if(c.template==='Standard'&&window.MNC_standardArtworkPath)return window.MNC_standardArtworkPath(c,rect);
 const path=new Path2D();
 path.rect(rect.x,rect.y,rect.w,rect.h);
 return path;
}
function imagePlacement(width,height,rect,fit,zoom=1,panX=0,panY=0,freePan=false) {
 const {x,y,w,h}=rect;
 const scale=(fit==='contain'?Math.min(w/width,h/height):Math.max(w/width,h/height))*zoom;
 const dw=width*scale,dh=height*scale;
 const travel=(d,span)=>freePan?Math.max(Math.abs(d-span)/2,span*.25):Math.max(0,(d-span)/2);
 return {x:x+(w-dw)/2+panX*travel(dw,w),y:y+(h-dh)/2+panY*travel(dh,h),w:dw,h:dh};
}
function fitImage(ctx,im,rect,fit,zoom=1,px=0,py=0,freePan=false) {
 const destination=imagePlacement(im.width,im.height,rect,fit,zoom,px,py,freePan);
 ctx.save();
 ctx.beginPath();
 ctx.rect(rect.x,rect.y,rect.w,rect.h);
 ctx.clip();
 ctx.drawImage(im,destination.x,destination.y,destination.w,destination.h);
 ctx.restore();
}
// Each tile views the *same* master-art coordinate plane. Card-specific art
// windows and text remain local; the outer renderer still clips at trim.
function fitCardArtwork(ctx,im,rect,c){
  if(!MNC_ASSEMBLY.placement(c))return fitImage(ctx,im,rect,c.fit||'cover',Number(c.zoom)||1,Number(c.panX)||0,Number(c.panY)||0,c.family==='Movie'&&c.movieFreePan===true);
  const master=MNC_ASSEMBLY.rect(c,rect);
  const d=imagePlacement(im.width,im.height,master,c.fit||'cover',Number(c.zoom)||1,Number(c.panX)||0,Number(c.panY)||0);
  ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
  ctx.drawImage(im,d.x,d.y,d.w,d.h);ctx.restore();
}
function textWithOutline(ctx,txt,x,y,style={}){ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign=style.align||'left';ctx.fillStyle=style.color||'#ffffff';ctx.strokeStyle=style.stroke||'#11131b';ctx.lineWidth=style.line??5;ctx.lineJoin='round';ctx.font=style.font||'700 42px system-ui';ctx.shadowColor='rgba(0,0,0,.72)';ctx.shadowBlur=5;ctx.strokeText(txt,x,y);ctx.fillText(txt,x,y);ctx.restore()}
function fittedText(ctx,txt,limit,size=46){let fontSize=size;ctx.font=`800 ${fontSize}px system-ui`;while(ctx.measureText(txt).width>limit&&fontSize>19){fontSize-=1;ctx.font=`800 ${fontSize}px system-ui`}return fontSize}
function drawGradientBand(ctx,x,y,w,h,topFirst=false){let g=ctx.createLinearGradient(0,y,0,y+h);if(topFirst){g.addColorStop(0,'rgba(9,13,24,.82)');g.addColorStop(1,'rgba(9,13,24,0)')}else{g.addColorStop(0,'rgba(9,13,24,0)');g.addColorStop(1,'rgba(9,13,24,.94)')}ctx.fillStyle=g;ctx.fillRect(x,y,w,h)}
function lineText(ctx,txt,x,y,maxWidth=620,lineHeight=27,size=22,color='#e9e5de',maxLines=2){let words=String(txt||'').split(/\s+/),lines=[],line='';ctx.font=`500 ${size}px system-ui`;for(let word of words){if(!word)continue;let test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='alphabetic';lines.slice(0,maxLines).forEach((l,i)=>ctx.fillText(l.slice(0,90),x,y+i*lineHeight))}
async function cardCanvas(c,{w=CW,h=CH,...options}={}){
 const cv=document.createElement('canvas');
 cv.width=w;cv.height=h;
 await drawCard(c,cv,options);
 return cv;
}

async function drawCard(c,cv,{foil=false,recipe=null,rounded=false,onLayout,onLayer,captureText=true,includeImprint=true,includeDamage=true,project=state}={}){
 if(!c)return;
 const ctx=cv.getContext('2d');
 ctx.save();
 try{
   ctx.setTransform(cv.width/CW,0,0,cv.height/CH,0,0);
   ctx.clearRect(0,0,CW,CH);
   if(rounded){
     const cut=new Path2D();
     const r=MNC_OUTER_BORDER.assemblyRect(c,MNC_LAYOUT.full());
     cut.roundRect(r.x,r.y,r.w,r.h,cardCutRadius(c));
     ctx.clip(cut);
   }
   if(globalThis.MNC_RULES_CARD?.is(c))c=MNC_RULES_CARD.effective(c,project);
   const scene=cardScene(ctx,c,{foil,recipe,includeImprint,project});
   if(onLayout)onLayout(scene.inspect());
   await scene.render(onLayer,{captureText});
 }finally{ctx.restore();}
 if(includeDamage&&captureText&&!onLayer&&!onLayout){const d=globalThis.MNC_DAMAGE;const r=d?.effective(c,project);if(r?.enabled)d.apply(cv,r);}
}

function cardScene(ctx,c,options){
 const scene=MNC_LAYOUT.scene(ctx,c);
 if(globalThis.MNC_RULES_CARD?.is(c)){
   MNC_RULES_CARD.addLayers(scene,ctx,c,options.project||state);
   if(options.includeImprint!==false)MNC_FOIL_IMPRINTS.addLayers(scene,c);
   return scene;
 }
 if(c.family==='Season')MNC_SEASON_CARD.addLayers(scene,ctx,c,options);
 else if(game.isGameCard(c)&&window.MNC_addGameLayers)window.MNC_addGameLayers(scene,ctx,c,options);
 else if(c.template==='Standard'&&window.MNC_addContentLayers)window.MNC_addStandardLayers(scene,ctx,c,options);
 else addLegacyLayers(scene,ctx,c,options);
 window.MNC_addExtraLayers?.(scene,c);
 front.addStandaloneRarity(scene,ctx,c);
 if(options.includeImprint!==false)MNC_FOIL_IMPRINTS.addLayers(scene,c);
 return scene;
}

function addFoilLayer(scene,c,recipe){
 scene.add('foil',MNC_LAYOUT.full(),async ctx=>{
   const finish=recipe||c.foilRecipe||{}, rect=imgBox(c);
   const draw=async(target,style)=>{
     drawFoil(target,c,style,rect);
     await window.MNC_foilTexture?.(target,c,style,rect);
   };
   const whole={...finish,mask:'whole'};
   if(MNC_ART_CUTOUT.visible(c)&&['art','reverse'].includes(finish.mask)){
     const {width,height}=ctx.canvas;
     const overlay=MNC_FRONT_EFFECTS.canvas(width,height),paint=overlay.getContext('2d');
     const mask=MNC_FRONT_EFFECTS.canvas(width,height),stencil=mask.getContext('2d');
     MNC_FRONT_EFFECTS.copyTransform(paint,ctx);
     MNC_FRONT_EFFECTS.copyTransform(stencil,ctx);
     await draw(paint,whole);
     if(finish.mask==='reverse'){
       stencil.fillRect(0,0,CW,CH);
       stencil.globalCompositeOperation='destination-out';
     }
     fillArtworkRegion(stencil,c);
     paint.setTransform(1,0,0,1,0,0);
     paint.globalCompositeOperation='destination-in';
     paint.drawImage(mask,0,0);
     ctx.setTransform(1,0,0,1,0,0);
     ctx.globalCompositeOperation='screen';
     ctx.drawImage(overlay,0,0);
   }else if(usesArtworkPath(c)){
     clipArtwork(ctx,frontArtworkPath(c),finish.mask);
     await draw(ctx,whole);
   }else await draw(ctx,finish);
 },{internal:true});
}

function addLegacyLayers(scene,ctx,c,{foil,recipe}={}){
 const layout=MNC_LAYOUT, accent=c.accent||'#c2aa80';
 const archive=c.template==='Archive',minimal=c.template==='Minimal';
 const full=c.template==='Full Art'||c.template==='Glitch';
 scene.add('background',layout.full(),ctx=>{
   layout.background(ctx,c,archive?'#ddd5c8':minimal?'#e9e2d5':'#161a24');
   if(archive){
     ctx.fillStyle='#252836';ctx.fillRect(0,0,CW,142);
     ctx.fillStyle='#aaa28e';ctx.fillRect(26,150,698,763);
   }
   if(minimal){ctx.fillStyle=accent;ctx.fillRect(0,0,CW,96);}
 });
 scene.add('art',baseImgBox(c),async (ctx,rect)=>{
   const image=MNC_ARTWORK.image(c,await imgLoad(assetURI(artById(c.sourceAssetId))));
   if(!image){
     ctx.fillStyle='#34394a';ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
     ctx.font='26px system-ui';ctx.fillStyle='#ddd';ctx.fillText('ARTWORK MISSING',rect.x+64,rect.y+rect.h/2);
     return;
   }
   if(c.fit==='contain'){ctx.fillStyle=accent;ctx.fillRect(rect.x,rect.y,rect.w,rect.h);}
   fitCardArtwork(ctx,image,rect,c);
 },{adjustBox:true});
 MNC_ART_CUTOUT.addLayer(scene,c);
 MNC_OUTER_BORDER.addLayer(scene,c);
 layout.addOverlay(scene,c);
 if(foil)addFoilLayer(scene,c,recipe);
 if(full)scene.add('shade',layout.full(),ctx=>{
   drawGradientBand(ctx,0,0,CW,250,true);drawGradientBand(ctx,0,CH-250,CW,250);
 },{hit:'none'});
 else if(front.footerTreatment(front.values(c).footerTreatment).background==='native'||!front.hasAlignedFooter(c))scene.add('footerPanel',{x:0,y:CH-145,w:CW,h:145},ctx=>{
   ctx.fillStyle=archive?'#272633':'#151b26';ctx.fillRect(0,CH-145,CW,145);
 });
 front.addFooterBacking(scene,c);
 const tp=c.titlePosition||[.075,.075],cp=c.creditPosition||[.07,.958],mp=c.microPosition||[.93,.958];
 const value=String(c.title||'Untitled').toUpperCase(), corner=front.typeIconBox(c);
 const x=CW*tp[0], y=CH*tp[1], width=corner.w?Math.max(65,Math.min(625,corner.x-x-15)):625;
 const base={size:fittedText(ctx,value,width,44),weight:800,family:'system-ui',color:'#ffffff',width};
 const style=front.style(c,'title',base), delta=front.textOffset(c,'title');
 scene.add('title',layout.textBox(ctx,c,'title',value,x,y,base),async ctx=>{
   const fontId=front.effective(c).text?.title?.font?'system':c.fontId;
   const custom=await window.MNC_drawFontLine?.(ctx,value,x+delta.x,y+delta.y,style.size,
     {fontId,variation:c.glyphVariantMode||'seeded',seed:c.glyphSeed||1,maxWidth:width,align:style.align||'left',color:style.color});
   if(custom)return;
   if(c.template==='Glitch'&&!front.effective(c).text?.title){
     if(typeof window.MNC_drawGlyphTitle==='function'&&c.useHandGlyphs)await window.MNC_drawGlyphTitle(ctx,c,value,x,y,style.size);
     else drawGlitchTitle(ctx,value,x,y,style.size,c.id);
   }else textWithOutline(ctx,value,x+delta.x,y+delta.y,{...style,line:full?5:3});
 },{text:{key:'title',value,size:base.size,color:base.color}});
 layout.addIcon(scene,c,'#ffffff');
 if(c.family==='Character')front.addHeader(scene,ctx,c,{x:56,y:133,ink:'#ffffff'});
 else layout.textLayer(scene,ctx,c,'family',c.family==='Critic'?'CRITIC · MEMBER':String(c.family||'Archive').toUpperCase(),56,126,
   {size:22,weight:700,color:'#ffffff',family:'system-ui',width:610});

 const credit={x:CW*cp[0],y:CH*cp[1],ink:'#ffffff',outline:true};
 if(window.MNC_addContentLayers)window.MNC_addContentLayers(scene,ctx,c,legacyCopyLayout(ctx,c),{ink:'#ffffff',quiet:'#f8f5e9'},{shadow:true});
 scene.add('symbols',{x:455,y:CH-157,w:240,h:34},ctx=>{
   ctx.textAlign='right';ctx.fillStyle='#fff';ctx.shadowBlur=7;ctx.shadowColor='#111';
   ctx.font='26px sans-serif';ctx.fillText(String(c.symbols).slice(0,30),CW-55,CH-132);
 },{empty:!c.symbols});
 layout.addCredits(scene,c,credit);
 const divider=front.characterDivider(c,credit);
 if(divider)front.addFooterDivider(scene,c,{...divider,color:'#ffffff70'});
 else{
   const top=front.attributionBox(c,credit).y-8;
   scene.add('footerLine',{x:46,y:top-3,w:658,h:6},ctx=>{
     ctx.strokeStyle='#ffffff70';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(46,top);ctx.lineTo(704,top);ctx.stroke();
   },{empty:front.values(c).footerRule===false});
 }
 front.addCollection(scene,ctx,c,{x:CW*mp[0],y:CH*mp[1],ink:'#ffffff',outline:true});
 layout.addEpisodeBadge(scene,c,'#eedcb9');
 if(c.showStats){
  const paintStats=(ctx,textOnly)=>{
   const stats=c.gameData||{};
   ctx.globalAlpha=.89;
   if(!textOnly){ctx.fillStyle='#111928';ctx.fillRect(28,CH-232,460,38);}
   ctx.fillStyle='#fff';ctx.font='600 17px monospace';ctx.fillText(
     'P'+(stats.presence||0)+'  I'+(stats.influence||0)+'  C'+(stats.chaos||0)+'  H'+(stats.hp||0)+'  A'+(stats.attack||0)+'  D'+(stats.defense||0),38,CH-208);
  };
  scene.add('stats',{x:28,y:CH-232,w:460,h:38},ctx=>paintStats(ctx,false),{foilText:ctx=>paintStats(ctx,true)});
 }
}

function legacyCopyLayout(ctx,c) {
 const colors={ink:'#fff',quiet:'#f8f5e9'},credit=c.creditPosition||[.07,.958];
 const creditAt={x:750*credit[0],y:1050*credit[1]};
 const divider=front.characterDivider(c,creditAt);
 const footerTop=divider?divider.rect.y-8:front.attributionBox(c,creditAt).y-18;
 const measure=window.MNC_contentLayout(ctx,c,0,colors,{x:55,width:632,footerTop:10000});
 const height=Math.max(0,...[measure.typeRuleBox,measure.ruleBox,measure.quoteBox].filter(box=>box.h).map(box=>box.y+box.h));
 return window.MNC_contentLayout(ctx,c,Math.max(180,Math.min(913,footerTop-height)),colors,{x:55,width:632,footerTop});
}
window.MNC_legacyCopyLayout=legacyCopyLayout;
function strhash(s){let n=2166136261;for(let ch of String(s)){n^=ch.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0}
function drawGlitchTitle(ctx,str,x,y,fs,id){let seed=strhash(id);ctx.save();ctx.font=`900 ${fs}px system-ui`;ctx.textBaseline='alphabetic';ctx.textAlign='left';let dx=x;for(let i=0;i<str.length;i++){seed=(seed*1664525+1013904223)>>>0;let jitter=(seed%7)-3;const ch=str[i];ctx.fillStyle=i%7===0?'#f6df9e':'#fff';ctx.strokeStyle='#16151b';ctx.lineWidth=3;ctx.strokeText(ch,dx,y+jitter);ctx.fillText(ch,dx,y+jitter);dx+=ctx.measureText(ch).width+(seed%3)-1;if(dx>700)break}ctx.restore()}
function drawFoil(ctx,c,r,rect){let mode=r.mode||'None';if(mode==='None')return;const power=clamp(Number(r.strength??.45),0,1),scale=clamp(+r.scale||1,.2,3),angle=+r.angle||0,mask=r.mask||'whole';ctx.save();
 if(mask==='art'){ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip()}
 if(mask==='reverse'){ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.rect(rect.x+24,rect.y+30,rect.w-48,Math.max(1,rect.h-205));ctx.clip('evenodd')}
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=.08+.26*power;ctx.translate(CW/2,CH/2);ctx.rotate(angle*Math.PI/180);ctx.translate(-CW/2,-CH/2);
 let seed=strhash(c.id+'foil');
 if(mode==='Prism'||mode==='Aurora'){for(let i=-24;i<60;i++){const x=i*(15+12/scale),g=ctx.createLinearGradient(x,0,x+60/scale,0);for(let s=0;s<=5;s++){let hue=(i*29+s*65+(mode==='Aurora'?110:0)+angle/2)%360;g.addColorStop(s/5,`hsla(${hue},94%,64%,${mode==='Aurora'?.7:.9})`)}ctx.fillStyle=g;ctx.fillRect(x,-500,32/scale,2000)}}
 if(mode==='Fractal'){for(let i=0;i<250;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let t=i*.12*scale,a=t+angle*Math.PI/180,radius=4*Math.pow(i,.79)*scale,x=CW/2+Math.cos(a)*radius,y=CH/2+Math.sin(a*1.31)*radius;ctx.fillStyle=`hsla(${(i*8+angle)%360},95%,70%,.8)`;ctx.beginPath();ctx.arc(x,y,Math.max(1,20*scale/(1+i/22)),0,Math.PI*2);ctx.fill()}}
 if(mode==='Static'){for(let i=0;i<1900;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed%CW;seed=(Math.imul(seed,1664525)+1013904223)>>>0;let y=seed%CH;ctx.fillStyle=`hsl(${seed%360},95%,65%)`;ctx.fillRect(x,y,2+seed%4,1+seed%3)}}
 ctx.restore()}
function usesArtworkPath(c){
 return game.isGameCard(c)||c.template==='Standard'||!!MNC_LAYOUT.get(c,'art')||MNC_ART_CUTOUT.visible(c);
}

function fillArtworkRegion(ctx,c){
 ctx.fill(frontArtworkPath(c),'evenodd');
 MNC_ART_CUTOUT.fill(ctx,c);
}

function makeFoilMask(c,mask){
 const cv=document.createElement('canvas');
 cv.width=CW;cv.height=CH;
 const ctx=cv.getContext('2d'),reverse=mask==='reverse';
 ctx.fillStyle=mask==='whole'||reverse?'#fff':'#000';
 ctx.fillRect(0,0,CW,CH);
 if(mask==='art'||reverse){
   ctx.fillStyle=reverse?'#000':'#fff';
   if(reverse&&!usesArtworkPath(c)){
     const r=imgBox(c);
     ctx.fillRect(r.x+24,r.y+30,r.w-48,Math.max(1,r.h-205));
   }else fillArtworkRegion(ctx,c);
 }
 return cv;
}
function clipArtwork(ctx,path,mask){
 if(mask==='art')ctx.clip(path,'evenodd');
 if(mask==='reverse'){
   const reverse=new Path2D(path);
   reverse.rect(0,0,CW,CH);
   ctx.clip(reverse,'evenodd');
 }
}
async function backCanvas(regNumber=null,project=state,card=null){
  // Rules inserts use exactly the same selected set back as all collectibles.
  const designed=project.backMode==='designed'?backs.active(project):null;
  if(designed)return window.MNC_renderBackDesign(designed,project);

  const standard=backs.newDesign('standard','MNC-STANDARD');
  const custom=project.backMode==='custom'&&project.customBack?await imgLoad(project.customBack):null;
  if(custom)standard.layers=[];
  const canvas=await window.MNC_renderBackDesign(standard,project);
  const ctx=canvas.getContext('2d');
  if(custom)fitImage(ctx,custom,{x:50,y:50,w:650,h:950},'cover',1,0,0);
  if(regNumber!=null){
    ctx.fillStyle='#fff';
    ctx.strokeStyle='#000';
    ctx.lineWidth=8;
    ctx.font='bold 150px monospace';
    ctx.textAlign='center';
    ctx.strokeText(String(regNumber),CW/2,210);
    ctx.fillText(String(regNumber),CW/2,210);
  }
  return canvas;
}
let studioFrame=0,foilFrame=0;
async function drawStudioPreview(){
  const c=cardById(currentId);
  if(!c)return;
  const frame=++studioFrame;
  try {
    if(window.MNC_ASSEMBLY_UI?.prepare(c)){
      await window.MNC_ASSEMBLY_UI.draw(c,()=>frame===studioFrame);
      return;
    }
    const cv=await cardCanvas(deep(c),{rounded:true});
    if(frame!==studioFrame)return;
    const preview=$('cardPreview');
    const ctx=preview.getContext('2d');
    ctx.clearRect(0,0,CW,CH);
    ctx.drawImage(cv,0,0);
    if(window.MNC_drawSelection)window.MNC_drawSelection(preview,c);
    window.MNC_drawFrontGuides?.(preview,c);
  }catch(error){console.error(error);}
}
async function renderFoil(){
  const c=cardById($('foilCard').value);
  if(!c)return;
  const frame=++foilFrame;
  try {
    const cv=await cardCanvas(deep(c),{foil:true,recipe:readFoil()});
    if(frame===foilFrame)$('foilCanvas').getContext('2d').drawImage(cv,0,0);
  }catch(error){console.error(error);}
}
function installDrag(){let cv=$('cardPreview'),drag=null;cv.addEventListener('pointerdown',e=>{let c=cardById(currentId);if(!c)return;let r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;let which=y<.18?'title':y>.91?(x>.55?'micro':'credit'):null;if(!which)return;drag=which;cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!drag)return;let c=cardById(currentId),r=cv.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,.025,.975),y=clamp((e.clientY-r.top)/r.height,.03,.98);c[drag==='title'?'titlePosition':drag==='credit'?'creditPosition':'microPosition']=[x,y];drawStudioPreview()});cv.addEventListener('pointerup',()=>{if(drag)persist();drag=null});cv.addEventListener('pointercancel',()=>{drag=null})}
/* Staples: editable eight-up queue, duplex pairing and direct self-contained PDF writer. */
function renderSheets() {
  const wrap=$('sheetQueue');
  wrap.replaceChildren();
  const options=[['','Empty slot'],...state.cards.map(c=>[c.id,c.title+' · '+c.family])];
  for (const [i,sheet] of state.sheets.entries()) {
    const entry=document.createElement('details');
    entry.className='sheet-entry';
    entry.open=i===Number($('proofSheet').value||0);
    const header=document.createElement('summary');
    const updateHeader=()=>{header.textContent='Sheet '+String(i+1).padStart(2,'0')+' · '+(sheet.holoGroup?sheet.holoGroup+' · ':'')+printCutLabel(sheet)+' · '+sheet.slots.filter(id=>cardById(id)).length+' / 8 filled';};
    updateHeader();
    entry.append(header);
    const actions=document.createElement('div');
    actions.className='buttonbar sheet-actions';
    const makeButton=(label,action)=>{
      const btn=document.createElement('button');
      btn.textContent=label;btn.onclick=action;actions.append(btn);
    };
    makeButton('Preview',()=>window.MNC_chooseProofSheet(i));
    makeButton('Duplicate',()=>{
      state.sheets.splice(i+1,0,deep(sheet));persist();renderSheets();window.MNC_chooseProofSheet(i+1);
    });
    makeButton('Remove',()=>{state.sheets.splice(i,1);persist();renderSheets();});
    const finish=document.createElement('select');
    finish.setAttribute('aria-label','Sheet '+(i+1)+' finish');
    dropDownOptions(finish,['Standard','Reverse Holo','Art Holo','Prism','Crazy Holo'].map(v=>[v,v]),sheet.finish);
    finish.onchange=()=>{sheet.finish=finish.value;persist();window.MNC_renderProof();};
    actions.append(finish);entry.append(actions);
    const cutControls=document.createElement('div');
    cutControls.className='sheet-cut-controls';
    const cutLabel=document.createElement('span');
    cutLabel.textContent='Cut method';cutLabel.className='micro';
    const cutChoices=document.createElement('div');
    cutChoices.className='buttonbar sheet-cut-choices';
    cutChoices.setAttribute('role','group');
    cutChoices.setAttribute('aria-label','Sheet '+(i+1)+' cut method');
    for(const [value,label] of [['slit','Slit cut'],['gaps','With gaps']]){
      const button=document.createElement('button');
      button.type='button';button.textContent=label;
      button.dataset.cutMode=value;
      button.setAttribute('aria-pressed',String(printCutMode(sheet)===value));
      button.onclick=()=>{
        sheet.cutMode=value;
        for(const choice of cutChoices.children)choice.setAttribute('aria-pressed',String(choice.dataset.cutMode===value));
        updateHeader();persist();window.MNC_chooseProofSheet(i,false);
      };
      cutChoices.append(button);
    }
    cutControls.append(cutLabel,cutChoices);entry.append(cutControls);
    const slots=document.createElement('div');
    slots.className='sheet-slots';
    for(let j=0;j<8;j++){
      const label=document.createElement('label');
      label.className='label sheet-slot';
      label.textContent='Slot '+(j+1);
      const select=document.createElement('select');
      dropDownOptions(select,options,cardById(sheet.slots[j])?sheet.slots[j]:'');
      select.onchange=()=>{
        sheet.slots[j]=select.value;
        updateHeader();
        updatePrintSummary();
        persist();window.MNC_chooseProofSheet(i,false);
      };
      label.append(select);slots.append(label);
    }
    entry.append(slots);wrap.append(entry);
  }
  if(!state.sheets.length)wrap.textContent='Add a sheet to start the queue.';
  updatePrintSummary();
  $('duplexMode').value=state.duplex||'mirrorColumns';
  updateDuplexNotice();
  syncPrintBack();
  $('includeFinishPreview').checked=!!state.includeFinishPreview;
  $('bleedOn').checked=state.bleed!==false;
  $('backOffsetX').value=state.backOffsetX||0;
  $('backOffsetY').value=state.backOffsetY||0;
  MNC_PRINT_FINISH.sync(state);
  window.MNC_updateProof?.();
}
function updateDuplexNotice(){
  const n=$('duplexNotice');if(!n)return;
  const partial=state.sheets.some(s=>{const count=s.slots.filter(id=>cardById(id)).length;return count>0&&count<8;});
  n.textContent=state.duplex==='same'?(partial?'Warning: same-position backs on partial sheets can produce blank fronts and backs. Use short-edge mirror columns for normal landscape duplex.':'Manual same-position proof: verify your printer mapping.'):(state.duplexMigrated?'Legacy same-position setting upgraded to short-edge mirror columns. Verify a partial test sheet before production.':'Back cells follow the selected physical flip across the complete eight-slot grid, including blanks.');
}
function updatePrintSummary(){
  const count=state.sheets.reduce((total,sheet)=>total+sheet.slots.filter(id=>cardById(id)).length,0);
  $('sheetsSummary').textContent=`${state.sheets.length} sheets · ${count} cards · ${state.sheets.length*2} PDF pages`;
  $('pdfExport').disabled=!count;
  updateDuplexNotice();
}
function syncPrintBack() {
  const active=backs.active(state);
  const option=$('backDesignedOption');
  option.hidden=option.disabled=!active;
  option.textContent=active?'Designed back · '+backs.name(active):'Designed back';
  $('backMode').value=state.backMode||'mnc';
}
function downloadManifest() {
  const keys=['sheet','pdf_front_page','pdf_back_page','front_row','front_column','slot','card_id','catalog_card_id','collection_id','set_card_number','card_title','asset_id','source_filename','finish','back_mode','duplex_mapping','back_x_mm','back_y_mm','back_design','cut_method','back_row','back_column'];
  const design=state.backMode==='designed'?backs.active(state):null;
  const records=state.sheets.flatMap((sheet,i)=>sheet.slots.map((id,j)=>{
    const c=cardById(id),a=artById(c?.sourceAssetId);
    return {sheet:i+1,pdf_front_page:2*i+1,pdf_back_page:2*i+2,front_row:Math.floor(j/4)+1,front_column:j%4+1,slot:j+1,card_id:c?.id||'',catalog_card_id:c?.catalogId||'',collection_id:c?.collectionId||'',set_card_number:c?.collectorNumber||'',card_title:c?.title||'',
      asset_id:a?.id||'',source_filename:a?.originalFilename||'',finish:sheet.finish,back_mode:state.backMode,duplex_mapping:state.duplex,back_x_mm:state.backOffsetX,back_y_mm:state.backOffsetY,
      back_design:design?backs.name(design):'',cut_method:printCutLabel(sheet),back_row:Math.floor(indexOnBack(j,state.duplex)/4)+1,back_column:indexOnBack(j,state.duplex)%4+1};
  }));
  downloadCSV('MNC_Print_Sheets_Manifest.csv',keys,records);
}
function indexOnBack(j,mode='mirrorColumns'){const row=Math.floor(j/4),col=j%4;if(mode==='mirrorRows')return (1-row)*4+col;if(mode==='rotate')return (1-row)*4+(3-col);if(mode==='same')return j;return row*4+(3-col);}
const bytes=s=>new TextEncoder().encode(s);
function fromB64(str){const raw=atob(str),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);return u}
function concat(chunks){let len=chunks.reduce((s,a)=>s+a.length,0),res=new Uint8Array(len),off=0;for(let a of chunks){res.set(a,off);off+=a.length}return res}
class OfflinePDF{
 constructor(){this.objs=[null]}
 reserve(){this.objs.push(null);return this.objs.length-1}
 put(id,u){this.objs[id]=typeof u==='string'?bytes(u):u}
 obj(u){let i=this.reserve();this.put(i,u);return i}
 stream(dict,data){data=typeof data==='string'?bytes(data):data;return this.obj(concat([bytes(dict.replace('%LENGTH%',String(data.length))+'\nstream\n'),data,bytes('\nendstream')]))}
 imageFromCanvas(cv){let b64=cv.toDataURL('image/jpeg',.90).split(',')[1];let data=fromB64(b64);return this.stream(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length %LENGTH% >>`,data)}
 finish(root){let chunks=[new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10])],off=chunks[0].length,positions=[0];for(let i=1;i<this.objs.length;i++){positions[i]=off;let part=concat([bytes(`${i} 0 obj\n`),this.objs[i]||bytes('<< >>'),bytes('\nendobj\n')]);chunks.push(part);off+=part.length}let xref=off;let tail=`xref\n0 ${this.objs.length}\n0000000000 65535 f \n`;for(let i=1;i<this.objs.length;i++)tail+=`${String(positions[i]).padStart(10,'0')} 00000 n \n`;tail+=`trailer\n<< /Size ${this.objs.length} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF`;chunks.push(bytes(tail));return new Blob([concat(chunks)],{type:'application/pdf'})}
}
function pdfEscape(s){return ascii(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')}
const SHEET_W=792, SHEET_H=612;
const PRINT_PAD_PIXELS=48, PRINT_PAD_PT=PRINT_PAD_PIXELS*180/CW;
const printPads=new WeakMap();
function printCutMode(sheet){return sheet?.cutMode==='slit'?'slit':'gaps';}
function printCutLabel(sheet){return printCutMode(sheet)==='slit'?'Slit cut':'With gaps';}
function printOffset(back,project){
  const mm=72/25.4;
  const adjust=value=>clamp(Number(value)||0,-3,3)*mm;
  return {x:back?adjust(project.backOffsetX):0,y:back?adjust(project.backOffsetY):0};
}
function sheetSlot(index,back,project=state,sheet) {
  const slit=printCutMode(sheet)==='slit',offset=printOffset(back,project);
  const x=slit?36+index%4*180:(.29+index%4*2.64)*72+offset.x;
  const top=slit?54+Math.floor(index/4)*252:(.59+Math.floor(index/4)*3.82)*72+offset.y;
  return {x,top,w:180,h:252,bleed:project.bleed===false?0:.04*72};
}
// The slit trim never moves. Only the back artwork moves for printer registration.
// Bleed is outside the assembled block, never between neighbouring cards.
function slitPlacement(index,back,project=state){
  const r=sheetSlot(index,back,project,{cutMode:'slit'}),offset=printOffset(back,project);
  const left=index%4===0?r.bleed:0,right=index%4===3?r.bleed:0;
  const top=index<4?r.bleed:0,bottom=index>=4?r.bleed:0;
  return {
    clip:{x:r.x-left,top:r.top-top,w:r.w+left+right,h:r.h+top+bottom},
    image:{x:r.x+offset.x-PRINT_PAD_PT,top:r.top+offset.y-PRINT_PAD_PT,
      w:r.w+2*PRINT_PAD_PT,h:r.h+2*PRINT_PAD_PT}
  };
}
function paddedPrintCanvas(source){
  if(printPads.has(source))return printPads.get(source);
  const w=CW,h=CH,b=PRINT_PAD_PIXELS;
  const cv=document.createElement('canvas');cv.width=w+2*b;cv.height=h+2*b;
  const ctx=cv.getContext('2d'),sw=source.width,sh=source.height;
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.drawImage(source,b,b,w,h);
  ctx.drawImage(source,0,0,sw,1,b,0,w,b);
  ctx.drawImage(source,0,sh-1,sw,1,b,b+h,w,b);
  for(const [sx,dx] of [[0,0],[sw-1,w+b]]){
    ctx.drawImage(source,sx,0,1,sh,dx,b,b,h);
    for(const [sy,dy] of [[0,0],[sh-1,h+b]])ctx.drawImage(source,sx,sy,1,1,dx,dy,b,b);
  }
  printPads.set(source,cv);
  return cv;
}
function trimTicks({x,top,w,h}) {
  return [0,w].flatMap(dx=>[0,h].flatMap(dy=>{
    const left=dx===0?-1:1,up=dy===0?-1:1,gx=x+dx,gy=top+dy;
    return [[gx+left*3.5,gy,gx+left*7,gy],[gx,gy+up*3.5,gx,gy+up*7]];
  }));
}
function sheetCutTicks(sheet,back,refs,project=state){
  if(printCutMode(sheet)!=='slit')return refs.flatMap((ref,index)=>ref?trimTicks(sheetSlot(index,back,project,sheet)):[]);
  if(back)return [];
  const ticks=[];
  for(let x=36;x<=756;x+=180)ticks.push([x,54-4.68,x,54-14.4],[x,558+4.68,x,558+14.4]);
  for(let y=54;y<=558;y+=252)ticks.push([36-4.68,y,36-14.4,y],[756+4.68,y,756+14.4,y]);
  return ticks;
}
function sheetPrintGuideGroups(sheet,back,refs,project=state){
  return MNC_PRINT_FINISH.guides({
    project,back,refs,slit:printCutMode(sheet)==='slit',
    slot:i=>sheetSlot(i,false,project,sheet),width:SHEET_W,height:SHEET_H,
    trim:sheetCutTicks(sheet,back,refs,project)
  });
}
function sheetHeading(number,back,finish,sheet) {
  return `MNC | SHEET ${String(number).padStart(2,'0')} | ${back?'BACK':'FRONT'} | ${finish.toUpperCase()}${sheet.holoGroup?" | HOLO: "+sheet.holoGroup.toUpperCase().slice(0,64):""} | ${printCutLabel(sheet).toUpperCase()} | LETTER LANDSCAPE`;
}
function sheetFootnote(back) {
  return '2.5 x 3.5 IN CUT | SCALE 100% | '+(back?'CHECK DUPLEX REGISTRATION':'KEEP FRONT/BACK TOGETHER');
}
function finishOptions(sheet,c,project=state) {
  const foil=project.includeFinishPreview&&sheet.finish!=='Standard';
  const recipe=foil?{...(c.foilRecipe||{}),mode:sheet.finish==='Prism'?'Prism':sheet.finish==='Crazy Holo'?'Fractal':'Aurora',
    mask:sheet.finish==='Reverse Holo'?'reverse':sheet.finish==='Art Holo'?'art':'whole'}:null;
  return {foil,recipe};
}
function printPageCommands(sheet,back,refs,number,project) {
  const cmd=['q 1 1 1 rg 0 0 792 612 re f Q'];
  const color=back?'0.56 0.26 0.16':'0.12 0.31 0.46';
  const labels=MNC_PRINT_FINISH.labelPositions(project,back,SHEET_H);
  cmd.push(`BT /F1 9 Tf ${color} rg 27 ${SHEET_H-labels.heading} Td (${pdfEscape(sheetHeading(number,back,sheet.finish,sheet))}) Tj ET`);
  cmd.push(`BT /F1 8 Tf ${color} rg 27 ${SHEET_H-labels.foot} Td (${pdfEscape(sheetFootnote(back))}) Tj ET`);
  for(const [index,ref] of refs.entries()){
    if(!ref)continue;
    const r=sheetSlot(index,back,project,sheet),y=SHEET_H-r.top-r.h;
    const place=(x,y,w,h)=>`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} cm /I${index} Do Q`;
    if(printCutMode(sheet)==='slit'){
      const {clip,image}=slitPlacement(index,back,project);
      cmd.push(`q ${clip.x.toFixed(3)} ${(SHEET_H-clip.top-clip.h).toFixed(3)} ${clip.w.toFixed(3)} ${clip.h.toFixed(3)} re W n`);
      cmd.push(place(image.x,SHEET_H-image.top-image.h,image.w,image.h),'Q');
    }else{
      // Preserve the legacy per-card bleed and gutter treatment.
      if(r.bleed)cmd.push(place(r.x-r.bleed,y-r.bleed,r.w+2*r.bleed,r.h+2*r.bleed));
      cmd.push(place(r.x,y,r.w,r.h));
    }
  }
  for(const group of sheetPrintGuideGroups(sheet,back,refs,project)){
    if(!group.segments.length)continue;
    cmd.push(`q ${group.rgb.join(' ')} RG ${group.width} w 0 J`);
    for(const [x0,y0,x1,y1] of group.segments){
      cmd.push(`${x0.toFixed(3)} ${(SHEET_H-y0).toFixed(3)} m ${x1.toFixed(3)} ${(SHEET_H-y1).toFixed(3)} l`);
    }
    cmd.push('S Q');
  }
  return cmd.join('\n')+'\n';
}

async function exportPDF(){
  const button=$('pdfExport');
  if(!state.sheets.some(sheet=>sheet.slots.some(id=>cardById(id))))return;
  if(state.duplex==='same'&&state.sheets.some(s=>{const n=s.slots.filter(id=>cardById(id)).length;return n>0&&n<8;})&&!confirm('Same-position backs are a manual proof mode. With ordinary short-edge landscape duplex, partial sheets will create blank fronts/backs. Continue with SAME POSITION anyway? Choose Cancel to switch to mirror columns.'))return;
  if(state.setOrganizerProduction&&state.lx26PrintPlan&&!MNC_SET_ORGANIZER.queueMatches(state)&&!confirm('This print queue differs from the active LX26 roster or has digital foil enabled. Return to Set Organizer and rebuild for final production. Export the current manual/proof queue anyway?'))return;
  const project={...state,sheets:deep(state.sheets),cards:deep(state.cards),assets:[...state.assets],backDesigns:deep(state.backDesigns),printFinishing:MNC_PRINT_FINISH.settings(state)};
  const cardsById=new Map(project.cards.map(card=>[card.id,card]));
  button.disabled=true;button.textContent='Preparing PDF…';
  try {
    const pdf=new OfflinePDF(),catalog=pdf.reserve(),pagesRoot=pdf.reserve();
    const font=pdf.obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const pageIds=[],frontCache=new Map(),backCache=new Map();
    for(const [index,sheet] of project.sheets.entries()){
      const cards=sheet.slots.map(id=>cardsById.get(id));
      for (const back of [false,true]) {
        const refs=[];
        for(let j=0;j<8;j++){
          const source=back?indexOnBack(j,project.duplex):j;
          const c=cards[source];
          if(!c){refs.push(null);continue;}
          const reg=project.backMode==='calibration'?source+1:null;
          const cache=back?backCache:frontCache;
          const slit=printCutMode(sheet)==='slit';
          const key=(slit?'slit|':'gaps|')+(back?(globalThis.MNC_RULES_CARD?.backKey(c,reg)??reg):c.id+'|'+(project.includeFinishPreview?sheet.finish:'Standard'));
          if(!cache.has(key)){
            const canvas=back?await backCanvas(reg,project,c):await cardCanvas(c,{...finishOptions(sheet,c,project),project});
            // Separate cache keys retain the original raster for gapped sheets.
            const finished=MNC_PRINT_FINISH.correct(canvas,project,back);
            cache.set(key,pdf.imageFromCanvas(slit?paddedPrintCanvas(finished):finished));
          }
          refs.push(cache.get(key));
        }
        const content=pdf.stream('<< /Length %LENGTH% >>',printPageCommands(sheet,back,refs,index+1,project));
        const images=refs.map((ref,j)=>ref?`/I${j} ${ref} 0 R`:'').join(' ');
        const page=pdf.obj(`<< /Type /Page /Parent ${pagesRoot} 0 R /MediaBox [0 0 ${SHEET_W} ${SHEET_H}] /Resources << /Font << /F1 ${font} 0 R >> /XObject << ${images} >> >> /Contents ${content} 0 R >>`);
        pageIds.push(page);
      }
      button.textContent='Rendering sheet '+(index+1)+' / '+project.sheets.length+'…';
    }
    pdf.put(pagesRoot,`<< /Type /Pages /Kids [ ${pageIds.map(id=>id+' 0 R').join(' ')} ] /Count ${pageIds.length} >>`);
    pdf.put(catalog,`<< /Type /Catalog /Pages ${pagesRoot} 0 R /ViewerPreferences << /PrintScaling /None >> >>`);
    dl(pdf.finish(catalog),'MNC_8up_Duplex_'+project.sheets.length+'_Sheets.pdf');
  } catch(error) {
    console.error(error);alert('PDF export failed: '+error.message);
  } finally {
    button.disabled=false;button.textContent='Download Staples PDF';
  }
}
attachListeners();
