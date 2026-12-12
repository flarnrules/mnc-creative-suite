'use strict';
(() => {
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b;};
  const D=globalThis.MNC_DAMAGE;
  // Native capture opens only as a direct user action. One decode at a time.
  let busy=false,pick=null;
  const photoInputs={};
  const status=el('p','','muted tiny');status.setAttribute('role','status');
  function tell(msg){status.textContent=msg;if(msg)console.info('Photo-to-card:',msg);}
  for(const mode of ['camera','upload']){
    const input=el('input');input.type='file';input.accept='image/*';input.hidden=true;
    if(mode==='camera')input.setAttribute('capture','environment');document.body.append(input);photoInputs[mode]=input;
    input.addEventListener('cancel',()=>{if(pick?.mode===mode)pick=null;});
    input.addEventListener('change',async()=>{
      const req=pick,file=input.files?.[0];input.value='';if(!req||req.mode!==mode||!file||busy)return;pick=null;
      if(state!==req.project||activeTab!==req.tab)return;
      if(!file.type.startsWith('image/')||file.size>32*1024*1024){tell('Choose an image under 32 MB.');alert(status.textContent);return;}
      busy=true;tell('Preparing image…');
      try{
        const uri=await fileToData(file,1700,true);if(state!==req.project||activeTab!==req.tab)return;
        const image=await imgLoad(uri);if(state!==req.project||activeTab!==req.tab)return;if(!image)throw Error('Image could not be decoded');
        const id=uniqueId('ART-',state.assets),name=file.name||'Photo '+new Date().toISOString().slice(0,10);
        state.assets.push({id,title:name.replace(/\.[^.]+$/,''),file:'',dataURI:uri,originalFilename:name,kind:mode==='camera'?'Photo':'Imported artwork',credit:'Unverified - assign before release',source:'Browser import',reviewStatus:'candidate',accent:'#d6af80',w:image.naturalWidth||image.width,h:image.naturalHeight||image.height});
        persist();refreshAll();
        if(req.action==='replace'){
          const c=cardById(req.cardId);if(c&&currentId===req.cardId){setCardArtwork(c,id);persist();refreshStudio();}
        }else if(req.action==='library'&&pendingCardDesign===req.pending&&req.pending){finishCardArtwork(id);}
        else if(req.action==='create'||req.action==='library'){openCardDesigns(id);}
        tell('Image added to project.');
      }catch(e){tell('Could not open image: '+e.message);alert(status.textContent);}finally{busy=false;}
    });
  }
  function choose(mode,action){if(busy){tell('An image is already being prepared.');return;}
    pick={mode,action,project:state,tab:activeTab,cardId:currentId,pending:pendingCardDesign};const input=photoInputs[mode];input.value='';input.click();}
  const dialog=el('dialog','','mnc-photo-dialog');dialog.style.cssText='max-width:min(90vw,420px);padding:18px;';
  const heading=el('h3','New card'),choices=el('div','','buttonbar');
  function close(){if(dialog.open)dialog.close();}
  choices.append(btn('Choose from library',()=>{close();tab('library');}),btn('Upload art',()=>{close();choose('upload','create');}),btn('Take a picture',()=>{close();choose('camera','create');}),btn('Choose design first',()=>{close();openCardDesigns();}),btn('Cancel',close));
  dialog.append(heading,el('p','Choose artwork now, or start with a design and select artwork from the library.'),choices);document.body.append(dialog);
  const newCard=$('addCard');if(newCard)newCard.onclick=()=>{if(!dialog.open)dialog.showModal();};
  const home=$('openSavedCards');if(home)home.after(btn('Take a picture',()=>choose('camera','create')),btn('Upload art',()=>choose('upload','create')),status);
  const lib=$('newArtwork');if(lib){const host=lib.closest('label')||lib;host.after(btn('Take a picture',()=>choose('camera','library')));}
  const useArt=$('useArt');if(useArt)useArt.after(btn('Replace with photo',()=>{if(cardById(currentId))choose('camera','replace');}));
  if(!D)return;
  const page=$('damageLab');if(!page)return;
  const selection=$('damageCard'),preset=$('damagePreset'),enabled=$('damageEnabled'),foil=$('damageFoil'),preview=$('damagePreview'),notice=$('damageStatus');
  const fields=['height','width','reflection','shadow','light'];
  let savedCard='',project=null,base=null,baseKey='',sequence=0,running=false,queued=false,raf=0;
  const clear=()=>{base=null;baseKey='';sequence++;};
  for(const p of D.presets()){const opt=el('option',p.id+' · '+p.title);opt.value=p.id;preset.append(opt);}
  function selected(){return cardById(selection.value);}
  function form(){return D.normalize({preset:preset.value,enabled:enabled.checked,...Object.fromEntries(fields.map(k=>[k,Number($('damage_'+k).value)]))});}
  function selectRecipe(c){const r=D.effective(c,state)||D.suggested(c)||D.normalize({preset:preset.options[0]?.value,enabled:false});if(!r)return;
    preset.value=r.preset;enabled.checked=r.enabled;for(const k of fields)$('damage_'+k).value=String(r[k]);
    const suggested=D.match(c);notice.textContent=suggested?'Historical callback: '+suggested+'. Save to keep this recipe on the card.':'Choose any historical error pattern.';}
  function sync(){const c=cardById(currentId)||state.cards[0];dropDownOptions(selection,state.cards.map(x=>[x.id,x.title+' ['+x.id+']']),c?.id||'');
    project=state;savedCard=selection.value;selectRecipe(selected());clear();schedule();}
  function schedule(){queued=true;if(running||raf||activeTab!=='damageLab')return;raf=requestAnimationFrame(()=>{raf=0;void render();});}
  async function render(){if(running||activeTab!=='damageLab')return;running=true;queued=false;
    const stamp=sequence,c=selected(),p=state,id=c?.id,key=id+'|'+foil.checked;
    try{
      if(!c){preview.getContext('2d').clearRect(0,0,preview.width,preview.height);return;}
      if(!base||baseKey!==key){const cv=await cardCanvas(deep(c),{w:500,h:700,rounded:true,includeDamage:false,includeImprint:foil.checked,foil:foil.checked&&!!c.foilRecipe&&c.foilRecipe.mode!=='None'});
        if(stamp!==sequence||p!==state||activeTab!=='damageLab'||selected()?.id!==id)return;base=cv;baseKey=key;}
      if(stamp!==sequence||p!==state||activeTab!=='damageLab')return;
      const ctx=preview.getContext('2d');ctx.clearRect(0,0,preview.width,preview.height);ctx.drawImage(base,0,0,preview.width,preview.height);
      const r=form();if(r?.enabled&&r.height){const ok=D.apply(preview,r);notice.textContent=ok?D.backend()+' · '+r.preset+' · Save to keep changes.':'Damage preview failed; clean card retained.';}else notice.textContent='Damage off · clean preview.';
    }catch(e){notice.textContent='Preview unavailable: '+e.message;}finally{running=false;if(queued)schedule();}
  }
  selection.onchange=()=>{savedCard=selection.value;currentId=savedCard;selectRecipe(selected());clear();schedule();};
  foil.onchange=()=>{clear();schedule();};preset.onchange=()=>{enabled.checked=true;schedule();};enabled.onchange=schedule;
  for(const k of fields)$('damage_'+k).oninput=schedule;
  $('damageSave').onclick=()=>{const c=selected(),r=form();if(!c||!r||project!==state||savedCard!==c.id)return;c.damageRecipe=r;persist();notice.textContent='Saved '+r.preset+(r.enabled?' · enabled':' · disabled')+'.';};
  $('damageFoilLink').onclick=()=>{if(selected())currentId=selection.value;tab('prism');};
  const foam=$('sendFoilCard');if(foam)foam.after(btn('Damage Lab',()=>{const c=cardById($('fullFoilCard').value);if(c)currentId=c.id;tab('damageLab');}));
  const old=window.MNC_tabChanged;window.MNC_tabChanged=function(name){old?.(name);if(name==='damageLab')sync();else{clear();queued=false;if(raf){cancelAnimationFrame(raf);raf=0;}}};
})();
