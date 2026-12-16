'use strict';
(()=>{
  const R=globalThis.MNC_RULES_CARD;if(!R)return;
  const el=(tag,content,cls)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n;};
  function btn(label,run,cls){const b=el('button',label,cls);b.type='button';b.onclick=run;return b;}
  let dialog=null;
  let gallery=null;
  // A review-only snapshot. The holo-only view uses the existing card
  // compositor, with the paper/text and non-background imprints hidden.
  // Never save these visibility changes to a physical numbered copy.
  function galleryCard(card,view){
    const c=JSON.parse(JSON.stringify(card));
    if(view==='holo'){
      const layout=c.layoutDesign??={version:1,layers:{},order:[]},layers=layout.layers??={};
      for(const id of ['rulesPanel','rulesText',...MNC_FOIL_IMPRINTS.list(c).filter(r=>r.target!=='background').map(r=>r.id)]){
        layers[id]={...layers[id],hidden:true};
      }
    }
    return c;
  }
  function openGallery({master=null,onPick=null}={}){
    if(gallery?.open)return;
    const project=state,chosen=R.master(project,master)||R.master(project,R.linked(project));
    let entries=[],problem='';
    try{
      if(!R.is(chosen)||chosen.rulesInsert.version!==2||chosen.rulesInsert.numberMode!=='copies')
        problem='Save a linked rules master with numbered copies before reviewing the gallery.';
      else{
        entries=R.packCopies(project,chosen);
        if(!entries.length)problem='Load a production pack plan, then save its numbered rules copies.';
      }
    }catch(e){problem=e.message||String(e);}
    const duplicates=R.repeatedHolo(project,entries),parts=R.partCount(chosen?.rulesInsert);
    const pad=n=>String(n).padStart(3,'0');
    const info=entries.map(entry=>{
      const part=R.partIndex(chosen?.rulesInsert,entry.index)+1;
      return {...entry,part,ready:!!entry.card&&R.hasHolo(project,entry.card),duplicate:!!entry.card&&duplicates.has(entry.card.id)};
    });
    const ready=info.filter(x=>x.ready&&!x.duplicate).length;
    const d=gallery=el('dialog',undefined,'panel mnc-rules-gallery');
    d.setAttribute('aria-label','Rules card gallery');
    const top=el('div',undefined,'mnc-rules-gallery-top'),heading=el('div'),
      title=el('h2','Rules card gallery'),summary=el('p',problem||info.length+' numbered cards · '+parts+' rule part'+(parts===1?'':'s')+' · '+ready+'/'+info.length+' unique holos ready','muted');
    heading.append(title,summary);
    const head=el('div',undefined,'sectionhead'),actions=el('div',undefined,'buttonbar');
    const close=btn('Close',()=>d.close());
    if(!dialog?.open)actions.append(btn('Edit rules card',()=>{d.close();void openFromGame();}));
    actions.append(close);head.append(heading,actions);top.append(head);
    const toolbar=el('div',undefined,'mnc-rules-gallery-toolbar buttonbar');
    let view='cards',epoch=0,active=0,jobs=[];
    const cache=new Map(),grid=el('div',undefined,'mnc-rules-gallery-grid'),
      progress=el('p',undefined,'muted tiny mnc-rules-gallery-progress');
    progress.setAttribute('role','status');
    const frontBtn=btn('Finished cards',()=>switchView('cards')),holoBtn=btn('Holo only',()=>switchView('holo'));
    const sizeLabel=el('label','Card size','label'),size=el('select');
    for(const [value,label] of [['112','Compact'],['150','Comfortable'],['220','Large']]){
      const option=el('option',label);option.value=value;size.append(option);
    }
    size.value='112';size.onchange=()=>grid.style.setProperty('--mnc-rules-tile',size.value+'px');
    sizeLabel.append(size);toolbar.append(frontBtn,holoBtn,sizeLabel);
    top.append(toolbar,el('p','Read-only review of saved copies. Click a card to inspect that pack in the rules editor.','muted tiny'),progress);
    d.append(top,grid);
    function switchView(next){if(next!==view){view=next;rebuild();}}
    function current(job){return d.open&&state===project&&job.token===epoch;}
    function report(stats){
      progress.textContent=stats.done+'/'+stats.total+' previews loaded'+(stats.failed?' · '+stats.failed+' could not render':'')+
        (view==='holo'?' · Saved backgrounds without rules paper or text.':' · Printed front design before sheet finishing.');
    }
    // Limit image decoding/rendering to three thumbnails at a time, even if
    // the user rapidly toggles views. Cache completed thumbnails per mode.
    function pump(){
      while(d.open&&state===project&&active<3&&jobs.length){
        const job=jobs.shift();if(!current(job))continue;
        active++;
        void (async()=>{
          try{
            const cv=await cardCanvas(galleryCard(job.entry.card,job.view),{w:240,h:336,rounded:true,foil:false,captureText:false,project});
            cv.setAttribute('aria-hidden','true');
            if(d.open&&state===project)cache.set(job.key,cv);
            if(current(job)){job.host.replaceChildren(cv);job.stats.done++;report(job.stats);}
          }catch(e){
            if(current(job)){
              job.host.textContent='Preview unavailable';job.host.title=e.message||String(e);
              job.status.textContent='Could not render';job.status.classList.add('mnc-rules-gallery-warning');
              job.stats.failed++;report(job.stats);
            }
          }finally{active--;pump();}
        })();
      }
    }
    function rebuild(){
      const token=++epoch;jobs=[];
      frontBtn.setAttribute('aria-pressed',String(view==='cards'));holoBtn.setAttribute('aria-pressed',String(view==='holo'));
      grid.replaceChildren();
      if(!info.length){grid.append(el('p',problem||'No numbered rules copies yet.','mnc-rules-gallery-empty'));progress.textContent='';return;}
      const stats={done:0,failed:0,total:info.filter(x=>x.card).length};
      for(const entry of info){
        const label='Pack '+pad(entry.index)+'/'+pad(entry.total),partLabel='Rule '+pad(entry.part)+'/'+pad(parts);
        const tile=el('button',undefined,'mnc-rules-gallery-tile');tile.type='button';
        tile.disabled=!entry.card;tile.setAttribute('aria-label','Inspect '+label+' · '+partLabel);
        const preview=el('div',entry.card?'Rendering…':'Copy not prepared','mnc-rules-gallery-thumb');
        const status=el('span',!entry.card?'Not prepared':entry.duplicate?'Repeated holo':entry.ready?'Holo ready':'Needs holo',
          'mnc-rules-gallery-state'+(entry.ready&&!entry.duplicate?'':' mnc-rules-gallery-warning'));
        const captions=el('div',undefined,'mnc-rules-gallery-caption');
        captions.append(el('strong',label),el('span',partLabel),status);
        tile.append(preview,captions);grid.append(tile);
        tile.onclick=()=>{
          if(!entry.card||state!==project)return;
          d.close();
          if(onPick)onPick(entry);
          else void open(entry.card,{link:R.linked(project)===chosen});
        };
        if(entry.card){
          const key=view+':'+entry.card.id,cv=cache.get(key);
          if(cv){preview.replaceChildren(cv);stats.done++;}
          else jobs.push({token,entry,view,key,host:preview,status,stats});
        }
      }
      report(stats);pump();
    }
    d.addEventListener('close',()=>{epoch++;jobs=[];cache.clear();d.remove();if(gallery===d)gallery=null;},{once:true});
    document.body.append(d);d.showModal();rebuild();
  }

  async function open(card=null,{link=!!state.setOrganizerProduction,ensureFive=false}={}){
    if(dialog?.open)return;
    const project=state,entryCard=card;
    if(card&&!R.is(card))throw Error('Choose a generated rules card.');
    card=R.master(project,card);
    if(entryCard&&!card)throw Error('The rules master is missing. Choose the linked rules card in Set Organizer.');
    link=link||!!card&&R.linked(project)===card;
    let data=R.draft(project,card),saving=false,dirty=false,epoch=0;
    if((data.parts!==undefined&&(!Array.isArray(data.parts)||data.parts.length<1||data.parts.length>R.MAX_PARTS))||
       !Array.from({length:R.partCount(data)},(_,i)=>R.editPart(data,i)).every(p=>p&&Array.isArray(p.front)&&p.front.every(r=>r&&typeof r==='object'))){
      if(!confirm('Open the stock wording to repair this incomplete rules draft? Nothing changes until Save.'))return;
      data=R.draft(project);dirty=true;
    }
    if(ensureFive&&R.partCount(data)<5){R.ensureFive(data);dirty=true;}
    let activePart=ensureFive?Math.min(4,R.partCount(data)-1):R.partForCard(entryCard,data),picked=entryCard?.rulesCopy?.packId||R.packList(project)[0]?.id||'';
    const d=dialog=el('dialog',undefined,'panel mnc-rules-dialog');
    d.setAttribute('aria-labelledby','rulesInsertHeading');
    const header=el('div',undefined,'sectionhead'),intro=el('div'),heading=el('h2',card?'Edit rules card':'Create rules card');
    heading.id='rulesInsertHeading';
    intro.append(heading,el('p','One rules insert per pack. Rules parts repeat in sequence. Editable draft parts must be completed before production.','muted'));
    const close=btn('Cancel',()=>d.close());
    const allRules=btn('Rules gallery',()=>openGallery({master:card,onPick:entry=>{
      activePart=R.partIndex(data,entry.index);picked=entry.pack;settingsFields();fieldsForRules();redraw();
    }}));
    const headActions=el('div',undefined,'buttonbar');headActions.append(allRules,close);header.append(intro,headActions);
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
    function activePage(){return R.editPart(data,activePart);}
    function changeRows(){dirty=true;fieldsForRules();redraw();}
    function changeParts(){dirty=true;picked='';settingsFields();fieldsForRules();redraw();}
    function defaultDiagram(){return {title:'Your side of the table',left:'PRIZES',leftCaption:'Face down',center:'MATCHUP',centerCaption:'Play here',right:'CRITIC',rightCaption:'Face up',backMark:'MNC',centerMark:'?'};}
    function fieldsForRules(){
      fields.replaceChildren();
      const page=activePage();
      page.front.forEach((row,i)=>{
        const block=el('section',undefined,'mnc-rules-section'),bar=el('div',undefined,'buttonbar');
        input(block,'Section '+(i+1)+' heading (optional)',row.heading,v=>row.heading=v,{max:80});
        const layoutLabel=el('label','Section layout','label'),layout=el('select');
        for(const [key,name] of [['text','Full-width text'],['columns','Three columns'],['diagram','Setup diagram']]){
          const option=el('option',name);option.value=key;layout.append(option);
        }
        layout.value=['columns','diagram'].includes(row.layout)?row.layout:'text';
        layout.onchange=()=>{
          row.layout=layout.value;
          if(row.layout==='columns'&&(!Array.isArray(row.columns)||row.columns.length!==3))
            row.columns=Array.from({length:3},(_,j)=>({heading:'Column '+(j+1),body:'',footer:''}));
          if(row.layout==='diagram'&&!row.diagram)row.diagram=defaultDiagram();
          changeRows();
        };
        layoutLabel.append(layout);block.append(layoutLabel);
        const body=input(block,row.layout==='columns'||row.layout==='diagram'?'Text above layout (optional)':'Rules text · one bullet per line',row.body,v=>row.body=v,{max:1200,multiline:true});
        body.placeholder='Paragraph text\n- First bullet\n- Second bullet';
        const addBullet=(field)=>btn('+ Bullet',()=>{
          const next=field.value+(field.value&&!field.value.endsWith('\n')?'\n':'')+'- ';
          if(next.length>field.maxLength){status.textContent='This section is at its text limit.';return;}
          field.value=next;field.oninput();field.focus();field.setSelectionRange?.(next.length,next.length);
        });
        if(row.layout==='columns'&&Array.isArray(row.columns)){
          const group=el('div',undefined,'mnc-rules-columns-edit');
          for(const [j,col] of row.columns.entries()){
            const detail=el('details'),summary=el('summary','Column '+(j+1)+' · '+(col.heading||'Untitled'));
            detail.open=true;detail.append(summary);
            input(detail,'Column heading',col.heading,v=>col.heading=v,{max:80});
            const listBody=input(detail,'List (one bullet per line)',col.body,v=>col.body=v,{max:1200,multiline:true});
            input(detail,'Bottom label (optional)',col.footer,v=>col.footer=v,{max:100});
            detail.append(addBullet(listBody));group.append(detail);
          }
          block.append(group);
        }
        if(row.layout==='diagram'&&row.diagram){
          const detail=el('details');detail.append(el('summary','Edit diagram labels'));
          for(const [key,label] of [['title','Diagram caption'],['left','Left label'],['leftCaption','Left caption'],['center','Center label'],['centerCaption','Center caption'],['right','Right label'],['rightCaption','Right caption'],['backMark','Face-down mark'],['centerMark','Center card mark']])
            input(detail,label,row.diagram[key],v=>row.diagram[key]=v,{max:80});
          block.append(detail);
        }
        const up=btn('Move up',()=>{[page.front[i-1],page.front[i]]=[page.front[i],page.front[i-1]];changeRows();});
        const down=btn('Move down',()=>{[page.front[i],page.front[i+1]]=[page.front[i+1],page.front[i]];changeRows();});
        const remove=btn('Remove section',()=>{page.front.splice(i,1);changeRows();});
        up.disabled=i===0;down.disabled=i===page.front.length-1;remove.disabled=page.front.length===1;
        bar.append(addBullet(body),up,down,remove);block.append(bar);fields.append(block);
      });
      const add=btn('+ Add section',()=>{page.front.push({heading:'',body:''});changeRows();});
      add.disabled=page.front.length>=8;fields.append(add);
    }
    function picks(){
      const packs=R.packList(project),n=R.partCount(data);
      const known=card?new Map(R.packCopies(project,card).map(x=>[x.pack,x.card])):new Map();
      const pad=x=>String(x).padStart(3,'0');
      return packs.map((k,i)=>{
        const c=known.get(k.id),part=R.partIndex(data,i+1);
        const serial=n>1?pad(i+1)+'/'+pad(packs.length)+' · part '+pad(part+1)+'/'+pad(n):'R'+pad(i+1)+'-R'+pad(packs.length);
        return [k.id,serial+(c&&R.hasHolo(project,c)?' · holo ready':' · needs holo'),c,i+1,packs.length,part];
      }).filter(entry=>entry[5]===activePart);
    }
    const chooseLabel=el('label','Preview a pack copy of this part','label'),select=el('select');
    chooseLabel.append(select);
    function refreshSelect(){
      select.replaceChildren();
      const entries=picks();
      if(!entries.length){const o=el('option',R.packList(project).length?'No pack assigned to this part yet':'Load a production pack plan first');o.value='';select.append(o);select.disabled=true;picked='';return;}
      select.disabled=false;
      for(const [id,label] of entries){const o=el('option',label);o.value=id;select.append(o);}
      if(!entries.some(x=>x[0]===picked))picked=entries[0][0];
      select.value=picked;
    }
    select.onchange=()=>{picked=select.value;redraw();};
    function settingsFields(){
      settings.replaceChildren();
      const page=activePage(),n=R.partCount(data);
      const partLabel=el('label','Rules part','label'),partSelect=el('select'),partBar=el('div',undefined,'buttonbar');
      for(let i=0;i<n;i++){
        const p=R.editPart(data,i),option=el('option','Part '+String(i+1).padStart(3,'0')+'/'+String(n).padStart(3,'0')+' · '+(p.front[0]?.heading||'Untitled'));
        option.value=String(i);partSelect.append(option);
      }
      partSelect.value=String(activePart);
      partSelect.onchange=()=>{activePart=Number(partSelect.value);picked='';settingsFields();fieldsForRules();redraw();};
      partLabel.append(partSelect);
      const addPart=btn('+ Part',()=>{
        if(!Array.isArray(data.parts))data.parts=[R.partFrom(data)];
        if(data.parts.length>=R.MAX_PARTS)return;
        data.parts.push(R.newPart(data));activePart=data.parts.length-1;changeParts();
      });
      const earlier=btn('Move earlier',()=>{[data.parts[activePart-1],data.parts[activePart]]=[data.parts[activePart],data.parts[activePart-1]];activePart--;changeParts();});
      const later=btn('Move later',()=>{[data.parts[activePart+1],data.parts[activePart]]=[data.parts[activePart],data.parts[activePart+1]];activePart++;changeParts();});
      const remove=btn('Remove part',()=>{
        if(n<=1||!confirm('Remove this part from the draft? Saved rules remain unchanged until Save.'))return;
        data.parts.splice(activePart,1);activePart=Math.min(activePart,data.parts.length-1);changeParts();
      });
      addPart.disabled=n>=R.MAX_PARTS;earlier.disabled=activePart===0;later.disabled=activePart===n-1;remove.disabled=n<=1;
      partBar.append(addPart,earlier,later,remove);settings.append(partLabel,partBar);
      input(settings,'Title (optional)',page.frontTitle,v=>page.frontTitle=v,{max:120});
      input(settings,'Subtitle (optional)',page.frontSubtitle,v=>page.frontSubtitle=v,{max:120});
      const row=el('div',undefined,'pair');
      input(row,'Set code (series metadata)',data.setCode,v=>data.setCode=v.trim().toUpperCase(),{max:12});
      input(row,'Footer label (optional)',page.editionLabel,v=>page.editionLabel=v,{max:100});
      settings.append(row);
      settings.append(el('p','There is no fixed header. Blank title, subtitle or footer labels are omitted; copy numbers stay automatic.','muted tiny'));
      const styleLabel=el('label','Section heading style','label'),heading=el('select');
      for(const [value,label] of [['auto','Automatic · own line for lists'],['stacked','Own line'],['inline','Inline · compact']]){
        const option=el('option',label);option.value=value;heading.append(option);
      }
      heading.value=['auto','stacked','inline'].includes(page.headingStyle)?page.headingStyle:'auto';
      heading.onchange=()=>{page.headingStyle=heading.value;dirty=true;redraw();};
      styleLabel.append(heading);
      const dividerLabel=el('label',undefined,'toggle'),divider=el('input');
      divider.type='checkbox';divider.checked=page.sectionDividers!==false;
      divider.onchange=()=>{page.sectionDividers=divider.checked;dirty=true;redraw();};
      dividerLabel.append(divider,document.createTextNode(' Section divider lines'));
      const compactLabel=el('label',undefined,'toggle'),compact=el('input');
      compact.type='checkbox';compact.checked=page.compactLayout===true;
      compact.onchange=()=>{page.compactLayout=compact.checked;dirty=true;redraw();};
      compactLabel.append(compact,document.createTextNode(' Compact single-card spacing'));
      settings.append(styleLabel,dividerLabel,compactLabel,el('p','Start a new line with - or • for a bullet. Compact spacing frees room for larger rules text.','muted tiny'));
      const opacity=el('label','Rules paper opacity · ','label'),amount=el('span',Math.round((page.paperOpacity??.88)*100)+'%'),range=el('input');
      range.type='range';range.min=76;range.max=100;range.step=1;range.value=Math.round((page.paperOpacity??.88)*100);
      range.oninput=()=>{page.paperOpacity=Number(range.value)/100;amount.textContent=range.value+'%';dirty=true;redraw();};
      opacity.append(amount,range);
      const bodyLabel=el('label','Maximum body size (px at 300 dpi)','label'),bodySize=el('input'),bodyPts=el('span','', 'muted tiny');
      bodySize.type='number';bodySize.min=R.MIN_SIZE;bodySize.max=48;bodySize.step=1;
      bodySize.value=page.bodyMax??R.MAX_SIZE;bodyPts.textContent=(Number(bodySize.value)*.24).toFixed(1)+' pt maximum; auto-fits if needed.';
      bodySize.onchange=()=>{page.bodyMax=Math.max(R.MIN_SIZE,Math.min(48,Math.round(Number(bodySize.value)||R.MAX_SIZE)));bodySize.value=page.bodyMax;bodyPts.textContent=(page.bodyMax*.24).toFixed(1)+' pt maximum; auto-fits if needed.';dirty=true;redraw();};
      bodyLabel.append(bodySize,bodyPts);
      settings.append(bodyLabel,opacity,el('p','Lower opacity reveals more of the holo behind your wording. The text-fit check prevents overflow.','muted tiny'),chooseLabel);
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
      const shown={...c,rulesInsert:JSON.parse(JSON.stringify(data)),rulesPreviewPart:activePart};
      // A draft is an isolated preview: give the exact real serial without
      // looking up unsaved master wording or creating any extra card records.
      if(pick)shown.rulesCopy={masterId:card?.id||'draft',packId:picked,number:pick[3],total:pick[4],version:1};
      const snap=card?{...project,cards:project.cards.map(x=>x.id===card.id?{...card,rulesInsert:shown.rulesInsert}:x)}:project;
      return {shown,snap};
    }
    const frontPNG=btn('Selected front PNG',async()=>{
      try{const {shown,snap}=previewRecord();canvasPNG(await cardCanvas(shown,{project:snap}),'MNC_'+data.setCode+'_Rules_'+R.number(shown,snap)+'_Part_'+String(activePart+1).padStart(3,'0')+'.png');}catch(e){status.textContent=e.message;}
    });
    const reset=btn('Restore suggested wording',()=>{
      if(!confirm('Replace the wording in this editor with the suggested draft? Saved rules remain unchanged until Save.'))return;
      data=R.draft(project);activePart=0;picked='';dirty=true;settingsFields();fieldsForRules();redraw();
    });
    footer.append(reset,frontPNG,save,foil);
    function redraw(updateStatus=true){
      const token=++epoch,result=R.preflight(data,faces.front.getContext('2d'),activePart);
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
      if(updateStatus)status.textContent=result.errors[0]||(R.draftParts(data).length?'Draft wording remains in part(s) '+R.draftParts(data).map(i=>i+1).join(', ')+'. Save the draft or replace it before production. ':'')+'Part '+(activePart+1)+'/'+R.partCount(data)+' · fits at 2.5 × 3.5 in · '+(result.front.size*.24).toFixed(1)+' pt body · '+R.packList(project).length+' independently numbered pack inserts. After saving, generate all missing backgrounds in Foil Lab.';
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
  function openFive(){
    const linked=R.linked(state),master=R.is(linked)?linked:state.cards.find(c=>R.is(c)&&!R.isCopy(c))||null;
    return open(master,{link:!!state.setOrganizerProduction,ensureFive:true});
  }
  window.MNC_RULES_UI={open,openFromGame,openGallery,openFive};
})();
