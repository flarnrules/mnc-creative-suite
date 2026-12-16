'use strict';
/* Project-level editing tools. Copies are saved through the active edition's
   Project Manager; the original release and its collector identity stay intact. */
(()=>{
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const button=(label,fn,cls)=>{const e=el('button',label,cls);e.type='button';e.onclick=fn;return e;};
  const code=p=>p.setOrganizerProduction?'LX26':p.setPlan?.code||'';
  const canFork=p=>code(p)==='LX26'&&!p.editionRevision;
  let busy=false;
  async function fork(){
    const p=state;
    if(busy||!canFork(p))return;
    const name=prompt('Name the independent corrected LX26 project','LX26 — Definitive Edition');
    if(!name?.trim()||state!==p)return;
    if(!confirm('Save a separate editable copy of the current LX26 project? The printed edition stays unchanged. Collector numbers and artwork are retained.'))return;
    busy=true;refresh();
    try{
      const next=deep(p);
      next.editionRevision={version:1,kind:'definitive',setCode:'LX26',sourceProject:activeProjectName,created:new Date().toISOString()};
      // Keep original print sheets and every source card. A fresh production
      // queue is required when a corrected edition is ready to reprint.
      if(next.setOrganizerProduction)next.setOrganizerProduction.queue=null;
      const saved=await window.MNC_PROJECT_MANAGER.createCopy(name.trim(),next,'LX26 Definitive Edition');
      if(saved){status.textContent='Saved independent Definitive Edition. Open it in Project Manager to edit.';await window.MNC_PROJECT_MANAGER.openSlot(saved);}
      else status.textContent='No independent project slot was created. Check Project Manager for status.';
    }catch(e){status.textContent=e.message||String(e);}
    finally{busy=false;refresh();}
  }
  const header=$('setOrganizer')?.querySelector('.sectionhead');
  const panel=el('div',undefined,'panel set-edition-tools');
  const top=el('div',undefined,'buttonbar');
  const standards=button('Set design standards…',()=>window.MNC_openBulkDesign?.({scope:'assigned',group:'all',part:'border',saveDefault:true}),'accent-btn');
  const glyphs=button('Glyphs & type layouts',()=>tab('visualLanguage'));
  const sharedFooter=button('Shared footer',()=>tab('visualLanguage',{sharedFooter:true}));
  const rules=button('Edit rules series',()=>void(window.MNC_RULES_UI?.openFive?.()));
  const copy=button('Create LX26 Definitive Edition copy…',()=>void fork());
  const status=el('p','', 'muted tiny');status.setAttribute('role','status');
  const identity=el('strong','Set design');
  top.append(standards,glyphs,sharedFooter,rules,copy);panel.append(identity,top,status);
  if(header)header.after(panel);
  function refresh(){
    if(!header)return;
    const k=code(state),edition=state.editionRevision;
    identity.textContent=(k||'Current set')+(edition?.kind==='definitive'?' · Definitive Edition':'')+' · Design standards';
    rules.hidden=!k||k==='LX26';
    copy.hidden=!canFork(state);copy.disabled=busy;
  }
  const prior=window.MNC_tabChanged;
  window.MNC_tabChanged=name=>{prior?.(name);refresh();};
  refresh();
})();
