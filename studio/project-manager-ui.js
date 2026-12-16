'use strict';
(()=>{
 const model=MNC_PROJECT_LIBRARY,host=$('projectManager');let source=null,sourceName='',previewBase=null,busy=false;
 const status=t=>{$('pmStatus').textContent=t;};
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const button=(label,run)=>{const el=node('button',label);el.type='button';el.onclick=()=>action(run);return el;};
 async function action(run){if(busy)return;busy=true;try{await run();}catch(e){status(e.message||String(e));}finally{busy=false;}}
 const describe=error=>typeof storageErrorDetail==='function'?storageErrorDetail(error):(error?.message||String(error||'Storage unavailable'));
 function exportCopy(name,p){downloadText(JSON.stringify(p,null,2),slug(name)+'.json','application/json');}
 async function ensureSaved(){
   if(storageMode!=='indexeddb')throw Error('The active project is in recovery mode: '+describe(storageProblem)+'. Its saved snapshot has not been overwritten.');
   if(saveInFlight)await saveInFlight;
   if(!await writeAutosave())throw Error('Current project could not be saved. Export JSON first.');
 }
 async function openSlot(slot){
   // Validate the intended target before changing the active index. Raw
   // export remains available even when an old snapshot cannot be migrated.
   const record=await MNC_PROJECT_STORAGE.read(model.slotKey(storageKey,slot.id));
   if(!record)throw Error('Saved snapshot is missing: '+slot.name);
   try{restoreProject(record.project);}catch(e){throw Error('Cannot open '+slot.name+': '+e.message+'. Use Export saved JSON to recover the original snapshot.');}
   if(storageMode==='indexeddb'){
     if(!confirm('Open '+slot.name+'? Current project remains saved.'))return;
     await ensureSaved();
   }else{
     if(!confirm('The current workspace cannot be saved to its original project. Save an independent recovery copy of the visible workspace and then open '+slot.name+'?'))return;
     try{
       await model.create(storageKey,(activeProjectName+' recovery '+new Date().toISOString().slice(0,10)).slice(0,100),restoreProject(deep(state)),'Recovery copy',false);
     }catch(e){
       exportCopy(activeProjectName+'-open-workspace-recovery',state);
       throw Error('Recovery copy exported as JSON; no project was switched. '+describe(e));
     }
   }
   await model.activate(storageKey,slot.id);
   // The current state has already been saved to its own or a new independent
   // record. Do not attempt a delayed autosave into the previous slot on exit.
   clearTimeout(saveTimer);saveTimer=null;savedRevision=saveRevision;
   location.reload();
 }
 async function refresh(){
   const recovery=storageMode!=='indexeddb';
   $('pmActive').textContent=(recovery?'Recovery workspace: ':'Active project: ')+activeProjectName;
   // IndexedDB might be readable even when restoring a single saved project
   // failed. Keep every raw saved snapshot available for export.
   try{
     const index=await model.library(storageKey),list=$('pmList'),menu=$('pmSource');list.replaceChildren();menu.replaceChildren();
     for(const slot of index.slots){
       const row=node('div');row.className='buttonbar';const active=slot.id===activeProjectId;
       const title=node('span',slot.name+(active?(recovery?' · Last selected':' · Active'):'')+' · '+slot.origin);row.append(title);
       if(!active||recovery)row.append(button('Open',()=>openSlot(slot)));
       if(!active){
         const option=node('option',slot.name);option.value=slot.id;menu.append(option);
       }
       row.append(button(recovery?'Export saved JSON':'Export JSON',async()=>{
         const record=await MNC_PROJECT_STORAGE.read(model.slotKey(storageKey,slot.id));
         const p=!recovery&&active?state:record?.project;
         if(!p)throw Error('No stored snapshot for '+slot.name);
         exportCopy(slot.name,p);
       }));
       list.append(row);
     }
     $('pmPreview').disabled=!menu.options.length;
     if(recovery){
       status('The selected project could not be opened: '+describe(storageProblem)+'. Saved projects are listed below. Export the saved JSON, open another project, or save/import an independent copy. Original snapshots are protected.');
     }else status('Project library ready · '+index.slots.length+' saved project(s).');
   }catch(e){
     $('pmPreview').disabled=true;
     status('Project library could not be read: '+describe(e)+'. The original database has not been changed. Export the open workspace JSON; save/import as new will download separate JSON if storage remains unavailable.');
   }
 }
 async function create(name,p,origin,{confirmed=false}={}){
   // Never force an autosave on a broken active slot just to create another.
   // With storage available, write only a fresh project key; otherwise make a
   // distinct JSON file that the user can re-import when storage is available.
   if(storageMode==='indexeddb'){
     try{await ensureSaved();}catch(error){
       if(!confirmed&&!confirm('Current autosave failed. Save this data as a separate copy instead? The existing project will not be overwritten.'))return null;
       status('Current autosave failed: '+describe(error));
     }
   }else if(!confirmed&&!confirm('The current project is not autosaving. Create an independent copy of the selected data, without replacing any saved project?'))return null;
   let slot;
   try{slot=await model.create(storageKey,name,p,origin,false);}
   catch(e){
     exportCopy(name,p);
     status('Saved independent JSON: '+name+'. Project library was unavailable ('+describe(e)+'). No original snapshot was replaced.');
     return null;
   }
   await refresh();status('Saved '+slot.name+' as an independent project. Select Open to work in it.');
   return slot;
 }
 $('pmRefresh').onclick=()=>action(refresh);
 $('pmSaveAs').onclick=()=>action(async()=>{const name=prompt('Save a separate copy as',activeProjectName+' copy');if(name?.trim())await create(name,deep(state),'Local copy');});
 $('pmNew').onclick=()=>action(async()=>{const name=prompt('Name the new empty project');if(!name?.trim())return;const keep=confirm('Reuse the current artwork library? OK = keep artwork; Cancel = empty artwork library.');const p=deep(state);p.cards=[];p.cardAssemblies=[];p.sheets=[newPrintSheet(1)];p.backEditingId=p.activeBackDesignId||p.backEditingId;p.activeBackDesignId='';p.backMode='mnc';delete p.setPlan;delete p.starterProject;delete p.editionRevision;delete p.setOrganizerProduction;delete p.lx26Organizer;delete p.lx26PrintPlan;delete p.collectionOrganizer;if(!keep){p.assets=[];p.customBack=null;p.backDesigns=[];p.activeBackDesignId='';p.backEditingId='';p.templates=[];p.cardShapes=[];p.typeGlyphs={};delete p.visualLanguage;delete p.typeDesigns;}p.mergeHistory=[];await create(name,restoreProject(p),'New project');});
 function importFile(file){if(file)void action(async()=>{const p=restoreProject(JSON.parse(await file.text()));const name=prompt('Name the imported project',file.name.replace(/\.json$/i,''));if(name?.trim())await create(name,p,'Imported JSON');});}
 $('pmImport').onchange=e=>{const file=e.target.files[0];e.target.value='';importFile(file);};
 $('pmPreview').onclick=()=>action(async()=>{
   const index=await model.library(storageKey),id=$('pmSource').value,slot=index.slots.find(x=>x.id===id);
   const record=await MNC_PROJECT_STORAGE.read(model.slotKey(storageKey,id));if(!record)throw Error('Incoming project not found');
   source=restoreProject(record.project);sourceName=slot.name;previewBase=state;const rows=model.inspect(state,source),list=$('pmCards');list.replaceChildren();
   for(const row of rows){const l=node('label');l.style.display='block';const cb=node('input');cb.type='checkbox';cb.value=row.id;cb.checked=row.status!=='Identical';cb.dataset.status=row.status;l.append(cb,document.createTextNode(' '+row.status+' · '+row.title+(row.status==='Conflict'?' (kept as separate card)':'')));list.append(l);}
   $('pmMerge').hidden=false;status('Review '+rows.length+' incoming cards. Conflicts are copied, never overwritten. Selecting an assembly piece includes all pieces.');
 });
 $('pmSelectAll').onclick=()=>{$('pmCards').querySelectorAll('input').forEach(c=>c.checked=c.dataset.status!=='Identical');};
 $('pmSelectNone').onclick=()=>{$('pmCards').querySelectorAll('input').forEach(c=>c.checked=false);};
 $('pmCombine').onclick=()=>action(async()=>{if(!source||previewBase!==state)throw Error('Review incoming cards again');const ids=[...$('pmCards').querySelectorAll('input:checked')].map(c=>c.value);if(!ids.length)throw Error('Select cards first');const name=prompt('Name the merged working copy','Combined WIP');if(!name?.trim())return;const {project,report}=model.merge(state,source,ids,sourceName);await create(name,restoreProject(project),'Merged project');status('Created '+name+': '+report.added+' cards, '+report.assets+' assets, '+report.conflicts+' conflicts copied, '+report.numberConflicts+' duplicate numbers cleared. '+report.notes.join(' '));$('pmMerge').hidden=true;});
 $('pmMasters').onclick=()=>action(async()=>{
   const url=new URL('../masters/index.json',location.href),response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Master list is unavailable');
   const index=await response.json(),list=$('pmMasterList');list.replaceChildren();if(!Array.isArray(index.projects))throw Error('Invalid master manifest');
   if(!index.projects.length)list.append(node('p','No master snapshots published yet.'));
   for(const m of index.projects){if(typeof m.name!=='string'||typeof m.file!=='string'||!/^[a-zA-Z0-9_-]+\.json$/.test(m.file))continue;const row=node('div');row.className='buttonbar';row.append(node('span',m.name),button('Copy to local',async()=>{const res=await fetch(new URL(m.file,url),{cache:'no-store'});if(!res.ok)throw Error('Master snapshot could not be opened');await create(m.name,restoreProject(await res.json()),'Published master');}));list.append(row);}
 });
 window.MNC_PROJECT_MANAGER={refresh,importFile,createCopy:create,openSlot};
})();