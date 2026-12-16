'use strict';
/* Explicitly scoped appearance-only changes for working sets. No source card
   or art is replaced by applying a style to assigned production copies. */
globalThis.MNC_RELEASE_DESIGN=(()=>{
  const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const parts=[
    ['full','Full layout & styling'],['header','Header / type icon placement'],['title','Title / nameplate'],['footer','Footer / number / rarity styling'],
    ['art','Artwork window shape & placement'],['colors','Colors / background'],['border','Outer border only'],['typography','Typography only (all text styles)'],['glyphStyle','Type glyph styling (retain identity)'],['typeGlyph','Type glyph identity (same type)'],['setMark','Set mark / glyph'],['movie','Movie scorecard spacing & style']
  ];
  const groupFor=c=>MNC_SET_PLAN.profileFor(c);
  const chain=c=>['all',...(c.family==='Character'?['character',...(String(c.characterCategory).toLowerCase()==='creature'?['creature']:[])]:[]),...(c.family==='Item'?['item']:[]),groupFor(c)].filter((v,i,a)=>v&&a.indexOf(v)===i);
  const matches=(c,g)=>g==='all'||chain(c).includes(g);
  const groupLabel=g=>g==='all'?'All card types':g==='item'?'All Items':MNC_SET_PLAN.profile(g)?.name||g;
  const validGroups=()=>['all','character','hero','villain','creature','monster','ghost','animal','alien','sidekick','redshirt','mega','item','weapon','shield','meme','other','movie','critic','season','jupie'];
  const groups=()=>validGroups().map(id=>[id,(id==='all'||id==='character'||id==='item'?'':['monster','ghost','animal','alien'].includes(id)?'Character › Creature › ':['hero','villain','creature','sidekick','redshirt'].includes(id)?'Character › ':['weapon','shield','meme','other'].includes(id)?'Item › ':'')+groupLabel(id)]);
  const geometry={
    header:['type','family','typeLabel','headerSubtype','cornerIcon'],
    title:['plate','title'],
    footer:['artist','footer','number','setIcon','footerRarity','footerBacking','setBadge','badgeRarity','badgeIcon','badgeCode','badgeNumber','footerLine','footerPanel','episodeBadge'],
    art:['art','artOutline'],
    colors:['background'],border:['border'],
    movie:MNC_MOVIE_DATA.definitions.map(d=>d.id)
  };
  const typography={
    header:['family','typeLabel','headerSubtype','role','roleGlyph'],
    title:['title'],
    footer:['artist','concept','actor','film','episode','edition','artLabel','number','source',...MNC_MOVIE_DATA.productionFields.map(f=>f.id)],
    art:[],colors:[],movie:geometry.movie
  };
  const frontKeys={
    header:['headerAlignment','showCharacterSubtype','typeIcon'],
    title:['plateWidth','plateHeight','plateFill','plateOpacity','plateStroke','plateStrokeWidth','titleSafe'],
    footer:['creditLayout','footerTreatment','footerPosition','independentFooter','numberFormat','numberBadge','creditMode','creditAlign','creditLabel','creditWidth','setIcon','setIconX','setIconY','printCollectionCode','printEdition','footerRule','episodeBadgeSize','episodeBadgeColor'],
    art:[],colors:[],movie:['movieDataDesign','movieCredits']
  };
  const topKeys={
    header:[],
    title:['nameplate','nameplatePreset','nameplateShapeId','titlePosition','fontId','useHandGlyphs'],
    footer:['creditPosition','microPosition'],
    art:['artWindow','artworkProfile','artShape','artBorder','artRadius','artShapeId','artHeight','artInset'],
    colors:['accent','useTypeColor','surface','mainColor','backgroundLightness','filmTheme'],
    border:['frameColor','borderColor','frameStyle','frameWidth','frameRadius','cutRadius'],
    movie:[]
  };
  function sourceSnapshot(c,p=state){
    const source=copy(c);
    // A shared footer must become a visual snapshot, not a link that will
    // later restyle unrelated sources. Keep symbols and content out of it.
    if(MNC_FRONT.usesSharedFooter(source))MNC_FRONT.setFooterMode(source,'custom',{copyShared:true});
    return {schema:2,family:c.family,profile:groupFor(c),typeGlyph:copy(MNC_SYMBOLS.cardSymbol(p,c,'type').symbol),setMark:copy(MNC_SYMBOLS.cardSymbol(p,c,'collection').symbol),top:Object.fromEntries([...new Set(['template',...Object.values(topKeys).flat()])].map(k=>[k,copy(source[k])??null])),
      front:MNC_FRONT.settings(MNC_FRONT.values(source)),layout:MNC_FOIL_IMPRINTS.withoutImprints(source.layoutDesign)||null};
  }
  function compatible(s,c,part){
    if(part.startsWith('layer:'))return part.startsWith('layer:movie')?s.family==='Movie'&&c.family==='Movie':true;
    return part==='typeGlyph'?!!s.profile&&groupFor(c)===s.profile:part==='movie'?c.family==='Movie'&&s.family==='Movie':part==='full'?c.family===s.family:true;
  }
  function inScope(p,c,scope,assigned=MNC_SET_ORGANIZER.activeIds(p)){
    if(c.catalogUnlisted||globalThis.MNC_RULES_CARD?.is(c))return false;
    return scope==='assigned'?assigned.has(c.id):scope==='pile'?!assigned.has(c.id)&&!MNC_SET_ORGANIZER.isSlotCopy(c):
      scope==='all'?assigned.has(c.id)||!MNC_SET_ORGANIZER.isSlotCopy(c):false;
  }
  function eligible(p,scope,g,s,part){
    const assigned=MNC_SET_ORGANIZER.activeIds(p);
    return p.cards.filter(c=>inScope(p,c,scope,assigned)&&matches(c,g)&&compatible(s,c,part)&&!(part==='border'&&MNC_ASSEMBLY.groupFor(p,c)));
  }
  const put=(o,k,v)=>{if(v===undefined||v===null)delete o[k];else o[k]=copy(v);};
  function layerCopies(c,s,ids){
    const design=MNC_LAYOUT.editable(c),from=s.layout?.layers||{};
    for(const id of ids){if(Object.hasOwn(from,id))design.layers[id]=copy(from[id]);else delete design.layers[id];}
  }
  function applyPart(p,c,s,part){
    if(!compatible(s,c,part))return false;
    const group=MNC_ASSEMBLY.groupFor(p,c);
    const applyTop=keys=>{for(const k of keys){
      // Joined borders continue to be owned by their assembly.
      if(group&&['borderColor','frameStyle','frameWidth','frameRadius','cutRadius'].includes(k))continue;
      put(c,k,s.top[k]);
    }};
    if(part==='glyphStyle'||part==='typeGlyph'||part==='setMark'){
      const place=part==='setMark'?'collection':'type',key=place==='collection'?'collectionSymbol':'typeSymbol';
      const source=part==='setMark'?s.setMark:s.typeGlyph;
      if(!source)return false;
      const current=MNC_SYMBOLS.cardSymbol(p,c,place).symbol;
      const styleKeys=['font','presentation','imageMode','removeWhite','color','backdrop','offsetX','offsetY'];
      const symbol=part==='glyphStyle'?{...current,...Object.fromEntries(styleKeys.map(k=>[k,source[k]]))}:source;
      c[key]=MNC_SYMBOLS.normalize(symbol,place==='collection'?'collection':groupFor(c));
      c[key+'Mode']=symbol.source==='hidden'?'hidden':'custom';
      return true;
    }
    if(part==='typography'){
      const f=MNC_FRONT.editable(c),styles=s.front?.text||{};
      // Only normalized style fields; never replace title, rule or quote strings.
      for(const [key,value] of Object.entries(styles))put(f.text,key,value);
      return true;
    }
    if(part==='border'&&group)return false;
    if(part.startsWith('layer:')){
      const id=part.slice(6);
      if(!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id)||id.startsWith('foilImprint'))return false;
      if(geometry.footer.includes(id)&&MNC_FRONT.usesSharedFooter(c))MNC_FRONT.setFooterMode(c,'custom',{copyShared:true});
      if(id==='background')put(MNC_LAYOUT.editable(c),'background',s.layout?.background);
      if(id==='border'&&!group)applyTop(topKeys.border);
      if(id==='art')applyTop(topKeys.art);
      const f=MNC_FRONT.editable(c);put(f.text,id,s.front?.text?.[id]);put(f.offsets,id,s.front?.offsets?.[id]);
      if(id!=='border'||!group)layerCopies(c,s,[id]);
      if(id==='movieEpisode'||id==='movieMembers'){const design=MNC_MOVIE_DATA.design(c);if(design&&s.front?.movieDataDesign?.scorecardLayout)MNC_MOVIE_DATA.editDesign(c,d=>{d.scorecardLayout=copy(s.front.movieDataDesign.scorecardLayout);});}
    }else if(part==='full'){
      if(!group)put(c,'template',s.top.template);
      applyTop(Object.values(topKeys).flat());
      if(MNC_FRONT.usesSharedFooter(c))MNC_FRONT.setFooterMode(c,'custom',{copyShared:true});
      c.frontLayout=MNC_FRONT.settings(s.front);
      c.collectionFooterMode='custom';
      const layout=MNC_FOIL_IMPRINTS.withImprints(c,s.layout?MNC_LAYOUT.normalize(s.layout):undefined);
      if(layout)c.layoutDesign=layout;else delete c.layoutDesign;
    }else{
      if(part==='footer'&&MNC_FRONT.usesSharedFooter(c))MNC_FRONT.setFooterMode(c,'custom',{copyShared:true});
      applyTop(topKeys[part]||[]);
      const f=MNC_FRONT.editable(c),from=s.front||{};
      for(const k of frontKeys[part]||[])put(f,k,from[k]);
      for(const k of typography[part]||[])put(f.text,k,from.text?.[k]);
      for(const k of geometry[part]||[])put(f.offsets,k,from.offsets?.[k]);
      layerCopies(c,s,(geometry[part]||[]).filter(id=>id!=='border'||!group));
      if(part==='colors'){
        if(s.schema!==2){applyTop(topKeys.border);if(!group)layerCopies(c,s,['border']);}
        const d=MNC_LAYOUT.editable(c);put(d,'background',s.layout?.background);
      }
      if(part==='art'){
        const d=MNC_LAYOUT.editable(c);
        for(const k of ['artFlow','followArt','contentTop'])put(d,k,s.layout?.[k]);
      }
    }
    if(group)MNC_ASSEMBLY.applyToCard(p,c);
    return true;
  }
  function saveDefault(p,g,part,s){
    const root=p.releaseDesignDefaults??={version:1,groups:{}};
    if(!root.groups)root.groups={};
    const target=root.groups[g]??={};
    target[part]=copy(s);
  }
  function applyDefaults(p,c){
    for(const g of chain(c)){
      const presets=p.releaseDesignDefaults?.groups?.[g];
      if(!presets)continue;
      for(const [part] of parts)if(presets[part])applyPart(p,c,presets[part],part);
      for(const part of Object.keys(presets).filter(k=>k.startsWith('layer:')))applyPart(p,c,presets[part],part);
    }
    return c;
  }
  return {parts,groups,groupLabel,groupFor,chain,matches,compatible,inScope,eligible,sourceSnapshot,applyPart,saveDefault,applyDefaults};
})();
