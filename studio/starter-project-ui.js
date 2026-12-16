
'use strict';
(()=>{
 const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const button=(text,run)=>{const b=node('button',text);b.type='button';b.onclick=run;return b;};
 const advanced=new Set(['setDesigner','typeDesigner','mirror','rules','fractal','glyph','shapes','fractalLite','prismLegacy','foil']);
 const nav=$('suiteTabs'),tabs=()=>Array.from(nav.querySelectorAll('button[data-tab]'));
 let expanded=false;
 const show=()=>{for(const b of tabs())if(advanced.has(b.dataset.tab)){b.dataset.advanced='1';b.hidden=!expanded&&b.dataset.tab!==activeTab;}};
 const more=button('More tools',()=>{expanded=!expanded;show();more.setAttribute('aria-expanded',String(expanded));});more.setAttribute('aria-expanded','false');nav.append(more);show();
 const groups=[['Design',['visualLanguage','library','studio','layoutDesigner','viewer']],['Surface',['prism','damageLab','backs']],['Collection & production',['setOrganizer','production','data']],['Advanced tools',[...advanced]]];
 window.MNC_syncGroupedTools=function(active){
   const select=$('suiteTool'),all=tabs(),seen=new Set();select.replaceChildren();
   const home=node('option','Project Home');home.value='projectHome';select.append(home);
   for(const [label,ids] of groups){const g=node('optgroup');g.label=label;
     for(const id of ids){const b=all.find(x=>x.dataset.tab===id);if(!b&&id!==active)continue;const o=node('option',b?.textContent.trim()||$(id)?.querySelector('h2')?.textContent||id);o.value=id;g.append(o);seen.add(id);}
     if(g.children.length)select.append(g);
   }
   for(const b of all)if(!seen.has(b.dataset.tab)){const o=node('option',b.textContent.trim());o.value=b.dataset.tab;select.append(o);seen.add(b.dataset.tab);}
   if(!seen.has(active)){const o=node('option',$(active)?.querySelector('h2')?.textContent||active);o.value=active;select.append(o);}
   select.value=active;show();
 };
 window.MNC_syncGroupedTools(activeTab);
 const dialog=node('dialog');dialog.id='starterProjectDialog';dialog.setAttribute('aria-label','Create new set');
 const name=node('input');name.placeholder='My new collection';name.maxLength=80;
 const code=node('input');code.placeholder='MNC27';code.maxLength=12;
 const reuse=node('input');reuse.type='checkbox';reuse.checked=true;
 const label=(text,input)=>{const l=node('label');l.append(node('span',text),input);return l;};
 const status=node('p');status.setAttribute('role','status');status.className='starter-note muted';
 const summary=node('p','100 editable draft cards · standard type distribution · numbered slots · linked project footer. No LX26 card content is copied.');summary.className='starter-note';
 let busy=false;
 const create=button('Create 100-card set',async()=>{
   if(busy)return;const project=state,n=name.value.trim(),k=code.value.trim().toUpperCase();
   if(!n||! /^[A-Z0-9]{2,12}$/.test(k)||['LX26','LE26P'].includes(k)){status.textContent='Enter a name and a new 2–12 character set code (not LX26).';return;}
   busy=true;create.disabled=true;status.textContent='Preparing independent set…';
   try{
     const p=deep({...project,cards:[],assets:reuse.checked?project.assets:[],sheets:[],cardAssemblies:[]});
     for(const key of ['setOrganizerProduction','lx26Organizer','lx26PrintPlan','collectionOrganizer','setPlan','packPlan','mergeHistory','activeBackDesignId','backEditingId','customBack','catalogCollections','catalogFileName','catalogImport','movieEpisodeLibrary','editionRevision'])delete p[key];
     p.backDesigns=[];p.backMode='mnc';p.customBack=null;p.catalogCollections={};p.setTotals={[k]:100};p.sheets=[newPrintSheet(1)];p.mergeHistory=[];
     p.setPlan={version:1,code:k,name:n,target:100,edition:'01',groups:[]};p.starterProject={version:1,code:k,created:new Date().toISOString()};
     let index=0;
     for(const def of MNC_SET_PLAN.definitions){
       const group={id:def.id,target:def.target,slots:[]};p.setPlan.groups.push(group);
       for(let i=0;i<def.target;i++){
         const num=++index,id='START-'+k+'-'+String(num).padStart(3,'0'),title=def.name+' '+String(i+1).padStart(2,'0'),slotId=def.id+'-'+String(i+1).padStart(3,'0');
         const c=cardDraft('',def.family,def);
         Object.assign(c,{id,title,collectionCode:k,set:n,edition:'01',collectorNumber:String(num),classification:'Regular',starterSlot:slotId,releaseReady:false,catalogStatus:'Draft',collectionFooterMode:'shared',setGlyph:'✦',sourceAssetId:'',artworkFilename:''});
         c.collectionSymbolMode='standard';delete c.collectionSymbol;delete c.setGlyphAsset;
         globalThis.MNC_RELEASE_DESIGN?.applyDefaults(p,c);
         p.cards.push(c);group.slots.push({id:slotId,name:title,cardId:id});
       }
     }
     if(index!==100||state!==project)throw Error('Starter roster did not validate; no set was created.');
     const restored=restoreProject(p);
     if(restored.cards.length!==100||MNC_SET_PLAN.slots(restored.setPlan).length!==100)throw Error('Starter migration changed the roster; no set was saved.');
     const saved=await window.MNC_PROJECT_MANAGER.createCopy(n,restored,'100-card starter set');
     if(saved){dialog.close();await window.MNC_PROJECT_MANAGER.openSlot(saved);}else status.textContent='No browser slot created. Check Project & Backup.';
   }catch(e){status.textContent=e.message;}finally{busy=false;create.disabled=false;}
 });
 const empty=button('Start empty instead',()=>{if(busy)return;dialog.close();$('pmNew').click();});
 dialog.append(node('h2','New collection'),summary,label('Project / set name',name),label('Set code',code),label('Reuse artwork library (including assets used by designs)',reuse),status,create,empty,button('Cancel',()=>{if(!busy)dialog.close();}));
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});document.body.append(dialog);
 const start=button('New 100-card set',()=>{if(!dialog.open){status.textContent='';dialog.showModal();}});start.id='pmStarter';start.className='accent-btn';$('pmNew').before(start);
 const home=$('mncProjectHome');let first=true;
 home?.addEventListener('close',()=>{if(first&&state.starterProject){first=false;tab('setOrganizer');}});
 const organizer=$('setOrganizer'),head=organizer?.querySelector('.sectionhead');
 let tools=null;
 if(head){
   tools=node('details');tools.id='starterGroupDesign';tools.hidden=!state.starterProject;
   tools.append(node('summary','Set-wide design controls'));
   const bar=node('div');bar.className='buttonbar';
   const group=node('select');group.setAttribute('aria-label','Card type');for(const d of MNC_SET_PLAN.definitions.filter(x=>x.target>0)){const o=node('option',d.name);o.value=d.id;group.append(o);}
   const color=node('input');color.type='color';color.value='#8f5c66';color.setAttribute('aria-label','Card color');
   const kind=node('select');kind.setAttribute('aria-label','Color target');for(const [v,t] of [['accent','Type accent'],['mainColor','Card background']]){const o=node('option',t);o.value=v;kind.append(o);}
   let undo=null;const msg=node('p');msg.className='muted tiny';msg.setAttribute('role','status');
   const apply=button('Apply group color',()=>{if(!state.starterProject)return;const cards=state.cards.filter(c=>c.starterSlot&&MNC_SET_PLAN.groupFor(c)===group.value);if(!cards.length)return;
     if(!confirm('Apply color to '+cards.length+' cards? Artwork and content stay unchanged.'))return;
     undo={project:state,items:cards.map(c=>({id:c.id,accent:c.accent,mainColor:c.mainColor,useTypeColor:c.useTypeColor}))};
     for(const c of cards){if(kind.value==='accent'){c.accent=color.value;c.useTypeColor=false;}else c.mainColor=color.value;}
     persist();window.MNC_SET_ORGANIZER_UI?.refresh();msg.textContent='Updated '+cards.length+' cards.';});
   const back=button('Undo color',()=>{if(undo?.project!==state)return;for(const item of undo.items){const c=cardById(item.id);if(!c)continue;for(const k of ['accent','mainColor','useTypeColor'])if(item[k]===undefined)delete c[k];else c[k]=item[k];}undo=null;persist();window.MNC_SET_ORGANIZER_UI?.refresh();msg.textContent='Color change undone.';});
   bar.append(group,kind,color,apply,back,button('Edit shared footer',()=>tab('visualLanguage',{sharedFooter:true})));tools.append(bar,msg);head.after(tools);
 }
 const prior=window.MNC_tabChanged;window.MNC_tabChanged=function(name){prior?.(name);show();if(tools)tools.hidden=!state.starterProject;};
})();
