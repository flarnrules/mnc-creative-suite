'use strict';
(()=>{
  const R=globalThis.MNC_RULES_CARD;
  if(!R)return;
  const el=(tag,content,cls)=>{
    const n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n;
  };
  function btn(label,run,cls){
    const b=el('button',label,cls);b.type='button';b.onclick=run;return b;
  }
  let dialog=null;
  async function open(card=null,{link=!!state.setOrganizerProduction}={}){
    if(dialog?.open)return;
    const project=state;
    if(card&&!R.is(card))throw Error('Choose a generated rules card.');
    let data=R.draft(project,card),side='front',saving=false,dirty=false;
    if(!Array.isArray(data.front)||!Array.isArray(data.back)||data.front.length!==4||data.back.length!==4||[...data.front,...data.back].some(r=>!r||typeof r!=='object')){
      if(!confirm('This rules reference is incomplete. Open the stock wording for repair? Nothing changes until Save.'))return;
      data=R.draft(project);dirty=true;
    }
    const d=dialog=el('dialog',undefined,'panel mnc-rules-dialog');
    d.setAttribute('aria-labelledby','rulesInsertHeading');
    const header=el('div',undefined,'sectionhead'),intro=el('div'),heading=el('h2',card?'Edit rules card':'Create rules card');
    heading.id='rulesInsertHeading';
    intro.append(heading,el('p','One unnumbered, double-sided reference per pack. Preview the editable LX26 playtest rules before saving.','muted'));
    const close=btn('Cancel',()=>d.close());header.append(intro,close);
    const layout=el('div',undefined,'mnc-rules-layout'),previews=el('div',undefined,'mnc-rules-previews'),editor=el('div',undefined,'mnc-rules-editor');
    const faces={};
    for(const which of ['front','back']){
      const figure=el('figure',undefined,'mnc-rules-face'),cv=el('canvas');
      cv.width=750;cv.height=1050;cv.setAttribute('aria-label',which==='front'?'Rules card front preview':'Rules card reverse preview');
      figure.append(el('figcaption',which==='front'?'01 · QUICK START':'02 · REFERENCE'),cv);previews.append(figure);faces[which]=cv;
    }
    const settings=el('div',undefined,'pair'),tabs=el('div',undefined,'buttonbar'),fields=el('div',undefined,'mnc-rules-fields'),status=el('p',undefined,'status-line');
    status.setAttribute('role','status');
    function input(host,label,value,change,{max=60,multiline=false}={}){
      const l=el('label',label,'label'),i=el(multiline?'textarea':'input');
      i.maxLength=max;i.value=value;
      if(multiline)i.rows=3;else i.type='text';
      i.oninput=()=>{change(i.value);dirty=true;redraw();};l.append(i);host.append(l);return i;
    }
    function fieldsForSide(){
      fields.replaceChildren();
      const key=side==='front'?'frontTitle':'backTitle';
      input(fields,'Side title',data[key],v=>data[key]=v);
      data[side].forEach((row,i)=>{
        const block=el('section',undefined,'mnc-rules-section');
        input(block,'Section '+(i+1)+' heading',row.heading,v=>row.heading=v,{max:40});
        input(block,'Rules text',row.body,v=>row.body=v,{max:400,multiline:true});
        fields.append(block);
      });
      for(const t of tabs.children)t.setAttribute('aria-pressed',String(t.dataset.side===side));
    }
    function changeSide(which){side=which;fieldsForSide();}
    for(const [which,label] of [['front','Quick start'],['back','Special plays']]){
      const b=btn(label,()=>changeSide(which));b.dataset.side=which;tabs.append(b);
    }
    function settingsFields(){
      settings.replaceChildren();
      input(settings,'Set code',data.setCode,v=>data.setCode=v.trim().toUpperCase(),{max:12});
      input(settings,'Footer label',data.editionLabel,v=>data.editionLabel=v);
    }
    const footer=el('div',undefined,'mnc-rules-actions buttonbar');
    const save=btn(link?'Save & link to every pack':'Save rules card',async()=>{
      if(saving)return;
      if(state!==project){status.textContent='Project changed. Reopen the editor in the current project.';return;}
      try{
        const previous=R.linked(project);
        if(link&&previous&&previous!==card&&!confirm('Link this rules card in place of '+previous.title+'? The previous card will remain saved.'))return;
        const c=R.save(project,data,card,{link});card=c;dirty=false;saving=true;save.disabled=close.disabled=true;
        // Commit immediately as a normal project save. A failed disk save is
        // reported without deleting the in-memory reference or old project.
        const saved=await saveImportedProject();
        refreshAll();
        if(saved){d.close();window.MNC_SET_ORGANIZER_UI?.refresh();}
        else{
          card=c;status.textContent='Rules card is in the open project but its save failed. Export Project JSON before closing.';
        }
      }catch(e){status.textContent=e.message||String(e);}
      finally{saving=false;close.disabled=false;redraw(false);}
    },'accent-btn');
    function download(which){
      const issues=R.preflight(data).errors;
      if(issues.length){status.textContent=issues[0];return;}
      canvasPNG(R.canvas({rulesInsert:data,cutRadius:38},which),'MNC_'+data.setCode+'_Rules_'+which+'.png');
    }
    const frontPNG=btn('Front PNG',()=>download('front')),backPNG=btn('Reverse PNG',()=>download('back'));
    const reset=btn('Restore draft wording',()=>{
      if(!confirm('Restore the suggested rules wording in this editor? Your saved rules are not changed until Save.'))return;
      data=R.draft(project);dirty=true;settingsFields();fieldsForSide();redraw();
    });
    footer.append(reset,frontPNG,backPNG,save);
    function redraw(updateStatus=true){
      const result=R.preflight(data,faces.front.getContext('2d'));
      for(const which of ['front','back'])R.paint(faces[which].getContext('2d'),{rulesInsert:data},which,result);
      save.disabled=saving||result.errors.length>0;
      frontPNG.disabled=backPNG.disabled=!!result.errors.length;
      if(updateStatus)status.textContent=result.errors[0]||'Ready at 2.5 × 3.5 in · '+(result.front.size*.24).toFixed(1)+' pt front / '+(result.back.size*.24).toFixed(1)+' pt reverse · standard stock, no artwork required.';
    }
    editor.append(settings,tabs,fields);
    layout.append(previews,editor);d.append(header,layout,status,footer);
    d.addEventListener('cancel',event=>{if(saving||dirty&&!confirm('Discard the unsaved rules-card edits?'))event.preventDefault();});
    close.onclick=()=>{if(!saving&&(!dirty||confirm('Discard the unsaved rules-card edits?')))d.close();};
    d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;},{once:true});
    settingsFields();fieldsForSide();redraw();document.body.append(d);d.showModal();
  }
  function openFromGame(){
    const linked=R.linked(state);
    if(R.is(linked))return open(linked,{link:true});
    const saved=state.cards.find(R.is);
    return open(saved||null,{link:!!state.setOrganizerProduction});
  }
  const gameAnchor=$('addGolden');
  if(gameAnchor){
    const b=btn('Rules card',()=>{void openFromGame();},'accent-btn');
    gameAnchor.before(b);
  }
  // Generated rules are references, not collectible templates. Route the
  // ordinary saved-card entry point to their dedicated text/preview editor.
  const openStudio=window.MNC_openStudioCard;
  if(openStudio)window.MNC_openStudioCard=(c,...args)=>R.is(c)?open(c,{link:R.linked(state)===c}):openStudio(c,...args);
  const priorRefresh=window.refreshStudio;
  if(priorRefresh&&$('rightPane')){
    const guide=el('div',undefined,'mnc-rules-inspector');
    guide.append(el('h3','Rules insert'),el('p','Edit the two-sided reference in its own editor. It is not a collectible and does not use a card number, rarity or artwork.','muted'),
      btn('Edit rules card',()=>{const c=cardById(currentId);if(R.is(c))void open(c,{link:R.linked(state)===c});},'accent-btn'));
    guide.hidden=true;$('rightPane').prepend(guide);
    window.refreshStudio=()=>{
      priorRefresh();
      const active=R.is(cardById(currentId));
      guide.hidden=!active;$('rightPane').classList.toggle('mnc-rules-selected',active);
      if(active){for(const id of ['cardEditLayout','cardOpenFoil','cloneCard'])if($(id))$(id).disabled=true;}
    };
  }
  window.MNC_RULES_UI={open,openFromGame};
})();
