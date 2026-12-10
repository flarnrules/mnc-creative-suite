'use strict';
(()=>{
  const R=globalThis.MNC_RULES_CARD;if(!R)return;
  const el=(tag,content,cls)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n;};
  function btn(label,run,cls){const b=el('button',label,cls);b.type='button';b.onclick=run;return b;}
  let dialog=null;
  async function open(card=null,{link=!!state.setOrganizerProduction}={}){
    if(dialog?.open)return;
    const project=state,entryCard=card;
    if(card&&!R.is(card))throw Error('Choose a generated rules card.');
    card=R.master(project,card);
    if(entryCard&&!card)throw Error('The rules master is missing. Choose the linked rules card in Set Organizer.');
    link=link||!!card&&R.linked(project)===card;
    let data=R.draft(project,card),saving=false,dirty=false,epoch=0;
    if(!Array.isArray(data.front)||data.front.some(r=>!r||typeof r!=='object')){
      if(!confirm('Open the stock wording to repair this incomplete rules draft? Nothing changes until Save.'))return;
      data=R.draft(project);dirty=true;
    }
    let picked=entryCard?.rulesCopy?.packId||R.packList(project)[0]?.id||'';
    const d=dialog=el('dialog',undefined,'panel mnc-rules-dialog');
    d.setAttribute('aria-labelledby','rulesInsertHeading');
    const header=el('div',undefined,'sectionhead'),intro=el('div'),heading=el('h2',card?'Edit rules card':'Create rules card');
    heading.id='rulesInsertHeading';
    intro.append(heading,el('p','One rules face, the normal LX26 back, and a unique randomized holo for each numbered pack insert. Edit the master wording once; all copies follow it.','muted'));
    const close=btn('Cancel',()=>d.close());header.append(intro,close);
    const layout=el('div',undefined,'mnc-rules-layout'),previews=el('div',undefined,'mnc-rules-previews'),editor=el('div',undefined,'mnc-rules-editor');
    const faces={};
    for(const which of ['front','back']){
      const figure=el('figure',undefined,'mnc-rules-face'),cv=el('canvas');
      cv.width=750;cv.height=1050;cv.setAttribute('aria-label',which==='front'?'Rules card front':'Normal selected set back');
      figure.append(el('figcaption',which==='front'?'01 · RULES & UNIQUE HOLO':'02 · NORMAL SET BACK'),cv);
      previews.append(figure);faces[which]=cv;
    }
    const previewNote=el('p','', 'muted tiny mnc-rules-preview-note');
    previews.append(previewNote);
    const settings=el('div',undefined,'mnc-rules-settings'),fields=el('div',undefined,'mnc-rules-fields'),status=el('p',undefined,'status-line');
    status.setAttribute('role','status');
    function input(host,label,value,change,{max=60,multiline=false}={}){
      const l=el('label',label,'label'),i=el(multiline?'textarea':'input');
      i.maxLength=max;i.value=value??'';
      if(multiline)i.rows=4;else i.type='text';
      i.oninput=()=>{change(i.value);dirty=true;redraw();};l.append(i);host.append(l);return i;
    }
    function changeRows(){dirty=true;fieldsForRules();redraw();}
    function fieldsForRules(){
      fields.replaceChildren();
      data.front.forEach((row,i)=>{
        const block=el('section',undefined,'mnc-rules-section'),bar=el('div',undefined,'buttonbar');
        input(block,'Section '+(i+1)+' heading (optional)',row.heading,v=>row.heading=v,{max:40});
        input(block,'Rules text',row.body,v=>row.body=v,{max:400,multiline:true});
        const up=btn('Move up',()=>{[data.front[i-1],data.front[i]]=[data.front[i],data.front[i-1]];changeRows();});
        const down=btn('Move down',()=>{[data.front[i],data.front[i+1]]=[data.front[i+1],data.front[i]];changeRows();});
        const remove=btn('Remove section',()=>{data.front.splice(i,1);changeRows();});
        up.disabled=i===0;down.disabled=i===data.front.length-1;remove.disabled=data.front.length===1;
        bar.append(up,down,remove);block.append(bar);fields.append(block);
      });
      const add=btn('+ Add section',()=>{data.front.push({heading:'',body:''});changeRows();});
      add.disabled=data.front.length>=8;fields.append(add);
    }
    function picks(){
      const packs=R.packList(project);
      return packs.map((k,i)=>{
        const c=card?R.packCopies(project,card).find(x=>x.pack===k.id)?.card:null;
        const serial='R'+String(i+1).padStart(3,'0')+'-R'+String(packs.length).padStart(3,'0');
        return [k.id,serial+(c&&R.hasHolo(project,c)?' · holo ready':' · needs holo'),c,i+1,packs.length];
      });
    }
    const chooseLabel=el('label','Preview / edit a numbered copy','label'),select=el('select');
    chooseLabel.append(select);
    function refreshSelect(){
      select.replaceChildren();
      const entries=picks();
      if(!entries.length){const o=el('option','Load a production pack plan first');o.value='';select.append(o);select.disabled=true;picked='';return;}
      select.disabled=false;
      for(const [id,label] of entries){const o=el('option',label);o.value=id;select.append(o);}
      if(!entries.some(x=>x[0]===picked))picked=entries[0][0];
      select.value=picked;
    }
    select.onchange=()=>{picked=select.value;redraw();};
    function settingsFields(){
      settings.replaceChildren();
      input(settings,'Card title',data.frontTitle,v=>data.frontTitle=v);
      const row=el('div',undefined,'pair');
      input(row,'Set code',data.setCode,v=>data.setCode=v.trim().toUpperCase(),{max:12});
      input(row,'Footer label',data.editionLabel,v=>data.editionLabel=v);
      settings.append(row);
      const opacity=el('label','Rules paper opacity · ','label'),amount=el('span',Math.round((data.paperOpacity??.88)*100)+'%'),range=el('input');
      range.type='range';range.min=76;range.max=100;range.step=1;range.value=Math.round((data.paperOpacity??.88)*100);
      range.oninput=()=>{data.paperOpacity=Number(range.value)/100;amount.textContent=range.value+'%';dirty=true;redraw();};
      opacity.append(amount,range);settings.append(opacity,el('p','Lower opacity reveals more of the holo behind your wording. The text-fit check prevents overflow.','muted tiny'),chooseLabel);
      refreshSelect();
    }
    const footer=el('div',undefined,'mnc-rules-actions buttonbar');
    async function commit(openFoil=false){
      if(saving)return;
      if(state!==project){status.textContent='Project changed. Reopen the rules editor.';return;}
      try{
        const previous=R.linked(project);
        if(link&&previous&&previous!==card&&!confirm('Link this rules master instead of '+previous.title+'? The old card remains saved.'))return;
        const c=R.save(project,data,card,{link});card=c;dirty=false;saving=true;redraw();
        const saved=await saveImportedProject();
        if(state!==project)throw Error('Project changed while saving.');
        refreshAll();
        if(!saved){status.textContent='Rules are in the open project but its save failed. Export Project JSON before closing.';return;}
        const target=R.copyForPack(project,picked)||c;
        d.close();window.MNC_SET_ORGANIZER_UI?.refresh();
        if(openFoil)window.MNC_openFoilForLayer?.(target,'background');
      }catch(e){status.textContent=e.message||String(e);}
      finally{saving=false;if(d.open)redraw(false);}
    }
    const save=btn(link?'Save wording & numbered copies':'Save rules wording',()=>commit(false),'accent-btn');
    const foil=btn('Save & open Foil Lab',()=>commit(true),'accent-btn');
    function previewRecord(){
      const pick=picks().find(x=>x[0]===picked);
      const c=pick?.[2]||card||R.record(project,data);
      const shown={...c,rulesInsert:JSON.parse(JSON.stringify(data))};
      // A draft is an isolated preview: give the exact real serial without
      // looking up unsaved master wording or creating any extra card records.
      if(pick)shown.rulesCopy={masterId:card?.id||'draft',packId:picked,number:pick[3],total:pick[4],version:1};
      const snap=card?{...project,cards:project.cards.map(x=>x.id===card.id?{...card,rulesInsert:shown.rulesInsert}:x)}:project;
      return {shown,snap};
    }
    const frontPNG=btn('Selected front PNG',async()=>{
      try{const {shown,snap}=previewRecord();canvasPNG(await cardCanvas(shown,{project:snap}),'MNC_'+data.setCode+'_Rules_'+R.number(shown,snap)+'.png');}catch(e){status.textContent=e.message;}
    });
    const reset=btn('Restore suggested wording',()=>{
      if(!confirm('Replace the wording in this editor with the suggested draft? Saved rules remain unchanged until Save.'))return;
      data=R.draft(project);dirty=true;settingsFields();fieldsForRules();redraw();
    });
    footer.append(reset,frontPNG,save,foil);
    function redraw(updateStatus=true){
      const token=++epoch,result=R.preflight(data,faces.front.getContext('2d'));
      const {shown,snap}=previewRecord();
      R.paint(faces.front.getContext('2d'),shown,snap,result);
      const entry=picks().find(x=>x[0]===picked);
      previewNote.textContent=entry?.[2]&&R.hasHolo(project,entry[2])?'Saved numbered holo · wording preview':'Numbered copy · holo generated in Foil Lab';
      if(!result.errors.length&&MNC_FOIL_IMPRINTS.list(shown).length)
        void cardCanvas(shown,{project:snap}).then(cv=>{
          if(epoch===token&&d.open){const ctx=faces.front.getContext('2d');ctx.clearRect(0,0,750,1050);ctx.drawImage(cv,0,0);}
        }).catch(e=>{if(epoch===token)previewNote.textContent='Could not load saved holo: '+e.message;});
      save.disabled=foil.disabled=saving||!!result.errors.length;
      foil.disabled ||= !link;
      frontPNG.disabled=saving||!!result.errors.length;close.disabled=saving;
      if(updateStatus)status.textContent=result.errors[0]||'Fits at 2.5 × 3.5 in · '+(result.front.size*.24).toFixed(1)+' pt body · '+R.packList(project).length+' independently numbered pack inserts. After saving, generate all missing backgrounds in Foil Lab.';
    }
    editor.append(settings);
    if(card?.rulesInsert?.version===1||card?.rulesInsertV1Backup){
      const old=card.rulesInsertV1Backup||card.rulesInsert,details=el('details'),summary=el('summary','Previous two-sided wording (retained for reference)');
      details.append(summary,el('p','This single-face draft is condensed to fit. Edit it in your own voice; saving preserves the previous reference in the project.','tiny muted'));
      for(const row of [...(old.front||[]),...(old.back||[])])details.append(el('p',(row.heading||'')+' · '+(row.body||''),'tiny'));
      editor.append(details);
    }
    editor.append(fields);layout.append(previews,editor);d.append(header,layout,status,footer);
    d.addEventListener('cancel',e=>{if(saving||dirty&&!confirm('Discard unsaved rules wording?'))e.preventDefault();});
    close.onclick=()=>{if(!saving&&(!dirty||confirm('Discard unsaved rules wording?')))d.close();};
    d.addEventListener('close',()=>{epoch++;d.remove();if(dialog===d)dialog=null;},{once:true});
    settingsFields();fieldsForRules();document.body.append(d);d.showModal();redraw();
    void backCanvas(null,project).then(cv=>{if(d.open)faces.back.getContext('2d').drawImage(cv,0,0);}).catch(e=>{if(d.open)previewNote.textContent='Shared back preview unavailable: '+e.message;});
  }
  function openFromGame(){
    const linked=R.linked(state);
    if(R.is(linked))return open(linked,{link:true});
    return open(state.cards.find(c=>R.is(c)&&!R.isCopy(c))||null,{link:!!state.setOrganizerProduction});
  }
  const gameAnchor=$('addGolden');
  if(gameAnchor)gameAnchor.before(btn('Rules card',()=>{void openFromGame();},'accent-btn'));
  const openStudio=window.MNC_openStudioCard;
  if(openStudio)window.MNC_openStudioCard=(c,...args)=>R.is(c)?open(c,{link:R.linked(state)===R.master(state,c)}):openStudio(c,...args);
  const priorRefresh=window.refreshStudio;
  if(priorRefresh&&$('rightPane')){
    const guide=el('div',undefined,'mnc-rules-inspector');
    guide.append(el('h3','Rules insert'),el('p','Edit master wording once; numbered copies have their own background holo and use the normal set back.','muted'),
      btn('Edit rules card',()=>{const c=cardById(currentId);if(R.is(c))void open(c,{link:R.linked(state)===R.master(state,c)});},'accent-btn'),
      btn('Open in Foil Lab',()=>{const c=cardById(currentId);if(R.is(c))window.MNC_openFoilForLayer?.(c,'background');}));
    guide.hidden=true;$('rightPane').prepend(guide);
    window.refreshStudio=()=>{
      priorRefresh();const active=R.is(cardById(currentId));
      guide.hidden=!active;$('rightPane').classList.toggle('mnc-rules-selected',active);
      if(active&&$('cloneCard'))$('cloneCard').disabled=true;
    };
  }
  window.MNC_RULES_UI={open,openFromGame};
})();
