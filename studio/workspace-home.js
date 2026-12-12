'use strict';
/* Workspace launch and print selection. No project is modified until an existing
   project action or the confirmed append-to-print-queue action runs. */
globalThis.MNC_PRODUCTION_ORDER=(()=>{
 const order=['movie','critic','hero','villain','monster','ghost','animal','alien','creature','redshirt','sidekick','mega','meme','weapon','shield','other','jupie'];
 function rank(c){
   const group=globalThis.MNC_SET_PLAN?.groupFor(c)||'';
   const fallback={Movie:'movie',Critic:'critic',Mega:'mega',Item:'other',Meme:'meme','Jupie Award':'jupie',Character:'creature'};
   const i=order.indexOf(order.includes(group)?group:fallback[c.family]);return i<0?order.length:i;
 }
 const num=c=>/^\d+$/.test(String(c.collectorNumber||'').trim())?Number(c.collectorNumber):Infinity;
 function ordered(project,ids){
   const map=new Map(project.cards.map(c=>[c.id,c])),selected=new Set(ids.filter(id=>map.has(id)));
   const groups=(project.cardAssemblies||[]).filter(g=>Array.isArray(g.memberIds)&&g.memberIds.length>1);
   // A selected assembly piece brings its existing siblings with it.
   for(const g of groups)if(g.memberIds.some(id=>selected.has(id)))for(const id of g.memberIds)if(map.has(id))selected.add(id);
   const groupsById=new Map();for(const g of groups)for(const id of g.memberIds)groupsById.set(id,g);
   const seen=new Set(),units=[];
   for(const id of selected){if(seen.has(id))continue;const card=map.get(id),g=groupsById.get(id),cards=(g?g.memberIds.filter(x=>selected.has(x)).map(x=>map.get(x)):[card]).filter(Boolean);
     for(const c of cards)seen.add(c.id);units.push({cards,rank:Math.min(...cards.map(rank)),number:Math.min(...cards.map(num)),title:String(cards[0]?.title||'')});}
   units.sort((a,b)=>a.rank-b.rank||(a.number===b.number?0:a.number-b.number)||a.title.localeCompare(b.title));
   return units.flatMap(u=>u.cards);
 }
 function batches(cards){const out=[];for(let i=0;i<cards.length;i+=8)out.push(cards.slice(i,i+8).map(c=>c.id));return out;}
 return {rank,ordered,batches};
})();
(()=>{
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const btn=(host,label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;host.append(b);return b;};
 const dialog=(id,label)=>{const d=el('dialog',undefined,'mnc-launch-dialog');d.id=id;d.setAttribute('aria-label',label);document.body.append(d);return d;};
 const home=dialog('mncProjectHome','Project home'),print=dialog('mncPrintBatch','Assemble print batch');
 const manager=$('projectManager'),anchor=document.createComment('Project Manager home anchor');
 if(manager)manager.before(anchor);
 let homeBody=null,folderFiles=[];
 const heading=el('div',undefined,'mnc-launch-head');
 const intro=el('div');intro.append(el('p','MOVIE NIGHT CLUB · CREATIVE SUITE','mnc-kicker'),el('h1','Project Home'),el('p','Pick up where you left off, open a backup, or create a new production project.','muted'));heading.append(intro);
 btn(heading,'Continue to workspace',()=>home.close(),'accent-btn');
 home.append(heading);
 const actions=el('div',undefined,'mnc-launch-actions');
 function actionCard(label,description,fn){const b=btn(actions,'',fn,'mnc-launch-tile');b.append(el('strong',label),el('span',description));return b;}
 actionCard('Start new project / set','Start a 100-card set from the standard roster, or choose an empty project.',()=>{const target=$('pmStarter')||$('pmNew');if(target)target.click();else{home.close();tab('data');}});
 actionCard('Assemble print batch','Choose cards, sort by type and append eight-card sheets.',()=>{home.close();openPrint();});
 actionCard('Continue current project','Return to the last workspace.',()=>home.close());
 home.append(actions);
 const active=el('p',undefined,'mnc-launch-active');home.append(active);
 homeBody=el('div',undefined,'mnc-home-manager');home.append(homeBody);
 const backups=el('section',undefined,'panel');backups.append(el('h3','Project backups'));
 const backupActions=el('div',undefined,'buttonbar');backups.append(backupActions);
 btn(backupActions,'Export current project JSON',()=>$('exportProject')?.click());
 const importer=el('label','Import backup JSON','file-label secondary'),input=el('input');input.type='file';input.accept='.json,application/json';importer.append(input);backupActions.append(importer);
 const folder=el('label','Browse local backup folder','file-label secondary'),dir=el('input');dir.type='file';dir.setAttribute('webkitdirectory','');dir.multiple=true;folder.append(dir);backupActions.append(folder);
 const backupStatus=el('p','Choose your backups folder to list files from disk. Saved project slots appear above.','muted');backups.append(backupStatus);
 const backupList=el('div',undefined,'mnc-backup-list');backups.append(backupList);home.append(backups);
 function importBackup(file){
   if(!file)return;
   const target=$('pmImport')||$('importProject');
   if(target){
     // Delegate to the installed project manager, preserving its disk/browser behavior.
     const transfer=new DataTransfer();transfer.items.add(file);target.files=transfer.files;target.dispatchEvent(new Event('change',{bubbles:true}));
   }else if(window.MNC_PROJECT_MANAGER?.importFile)window.MNC_PROJECT_MANAGER.importFile(file);
   else backupStatus.textContent='Project import unavailable. Open Project & Backup.';
 }
 input.onchange=()=>{const file=input.files[0];input.value='';try{importBackup(file);}catch(e){backupStatus.textContent=e.message;}};
 dir.onchange=()=>{folderFiles=[...dir.files].filter(f=>/\.json$/i.test(f.name)).sort((a,b)=>b.lastModified-a.lastModified||a.name.localeCompare(b.name));backupList.replaceChildren();
   backupStatus.textContent=folderFiles.length+' JSON files found. Importing creates a separate project using the existing import workflow.';
   for(const file of folderFiles){const row=el('div',undefined,'mnc-backup-row'),name=el('div');name.append(el('strong',file.webkitRelativePath||file.name),el('small',new Date(file.lastModified).toLocaleString()+' · '+(file.size/1048576).toFixed(2)+' MiB'));row.append(name);btn(row,'Import',()=>{try{importBackup(file);}catch(e){backupStatus.textContent=e.message;}});backupList.append(row);}
 };
 function openHome(){
   if(home.open||print.open)return;
   if(manager)homeBody.append(manager);
   active.textContent=(typeof activeProjectName==='string'?'Current project: '+activeProjectName:'Current project')+' · '+state.cards.length+' card records · '+state.assets.length+' artwork records'+($('saveStatus')?.textContent?' · '+$('saveStatus').textContent:'');
   home.showModal();void window.MNC_PROJECT_MANAGER?.refresh();
 }
 home.addEventListener('close',()=>{if(manager&&anchor.parentNode)anchor.after(manager);});
 const nav=$('suiteTabs');if(nav){const b=el('button','Home');b.type='button';b.onclick=openHome;nav.prepend(b);}
 window.MNC_openProjectHome=openHome;
 // Start after the existing asynchronous disk/IndexedDB restore has finished.
 function startup(){
   if(document.body.inert){const obs=new MutationObserver(()=>{if(!document.body.inert){obs.disconnect();requestAnimationFrame(openHome);}});obs.observe(document.body,{attributes:true,attributeFilter:['inert']});}
   else requestAnimationFrame(openHome);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startup,{once:true});else startup();

 // Print batch builder — independent selection, canonical order, append only.
 const selected=new Set();let projectRef=null;
 const pHead=el('div',undefined,'mnc-launch-head'),pTitle=el('div');pTitle.append(el('p','PRODUCTION','mnc-kicker'),el('h2','Assemble print batch'),el('p','Choose the cards you want to print. Their printed numbers and existing collection positions do not change.','muted'));pHead.append(pTitle);btn(pHead,'Close',()=>print.close());print.append(pHead);
 const pControls=el('div',undefined,'mnc-print-controls'),search=el('input'),filter=el('select'),cut=el('select');
 search.placeholder='Search title, ID or film';search.setAttribute('aria-label','Search cards');
 for(const [value,label] of [['','All card types'],['Movie','Movies'],['Critic','Critics'],['Character','Characters'],['Mega','Mega cards'],['Item','Items'],['Jupie Award','Jupie awards'],['Meme','Legacy memes'],['Archive','Archive']]){const o=el('option',label);o.value=value;filter.append(o);}
 filter.setAttribute('aria-label','Card type');
 for(const [value,label] of [['slit','Slit cut'],['gaps','Gaps / individual cuts']]){const o=el('option',label);o.value=value;cut.append(o);}cut.setAttribute('aria-label','Print cut method');
 pControls.append(search,filter,cut);print.append(pControls);
 const pButtons=el('div',undefined,'buttonbar');print.append(pButtons);
 const status=el('p',undefined,'mnc-launch-active'),rows=el('div',undefined,'mnc-print-rows');print.append(status,rows);
 const preview=el('details');preview.append(el('summary','Preview final print order'));const orderList=el('ol');orderList.className='mnc-print-order';preview.append(orderList);print.append(preview);
 const bottom=el('div',undefined,'mnc-launch-footer');print.append(bottom);
 const append=btn(bottom,'Append print sheets',async()=>{
   if(projectRef!==state){status.textContent='Project changed. Close and reopen this selection.';return;}
   const cards=MNC_PRODUCTION_ORDER.ordered(state,[...selected]),batches=MNC_PRODUCTION_ORDER.batches(cards);if(!cards.length)return;
   if(!confirm('Append '+batches.length+' new sheets containing '+cards.length+' cards? Existing print sheets will remain unchanged.'))return;
   const index=state.sheets.length,used=new Set(state.sheets.map(s=>s.id));
   const next=batches.map((ids,i)=>{const sheet=newPrintSheet(index+i+1,ids,cut.value);while(used.has(sheet.id))sheet.id='S-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+i+'-'+Math.random().toString(36).slice(2));used.add(sheet.id);return sheet;});
   state.sheets.push(...next);persist();renderSheets();print.close();tab('production');window.MNC_chooseProofSheet?.(index);
 },'accent-btn');
 function candidates(){const q=search.value.trim().toLowerCase();return MNC_PRODUCTION_ORDER.ordered(state,state.cards.filter(c=>(!filter.value||c.family===filter.value)&&(!q||[c.title,c.id,c.film,c.family,c.characterCategory].some(v=>String(v||'').toLowerCase().includes(q)))).map(c=>c.id)).filter(c=>!filter.value||c.family===filter.value);}
 // Expand Mega groups in the final selection only, not as surprising results in search.
 function matching(){const q=search.value.trim().toLowerCase();return candidates().filter(c=>!q||[c.title,c.id,c.film,c.family,c.characterCategory].some(v=>String(v||'').toLowerCase().includes(q)));}
 function syncSummary(){const ordered=MNC_PRODUCTION_ORDER.ordered(state,[...selected]);status.textContent=ordered.length+' cards · '+Math.ceil(ordered.length/8)+' print sheets'+(ordered.length>selected.size?' · linked assembly pieces included':'');append.disabled=!ordered.length;orderList.replaceChildren(...ordered.map(c=>el('li',(c.title||'Untitled')+' · '+c.family)));}
 function renderRows(){
   rows.replaceChildren();
   for(const c of matching()){const row=el('label',undefined,'mnc-print-row'),cb=el('input');cb.type='checkbox';cb.checked=selected.has(c.id);cb.onchange=()=>{if(cb.checked)selected.add(c.id);else selected.delete(c.id);syncSummary();};const desc=el('span');desc.append(el('strong',c.title||'Untitled'),el('small',[c.family,c.characterCategory,c.collectorNumber?'#'+c.collectorNumber:'',c.releaseReady?'Ready':'Draft',c.sourceAssetId?'':'No artwork reference'].filter(Boolean).join(' · ')));row.append(cb,desc);rows.append(row);}
   syncSummary();
 }
 btn(pButtons,'Select filtered',()=>{for(const c of matching())selected.add(c.id);renderRows();});
 btn(pButtons,'Select release-ready',()=>{for(const c of state.cards)if(c.releaseReady&&!c.catalogUnlisted)selected.add(c.id);renderRows();});
 btn(pButtons,'Select linked set-plan cards',()=>{for(const slot of state.setPlan?MNC_SET_PLAN.slots(state.setPlan):[])if(slot.cardId&&state.cards.some(c=>c.id===slot.cardId))selected.add(slot.cardId);renderRows();});
 btn(pButtons,'Clear selection',()=>{selected.clear();renderRows();});
 search.oninput=renderRows;filter.onchange=renderRows;
 function openPrint(){if(home.open)home.close();if(print.open)return;if(projectRef!==state){selected.clear();projectRef=state;}renderRows();print.showModal();}
 window.MNC_openPrintBatch=openPrint;
 const add=$('addSheet');if(add){const b=el('button','Assemble print batch');b.type='button';b.onclick=openPrint;add.before(b);}
})();