'use strict';
globalThis.MNC_PROJECT_LIBRARY=(()=>{
  const copy=v=>JSON.parse(JSON.stringify(v));
  const fresh=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const original={id:'original',name:'Original workspace',origin:'Existing project'};
  const indexKey=key=>key+':library';
  const slotKey=(key,id)=>id==='original'?key:key+':slot:'+id;
  async function library(key){
    const record=await MNC_PROJECT_STORAGE.read(indexKey(key));
    if(!record)return {active:'original',slots:[{...original}]};
    const p=record.project;
    if(!Array.isArray(p?.slots)||!p.slots.some(s=>s.id===p.active)||!p.slots.some(s=>s.id==='original'))throw Error('Project library index is unreadable');
    return p;
  }
  async function create(key,name,project,origin='Local',activate=false){
    const index=await library(key),slot={id:fresh(),name:String(name).trim().slice(0,100),origin,createdAt:Date.now()};
    if(!slot.name)throw Error('Enter a project name');
    await MNC_PROJECT_STORAGE.write(slotKey(key,slot.id),project,project.cards[0]?.id||'');
    index.slots.push(slot);if(activate)index.active=slot.id;
    await MNC_PROJECT_STORAGE.write(indexKey(key),index,'');return slot;
  }
  async function activate(key,id){
    const index=await library(key);
    if(!index.slots.some(s=>s.id===id))throw Error('Unknown project');
    if(!await MNC_PROJECT_STORAGE.read(slotKey(key,id)))throw Error('Saved project not found');
    index.active=id;await MNC_PROJECT_STORAGE.write(indexKey(key),index,'');
  }
  const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
  const same=(a,b)=>stable(a)===stable(b);
  const assetRefKeys=new Set(['sourceAssetId','assetId','overlayAssetId','foilImprintAssetId','textureAssetId','typeIconAsset','setGlyphAsset']);
  function dependencies(card){const ids=new Set();function walk(v){if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){if(assetRefKeys.has(k)&&typeof x==='string'&&x)ids.add(x);else walk(x);}}walk(card);return ids;}
  function inspect(base,source){
    const byId=new Map(base.cards.map(c=>[c.id,c]));
    const byCatalog=new Map(base.cards.filter(c=>c.catalogId).map(c=>[c.catalogId,c]));
    const baseAssets=new Map(base.assets.map(a=>[a.id,a])),sourceAssets=new Map(source.assets.map(a=>[a.id,a]));
    const equivalent=c=>[...dependencies(c)].every(id=>same(baseAssets.get(id),sourceAssets.get(id)));
    return source.cards.map(c=>{
      const prior=byId.get(c.id)||byCatalog.get(c.catalogId);
      return {id:c.id,title:c.title||c.id,status:!prior?'New':same(prior,c)&&equivalent(c)?'Identical':'Conflict',prior:prior?.title||''};
    });
  }
  function merge(base,source,selected,label='Incoming'){
    const result=copy(base),incoming=copy(source),wanted=new Set(selected),report={added:0,identical:0,conflicts:0,numberConflicts:0,assets:0,assemblies:0,notes:[]};
    const groups=incoming.cardAssemblies||[];
    // Entire assemblies are a unit. Selecting one piece includes its siblings.
    for(const g of groups)if(g.memberIds.some(id=>wanted.has(id)))for(const id of g.memberIds)if(id)wanted.add(id);
    const maps={asset:new Map(),shape:new Map(),template:new Map(),back:new Map(),card:new Map(),assembly:new Map()};
    const used=(list)=>new Set(list.map(x=>x.id));
    const allocate=(ids,id,kind)=>{let n=id;if(ids.has(n)){do{n='MERGE-'+kind+'-'+fresh();}while(ids.has(n));}ids.add(n);return n;};
    function plan(kind,key){
      const target=result[key]??=[],items=incoming[key]||[],ids=used(target),map=maps[kind];
      for(const item of items){const old=target.find(x=>x.id===item.id);map.set(item.id,old&&same(old,item)?old.id:allocate(ids,item.id,kind));}
    }
    plan('asset','assets');plan('shape','cardShapes');plan('template','templates');plan('back','backDesigns');
    const baseCards=new Map(result.cards.map(c=>[c.id,c])),catalog=new Set(result.cards.map(c=>c.catalogId).filter(Boolean)),cardIds=used(result.cards),assemblyIds=used(result.cardAssemblies||[]);
    const rows=inspect(base,source),status=new Map(rows.map(r=>[r.id,r.status]));
    const selectedGroups=groups.filter(g=>g.memberIds.some(id=>wanted.has(id)));
    const groupMembers=new Set(selectedGroups.flatMap(g=>g.memberIds));
    const reused=new Set();
    for(const c of incoming.cards){
      if(!wanted.has(c.id)){if(status.get(c.id)==='Identical'&&baseCards.has(c.id))maps.card.set(c.id,c.id);continue;}
      if(status.get(c.id)==='Identical'&&!groupMembers.has(c.id)){maps.card.set(c.id,c.id);reused.add(c.id);report.identical++;continue;}
      maps.card.set(c.id,allocate(cardIds,c.id,'card'));
    }
    for(const g of selectedGroups)maps.assembly.set(g.id,allocate(assemblyIds,g.id,'assembly'));
    const refs={sourceAssetId:'asset',assetId:'asset',overlayAssetId:'asset',foilImprintAssetId:'asset',textureAssetId:'asset',typeIconAsset:'asset',setGlyphAsset:'asset',artShapeId:'shape',nameplateShapeId:'shape',designId:'template',templateId:'template',presetId:'template',activeBackDesignId:'back',backEditingId:'back',assemblyId:'assembly',cardId:'card',itemId:'card',sidekickPartner:'card'};
    function remap(v,key=''){
      if(Array.isArray(v))return v.map(x=>remap(x,key==='memberIds'||key==='cardIds'||key==='slots'?'cardId':key));
      if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,remap(x,k)]));
      if(typeof v==='string'&&refs[key])return maps[refs[key]].get(v)||v;
      return v;
    }
    // Keep colliding source assets and definitions as separate IDs rather than replacing the base.
    for(const [kind,key] of [['asset','assets'],['shape','cardShapes'],['template','templates'],['back','backDesigns']]){
      const target=result[key]??=[],ids=used(target);
      for(const item of incoming[key]||[]){const id=maps[kind].get(item.id);if(ids.has(id))continue;target.push({...remap(item),id});ids.add(id);if(kind==='asset')report.assets++;}
    }
    result.cardAssemblies??=[];
    const numbers=new Set(result.cards.filter(c=>c.collectorNumber).map(c=>(c.collectionId||c.set||'')+'|'+String(c.collectorNumber).replace(/^0+/,'').toLowerCase()));
    result.catalogCollections??={};
    for(const [id,col] of Object.entries(incoming.catalogCollections||{}))if(!Object.hasOwn(result.catalogCollections,id))result.catalogCollections[id]=copy(col);else if(!same(result.catalogCollections[id],col))report.notes.push('Collection '+id+' uses base settings.');
    for(const c of incoming.cards){
      if(!wanted.has(c.id)||reused.has(c.id))continue;
      const next={...remap(c),id:maps.card.get(c.id)};
      if(status.get(c.id)!=='New'||next.id!==c.id)report.conflicts++;
      next.mergeOrigin={project:label,cardId:c.id,catalogId:c.catalogId||'',collectorNumber:c.collectorNumber||''};
      if(c.catalogId&&catalog.has(c.catalogId)){delete next.catalogId;delete next.catalogEdits;delete next.catalogSource;delete next.catalogUnlisted;next.title=(next.title||c.id)+' [ '+label+' ]';}
      else if(c.catalogId)catalog.add(c.catalogId);
      const numberKey=(next.collectionId||next.set||'')+'|'+String(next.collectorNumber||'').replace(/^0+/,'').toLowerCase();
      if(next.collectorNumber&&numbers.has(numberKey)){next.collectorNumber='';next.releaseReady=false;next.catalogStatus='Draft';if(next.catalogEdits){next.catalogEdits.collectorNumber='';next.catalogEdits.releaseReady=false;next.catalogEdits.catalogStatus='Draft';}report.numberConflicts++;}
      else if(next.collectorNumber)numbers.add(numberKey);
      result.cards.push(next);report.added++;
    }
    for(const g of selectedGroups){result.cardAssemblies.push({...remap(g),id:maps.assembly.get(g.id)});report.assemblies++;}
    report.notes.push('Base project shared designs, symbols, footer, set plan and print queue remain authoritative; incoming card-level settings and artwork are copied. Review inherited appearance, partner references, and numbering.');
    result.mergeHistory=[...(result.mergeHistory||[]),{source:label,date:new Date().toISOString(),report}];
    return {project:result,report};
  }
  return {library,slotKey,create,activate,inspect,merge};
})();