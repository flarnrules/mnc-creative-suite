'use strict';
(()=>{
 const model=MNC_PROJECT_LIBRARY,host=$('projectManager');let source=null,sourceName='',previewBase=null,busy=false;
 const status=t=>{$('pmStatus').textContent=t;};
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const button=(label,run)=>{const el=node('button',label);el.type='button';el.onclick=()=>action(run);return el;};
 async function action(run){if(busy)return;busy=true;try{await run();}catch(e){status(e.message||String(e));}finally{busy=false;}}
 async function ensureSaved(){
   if(storageMode!=='indexeddb')throw Error('Project Manager requires working IndexedDB. Export JSON before proceeding.');
   if(saveInFlight)await saveInFlight;
   if(!await writeAutosave())throw Error('Current project could not be saved. Export JSON first.');
 }
 async function refresh(){
   $('pmActive').textContent='Active project: '+activeProjectName;
   if(storageMode!=='indexeddb'){status('Project library unavailable; use JSON backups.');return;}
   try{
     const index=await model.library(storageKey),list=$('pmList'),menu=$('pmSource');list.replaceChildren();menu.replaceChildren();
     for(const slot of index.slots){
       const row=node('div');row.className='buttonbar';const title=node('span',slot.name+(slot.id===activeProjectId?' · Active':'')+' · '+slot.origin);row.append(title);
       if(slot.id!==activeProjectId){
         row.append(button('Open',async()=>{await ensureSaved();if(!confirm('Open '+slot.name+'? Current project remains saved.'))return;await model.activate(storageKey,slot.id);location.reload();}));
         const option=node('option',slot.name);option.value=slot.id;menu.append(option);
       }
       row.append(button('Export JSON',async()=>{const p=slot.id===activeProjectId?state:(await MNC_PROJECT_STORAGE.read(model.slotKey(storageKey,slot.id)))?.project;if(!p)throw Error('Snapshot unavailable');downloadText(JSON.stringify(p,null,2),slug(slot.name)+'.json','application/json');}));
       list.append(row);
     }
     $('pmPreview').disabled=!menu.options.length;
   }catch(e){status(e.message);}
 }
 async function create(name,p,origin){
   await ensureSaved();
   const slot=await model.create(storageKey,name,p,origin,false);
   await refresh();status('Saved '+slot.name+' as an independent project. Select Open to work in it.');
 }
 $('pmRefresh').onclick=()=>action(refresh);
 $('pmSaveAs').onclick=()=>action(async()=>{const name=prompt('Save a separate copy as',activeProjectName+' copy');if(name?.trim())await create(name,deep(state),'Local copy');});
 $('pmNew').onclick=()=>action(async()=>{const name=prompt('Name the new empty project');if(!name?.trim())return;const keep=confirm('Reuse the current artwork library? OK = keep artwork; Cancel = empty artwork library.');const p=deep(state);p.cards=[];p.cardAssemblies=[];p.sheets=[newPrintSheet(1)];delete p.setPlan;delete p.setOrganizerProduction;delete p.lx26Organizer;delete p.lx26PrintPlan;delete p.collectionOrganizer;if(!keep){p.assets=[];p.customBack=null;p.backDesigns=[];p.activeBackDesignId='';p.backEditingId='';p.templates=[];p.cardShapes=[];p.typeGlyphs={};delete p.visualLanguage;delete p.typeDesigns;}p.mergeHistory=[];await create(name,restoreProject(p),'New project');});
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
 window.MNC_PROJECT_MANAGER={refresh,importFile};
})();