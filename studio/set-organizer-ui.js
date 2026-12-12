'use strict';
(()=>{
  const M=globalThis.MNC_SET_ORGANIZER,ID='setOrganizer';
  if(!M||!$('suiteTabs')||!$('setDesigner'))return;
  const el=(tag,content,cls)=>{const node=document.createElement(tag);if(content!==undefined)node.textContent=content;if(cls)node.className=cls;return node;};
  const btn=(label,run,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=run;return b;};
  const config=()=>state.setOrganizerProduction;
  let filter='all',query='',lastSlot=0,scrollTop=0,observing=null,renderEpoch=0,activeRenders=0,renderJobs=[],rendering=false,lastProject=null;
  const page=el('section',undefined,'page');page.id=ID;page.setAttribute('aria-labelledby','setOrganizerHeading');
  const oldTab=$('suiteTabs').querySelector('[data-tab="collectionOrganizer"]');
  // On older local editions keep the original binder and its saved data.
  if(oldTab)oldTab.textContent='Binder (legacy)';
  const nav=btn('Set Organizer',()=>tab(ID));nav.dataset.tab=ID;
  $('suiteTabs').querySelector('[data-tab="setDesigner"]').after(nav);
  $('setDesigner').after(page);
  const header=el('div',undefined,'sectionhead'),titleBox=el('div'),heading=el('h2','Set Organizer');
  heading.id='setOrganizerHeading';titleBox.append(heading,el('p','Choose cards from the source pile. Assigned slots are independent production copies; open them to refine the final set.','muted'));header.append(titleBox);
  const headActions=el('div',undefined,'buttonbar');
  const importInput=el('input');importInput.type='file';importInput.accept='.json,application/json';importInput.hidden=true;
  const importButton=btn(globalThis.MNC_LX26_PRODUCTION_PLAN_LOCAL?'Load LX26 104 roster':'Import LX26 plan',()=>globalThis.MNC_LX26_PRODUCTION_PLAN_LOCAL?run(()=>loadPlan(globalThis.MNC_LX26_PRODUCTION_PLAN_LOCAL)):importInput.click());
  const saveButton=btn('Save curated project',()=>run(saveCurated));
  headActions.append(btn('Set setup',()=>tab('setDesigner')),importButton,saveButton,importInput);if(globalThis.MNC_LX26_PRODUCTION_PLAN_LOCAL)headActions.append(btn('Import plan JSON',()=>importInput.click()));header.append(headActions);
  const summary=el('div',undefined,'so-summary panel'),stat=el('strong'),progress=el('progress'),note=el('span',undefined,'muted tiny');progress.max=1;
  progress.setAttribute('aria-label','Linked set slots');summary.append(stat,progress,note);
  const toolbar=el('div',undefined,'so-tools'),search=el('input');search.type='search';search.placeholder='Find name, number, type…';search.setAttribute('aria-label','Filter planned cards');
  const filters=el('select');filters.setAttribute('aria-label','Show set slots');
  for(const [value,name] of [['all','All slots'],['missing','Unlinked'],['review','Needs review'],['linked','Linked'],['holo','Holographic'],['secret','Secret Rare']]){const o=el('option',name);o.value=value;filters.append(o);}
  const size=el('select');size.setAttribute('aria-label','Card preview size');
  for(const [v,t] of [['132','Compact'],['170','Comfortable'],['216','Large cards']]){const o=el('option',t);o.value=v;size.append(o);}size.value='170';
  const rematch=btn('Find exact matches',()=>run(()=>{const n=M.autoLink(state,config());persist();render();message(n+' unambiguous card(s) linked. Duplicates were not chosen.');}));
  toolbar.append(search,filters,size,rematch);
  const body=el('div',undefined,'tool-scroll so-scroll'),grid=el('div',undefined,'so-grid');body.append(grid);
  const bottom=el('div',undefined,'so-bottom panel'),rulesBox=el('div',undefined,'so-rules'),printInfo=el('div',undefined,'so-print-info'),actions=el('div',undefined,'buttonbar so-print-actions');
  const ruleCount=el('strong','Rules card · one per pack');
  const ruleButton=btn('Link existing insert',()=>chooseCard(null)),openRules=btn('Edit rules card',()=>{
    const c=cardById(config()?.rulesId);
    if(globalThis.MNC_RULES_CARD?.is(c))void window.MNC_RULES_UI?.open(c,{link:true});
    else openCard(c,0);
  }),newRules=btn('Create rules card',()=>run(()=>createFor(null)),'accent-btn');
  rulesBox.append(ruleCount,newRules,openRules,ruleButton);
  // Use the exact validator that gates Build print sheets. This is display
  // and navigation only: never repair, renumber, link or rewrite a card.
  const productionChecks=el('details',undefined,'so-production-checks');
  const checksHeading=el('summary','Production checks'),checksList=el('ul',undefined,'so-check-list');
  productionChecks.id='soProductionChecks';productionChecks.open=true;productionChecks.hidden=true;
  let shownChecks=[],checkedProject=null,checksSignature='';
  const copyChecks=btn('Copy checks',async()=>{
    const text=shownChecks.join('\n');
    if(!text)return;
    try{
      if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);message('Copied all production checks.');
    }catch{
      downloadText(text,'MNC_Production_Checks.txt','text/plain');
      message('Production checks downloaded.');
    }
  });
  copyChecks.className='so-copy-checks';
  const adoptLabels=btn('Use finished card names & types',()=>run(reviewFinishedLabels),'accent-btn');
  const checksActions=el('div',undefined,'so-check-actions');
  checksActions.append(adoptLabels,copyChecks);
  productionChecks.append(checksHeading,checksList,checksActions);
  function renderProductionChecks(project,issues,visible=true){
    productionChecks.hidden=!visible;
    if(!visible)return;
    const next=issues.map(String),sig=JSON.stringify(next);
    if(checkedProject===project&&checksSignature===sig)return;
    const changedProject=checkedProject!==project,previousCount=shownChecks.length;
    checkedProject=project;checksSignature=sig;shownChecks=next;
    checksHeading.textContent=next.length?'Production checks · '+next.length+' remaining':'Production checks · all passed';
    productionChecks.classList.toggle('so-checks-passed',!next.length);
    copyChecks.hidden=!next.length;
    adoptLabels.hidden=!next.some(issue=>/^#\d+.*(?:Name differs|Name the slot|Type differs)/.test(issue));
    checksList.replaceChildren();
    if(!next.length){
      checksList.append(el('li','All required checks passed. Build print sheets is available.'));
      productionChecks.open=false;
      return;
    }
    if(changedProject||!previousCount)productionChecks.open=true;
    for(const issue of next){
      const item=el('li',undefined,'so-check-item'),caption=el('span',issue);
      item.append(caption);
      const match=issue.match(/^#(\d+)\s/);
      if(match){
        const number=Number(match[1]),row=M.rows(project).find(r=>r.number===number);
        if(row){
          const linked=!!project.cards.find(c=>c.id===row.cardId);
          item.append(btn(linked?'Open card':'Link card',()=>{
            if(state!==project)return;
            const current=rowNow(number),card=cardById(current?.cardId);
            if(!current)return;
            if(card)openCard(card,number);else chooseCard(current);
          }));
        }
      }else if(/^Rules card\s*[—-]|^Create or link a separate rules card|^Link a separate rules insert/i.test(issue)){
        item.append(btn('Rules editor',()=>{if(state===project)void window.MNC_RULES_UI?.openFromGame();}));
      }
      checksList.append(item);
    }
  }
  function reviewFinishedLabels(){
    const project=state,result=M.previewFinishedLabels(project),dlg=el('dialog',undefined,'panel so-picker so-label-review');
    dlg.setAttribute('aria-label','Use finished card names and types');
    const header=el('div',undefined,'sectionhead'),intro=el('div');
    intro.append(el('h3','Use finished card names & types'),
      el('p','The roster follows your finished designs. Card faces, custom rules text, rarity, numbering, artwork, rules holos and sheet positions stay unchanged.','muted tiny'));
    header.append(intro,btn('Cancel',()=>dlg.close()));
    const names=result.changes.filter(x=>x.nameChanged).length,types=result.changes.filter(x=>x.typeChanged).length;
    const summary=el('p',names+' names · '+types+' types can be adopted · '+result.exceptions.length+' printed-type exceptions to confirm · '+result.skipped.length+' need separate review','so-label-review-summary');
    const list=el('div',undefined,'so-label-review-list'),selected=new Set(),checks=[];
    for(const change of result.changes){
      const item=el('div',undefined,'so-label-review-row');
      item.append(el('strong','#'+M.pad(change.number)+' — '+change.after.title));
      if(change.nameChanged)item.append(el('span','Name: '+(change.before.title||'(blank)')+' → '+change.after.title));
      if(change.typeChanged)item.append(el('span','Type: '+(change.before.type||'(blank)')+' → '+change.after.type));
      list.append(item);
    }
    if(result.exceptions.length){
      list.append(el('h4','Keep these intentional printed types'),
        el('p','Approve cards you want exactly as designed. The original slot roles remain for collation; a pack’s actual playable mix may differ. This accepts only the selected type mismatch, not other production checks.','muted tiny'));
      const selectionBar=el('div',undefined,'buttonbar');
      selectionBar.append(btn('Select all intentional exceptions',()=>{for(const [e,check] of checks){check.checked=true;selected.add(e.number);}updateApply();}),
        btn('Clear selection',()=>{for(const [,check] of checks)check.checked=false;selected.clear();updateApply();}));
      list.append(selectionBar);
      for(const e of result.exceptions){
        const item=el('label',undefined,'so-label-review-row so-printed-type-choice'),check=el('input'),text=el('div');
        check.type='checkbox';check.checked=false;
        check.onchange=()=>{if(check.checked)selected.add(e.number);else selected.delete(e.number);updateApply();};
        text.append(el('strong','#'+M.pad(e.number)+' — '+e.title),el('span','Printed: '+e.printedType),
          el('span','Planned: '+e.plannedType),el('span',e.reason,'muted tiny'));
        item.append(check,text);list.append(item);checks.push([e,check]);
      }
    }
    if(result.skipped.length){
      list.append(el('h4','Separate review required'));
      for(const skip of result.skipped)list.append(el('div','#'+M.pad(skip.number)+' '+(skip.title||'Unnamed')+' — '+skip.reason+
        (skip.printedType?' · Printed: '+skip.printedType+' · Planned: '+skip.plannedType:''),'so-label-review-skip'));
    }
    if(!result.changes.length&&!result.skipped.length&&!result.exceptions.length)list.append(el('p','No name or type mismatches to adopt.','muted'));
    const feedback=el('p',undefined,'muted tiny');feedback.setAttribute('role','status');
    const apply=btn('Apply',()=>run(()=>{
      if(state!==project){feedback.textContent='Project changed. Close and reopen this review.';return;}
      try{
        const saved=M.acceptFinishedLabels(project,result.signature,[...selected]);
        persist();dlg.close();render();
        message('Adopted '+saved.changes.length+' roster change(s); accepted '+saved.approved.length+' printed types. '+saved.remaining+' left for review. No finished cards changed.');
      }catch(e){feedback.textContent=e.message||String(e);}
    }),'accent-btn');
    function updateApply(){
      apply.textContent='Apply '+result.changes.length+' roster changes + '+selected.size+' approvals';
      apply.disabled=!result.changes.length&&!selected.size;
    }
    updateApply();
    const actions=el('div',undefined,'buttonbar');
    actions.append(btn('Cancel',()=>dlg.close()),apply);
    dlg.append(header,summary,list,feedback,actions);
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
  }
  const holoLayoutTools=el('div',undefined,'so-holo-layout-tools'),holoLayoutLabel=el('label','Holo sheet arrangement','label'),holoLayoutSelect=el('select');
  for(const [value,label] of [['pack','Pack order (original cut stacks)'],['compact','Group types (same sheet count)'],['type','Dedicated type sheets (separate patterns)']]){
    const option=el('option',label);option.value=value;holoLayoutSelect.append(option);
  }
  holoLayoutSelect.setAttribute('aria-label','Holo sheet arrangement');
  holoLayoutSelect.onchange=()=>{const cfg=config();if(!cfg)return;cfg.holoLayoutMode=holoLayoutSelect.value;persist();render();
    message('Holo layout preference changed. Build print sheets to apply it; existing cards and queue are unchanged.');};
  holoLayoutLabel.append(holoLayoutSelect);
  const holoLayoutNote=el('span',undefined,'muted tiny');holoLayoutTools.append(holoLayoutLabel,holoLayoutNote);
  holoLayoutTools.hidden=true;
  const extra=btn('+ Secret slot',()=>run(addSecret)),sync=btn('Refresh slot metadata',()=>run(syncMetadata)),
    queue=btn('Build print sheets',()=>run(buildQueue),'accent-btn'),openQueue=btn('Open Print Sheets',()=>tab('production')),
    maps=btn('Download collation maps',()=>run(exportMaps)),proof=btn('Build 3-sheet test',()=>run(buildTest));
  actions.append(extra,sync,btn('Apply design to assigned…',()=>window.MNC_openBulkDesign?.({scope:'assigned'})),proof,maps,queue,openQueue);bottom.append(printInfo,productionChecks,rulesBox,holoLayoutTools,actions);
  const status=el('p',undefined,'so-status muted tiny');status.setAttribute('role','status');
  page.append(header,summary,toolbar,body,bottom,status);
  const returnBtn=btn('← Set Organizer',()=>tab(ID));returnBtn.hidden=true;$('studio').querySelector('.card-actions .buttonbar')?.prepend(returnBtn);
  const printHead=$('production')?.querySelector('.sectionhead .buttonbar');if(printHead)printHead.prepend(btn('Set Organizer',()=>tab(ID)));
  const setHead=$('setDesigner').querySelector('.sectionhead .buttonbar');if(setHead)setHead.prepend(btn('Visual organizer',()=>tab(ID)));
  const artHeader=$('artworkForDesign')?.querySelector('.buttonbar');if(artHeader){const b=btn('Cancel → Set Organizer',()=>tab(ID));b.id='soCancelArtwork';b.hidden=true;artHeader.prepend(b);}
  function message(s,error=false){status.textContent=s;status.classList.toggle('so-error',error);}
  let busy=false;
  async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){message(e.message||String(e),true);console.warn('Set Organizer',e);}finally{busy=false;}}
  function rowNow(number){return M.rows(state).find(r=>r.number===number);}
  function openCard(c,number){
    if(!c)return;lastSlot=number;returnBtn.hidden=false;window.MNC_openStudioCard(c);
  }
  function cancelRenders(){observing?.disconnect();observing=null;renderEpoch++;renderJobs=[];}
  function addRender(card,host,epoch,project=state,valid=()=>epoch===renderEpoch&&activeTab===ID){
    renderJobs.push({card,host,project,valid});pump();
  }
  function pump(){
    while(activeRenders<2&&renderJobs.length){
      const job=renderJobs.shift();if(!job.valid()||job.project!==state||!job.host.isConnected)continue;
      activeRenders++;
      cardCanvas(deep(job.card),{w:250,h:350,foil:false,rounded:true,captureText:false}).then(canvas=>{
        if(job.valid()&&job.project===state&&job.host.isConnected){canvas.setAttribute('aria-hidden','true');job.host.replaceChildren(canvas);}
      }).catch(err=>{if(job.valid()&&job.host.isConnected)job.host.textContent='Preview unavailable — open in Card Designer';console.warn(err);})
        .finally(()=>{activeRenders--;pump();});
    }
  }
  function scheduleVisible(card,host,epoch){
    if(observing){host.soThumb={card,epoch};observing.observe(host);}
    else queueMicrotask(()=>addRender(card,host,epoch));
  }
  function tile(r,c,issues,epoch){
    const cell=el('article',undefined,'so-tile');cell.dataset.slot=r.number;
    if(M.holo(r))cell.classList.add('so-holo');
    if(!c)cell.classList.add('so-empty');else if(issues.length)cell.classList.add('so-review');
    const top=el('div',undefined,'so-tile-head');top.append(el('strong',M.numbered(r,config()?.baseTarget||(state.setPlan.code==='LX26'?100:state.setPlan.target))),el('span',r.rarity==='Unassigned'?'':r.rarity,'tiny'));cell.append(top);
    const front=btn(c?'Rendering card…':'＋ Create card',()=>run(()=>c?openCard(c,r.number):createFor(r)),'so-card-front');
    front.setAttribute('aria-label',(c?'Edit ':'Create ')+(r.title||'slot '+r.number));
    if(c){scheduleVisible(c,front,epoch);}
    else {front.replaceChildren(el('span','＋','so-plus'),el('strong',r.title||'Unnamed slot'),el('span',M.label(r),'tiny'),el('span','Create card','tiny'));}
    cell.append(front);
    const text=el('div',undefined,'so-tile-text');text.append(el('strong',r.title||c?.title||'Unnamed slot'),el('span',M.label(r),'tiny muted'));
    const accepted=M.approvedPrintedType(c,r);
    if(accepted)text.append(el('span','Printed type accepted · '+accepted.label,'so-good'));
    const badge=el('span',c?(issues.length?issues.join(' · '):'✓ Linked'):'Unlinked',issues.length?'so-issue':'so-good');badge.title=badge.textContent;text.append(badge);cell.append(text);
    const bar=el('div',undefined,'so-tile-actions');bar.append(btn(c?'Change source':'Choose from pile',()=>chooseCard(r)));
    if(config())bar.append(btn('Slot data',()=>editSlotData(r)));
    if(c)bar.append(btn('Unlink',()=>run(()=>{if(!confirm('Unassign this slot? Source and previous production copy are retained; matching cells in the print queue are cleared.'))return;M.setLink(state,rowNow(r.number),'');persist();render();})));
    const source=r.episodeSource||c?.slotEpisodeSource;if(source?.film){text.append(el('span',[source.film+(source.year?' ('+source.year+')':''),source.episode?'EP '+source.episode:'',source.picker?'Pick '+source.picker:''].filter(Boolean).join(' · '),'tiny muted'));if(source.review)text.append(el('span','Verify episode / picker','so-issue'));}
    if(c&&!M.titleMatches(c,r))bar.append(btn('Use card name',()=>run(()=>{
      if(confirm('Change the planned slot name to “'+c.title+'”? The card itself is unchanged.')){M.rename(state,rowNow(r.number),c.title);persist();render();}
    })));
    cell.append(bar);return cell;
  }
  function render(){
    if(activeTab!==ID||rendering)return;rendering=true;
    try{
      if(state!==lastProject){filter='all';query='';filters.value='all';search.value='';scrollTop=0;lastSlot=0;lastProject=state;}
      const p=state,cfg=config(),rs=M.rows(p),epoch=++renderEpoch,scrolled=body.scrollTop||scrollTop;
      observing?.disconnect();observing=null;renderJobs=[];
      if(typeof IntersectionObserver==='function')observing=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting){const info=e.target.soThumb;observing?.unobserve(e.target);if(info)addRender(info.card,e.target,info.epoch);}
      },{root:body,rootMargin:'240px'});
      const counts={linked:0,review:0,missing:0},lookup=new Map(p.cards.map(c=>[c.id,c])),items=rs.map(r=>{
        const c=lookup.get(r.cardId),issues=M.issues(p,r);counts[c?'linked':'missing']++;if(c&&issues.length)counts.review++;return {r,c,issues};
      });
      stat.textContent=counts.linked+' / '+rs.length+' linked · '+counts.missing+' missing · '+counts.review+' need review';
      progress.value=counts.linked/Math.max(1,rs.length);
      note.textContent=cfg?'LX26 · 100 main cards + '+(cfg.count-100)+' Secret Rares · numbered production copies · source pile preserved':p.setPlan.name+' · '+p.setPlan.code+' · '+p.setPlan.target+' planned cards. Edit starting designs or open individual slots.';
      rematch.hidden=!cfg;extra.hidden=!cfg||cfg.count>=cfg.max;sync.hidden=!cfg;maps.hidden=!cfg;rulesBox.hidden=!cfg;queue.hidden=!cfg;openQueue.hidden=!cfg;
      saveButton.disabled=!counts.linked;proof.disabled=counts.linked<1;
      if(cfg){
        const plan=M.printLayout(p),rules=lookup.get(cfg.rulesId);
        holoLayoutTools.hidden=false;holoLayoutSelect.value=plan.layoutMode;
        holoLayoutNote.textContent=plan.layoutMode==='pack'?'Original pack-aligned holo stacks.':
          plan.layoutMode==='type'?plan.holoBatches.map(b=>b.group+': '+b.sheets.length+' sheet'+(b.sheets.length===1?'':'s')).join(' · '):
          'Same sheet count; mixed boundary sheets may share a paper pattern. Use the new holo pickup map.';
        const R=globalThis.MNC_RULES_CARD,generated=R?.is(rules);
        let info='';
        if(generated&&rules.rulesInsert.version===2){
          try{
            const entries=R.packCopies(p,rules);
            info=' · '+entries.filter(x=>x.card&&R.hasHolo(p,x.card)).length+'/'+entries.length+' unique holo backgrounds ready';
          }catch(e){info=' · review duplicate rules copies';}
        }
        ruleCount.textContent='Rules card · '+plan.stats.ruleInserts+' copies (one per pack)'+info;
        ruleButton.textContent=rules?'Change insert':'Link existing insert';
        openRules.hidden=!rules;openRules.textContent=generated?'Edit rules card':'Edit existing insert';
        newRules.hidden=!!generated;newRules.textContent=rules?'Use quick-start rules':'Create rules card';
        let issues;
        try{issues=M.blockers(p);}catch(e){issues=['Production plan check failed: '+(e.message||String(e))];}
        renderProductionChecks(p,issues);
        printInfo.textContent=plan.stats.packs+' packs · '+plan.stats.sheets+' sheets ('+plan.stats.standardSheets+' plain, '+plan.stats.holoSheets+' holo) · '+(plan.sheets.length*2)+' duplex pages. '+(M.queueMatches(p)?'Queue matches plan.':issues.length?issues.length+' production checks remaining.':'Ready to build queue.');
        queue.title=issues.length?issues.slice(0,4).join('\n'):'Replace the queue with the verified plan';queue.disabled=!!issues.length;sync.disabled=!counts.linked;
        extra.title='Add another Secret Rare meme slot; the precomputed sheet plan keeps holo separate.';
      }else{
        renderProductionChecks(p,[],false);holoLayoutTools.hidden=true;
        printInfo.textContent='Create an independent set project or build a test proof from linked cards.';
      }
      let selected=items.filter(({r,c,issues})=>filter==='all'||filter==='missing'&&!c||filter==='review'&&c&&issues.length||filter==='linked'&&c||filter==='holo'&&M.holo(r)||filter==='secret'&&r.classification==='Secret');
      if(query.trim())selected=MNC_SEARCH.search(MNC_SEARCH.index(selected,[{read:x=>x.r.title,weight:1.4},{read:x=>x.c?.title,weight:1.1},{read:x=>M.label(x.r)},{read:x=>M.numbered(x.r)+' '+x.r.number+' '+M.pad(x.r.number)},{read:x=>x.r.rarity}]),query,selected.length).records;
      grid.replaceChildren();grid.style.setProperty('--so-width',size.value+'px');
      for(const {r,c,issues} of selected)grid.append(tile(r,c,issues,epoch));
      if(!selected.length)grid.append(el('p','No slots match this filter.','muted'));
      body.scrollTop=scrolled;
      if(lastSlot){const target=grid.querySelector('[data-slot="'+lastSlot+'"]');if(target){target.scrollIntoView({block:'nearest'});target.classList.add('so-returned');}lastSlot=0;}
    }catch(e){
      if(config()){
        queue.disabled=true;
        renderProductionChecks(state,['Production check could not finish: '+(e.message||String(e))]);
      }
      message('Set Organizer: '+e.message,true);console.error(e);
    }
    finally{rendering=false;}
  }
  search.oninput=()=>{query=search.value;lastSlot=0;body.scrollTop=scrollTop=0;render();};
  filters.onchange=()=>{filter=filters.value;lastSlot=0;body.scrollTop=scrollTop=0;render();};size.onchange=render;
  function loadPlan(data){
    const p=state,next=M.importPlan(p,data);
    if(config()&&!confirm('Load the updated production roster? Matching assignments are retained as independent production copies. Test-sheet references will follow those copies; source cards are unchanged.'))return;
    p.setOrganizerProduction=next;M.restoreAssignments(p,{refreshMetadata:true});
    persist();filter='all';filters.value='all';query='';search.value='';render();
    message('Plan loaded: '+Object.values(next.links).filter(Boolean).length+' cards assigned by exact identity. Number, rarity and known episode details are applied automatically. Review duplicates and fill the gaps.');
  }
  importInput.onchange=()=>run(async()=>{
    const file=importInput.files[0];importInput.value='';if(!file)return;
    if(file.size>2*1024*1024)throw Error('Choose the small LX26 Production Plan JSON, not a card project backup.');
    const p=state,data=JSON.parse(await file.text());if(state!==p)throw Error('Project changed while opening plan.');
    loadPlan(data);
  });

  function chooseCard(row){
    const project=state,number=row?.number||0;
    const dlg=el('dialog',undefined,'panel so-picker');dlg.setAttribute('aria-label',row?'Link card to '+M.numbered(row):'Link rules insert');
    const title=el('h3',row?'Choose card for '+M.numbered(row)+' · '+(row.title||'Unnamed slot'):'Choose a rules insert');
    const close=btn('Cancel',()=>dlg.close()),find=el('input');find.type='search';find.autocomplete='off';find.placeholder='Search by name, type, number or ID';
    find.setAttribute('aria-label','Search saved cards');find.setAttribute('role','combobox');find.setAttribute('aria-autocomplete','list');find.setAttribute('aria-controls','so-picker-results');find.setAttribute('aria-expanded','true');
    const list=el('div',undefined,'so-picker-results');list.id='so-picker-results';list.setAttribute('role','listbox');list.setAttribute('aria-label','Matching saved cards');
    const msg=el('p',undefined,'muted tiny');msg.setAttribute('role','status');
    const selected=M.rows(project).filter(r=>r.number!==number&&r.cardId).map(r=>cardById(r.cardId)?.slotCopy?.sourceId||r.cardId),used=new Set(selected);
    if(row&&config()?.rulesId)used.add(config().rulesId);
    const cards=M.pile(project).filter(c=>!used.has(c.id)&&(!row||!globalThis.MNC_RULES_CARD?.is(c))&&!globalThis.MNC_RULES_CARD?.isCopy(c));
    const index=MNC_SEARCH.index(cards,[{read:c=>c.title,weight:1.5},{read:c=>M.cardLabel(c),weight:1.1},{read:c=>c.collectorNumber+' '+M.cardNumber(c)},{read:c=>c.id},{read:c=>c.film||''}]);
    let results=[],buttons=[],cursor=0,turn=0;
    function choose(c){
      if(!c||state!==project)return;
      try{
        if(row){const r=rowNow(number);if(!r)throw Error('Slot no longer exists.');M.setLink(project,r,c.id);}
        else{
          if(!config())throw Error('Load a plan first.');
          if(globalThis.MNC_RULES_CARD?.is(c)&&c.rulesInsert.version===2)MNC_RULES_CARD.prepareCopies(project,c);
          config().rulesId=c.id;config().queue=null;
        }
        persist();dlg.close();lastSlot=number;render();
        message(c.title+(row?' assigned to '+M.numbered(row,config()?.baseTarget||state.setPlan.target)+'. Number, rarity and known episode data applied to the production copy.':' linked as rules insert.')+' Source card unchanged.');
      }catch(e){msg.textContent=e.message;}
    }
    function highlight(i,scroll=false){
      cursor=i;buttons.forEach((b,j)=>b.setAttribute('aria-selected',String(j===i)));
      if(buttons[i]){find.setAttribute('aria-activedescendant',buttons[i].id);if(scroll)buttons[i].scrollIntoView({block:'nearest'});}
      else find.removeAttribute('aria-activedescendant');
    }
    let pickerObserver=null;
    function resultsView(){
      const token=++turn,query=find.value.trim(),found=MNC_SEARCH.search(index,query,30);
      results=found.records.slice();
      if((!query||!results.length)&&row)results=cards.filter(c=>M.roleMatches(c,row)).slice(0,30).concat(results.filter(c=>!M.roleMatches(c,row))).slice(0,30);
      buttons=[];list.replaceChildren();pickerObserver?.disconnect();pickerObserver=null;
      const valid=()=>dlg.isConnected&&dlg.open&&state===project&&turn===token;
      if(typeof IntersectionObserver==='function')pickerObserver=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting){pickerObserver?.unobserve(e.target);addRender(e.target.soCard,e.target,0,project,valid);}
      },{root:list,rootMargin:'80px'});
      results.forEach((c,i)=>{
        const b=btn('',()=>choose(c),'so-picker-row');b.id='so-picker-row-'+i;b.setAttribute('role','option');
        const preview=el('div','Rendering…','so-picker-thumb'),details=el('div');preview.soCard=c;
        details.append(el('strong',c.title||'Untitled'),el('span',[M.cardLabel(c),c.collectorNumber||'Unnumbered',c.id].filter(Boolean).join(' · '),'tiny muted'));
        if(row&&!M.roleMatches(c,row))details.append(el('span','Type differs from slot','so-issue'));
        b.append(preview,details);buttons.push(b);list.append(b);
        if(pickerObserver)pickerObserver.observe(preview);else queueMicrotask(()=>addRender(c,preview,0,project,valid));
      });
      msg.textContent=results.length?results.length+' source cards shown · assigned originals excluded':'No matching unused saved card. Try another title or create the card.';
      highlight(results.length?0:-1);
    }
    dlg.append(title,find,list,msg,close);document.body.append(dlg);
    dlg.addEventListener('close',()=>{turn++;pickerObserver?.disconnect();dlg.remove();});
    find.oninput=resultsView;
    find.onkeydown=e=>{if(e.isComposing)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(results.length)highlight(Math.max(0,Math.min(results.length-1,cursor+(e.key==='ArrowDown'?1:-1))),true);}else if(e.key==='Enter'){e.preventDefault();choose(results[cursor]);}};
    if(row?.title)find.value=row.title.replace(/\s*\(\d{4}\)$/,'').trim();
    else if(!row)find.value='rules';
    dlg.showModal();resultsView();find.focus();find.select();
  }
  function editSlotData(row){
    const project=state,d=el('dialog',undefined,'panel so-picker');d.setAttribute('aria-label','Slot data for '+M.numbered(row));
    const title=el('h3',M.numbered(row)+' · '+(row.title||'Unnamed slot')),hint=el('p','Rarity: '+row.rarity+' · '+M.label(row)+'. Episode data applies only to the selected production card.','muted');
    const source=M.episodeSource(row,cardById(row.cardId),project).result;
    const find=el('input');find.type='search';find.placeholder='Find an episode by film title or number';find.setAttribute('aria-label','Find matching episode');
    const matches=el('div',undefined,'so-picker-results');matches.style.maxHeight='180px';
    const controls={};
    const fields=el('div',undefined,'field-grid');
    for(const [k,label] of [['film','Film title'],['year','Release year'],['episode','Episode'],['season','Season'],['picker','Picked by'],['date','Episode date']]){
      const l=el('label',label,'label'),c=el('input');c.value=source[k]||'';controls[k]=c;l.append(c);fields.append(l);
    }
    function results(){
      matches.replaceChildren();
      const records=MNC_MOVIE_DATA.library(project).episodes||[],q=find.value.trim();
      if(!q)return;
      const index=MNC_SEARCH.index(records,[{read:r=>r.film,weight:1.5},{read:r=>r.episode+' EP '+r.episode},{read:r=>r.year}]);
      for(const r of MNC_SEARCH.search(index,q,10).records){
        matches.append(btn('EP '+r.episode+' · '+r.film+(r.year?' ('+r.year+')':''),()=>{
          for(const [k,c] of Object.entries(controls))c.value=r[k]||'';matches.replaceChildren();find.value='';
        }));
      }
      if(!matches.childElementCount)matches.append(el('p','No matching database record. Enter the film and known episode details manually.','muted'));
    }
    find.oninput=results;
    const actions=el('div',undefined,'buttonbar');
    actions.append(btn('Save slot data',()=>run(()=>{
      if(state!==project)throw Error('Project changed.');
      M.setEpisodeSource(project,rowNow(row.number),Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.value])));
      persist();d.close();render();message('Slot data saved to production copy.');
    }),'accent-btn'),btn('Cancel',()=>d.close()));
    d.append(title,hint,find,matches,fields,actions);document.body.append(d);
    d.addEventListener('close',()=>d.remove());d.showModal();
  }
  function syncMetadata(){
    M.restoreAssignments(state);
    const rs=M.rows(state).filter(r=>cardById(r.cardId)&&M.isSlotCopy(cardById(r.cardId))&&M.roleMatches(cardById(r.cardId),r));
    if(!rs.length)throw Error('Link at least one matching card first.');
    if(!confirm('Refresh the number, rarity and known episode information on '+rs.length+' assigned production copies? Artwork, layouts, rules and the source pile remain unchanged.'))return;
    for(const r of rs)M.applySlotMetadata(state,cardById(r.cardId),r);
    config().queue=null;persist();render();message('Slot metadata refreshed. Review any type, name or episode mismatches.');
  }
  async function createFor(row){
    const project=state;let r=row?rowNow(row.number):null;
    if(!row){
      if(!config())throw Error('Load a production plan before linking a rules card.');
      if(!window.MNC_RULES_UI)throw Error('Rules editor unavailable; reload the suite.');
      await window.MNC_RULES_UI.open(null,{link:true});return;
    }
    if(r&&r.cardId&&cardById(r.cardId)){openCard(cardById(r.cardId),r.number);return;}
    if(r&&!r.title){
      const name=prompt(M.label(r)+' — card name');if(!name?.trim())return;
      M.rename(project,r,name);persist();r=rowNow(r.number);
    }
    const family=r?M.family(r):'Archive',number=r?.number||0;
    if(r?.family==='Mega Character'){
      const siblings=M.rows(project).filter(x=>x.family==='Mega Character'&&x.cardId&&cardById(x.cardId));
      if(siblings.length){
        const linked=cardById(siblings[0].cardId),g=MNC_ASSEMBLY.groupFor(project,linked),members=M.rows(project).filter(x=>x.family==='Mega Character');
        const index=members.findIndex(x=>x.number===number),existing=g?.memberIds?.[index];
        if(existing&&cardById(existing)&&!M.rows(project).some(x=>x.number!==number&&x.cardId===existing)){
          const assigned=M.setLink(project,r,existing);persist();openCard(assigned,number);return;
        }
        message('Link the remaining parts of the existing Mega assembly, or complete it in Card Designer first.',true);chooseCard(r);return;
      }
    }
    const def=r?MNC_SET_PLAN.definition(M.group(r)):null;
    const profile=r?{...def,family,category:r.family==='Character'?r.subtype:undefined,type:r.subtype==='Creature'?r.subsubtype:undefined,
      subtype:r.family==='The Golden Jupie'?'Award':family==='Item'?r.subtype:family==='Mega'?r.subsubtype:def?.subtype,seasonNumber:family==='Season'?Number(r.typeNumber)||1:undefined}:undefined;
    lastSlot=number;
    await beginCardArtwork(family,profile,{movieTitle:family==='Movie'?r.title:'',organizerTitle:r?.title||'Rules insert',
      onCreated:c=>{
        if(state!==project||!c)return;
        try{
          if(!r){editCardFields(c,{title:'Rules insert',collectorNumber:'',collectionCode:'',classification:'Regular'});config().rulesId=c.id;config().queue=null;}
          else if(family==='Mega'){
            const parts=M.rows(project).filter(x=>x.family==='Mega Character'),g=MNC_ASSEMBLY.groupFor(project,c);
            if(!g||g.memberIds.length!==parts.length)throw Error('New Mega assembly needs three matching slots.');
            // New group may link titles by default; each piece needs its own identity.
            g.editLinks=(g.editLinks||[]).filter(path=>path!=='title');
            parts.forEach((slot,i)=>{const piece=cardById(g.memberIds[i]);editCardFields(piece,{title:slot.title||piece.title,roleSubtype:slot.subsubtype||piece.roleSubtype});});
            const assigned=parts.map((slot,i)=>M.setLink(project,slot,g.memberIds[i]));
            c=assigned[parts.findIndex(x=>x.number===number)]||c;
          }else{
            const slot=rowNow(number);
            if(family==='Movie'&&(!M.titleMatches(c,slot)||!M.roleMatches(c,slot))){alert('The selected film or episode differs from the planned slot. The new card has been saved but not linked. Choose the correct episode.');return;}
            if(family==='Season'&&!M.roleMatches(c,slot)){alert('The new card was saved, but the selected season differs from the planned slot.');return;}
            if(family!=='Movie')editCardFields(c,{title:slot.title,...(family==='Item'?{roleSubtype:profile.subtype,subtype:profile.subtype}:{}),...(slot.family==='The Golden Jupie'?{conceptId:'golden-jupie'}:{})});
            c=M.setLink(project,slot,c.id);
          }
          persist();openCard(c,number);
        }catch(e){alert('Card saved; organizer linkage needs attention: '+e.message);}
      }});
    if($('soCancelArtwork'))$('soCancelArtwork').hidden=activeTab!=='library'||!pendingCardDesign?.onCreated;
  }
  function addSecret(){
    const cfg=config();if(!cfg||cfg.count>=cfg.max)return;
    if(!cfg.plans[cfg.count+1])throw Error('No allocation for another Secret Rare slot.');
    cfg.count++;cfg.queue=null;persist();filter='secret';filters.value='secret';query='';search.value='';lastSlot=cfg.count;render();
    message('Secret slot '+M.pad(cfg.count)+'/100 added. Link or create a Meme item.'); 
  }
  async function checkArt(project,cards){
    // The rules reference and Season face are canvas-generated. Verify
    // real required images (including Season's enabled holo imprints) only.
    const unique=[...new Set(cards.flatMap(c=>globalThis.MNC_RULES_CARD?.printAssetIds(c,project)??[c?.sourceAssetId||'']))],bad=[];
    for(let i=0;i<unique.length;i+=4){
      const results=await Promise.all(unique.slice(i,i+4).map(async id=>{const a=artById(id);return a&&await imgLoad(assetURI(a))?null:id||'(unassigned artwork)';}));
      bad.push(...results.filter(Boolean));
      if(state!==project)throw Error('Active project changed.');
    }
    if(bad.length)throw Error(bad.length+' artwork source(s) cannot load. Fix the artwork before printing: '+bad.slice(0,5).join(', '));
  }
  async function buildQueue(){
    const project=state,prepared=M.sheets(project),cfg=config(),plan=M.printLayout(project),sig=JSON.stringify(prepared);
    message('Checking linked artwork before preparing the final print queue…');
    await checkArt(project,[...new Set(prepared.flatMap(s=>s.slots).filter(Boolean))].map(cardById));
    if(state!==project||JSON.stringify(M.sheets(project))!==sig)throw Error('Set changed during artwork checks; run again.');
    const regrouped=plan.layoutMode!=='pack';
    if(!confirm('Replace current print queue with '+plan.stats.sheets+' slit-cut sheets? '+plan.stats.standardSheets+' plain sheets first, '+plan.stats.holoSheets+' holo sheets last. Digital foil preview will be OFF for physical sticker film.'+
      (regrouped?' Standard cut stacks stay unchanged; holo cards are regrouped. Download NEW collation maps after building and pick holo cards by pack/sheet/cell.':''))){message('Queue unchanged.');return;}
    project.sheets=prepared;project.includeFinishPreview=false;cfg.queue={count:cfg.count,seed:plan.seed,holoLayoutMode:plan.layoutMode};
    project.lx26PrintPlan=M.copy(plan);persist();tab('production');window.MNC_chooseProofSheet?.(0);
  }
  async function buildTest(){
    M.restoreAssignments(state);
    const rs=M.rows(state).filter(r=>r.cardId&&M.hasArtwork(state,cardById(r.cardId)));
    const quality=r=>{const c=cardById(r.cardId);return (c.releaseReady?40:0)+(c.ruleText||c.family==='Movie'?8:0)+(c.artist||c.artistFirst?3:0)+(c.film||c.family==='Critic'?3:0)-M.issues(state,r).length;};
    rs.sort((a,b)=>quality(b)-quality(a)||a.number-b.number);
    const picked=[],types=new Set();
    for(const r of rs){const t=M.group(r);if(!types.has(t)&&picked.length<24){picked.push(r);types.add(t);}}
    for(const r of rs)if(!picked.includes(r)&&picked.length<24)picked.push(r);
    if(!picked.length)throw Error('Link at least one card with artwork.');
    if(picked.length<24&&!confirm('Only '+picked.length+' linked cards with artwork. Build a smaller test?'))return;
    const project=state,ids=picked.map(r=>r.cardId);await checkArt(project,ids.map(cardById));
    if(!confirm('Replace print queue with '+Math.ceil(ids.length/8)+' test sheet(s), '+ids.length+' distinct cards? The release plan remains saved here.'))return;
    project.sheets=Array.from({length:Math.ceil(ids.length/8)},(_,i)=>newPrintSheet(i+1,ids.slice(i*8,i*8+8),'slit'));
    project.includeFinishPreview=false;if(config())config().queue=null;delete project.lx26PrintPlan;persist();tab('production');window.MNC_chooseProofSheet?.(0);
  }
  function exportMaps(){
    const cfg=config(),p=M.printLayout(state),rs=M.rows(state),name=n=>n==='RULES'?'Rules insert':n==null?'':rs[n-1]?.title||'Unassigned',num=(n,pack)=>Number.isInteger(n)?M.pad(n)+'/100':n==='RULES'?(globalThis.MNC_RULES_CARD?.serialForPack(state,pack)||'RULES'):'';
    const grouped=p.layoutMode!=='pack',suffix=p.layoutMode==='type'?'_Holo_By_Type':p.layoutMode==='compact'?'_Holo_Compact':'';
    if((grouped||cfg.queue)&&!M.queueMatches(state))throw Error('Build the selected print sheets before downloading the final collation maps.');
    const csv=(name,headers,records)=>downloadText([headers,...records].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),name,'text/csv;charset=utf-8');
    const locations=new Map();
    for(const s of p.sheets)for(const [i,x] of s.slots.entries())if(x.number!==null&&x.pack!=='SPARE')locations.set(x.pack+'|'+x.position,{sheet:s.id,cell:i+1,group:s.holoGroup||''});
    const packHeaders=['Pack','Kind','Profile','Position','Collector number','Card','Finish',...(grouped?['Sheet','Front cell','Holo group']:[])];
    const records=p.packs.flatMap(k=>[...k.numbers,'RULES'].map((n,i)=>{
      const row=[k.id,k.kind,k.profile,i+1,num(n,k.id),name(n),n==='RULES'||!M.holo(rs[n-1])?'Standard':'Holographic'];
      const loc=locations.get(k.id+'|'+(i+1));return grouped?[...row,loc?.sheet,loc?.cell,loc?.group]:row;
    }));
    csv('LX26_'+p.stats.packs+'_Pack_Manifest'+suffix+'.csv',packHeaders,records);
    csv('LX26_'+p.stats.sheets+'_Sheet_Cut_Stack_Map'+suffix+'.csv',['Sheet','Front page','Back page','Batch','Finish','Stack position','Front cell','Row','Column','Pack','Position','Collector number','Card',...(grouped?['Holo group']:[])],
      p.sheets.flatMap((s,i)=>s.slots.map((x,j)=>[s.id,2*i+1,2*i+2,s.batch,s.finish,s.stackIndex,j+1,Math.floor(j/4)+1,j%4+1,x.pack,x.position,num(x.number,x.pack),name(x.number),...(grouped?[s.holoGroup||'']:[])])));
    if(grouped){
      csv('LX26_'+p.stats.packs+'_Holo_Pickup_By_Pack'+suffix+'.csv',packHeaders,records.filter(r=>r[6]==='Holographic'));
    }
  }
  async function saveCurated(){
    const p=state,q=M.curated(p);
    if(!q.cards.length)throw Error('Link at least one saved card.');
    const name=prompt('Name the independent curated set project','LX26 Final Set');
    if(!name?.trim())return;
    if(!confirm('Save a separate project with '+q.cards.length+' selected cards (including any linked assembly companions). All artwork is retained. The current project stays intact.'))return;
    if(window.MNC_PROJECT_MANAGER?.createCopy){
      const slot=await window.MNC_PROJECT_MANAGER.createCopy(name.trim(),restoreProject(q),'Curated set',{confirmed:true});
      if(slot)message('Saved “'+slot.name+'”. Open it in Project & Backup → Project Manager.');
      else message('See Project & Backup for the independent JSON export or storage recovery status.');
    }else{
      downloadText(JSON.stringify(q,null,2),slug(name.trim())+'.json','application/json');message('Curated project JSON downloaded. Import it as a separate project.');
    }
  }
  const priorTab=window.MNC_tabChanged;
  window.MNC_tabChanged=name=>{
    priorTab?.(name);
    if(name===ID){render();returnBtn.hidden=true;}
    else{scrollTop=body.scrollTop;cancelRenders();}
    if(name==='library'&&$('soCancelArtwork'))$('soCancelArtwork').hidden=!pendingCardDesign?.onCreated;
    if(name==='studio')returnBtn.hidden=!M.rows(state).some(r=>r.cardId===currentId)&&config()?.rulesId!==currentId;
  };
  window.MNC_SET_ORGANIZER_UI={refresh:render};
})();
