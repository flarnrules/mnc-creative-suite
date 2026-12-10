'use strict';

/* A roster links independent production card records; artwork stays in the shared asset library. */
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
  const numbered=(r,total=100)=>String(r.number)+'/'+total;
  const cardNumber=c=>/^\d+(?:\/\d+)?$/.test(str(c?.collectorNumber))?Number(str(c.collectorNumber).split('/')[0]):0;
  const titleKey=(v,f)=>key(f==='Movie'?str(v).replace(/\s*\(\d{4}\)\s*$/,''):v).replace(/buckaroo(?:banzai|bonzai|bonsai)/g,'buckaroobanzai');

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
    const used=new Set([config.rulesId,...Object.values(config.links).map(id=>byId(p,id)?.slotCopy?.sourceId||id)]);
    // No fuzzy auto-choices: variants and duplicate IDs remain for the user to review.
    for(const r of rosterFor(config)){
      if(config.links[r.number]||!r.title)continue;
      const candidates=pile(p).filter(c=>!used.has(c.id)&&titleMatches(c,r)&&roleMatches(c,r));
      const all=pile(p).filter(c=>titleMatches(c,r)&&roleMatches(c,r));
      if(candidates.length===1&&all.length===1){
        if(p.setOrganizerProduction===config)setLink(p,{...r,cardId:''},candidates[0].id);else config.links[r.number]=candidates[0].id;used.add(candidates[0].id);added++;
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
    const c={version:1,planRevision:Number(data.revision)||0,baseTarget:100,count,max,roster,plans,links,rulesId:'',queue:null};
    // Preserve explicit links when the same collector identity is still present.
    // Move a prior linked record by its roster identity, never by raw number alone.
    const inherit=(old,oldId,r)=>{
      if(!oldId||!cardIds.has(oldId)||used.has(oldId)||links[r.number])return;
      if(old&&((!old.title&&old.number===r.number&&(!r.title||titleMatches(byId(p,oldId)||{},r)&&roleMatches(byId(p,oldId),r)))||(titleKey(old.title,old.family)===titleKey(r.title,r.family)&&label(old)===label(r)))){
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
        if(found?.episodeSource?.userEdited)r.episodeSource=copy(found.episodeSource);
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
  // Production selection is a separate editable record. Artwork assets are
  // referenced by ID, not duplicated. Original cards and assemblies stay intact.
  const isSlotCopy=c=>!!c?.slotCopy?.sourceId;
  const activeIds=p=>new Set(rows(p).map(r=>r.cardId).filter(Boolean));
  const pile=p=>p.cards.filter(c=>!isSlotCopy(c));
  const byId=(p,id)=>p.cards.find(c=>c.id===id);
  function freshId(prefix,records){let n=1;while(records.some(c=>c.id===prefix+String(n).padStart(4,'0')))n++;return prefix+String(n).padStart(4,'0');}
  function slotClone(p,source,assemblyId,originalAssemblyId){
    const c=copy(source);
    c.id=freshId('LX26-SLOT-',p.cards);
    c.slotCopy={sourceId:source.id,...(originalAssemblyId?{sourceAssemblyId:originalAssemblyId}:{}),number:0,baseTarget:100};
    // A production copy is not another live catalog identity.
    for(const k of ['catalogId','catalogUnlisted','catalogEdits','catalogSource','catalogStatus','collectionId'])delete c[k];
    if(assemblyId)c.assemblyId=assemblyId;else delete c.assemblyId;
    p.cards.push(c);return c;
  }
  function productionCopy(p,source){
    if(isSlotCopy(source))return source;
    const g=globalThis.MNC_ASSEMBLY?.groupFor(p,source);
    // Clone a joined-art group once, then assign its independent pieces to
    // their own slots. No edits ever propagate back to the source assembly.
    if(g){
      let existing=(p.cardAssemblies||[]).find(a=>a.productionSourceId===g.id&&a.memberIds.every(id=>!id||byId(p,id)));
      // Older saved-project normalization may drop group extras; member
      // provenance is sufficient to recover the production group.
      if(!existing){
        const companion=p.cards.find(c=>c.slotCopy?.sourceAssemblyId===g.id&&MNC_ASSEMBLY.groupFor(p,c));
        if(companion)existing=MNC_ASSEMBLY.groupFor(p,companion);
      }
      if(existing){
        const found=byId(p,existing.memberIds[g.memberIds.indexOf(source.id)]);
        if(found&&found.slotCopy?.sourceId===source.id)return found;
      }
      const group=copy(g);group.id=freshId('LX26-ASM-',p.cardAssemblies||[]);group.productionSourceId=g.id;
      group.editLinks=(group.editLinks||[]).filter(k=>!['title','roleSubtype','subtype','rarity','collectorNumber','film','episode','picker'].includes(k));
      group.counters=(group.counters||[]).map(x=>({...x,cardIds:[]}));
      group.memberIds=g.memberIds.map(id=>{const original=byId(p,id);return original?slotClone(p,original,group.id,g.id).id:'';});
      (p.cardAssemblies??=[]).push(group);
      for(const id of group.memberIds){const c=byId(p,id);if(c)MNC_ASSEMBLY.applyToCard(p,c);}
      return byId(p,group.memberIds[g.memberIds.indexOf(source.id)]);
    }
    return slotClone(p,source);
  }
  function normalizedFilm(value){
    return key(str(value).replace(/\s*\(\d{4}\)\s*$/,'').replace(/\s*\[.*\]$/,''))
      .replace(/buckaroo(?:banzai|bonzai|bonsai)/g,'buckaroobanzai').replace(/monkeybone/g,'monkeybone');
  }
  function episodeSource(r,c,p){
    const explicit=r.episodeSource&&typeof r.episodeSource==='object'?r.episodeSource:{};
    const wanted=str(explicit.film||c?.movieData?.source?.film||c?.film||(r.family==='Movie'?r.title:''));
    const ep=str(explicit.episode||c?.movieData?.source?.episode||c?.episode||expectedEpisode(r)||'');
    const lib=globalThis.MNC_MOVIE_DATA?.library?.(p);
    const films=lib?.episodes||[];
    const matches=films.filter(a=>wanted&&normalizedFilm(a.film)===normalizedFilm(wanted));
    let record=films.find(a=>a.episode===ep&&(!wanted||normalizedFilm(a.film)===normalizedFilm(wanted)));
    if(!record&&matches.length===1&&!explicit.review)record=matches[0];
    if(!record&&!wanted&&ep)record=films.find(a=>a.episode===ep);
    const from={...record,...Object.fromEntries(Object.entries(explicit).filter(([,v])=>v!==''&&v!=null))};
    // Explicit source data is authoritative. Fill gaps from verified record or
    // the selected card only when the film is the same; never fabricate a picker.
    const cardFilm=str(c?.movieData?.source?.film||c?.film);
    const sameFilm=!cardFilm||!from.film||normalizedFilm(cardFilm)===normalizedFilm(from.film);
    const yearMatch=wanted.match(/\((\d{4})\)\s*$/);
    const result={
      film:str(from.film||wanted.replace(/\s*\(\d{4}\)\s*$/,'')),
      year:str(from.year||yearMatch?.[1]||''),
      episode:str(from.episode||ep),
      season:str(from.season||c?.episodeSeason),
      picker:str(from.picker||(sameFilm?c?.picker:'')),
      date:str(from.date||(sameFilm?c?.episodeDate:'')),
      ...(explicit.review?{review:str(explicit.review)}:{})
    };
    if(record&&explicit.episode&&record.episode!==str(explicit.episode))record=undefined;
    return {result,record,sourceName:lib?.source||'LX26 slot'};
  }
  function metadataFields(c,r,edition='01'){
    const target=100;
    return {collectorNumber:r.classification==='Secret'?String(r.number)+'/'+target:String(r.number),classification:r.classification||'Regular',
      collectionCode:'LX26',edition,rarity:r.rarity==='Unassigned'?c.rarity:r.rarity,
      rarityGlyph:c.rarity===r.rarity&&c.rarityGlyph?c.rarityGlyph:glyphs[r.rarity]||c.rarityGlyph||'·',
      ...(c.setGlyph||c.setGlyphAsset?{}:{setGlyph:'🍸'})};
  }
  function applySlotMetadata(p,c,r){
    const target=p.setOrganizerProduction?.baseTarget||p.setPlan?.target||100;
    const baseTarget=p.setOrganizerProduction||p.setPlan?.code==='LX26'?100:target;
    const fields=metadataFields(c,r,p.setPlan?.edition||'01');
    if(!p.setOrganizerProduction){fields.collectorNumber=String(r.number);}
    Object.assign(c,fields);
    c.slotCopy={...c.slotCopy,number:r.number,baseTarget};
    const {result:data,record,sourceName}=episodeSource(r,c,p);
    if(data.film){
      c.film=data.film+(data.year?' ('+data.year+')':'');
      if(data.episode)c.episode=data.episode;
      if(data.picker)c.picker=data.picker;
      if(data.season)c.episodeSeason=data.season;
      if(data.date)c.episodeDate=data.date;
      c.slotEpisodeSource=copy(data);
      if(c.family==='Movie'){
        const old=c.movieData?.source;
        const same=!!old&&normalizedFilm(old.film)===normalizedFilm(data.film)&&(!data.episode||!old.episode||str(old.episode)===data.episode);
        const keep=same&&old.reviewerCoverage==='all'&&record?.reviewerCoverage!=='all';
        const snapshot=copy(record?(keep?{...record,...old}:record):same?old:{reviewerCoverage:'unknown'});
        const identity=['film','year','episode','season','picker','date'];
        for(const k of identity)if(data[k])snapshot[k]=data[k];
        const overrides=copy(c.movieData?.overrides||{});
        // Slot identity owns these fields. Reviewer/visual edits remain
        // intact for the same film, while a different film gets its own data.
        for(const k of identity)delete overrides[k];
        if(old&&!same)for(const k of ['memberRatings','mncAverage','groupAverage','totalUnits','imdb','rtCritics','rtAudience','metacritic','metaUser','criticBenchmark','director','producer','writer','cast','awards','ratingUnit'])delete overrides[k];
        c.movieData={version:1,source:snapshot,sourceName,overrides};
      }
      const group=globalThis.MNC_ASSEMBLY?.groupFor(p,c);
      if(group?.kind==='mega'){
        group.film={film:c.film,episode:c.episode||''};
        for(const id of group.memberIds){const m=byId(p,id);if(m){m.film=group.film.film;m.episode=group.film.episode;if(data.picker)m.picker=data.picker;}}
      }
    }
    return c;
  }
  function updatePrintLinks(p,from,to){
    if(!from||from===to)return;
    for(const sheet of p.sheets||[])sheet.slots=sheet.slots.map(id=>id===from?to:id);
  }
  function setLink(p,r,id,{migrating=false}={}){
    const source=id&&byId(p,id);if(id&&!source)throw Error('Saved card not found.');
    const cfg=p.setOrganizerProduction,old=r.cardId&&byId(p,r.cardId);
    const sourceId=source?.slotCopy?.sourceId||source?.id;
    if(source&&rows(p).some(x=>x.number!==r.number&&((byId(p,x.cardId)?.slotCopy?.sourceId||x.cardId)===sourceId)))throw Error('This source card is already assigned to a different slot. Duplicate it explicitly if both versions are wanted.');
    if(source&&globalThis.MNC_RULES_CARD?.is(source))throw Error('The rules reference is not a numbered collectible.');
    if(source&&cfg?.rulesId===sourceId)throw Error('This card is already the rules insert.');
    let c=null;
    if(source){
      c=old?.slotCopy?.sourceId===sourceId?old:productionCopy(p,source);
      if(!c)throw Error('Could not construct an independent production card.');
      const targetOwner=rows(p).find(x=>x.number!==r.number&&x.cardId===c.id);
      if(targetOwner)throw Error('This production copy is assigned to another slot.');
    }
    if(cfg){cfg.links[r.number]=c?.id||'';if(!migrating)cfg.queue=null;if(c&&!cfg.roster[r.number-1].title)cfg.roster[r.number-1].title=c.title;}
    else{
      const slot=p.setPlan.groups.flatMap(g=>g.slots).find(x=>x.id===r.nativeId);
      if(!slot)throw Error('Slot no longer exists.');
      slot.cardId=c?.id||'';if(c&&!slot.name)slot.name=c.title;
    }
    if(c){applySlotMetadata(p,c,r);updatePrintLinks(p,source.id,c.id);if(old)updatePrintLinks(p,old.id,c.id);}
    else if(old&&isSlotCopy(old)){
      // Retain the previous production design for recovery, but exclude it
      // from the active set and from source-card selection.
      old.slotCopy.number=0;
      updatePrintLinks(p,old.id,'');
    }
    if(old&&old!==c&&isSlotCopy(old))old.slotCopy.number=0;
    return c;
  }
  function restoreAssignments(p,{refreshMetadata=false}={}){
    if(!p.setPlan)return 0;
    let changed=0;
    for(const r of rows(p)){
      const source=byId(p,r.cardId);if(!source)continue;
      if(!isSlotCopy(source)||source.slotCopy.number!==r.number){
        try{setLink(p,r,source.id,{migrating:true});changed++;}catch(error){console.warn('Slot '+r.number+' needs review:',error.message);}
      }else{
        // Existing release copies may already contain user refinements;
        // reassert numbered metadata only, not visual/content changes.
        if(refreshMetadata)applySlotMetadata(p,source,r);
        else Object.assign(source,metadataFields(source,r,p.setPlan.edition||'01'));
        source.slotCopy.baseTarget=p.setOrganizerProduction||p.setPlan.code==='LX26'?100:p.setPlan.target;
      }
    }
    return changed;
  }
  function restoreProjectSlots(p){
    // A local bundled roster may supersede a prior LX26 plan. Keep explicit
    // links/production copies by identity; unrelated projects stay untouched.
    const latest=globalThis.MNC_LX26_PRODUCTION_PLAN_LOCAL,prior=p.setOrganizerProduction;
    let updated=false;
    if(prior?.version===1&&latest&&Number(prior.planRevision||0)<Number(latest.revision||0)){
      const oldQueue=prior.queue,oldPrint=p.lx26PrintPlan;
      try{p.setOrganizerProduction=importPlan(p,latest);updated=true;}catch(error){console.warn('LX26 roster update needs review:',error.message);p.setOrganizerProduction=prior;}
      // A revised 104-card plan invalidates a finalized full pack queue only;
      // retain test sheets and existing cards for review.
      if(oldQueue&&oldPrint)p.setOrganizerProduction.queue=null;
    }
    if(!p.setOrganizerProduction)return 0;
    return restoreAssignments(p,{refreshMetadata:updated});
  }
  function setEpisodeSource(p,r,value){
    const cfg=p.setOrganizerProduction;
    if(!cfg)throw Error('Load a production roster to edit slot episode details.');
    const target=cfg.roster[r.number-1];target.episodeSource=Object.fromEntries(['film','year','episode','season','picker','date'].map(k=>[k,str(value[k]).slice(0,300)]));
    target.episodeSource.userEdited=true;
    const c=byId(p,cfg.links[r.number]);if(c)applySlotMetadata(p,c,target);
    return c;
  }

  function rename(p,r,title){
    title=str(title).slice(0,300);
    if(p.setOrganizerProduction){p.setOrganizerProduction.roster[r.number-1].title=title;p.setOrganizerProduction.queue=null;}
    else p.setPlan.groups.flatMap(g=>g.slots).find(x=>x.id===r.nativeId).name=title;
  }
  function metadataMatches(p,c,r){
    const meta=MNC_CARD_METADATA;
    return c.rarity===r.rarity&&cardNumber(c)===r.number&&(r.classification==='Secret'?c.classification==='Secret'&&Number(str(c.collectorNumber).split('/')[1])===100:c.classification!=='Secret'&&/^\d+$/.test(str(c.collectorNumber)))&&meta.isPromo(c,p.catalogCollections?.[c.collectionId])&&c.slotCopy?.number===r.number&&c.slotCopy?.baseTarget===100;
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
    if(!rule||used.has(rule.id))out.push('Create or link a separate rules card (one per pack).');
    else if(globalThis.MNC_RULES_CARD?.is(rule)){
      for(const issue of MNC_RULES_CARD.runIssues(p,rule))out.push('Rules card — '+issue);
    }else if(!hasArtwork(p,rule))out.push('The linked rules insert needs artwork, or create a generated rules card.');
    return out;
  }
  function sheets(p){
    const problems=blockers(p);if(problems.length)throw Error(problems.slice(0,5).join('\n'));
    const c=p.setOrganizerProduction,rule=byId(p,c.rulesId),R=globalThis.MNC_RULES_CARD;
    const serials=R?.is(rule)?new Map(R.packCopies(p,rule).map(x=>[x.pack,x.card?.id])):new Map();
    return c.plans[c.count].sheets.map(s=>({id:s.id,cutMode:'slit',finish:s.suiteFinish,slots:s.slots.map(e=>e.number===null?'':e.number==='RULES'?(serials.get(e.pack)||c.rulesId):c.links[e.number])}));
  }
  function queueMatches(p){
    const c=p.setOrganizerProduction;
    if(!c?.queue)return false;
    try{return !p.includeFinishPreview&&JSON.stringify(sheets(p))===JSON.stringify(p.sheets.map(s=>({id:s.id,cutMode:s.cutMode,finish:s.finish,slots:s.slots})));}catch{return false;}
  }
  function curated(p){
    const q=copy(p),rs=rows(p),keep=new Set(rs.map(r=>r.cardId).filter(Boolean));
    if(p.setOrganizerProduction?.rulesId){
      const id=p.setOrganizerProduction.rulesId;keep.add(id);
      for(const c of p.cards)if(globalThis.MNC_RULES_CARD?.isCopy(c)&&c.rulesCopy.masterId===id)keep.add(c.id);
    }
    // Keep complete assembly references, even for a WIP snapshot.
    for(const g of p.cardAssemblies||[])if(g.memberIds.some(id=>keep.has(id)))for(const id of g.memberIds)if(id)keep.add(id);
    q.cards=q.cards.filter(c=>keep.has(c.id));
    q.cardAssemblies=(q.cardAssemblies||[]).filter(g=>g.memberIds.some(id=>keep.has(id)));
    for(const g of q.setPlan.groups)for(const s of g.slots)if(!keep.has(s.cardId))s.cardId='';
    q.sheets=q.sheets.map(s=>({...s,slots:s.slots.map(id=>keep.has(id)?id:'')}));
    q.packPlan=null;
    return q;
  }
  return {copy,pad,numbered,isSlotCopy,activeIds,pile,restoreAssignments,restoreProjectSlots,applySlotMetadata,setEpisodeSource,episodeSource,cardNumber,copies,glyphs,holo,family,label,cardLabel,group,expectedEpisode,movieEpisode,roleMatches,titleMatches,titleKey,nativeRows,rows,findCard,validateRoster,validatePlan,importPlan,autoLink,setLink,rename,metadataFields,metadataMatches,issues,hasArtwork,blockers,sheets,queueMatches,curated};
})();
