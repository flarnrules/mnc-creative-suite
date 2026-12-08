'use strict';

/* A set is a roster of live card IDs, not a second artwork or card database.
   The imported production blueprint contains only numbers, names and allocation. */
globalThis.MNC_SET_ORGANIZER=(()=>{
  const copy=v=>JSON.parse(JSON.stringify(v)),str=v=>String(v??'').trim();
  const key=v=>str(v).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const pad=n=>String(n).padStart(3,'0');
  const copies={'Common':4,'Uncommon':3,'Rare':2,'Double Rare':1,'Ultra Rare':1,'Hyper Mega Rare':1,'Secret Rare':1};
  const glyphs={'Common':'●','Uncommon':'◆','Rare':'★','Double Rare':'★★','Ultra Rare':'★★★','Hyper Mega Rare':'🔭','Secret Rare':'✦'};
  const holo=r=>Object.hasOwn(copies,r.rarity)&&!['Common','Uncommon'].includes(r.rarity);
  const family=r=>r.family==='Mega Character'?'Mega':r.family==='The Golden Jupie'?'Item':r.family;
  const label=r=>[r.family,r.subtype,r.subsubtype].filter(Boolean).join(' · ');
  const cardLabel=c=>[c.family,c.characterCategory,c.characterType,c.characterSubtype||c.roleSubtype].filter(Boolean).join(' · ');
  const group=r=>r.family==='Character'?key(r.subtype==='Creature'?r.subsubtype:r.subtype):r.family==='Mega Character'?'mega':r.family==='Jupie Award'?'jupie':family(r)==='Item'?(['weapon','shield','meme'].includes(key(r.subtype))?key(r.subtype):'other'):key(r.family);
  const numbered=(r,total=100)=>pad(r.number)+'/'+total;
  const cardNumber=c=>/^\d+(?:\/\d+)?$/.test(str(c?.collectorNumber))?Number(str(c.collectorNumber).split('/')[0]):0;
  const titleKey=(v,f)=>key(f==='Movie'?str(v).replace(/\s*\(\d{4}\)\s*$/,''):v);

  function expectedEpisode(r){
    return r.family==='Movie'&&key(r.subtype)==='season1'&&/^\d+$/.test(str(r.typeNumber))?Number(r.typeNumber):0;
  }
  function movieEpisode(c){
    return Number(c.movieData?.source?.episode||c.episode||globalThis.MNC_MOVIE_DATA?.values(c)?.episode)||0;
  }
  function roleMatches(c,r){
    if(!c||!r.family)return false;
    if(r.family==='The Golden Jupie')return ['Item','Jupie Award','The Golden Jupie','Golden Jupie','Award'].includes(c.family);
    if(family(r)!==c.family)return false;
    if(c.family==='Movie'&&expectedEpisode(r)&&movieEpisode(c)&&movieEpisode(c)!==expectedEpisode(r))return false;
    if(c.family==='Character')return key(c.characterCategory)===key(r.subtype)&&
      (r.subtype!=='Creature'||key(c.characterType)===key(r.subsubtype));
    if(c.family==='Item')return !r.subtype||key(c.roleSubtype||c.subtype)===key(r.subtype);
    if(c.family==='Mega')return true; // Require positional assembly at production time.
    if(c.family==='Season')return !r.typeNumber||Number(c.seasonNumber||1)===Number(r.typeNumber);
    return true;
  }
  function titleMatches(c,r){
    if(!r.title)return false;
    const wanted=titleKey(r.title,r.family),actual=titleKey(c.title,r.family);
    const aliases=globalThis.MNC_EDITION?.setAliases||{};
    return actual===wanted||(aliases[wanted]||[]).includes(actual);
  }
  function nativeRows(p){
    return MNC_SET_PLAN.slots(p.setPlan).map(s=>{
      const d=MNC_SET_PLAN.definition(s.group),c=p.cards.find(c=>c.id===s.cardId);
      return {number:s.number,nativeId:s.id,group:s.group,title:s.name,cardId:s.cardId||'',family:d.family==='Mega'?'Mega Character':d.family,
        subtype:d.category||d.subtype||'',subsubtype:d.type||'',rarity:c?.rarity||'Unassigned',classification:'Regular'};
    });
  }
  function rosterFor(config,count=config.count){
    return config.roster.slice(0,count);
  }
  function rows(p){
    const config=p.setOrganizerProduction;
    return config?.version===1?rosterFor(config).map(r=>({...r,cardId:config.links[r.number]||''})):nativeRows(p);
  }
  const secretRow=n=>({number:n,title:'',family:'Item',subtype:'Meme',subsubtype:'',rarity:'Secret Rare',classification:'Secret'});
  function validateRoster(roster){
    if(!Array.isArray(roster)||roster.length<102||roster.length>107||roster.some((r,i)=>!r||r.number!==i+1||typeof r.title!=='string'||r.title.length>300||typeof r.family!=='string'||!['Movie','Critic','Character','Mega Character','Item','Jupie Award','The Golden Jupie','Season'].includes(r.family)||!Object.hasOwn(copies,r.rarity)||r.classification!==(i>=100?'Secret':'Regular')||(i>=100)!==(r.rarity==='Secret Rare')))throw Error('LX26 needs 100 regular slots and 2–7 Secret Rares, in collector-number order.');
  }
  function validatePlan(plan,roster){
    validateRoster(roster);
    const by=new Map(roster.map(r=>[r.number,r]));
    const expectedCopies=copies;
    if(plan?.version!==3||plan.mode!=='rarity-separated-holo'||plan.baseTarget!==100||plan.secretTarget!==roster.length-100||Object.keys(expectedCopies).some(k=>plan.copyCounts?.[k]!==expectedCopies[k]))throw Error('Pack plan size/version mismatch.');
    let total=0,foil=0;
    for(const r of roster){total+=copies[r.rarity];if(holo(r))foil+=copies[r.rarity];}
    const packCount=Math.floor(total/5),spareCount=total%5,plain=total-foil+packCount,plainSheets=Math.ceil(plain/8),holoSheets=Math.ceil(foil/8),stats=plan.stats;
    if(!Array.isArray(plan.packs)||!Array.isArray(plan.sheets)||!Array.isArray(plan.spares)||!Array.isArray(plan.batches)||plan.packs.length!==packCount||plan.sheets.length!==plainSheets+holoSheets||plan.spares.length!==spareCount||stats?.collectibles!==total||stats.packs!==packCount||stats.ruleInserts!==packCount||stats.standardCards!==plain||stats.holoCards!==foil||stats.standardSheets!==plainSheets||stats.holoSheets!==holoSheets||stats.sheets!==plan.sheets.length||stats.standardBlanks!==plainSheets*8-plain||stats.holoBlanks!==holoSheets*8-foil||stats.batches!==plan.batches.length||stats.spares!==spareCount)throw Error('Physical print totals mismatch.');
    const packs=new Map(plan.packs.map(p=>[p.id,p]));
    if(packs.size!==packCount)throw Error('Duplicate pack ID.');
    for(const p of plan.packs){
      if(!/^P\d{3}$/.test(p.id)||!Array.isArray(p.numbers)||p.numbers.length!==5||new Set(p.numbers).size!==5||p.numbers.some(n=>!by.has(n)))throw Error('Invalid pack composition '+p.id);
      const rs=p.numbers.map(n=>by.get(n)),h=rs.filter(holo).length,u=rs.filter(r=>r.rarity==='Uncommon').length;
      if(!['Regular','Enhanced'].includes(p.kind)||h!==(p.kind==='Regular'?1:2)||u!==(p.profile==='Common-heavy'?1:2)||p.profile==='Common-heavy'&&p.kind!=='Regular'||rs.filter(r=>r.family==='Character').length<2||!rs.some(r=>r.family==='Item')||rs.filter(r=>holo(r)&&r.rarity!=='Rare').length>1)throw Error('Pack rarity or role mismatch '+p.id);
    }
    const counts=new Map(),seen=new Set(),spares=[],sheetMap=new Map();
    for(const [i,s] of plan.sheets.entries()){
      const isFoil=i>=plainSheets;
      if(s.id!=='S-'+String(i+1).padStart(2,'0')||s.finish!==(isFoil?'Holographic':'Standard')||s.suiteFinish!==(isFoil?'Prism':'Standard')||s.slots?.length!==8)throw Error('Sheet order, finish or cell count mismatch.');
      sheetMap.set(s.id,s);
      for(const e of s.slots){
        if(e.number===null){if(e.pack!=='BLANK'||e.position!==0)throw Error('Invalid blank.');continue;}
        if(e.number!=='RULES'&&!by.has(e.number))throw Error('Unknown card on '+s.id);
        if(isFoil!==(e.number!=='RULES'&&holo(by.get(e.number))))throw Error('Mixed physical finishes on '+s.id);
        counts.set(e.number,(counts.get(e.number)||0)+1);
        if(e.pack==='SPARE'){if(by.get(e.number)?.rarity!=='Common')throw Error('Invalid spare.');spares.push(e.number);continue;}
        const p=packs.get(e.pack),k=e.pack+'|'+e.position;
        if(!p||!Number.isInteger(e.position)||e.position<1||e.position>6||seen.has(k)||e.number!==(e.position===6?'RULES':p.numbers[e.position-1]))throw Error('Duplicate or wrong pack cell: '+k);
        seen.add(k);
      }
    }
    for(const r of roster)if(counts.get(r.number)!==copies[r.rarity])throw Error('Rarity changed at #'+pad(r.number)+'; load a regenerated plan.');
    if(counts.get('RULES')!==packCount||seen.size!==packCount*6||spares.sort((a,b)=>a-b).join()!==[...plan.spares].sort((a,b)=>a-b).join())throw Error('Pack count or spare mismatch.');
    const coveredSheets=new Set(),coveredPacks=new Set();
    for(const [i,b] of plan.batches.entries()){
      if(b.id!==i+1||!['single-cell','adjacent-pair','remainder','spares'].includes(b.layout))throw Error('Invalid batch.');
      const ps=b.plainSheets.map(id=>sheetMap.get(id)),hs=b.holoSheets.map(id=>sheetMap.get(id));
      for(const [run,finish] of [[ps,'Standard'],[hs,'Holographic']])for(const [j,s] of run.entries()){
        if(!s||coveredSheets.has(s.id)||s.batch!==b.id||s.finish!==finish||s.stackIndex!==j+1||s.stackSize!==run.length)throw Error('Batch sheet linkage mismatch.');coveredSheets.add(s.id);
      }
      if(b.packIds.join()!==b.placements.map(x=>x.pack).join())throw Error('Batch pack IDs mismatch.');
      for(const x of b.placements){
        const p=packs.get(x.pack);
        if(!p||coveredPacks.has(x.pack)||x.plainCells.length!==x.plainCounts.length||x.plainCounts.some(c=>!Number.isInteger(c)||c<1||c>ps.length)||[...x.plainCells,...x.holoCells].some(c=>!Number.isInteger(c)||c<1||c>8))throw Error('Batch pack linkage mismatch.');
        coveredPacks.add(x.pack);
        const pe=x.plainCells.flatMap((cell,j)=>ps.slice(0,x.plainCounts[j]).map(s=>s.slots[cell-1]));
        const he=x.holoCells.flatMap(cell=>hs.map(s=>s.slots[cell-1]));
        const combined=[...pe.slice(0,-1),...he,pe.at(-1)];
        if(combined.length!==6||he.length!==(p.kind==='Regular'?1:2)||combined.some((e,j)=>e?.pack!==x.pack||e?.position!==j+1))throw Error('Wrong pickup order: '+x.pack);
      }
    }
    if(coveredSheets.size!==plan.sheets.length||coveredPacks.size!==packCount)throw Error('Incomplete batch coverage.');
    return true;
  }
  function autoLink(p,config){
    let added=0;
    const used=new Set([config.rulesId,...Object.values(config.links)]);
    // No fuzzy auto-choices: variants and duplicate IDs remain for the user to review.
    for(const r of rosterFor(config)){
      if(config.links[r.number]||!r.title)continue;
      const candidates=p.cards.filter(c=>!used.has(c.id)&&titleMatches(c,r)&&roleMatches(c,r));
      const all=p.cards.filter(c=>titleMatches(c,r)&&roleMatches(c,r));
      if(candidates.length===1&&all.length===1){
        config.links[r.number]=candidates[0].id;used.add(candidates[0].id);added++;
      }
    }
    return added;
  }
  function importPlan(p,data){
    if(data?.schema!=='mnc-lx26-production-v1'||data.baseTarget!==100)throw Error('Choose the LX26 Production Plan JSON, not a project backup.');
    validateRoster(data.roster);
    const count=data.roster.length,max=Math.min(107,Math.max(count,Number(data.maxSlots)||count));
    const roster=copy(data.roster);
    while(roster.length<max)roster.push(secretRow(roster.length+1));
    const plans={};for(let n=count;n<=max;n++){if(!data.plans?.[n])throw Error('Missing production plan for '+n+' cards.');validatePlan(data.plans[n],roster.slice(0,n));plans[n]=copy(data.plans[n]);}
    const prior=p.setOrganizerProduction,legacy=p.lx26Organizer,links={},cardIds=new Set(p.cards.map(c=>c.id)),used=new Set();
    const c={version:1,baseTarget:100,count,max,roster,plans,links,rulesId:'',queue:null};
    // Preserve explicit links when the same collector identity is still present.
    // Move a prior linked record by its roster identity, never by raw number alone.
    const inherit=(old,oldId,r)=>{
      if(!oldId||!cardIds.has(oldId)||used.has(oldId)||links[r.number])return;
      if(old&&((!old.title&&!r.title&&old.number===r.number)||(titleKey(old.title,old.family)===titleKey(r.title,r.family)&&label(old)===label(r)))){
        links[r.number]=oldId;used.add(oldId);
        if(!r.title)r.title=old.title||'';
      }
    };
    if(prior?.version===1){
      c.count=Math.max(count,Math.min(max,prior.count||count));
      for(const r of roster){
        const old=prior.roster.find(x=>x.number===r.number);
        if(old&&!r.title&&old.title&&old.family===r.family&&old.rarity===r.rarity){r.title=old.title;r.family=old.family;r.subtype=old.subtype;r.subsubtype=old.subsubtype;}
        const matches=prior.roster.filter(x=>x.title&&titleKey(x.title,x.family)===titleKey(r.title,r.family)&&label(x)===label(r));
        const found=matches.length===1?matches[0]:old;
        inherit(found,prior.links?.[found?.number],r);
      }
    }
    if(legacy?.slotIds&&Array.isArray(legacy.roster)){
      for(const r of roster){
        const match=legacy.roster.filter(x=>titleKey(x.title,x.family)===titleKey(r.title,r.family)&&label(x)===label(r));
        const found=match.length===1?match[0]:null;
        inherit(found,legacy.slotIds[found?.number],r);
      }
    }
    for(const old of nativeRows(p)){
      const matches=roster.filter(r=>r.title&&titleKey(old.title,old.family)===titleKey(r.title,r.family)&&family(r)===family(old)&&group(r)===group(old));
      if(matches.length===1&&!links[matches[0].number]){
        const card=p.cards.find(c=>c.id===old.cardId);
        if(card&&!used.has(card.id)&&roleMatches(card,matches[0])){links[matches[0].number]=card.id;used.add(card.id);}
      }
    }
    // Old local binders used a different slot order. Preserve only cards whose
    // actual card identity (title and role) matches an unambiguous new slot.
    const binder=p.collectionOrganizer;
    if(Array.isArray(binder?.slots))for(const id of binder.slots){
      if(!id||used.has(id))continue;
      const card=p.cards.find(c=>c.id===id);if(!card)continue;
      const matches=roster.filter(r=>!links[r.number]&&titleMatches(card,r)&&roleMatches(card,r));
      if(matches.length===1){links[matches[0].number]=id;used.add(id);}
    }
    const rulesId=prior?.rulesId||legacy?.rulesCardId||'';
    if(cardIds.has(rulesId)&&!used.has(rulesId))c.rulesId=rulesId;
    autoLink(p,c);
    return c;
  }
  function findCard(p,r){return p.cards.find(c=>c.id===r.cardId);}
  function setLink(p,r,id){
    if(id&&!p.cards.some(c=>c.id===id))throw Error('Saved card not found.');
    const config=p.setOrganizerProduction;
    if(id&&(rows(p).some(x=>x.number!==r.number&&x.cardId===id)||config?.rulesId===id))throw Error('This card is already used in a different slot. Duplicate it explicitly in Card Designer if both versions are wanted.');
    if(config){config.links[r.number]=id;config.queue=null;if(id&&!config.roster[r.number-1].title)config.roster[r.number-1].title=p.cards.find(x=>x.id===id).title;}
    else{
      const slot=p.setPlan.groups.flatMap(g=>g.slots).find(x=>x.id===r.nativeId);
      if(!slot)throw Error('Slot no longer exists.');
      slot.cardId=id;if(id&&!slot.name)slot.name=p.cards.find(x=>x.id===id).title;
    }
  }
  function rename(p,r,title){
    title=str(title).slice(0,300);
    if(p.setOrganizerProduction){p.setOrganizerProduction.roster[r.number-1].title=title;p.setOrganizerProduction.queue=null;}
    else p.setPlan.groups.flatMap(g=>g.slots).find(x=>x.id===r.nativeId).name=title;
  }
  function metadataFields(c,r,edition='01'){
    return {collectorNumber:r.classification==='Secret'?numbered(r):pad(r.number),classification:r.classification||'Regular',
      collectionCode:'LX26',edition,rarity:r.rarity,rarityGlyph:c.rarity===r.rarity&&c.rarityGlyph?c.rarityGlyph:glyphs[r.rarity]||c.rarityGlyph||'·',
      ...(c.setGlyph||c.setGlyphAsset?{}:{setGlyph:'🍸'})};
  }
  function metadataMatches(p,c,r){
    const meta=MNC_CARD_METADATA;
    return c.rarity===r.rarity&&cardNumber(c)===r.number&&(r.classification==='Secret'?c.classification==='Secret'&&Number(str(c.collectorNumber).split('/')[1])===100:c.classification!=='Secret'&&/^\d+$/.test(str(c.collectorNumber)))&&meta.isPromo(c,p.catalogCollections?.[c.collectionId])&&p.setPlan.target===100;
  }
  function hasArtwork(p,c){const a=p.assets.find(x=>x.id===c?.sourceAssetId);return !!(a&&(a.dataURI||a.file||a.diskPath));}
  function issues(p,r){
    const c=findCard(p,r);
    if(!c)return ['Unlinked'];
    const out=[];
    if(!r.title)out.push('Name the slot');
    if(!titleMatches(c,r))out.push('Name differs');
    if(!roleMatches(c,r))out.push(c.family==='Movie'&&expectedEpisode(r)?'Wrong episode (expected EP '+expectedEpisode(r)+')':'Type differs');
    else if(p.setOrganizerProduction&&expectedEpisode(r)&&movieEpisode(c)!==expectedEpisode(r))out.push('Link episode '+expectedEpisode(r));
    if(p.setOrganizerProduction&&!metadataMatches(p,c,r))out.push('Number / rarity / set');
    if(c.family==='Season'){
      const summary=globalThis.MNC_SEASON_CARD?.data(c,p);
      if(!summary?.full||!summary.rows.length||Number(r.typeNumber)===1&&summary.rows.length!==8)out.push('Import full season reviewer data');
      if(!globalThis.MNC_FOIL_IMPRINTS?.backgroundReady(c,p))out.push('Imprint a holo background');
    }else if(!hasArtwork(p,c))out.push('Artwork missing');
    return out;
  }
  function blockers(p){
    const config=p.setOrganizerProduction;
    if(!config)return ['Load a production plan first.'];
    const rs=rows(p),out=[],used=new Set();
    validatePlan(config.plans[config.count],rs);
    for(const r of rs){
      const problems=issues(p,r);
      if(used.has(r.cardId))problems.push('Duplicate link');
      if(r.cardId)used.add(r.cardId);
      if(problems.length)out.push('#'+pad(r.number)+' '+(r.title||'Unnamed')+' — '+problems.join(', '));
    }
    const mega=rs.filter(r=>r.family==='Mega Character');
    if(mega.length){
      const cs=mega.map(r=>findCard(p,r));
      const g=cs[0]&&MNC_ASSEMBLY.groupFor(p,cs[0]);
      if(!g||g.kind!=='mega'||g.arrangement!=='horizontal'||g.memberIds.length!==mega.length||g.memberIds.some((id,i)=>id!==cs[i]?.id))out.push('The three Mega slots must be the left, middle and right of the same complete linked assembly.');
    }
    const rule=p.cards.find(c=>c.id===config.rulesId);
    if(!rule||used.has(rule.id)||!hasArtwork(p,rule))out.push('Link a separate rules insert with artwork.');
    return out;
  }
  function sheets(p){
    const problems=blockers(p);if(problems.length)throw Error(problems.slice(0,5).join('\n'));
    const c=p.setOrganizerProduction;
    return c.plans[c.count].sheets.map(s=>({id:s.id,cutMode:'slit',finish:s.suiteFinish,slots:s.slots.map(e=>e.number===null?'':e.number==='RULES'?c.rulesId:c.links[e.number])}));
  }
  function queueMatches(p){
    const c=p.setOrganizerProduction;
    if(!c?.queue)return false;
    try{return !p.includeFinishPreview&&JSON.stringify(sheets(p))===JSON.stringify(p.sheets.map(s=>({id:s.id,cutMode:s.cutMode,finish:s.finish,slots:s.slots})));}catch{return false;}
  }
  function curated(p){
    const q=copy(p),rs=rows(p),keep=new Set(rs.map(r=>r.cardId).filter(Boolean));
    if(p.setOrganizerProduction?.rulesId)keep.add(p.setOrganizerProduction.rulesId);
    // Keep complete assembly references, even for a WIP snapshot.
    for(const g of p.cardAssemblies||[])if(g.memberIds.some(id=>keep.has(id)))for(const id of g.memberIds)if(id)keep.add(id);
    q.cards=q.cards.filter(c=>keep.has(c.id));
    q.cardAssemblies=(q.cardAssemblies||[]).filter(g=>g.memberIds.some(id=>keep.has(id)));
    for(const g of q.setPlan.groups)for(const s of g.slots)if(!keep.has(s.cardId))s.cardId='';
    q.sheets=q.sheets.map(s=>({...s,slots:s.slots.map(id=>keep.has(id)?id:'')}));
    q.packPlan=null;
    return q;
  }
  return {copy,pad,numbered,cardNumber,copies,glyphs,holo,family,label,cardLabel,group,expectedEpisode,movieEpisode,roleMatches,titleMatches,titleKey,nativeRows,rows,findCard,validateRoster,validatePlan,importPlan,autoLink,setLink,rename,metadataFields,metadataMatches,issues,hasArtwork,blockers,sheets,queueMatches,curated};
})();
