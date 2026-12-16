'use strict';
(()=>{
  const D=MNC_RELEASE_DESIGN,M=MNC_SET_ORGANIZER;
  let last=null;
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,action,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b;};
  const select=(opts,value)=>{const n=el('select');for(const [id,label] of opts){const o=el('option',label);o.value=id;n.append(o);}if(value)n.value=value;return n;};
  const labeled=(label,control)=>{const l=el('label',label,'label');l.append(control);return l;};
  function undo(p){
    if(last?.project!==p)return 0;
    let n=0;
    for(const {id,before,after} of last.cards){
      const c=p.cards.find(c=>c.id===id);
      if(c&&JSON.stringify(c)===after){for(const k of Object.keys(c))delete c[k];Object.assign(c,M.copy(before));n++;}
    }
    if(last.defaultsAfter===JSON.stringify(p.releaseDesignDefaults||null)){
      if(last.defaultsBefore)p.releaseDesignDefaults=M.copy(last.defaultsBefore);else delete p.releaseDesignDefaults;
    }
    last=null;persist();refreshAll();return n;
  }
  function open({source,group,scope='assigned',saveDefault=false,onApplied,design,layer,part}={}){
    const project=state;
    M.restoreAssignments(project);
    const assignedIds=M.activeIds(project);
    const available=project.cards.filter(c=>D.inScope(project,c,'all',assignedIds));
    if(!source&&design){
      const profile=playableDesignType(group||design.designType||'hero');
      source=cardDraft(null,profile?.family||design.designFamily||'Character',profile);
      applyDesignPreset(source,design,{refresh:false});
    }
    source=source||(available.includes(cardById(currentId))?cardById(currentId):available[0]);
    if(!source){alert('Create or choose a source card first.');return;}
    const draft=source;
    const dialog=el('dialog',undefined,'panel so-picker release-design-dialog');dialog.setAttribute('aria-label','Apply design to cards');
    const heading=el('h3','Apply design to cards'),intro=el('p','Choose exactly what to copy, which card types receive it, and whether source cards stay untouched.','muted');
    const sourceSelect=select([['@source',source.title+' · current design'],...available.filter(c=>c!==source).map(c=>[c.id,(M.isSlotCopy(c)?'Set #'+c.slotCopy.number+' · ':'Pile · ')+(c.title||'Untitled')])],'@source');
    const layerPart=layer&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(layer)&&!layer.startsWith('foilImprint')?'layer:'+layer:'';
    const partSelect=select([...D.parts,...(layerPart?[[layerPart,'Selected layer · '+(MNC_LAYOUT.labels?.[layer]||layer)]]:[])],part||'full');
    const groupSelect=select(D.groups(),group||D.groupFor(source)||'all');
    const scopeSelect=select([['assigned','Assigned set cards only'],['all','All assigned cards + source pile'],['pile','Source pile only'],['future','Future cards only'] ],scope);
    const defaults=el('input');defaults.type='checkbox';defaults.checked=saveDefault;
    const defaultLabel=el('label',undefined,'toggle');defaultLabel.append(defaults,document.createTextNode(' Save as starting default in this project'));
    const preview=el('p',undefined,'muted');preview.setAttribute('role','status');
    const status=el('p',undefined,'status-line');status.setAttribute('role','status');
    let applied=false;
    const footer=el('div',undefined,'buttonbar');
    const apply=button('Apply',()=>{},'accent-btn'),cancel=button('Close',()=>dialog.close()),undoButton=button('Undo last design batch',()=>{
      if(!confirm('Undo the last batch on cards that have not been edited since?'))return;
      const n=undo(project);status.textContent='Restored '+n+' card design(s). Later edits were not overwritten.';refresh();
    });
    function selection(){
      const c=sourceSelect.value==='@source'?draft:cardById(sourceSelect.value);
      const part=partSelect.value,g=groupSelect.value,scope=scopeSelect.value,s=D.sourceSnapshot(c,project);
      const targets=D.eligible(project,scope,g,s,part);
      return {c,part,g,scope,s,targets,save:defaults.checked||scope==='future'};
    }
    function refresh(){
      if(state!==project){apply.disabled=true;return;}
      if(scopeSelect.value==='future'){defaults.checked=true;defaults.disabled=true;}else defaults.disabled=false;
      const {part,g,scope,targets,save}=selection();
      const candidateScope=scope==='future'?[]:project.cards.filter(c=>D.matches(c,g)&&D.inScope(project,c,scope,assignedIds));
      const skipped=Math.max(0,candidateScope.length-targets.length);
      preview.textContent=targets.length+' existing card'+(targets.length===1?'':'s')+' will change'+(skipped?' · '+skipped+' incompatible families skipped':'')+(save?' · save '+D.groupLabel(g)+' default for future cards':'')+'. '+(scope==='assigned'?'The source pile is untouched.':'')+' Artwork, crops, content, numbering, rarity and holo imprints remain card-specific.';
      apply.textContent=(save?'Save default'+(targets.length?' & apply':''):'Apply')+(targets.length?' to '+targets.length+' card'+(targets.length===1?'':'s'):'');
      apply.disabled=!targets.length&&!save;
      undoButton.hidden=last?.project!==project;
      if(g==='all'&&part==='full')preview.textContent+=' Full layouts only apply to the source family; choose a specific section for mixed types.';
      if(part==='typeGlyph')preview.textContent+=' Only the same type as the source receives its glyph identity. Use glyph styling for a mixed set.';
      if(part==='border')preview.textContent+=' Joined assembly borders remain independent.';
    }
    apply.onclick=()=>{
      try{
        if(state!==project)throw Error('Project changed.');
        const {c,part,g,scope,s,targets,save}=selection();
        if(!targets.length&&!save)return;
        const before=project.releaseDesignDefaults?M.copy(project.releaseDesignDefaults):null;
        const snapshots=targets.map(c=>({id:c.id,before:M.copy(c)}));
        // Apply only the selected card objects. Never use a linked live type
        // setting to implement an assigned-only batch.
        for(const target of targets){
          const prior=snapshots.find(x=>x.id===target.id).before;
          D.applyPart(project,target,s,part);
          // Reimports of the existing catalog preserve intentionally applied
          // visual edits; production copies have no catalog identity.
          if(target.catalogId&&target.catalogEdits){
            for(const key of Object.keys({...prior,...target}).filter(k=>k!=='catalogEdits')){
              if(JSON.stringify(prior[key])!==JSON.stringify(target[key])){
                if(target[key]===undefined)delete target.catalogEdits[key];else target.catalogEdits[key]=M.copy(target[key]);
              }
            }
          }
        }
        if(save)D.saveDefault(project,g,part,s);
        for(const record of snapshots)record.after=JSON.stringify(project.cards.find(c=>c.id===record.id));
        last={project,cards:snapshots,defaultsBefore:before,defaultsAfter:JSON.stringify(project.releaseDesignDefaults||null)};
        persist();refreshAll();applied=true;
        status.textContent=(save?'Default saved. ':'')+'Updated '+targets.length+' card(s). Original artwork and content were retained.';
        refresh();
        if(onApplied){dialog.close();onApplied();}
      }catch(error){status.textContent=error.message;}
    };
    for(const control of [sourceSelect,partSelect,groupSelect,scopeSelect,defaults])control.onchange=refresh;
    footer.append(apply,undoButton,cancel);
    dialog.append(heading,intro,labeled('Design to copy',sourceSelect),labeled('What to apply',partSelect),labeled('Card type / hierarchy',groupSelect),labeled('Apply to',scopeSelect),defaultLabel,
      el('p','Defaults are project-specific: All types → Character → Creature → Monster (or another specific type). More specific saved settings take precedence. Other saved projects are unchanged.','tiny muted'),preview,footer,status);
    document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();refresh();
  }
  window.MNC_openBulkDesign=open;
  // One entry point from each workspace, not another page to navigate.
  const add=(host,action,label='Apply design…')=>{if(host)host.append(button(label,action));};
  add($('visualLanguage')?.querySelector('.sectionhead .buttonbar'),()=>open({scope:'assigned',group:'all',saveDefault:!!state.starterProject}),'Set design standards…');
  add($('studio')?.querySelector('.card-actions .buttonbar'),()=>open({scope:'assigned'}));
  add($('visualLanguage')?.querySelector('.sectionhead .buttonbar'),()=>window.MNC_openSecretRarityEditor?.(),'Secret Rare symbol');
})();
