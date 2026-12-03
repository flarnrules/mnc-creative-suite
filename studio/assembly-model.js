'use strict';

/* Linked artwork groups are separate from card identity, layout and gameplay.
   Only the selected shared settings are mirrored into card records so every
   existing renderer (preview, print and Foil Lab) can consume a card snapshot. */
globalThis.MNC_ASSEMBLY=(()=>{
  const copy=value=>JSON.parse(JSON.stringify(value));
  const own=(value,key)=>Object.hasOwn(value||{},key);
  const text=(value,max=160)=>String(value??'').trim().slice(0,max);
  const number=(value,fallback,min,max)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
  const layouts=[
    {id:'h2',label:'2 across',arrangement:'horizontal',pieces:2},
    {id:'h3',label:'3 across',arrangement:'horizontal',pieces:3},
    {id:'v2',label:'2 down',arrangement:'vertical',pieces:2},
    {id:'v3',label:'3 down',arrangement:'vertical',pieces:3},
    {id:'g4',label:'2 × 2 grid',arrangement:'small'},
    {id:'g9',label:'3 × 3 grid',arrangement:'big'}
  ];
  const artworkKeys=['sourceAssetId','artworkFilename','fit','zoom','panX','panY'];
  const cropKeys=['fit','zoom','panX','panY'];
  const filmKeys=['film','episode'];
  const grid=group=>MNC_OUTER_BORDER.joinGrid(group.arrangement,group.pieces);
  const asLayout=value=>layouts.find(item=>item.id===value||item.arrangement===value?.arrangement&&item.pieces===value?.pieces);
  const members=(project,group)=>group.memberIds.map(id=>project.cards.find(card=>card.id===id)||null);
  const groupFor=(project,card)=>card?.assemblyId&&project?.cardAssemblies?.find(group=>group.id===card.assemblyId&&group.memberIds.includes(card.id))||null;
  const placement=card=>card?.assemblyId?MNC_OUTER_BORDER.joinPlacement(card):null;

  function artwork(value={}){
    return {sourceAssetId:text(value.sourceAssetId,400),artworkFilename:text(value.artworkFilename,1000),
      fit:value.fit==='contain'?'contain':'cover',zoom:number(value.zoom,1,.2,6),
      panX:number(value.panX,0,-1,1),panY:number(value.panY,0,-1,1)};
  }

  function border(value={}){
    const style=MNC_OUTER_BORDER.normalizeStandard(value.style)||{layer:{}};
    return {style,color:/^#[0-9a-f]{6}$/i.test(value.color||'')?value.color:'',
      cutRadius:number(value.cutRadius,38,0,80)};
  }

  function borderFrom(card){
    return border({style:MNC_OUTER_BORDER.standard(card),color:card.borderColor||MNC_OUTER_BORDER.color(card),
      cutRadius:card.cutRadius});
  }

  function borderFingerprint(card){
    const style=MNC_OUTER_BORDER.standard(card);
    return JSON.stringify([style,card.borderColor||'',card.cutRadius??38]);
  }

  function counters(value){
    if(!Array.isArray(value))return [];
    return value.slice(0,2).map(item=>{
      const cardIds=(Array.isArray(item?.cardIds)?item.cardIds:[]).slice(0,2).map(id=>text(id,400)).filter(Boolean);
      return {cardIds:[...new Set(cardIds)],itemId:text(item?.itemId,400)};
    });
  }

  // Paths are restricted to visual/content properties, never identity or source artwork.
  const contentKeys=['title','roleSubtype','subtype','quote','lore','ruleTitle','ruleText','effectText','typeRuleMode','typeRuleText','timing','showTiming','showPower','artist','artistFirst','artistLast','accent','useTypeColor','surface','mainColor','backgroundLightness','typeIconGlyph','typeIconAsset','setGlyph','setGlyphAsset','titlePosition','creditPosition','microPosition'];
  const safePath=p=>typeof p==='string'&&(contentKeys.includes(p)||/^(layoutDesign\.layers|frontLayout\.text)\.[a-zA-Z][a-zA-Z0-9_-]{0,63}\.(?!__proto__$|constructor$|prototype$)[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(p)&&!p.split('.').some(k=>['__proto__','constructor','prototype'].includes(k)));
  const normalizeLinks=raw=>Array.isArray(raw)?[...new Set(raw.filter(safePath))].slice(0,500):[];
  const readPath=(card,path)=>path.split('.').reduce((v,k)=>v?.[k],card);
  function writePath(card,path,value){
    const parts=path.split('.'),key=parts.pop();
    if(parts[0]==='layoutDesign'&&!card.layoutDesign)card.layoutDesign={version:1,layers:{},order:[]};
    if(parts[0]==='frontLayout'&&!card.frontLayout)card.frontLayout=MNC_FRONT.settings();
    let target=card;
    for(const part of parts){
      if(value===undefined&&!target[part])return;
      target=target[part]??={};
    }
    if(value===undefined)delete target[key];else target[key]=copy(value);
    if(!parts.length&&card.catalogId&&!card.catalogUnlisted){
      const edits=card.catalogEdits??={};
      if(value===undefined)delete edits[key];else edits[key]=copy(value);
    }
  }
  function propagate(project,card,before){
    const group=groupFor(project,card);
    if(!group||group.kind!=='mega'||!project.cards.includes(card))return;
    for(const path of normalizeLinks(group.editLinks)){
      const value=readPath(card,path);
      if(JSON.stringify(value)===JSON.stringify(readPath(before,path)))continue;
      for(const other of members(project,group))if(other&&other!==card)writePath(other,path,value);
    }
  }
  function setEditLink(project,card,paths,enabled){
    const group=groupFor(project,card);
    if(!group||group.kind!=='mega')return;
    const links=new Set(normalizeLinks(group.editLinks));
    for(const path of normalizeLinks(paths)){
      if(enabled){links.add(path);for(const other of members(project,group))if(other&&other!==card)writePath(other,path,readPath(card,path));}
      else links.delete(path);
    }
    group.editLinks=[...links];
  }
  function assign(card,fields,linked=false){
    Object.assign(card,fields);
    if(linked&&card.catalogId&&!card.catalogUnlisted)Object.assign(card.catalogEdits??={},fields);
  }

  function applyToCard(project,card,{recordEdits=false}={}){
    const group=groupFor(project,card);
    if(!group)return false;
    const tile=grid(group).tiles[group.memberIds.indexOf(card.id)];
    if(!tile)return false;
    MNC_OUTER_BORDER.setJoin(card,{arrangement:group.arrangement,pieces:group.pieces,position:tile.id});
    assign(card,group.artwork,recordEdits);
    if(group.artwork.sourceAssetId||group.artwork.artworkFilename)card.artworkChosen=true;
    if(group.border){
      MNC_OUTER_BORDER.applyStandard(card,copy(group.border.style));
      if(group.border.color)card.borderColor=group.border.color;
      card.cutRadius=group.border.cutRadius;
    }
    if(group.kind==='mega'&&card.family==='Mega')assign(card,group.film,recordEdits);
    return true;
  }

  function sync(project,group,options){
    for(const card of members(project,group).filter(Boolean))applyToCard(project,card,options);
    return group;
  }

  // Idempotent migration: legacy positional borders are untouched.
  function restore(project){
    const previous=Array.isArray(project.cardAssemblies)?project.cardAssemblies:[];
    const claimed=new Set(),ids=new Set(),cards=new Map(project.cards.map(card=>[card.id,card]));
    project.cardAssemblies=[];
    for(const raw of previous){
      const id=text(raw?.id,120),layout=asLayout(raw);
      if(!id||ids.has(id)||!layout||!Array.isArray(raw.memberIds))continue;
      const count=grid(layout).tiles.length;
      const memberIds=Array.from({length:count},(_,i)=>{
        const member=text(raw.memberIds[i],400);
        if(!cards.has(member)||claimed.has(member))return '';
        claimed.add(member);return member;
      });
      if(!memberIds.some(Boolean))continue;
      ids.add(id);
      const seed=cards.get(memberIds.find(Boolean));
      const group={id,name:text(raw.name,96)||seed.title||'Joined artwork',kind:raw.kind==='mega'?'mega':'artwork',
        arrangement:layout.arrangement,...(layout.pieces?{pieces:layout.pieces}:{}),
        memberIds,artwork:artwork(raw.artwork||seed),border:raw.border?border(raw.border):null,
        film:{film:text(raw.film?.film??seed.film,95),episode:text(raw.film?.episode??seed.episode,20)},
        counters:counters(raw.counters),editLinks:normalizeLinks(raw.editLinks)};
      project.cardAssemblies.push(group);
      for(const member of members(project,group).filter(Boolean))member.assemblyId=id;
      sync(project,group);
    }
    for(const card of project.cards){
      if(card.assemblyId&&!claimed.has(card.id)){
        delete card.assemblyId;
        MNC_OUTER_BORDER.setJoin(card,null);
      }
    }
    return project;
  }

  function create(project,seed,{layoutId='h3',position,kind=seed.family==='Mega'?'mega':'artwork',cloneMember}={}){
    if(groupFor(project,seed))throw Error('This card already belongs to a linked assembly.');
    const layout=asLayout(layoutId);
    if(!layout||kind==='mega'&&layout.id!=='h3')throw Error('Mega cards use a three-across arrangement.');
    const tiles=grid(layout).tiles;
    const index=Math.max(0,tiles.findIndex(tile=>tile.id===position));
    const groups=project.cardAssemblies??=[];
    let i=1;while(groups.some(group=>group.id==='ASM-'+String(i).padStart(3,'0')))i++;
    const id='ASM-'+String(i).padStart(3,'0');
    const group={id,name:text(seed.title,96)||'Joined artwork',kind,arrangement:layout.arrangement,
      ...(layout.pieces?{pieces:layout.pieces}:{}),memberIds:Array(tiles.length).fill(''),
      artwork:artwork(seed),border:borderFrom(seed),
      film:{film:text(seed.film,95),episode:text(seed.episode,20)},counters:[]};
    const built=tiles.map((tile,n)=>n===index?seed:cloneMember(seed,tile,n,group));
    if(new Set(built.map(card=>card?.id)).size!==tiles.length||built.some(card=>!card?.id))throw Error('Each piece needs its own unique card ID.');
    groups.push(group);
    for(const [n,card] of built.entries()){
      if(!project.cards.includes(card))project.cards.push(card);
      group.memberIds[n]=card.id;
      card.assemblyId=id;
    }
    sync(project,group,{recordEdits:true});
    return group;
  }

  function updateArtwork(project,card,patch){
    const group=groupFor(project,card);
    if(!group)return false;
    group.artwork=artwork({...group.artwork,...Object.fromEntries(artworkKeys.filter(key=>own(patch,key)).map(key=>[key,patch[key]]))});
    for(const member of members(project,group).filter(Boolean)){
      assign(member,group.artwork,true);member.artworkChosen=true;
    }
    return true;
  }

  function updateFilm(project,card,patch){
    const group=groupFor(project,card);
    if(!group||group.kind!=='mega'||card.family!=='Mega')return false;
    for(const key of filmKeys)if(own(patch,key))group.film[key]=text(patch[key],key==='film'?95:20);
    for(const member of members(project,group).filter(c=>c?.family==='Mega'))assign(member,group.film,true);
    return true;
  }

  function updateBorder(project,card){
    const group=groupFor(project,card);
    if(!group)return false;
    group.border=borderFrom(card);
    for(const member of members(project,group).filter(Boolean))applyToCard(project,member);
    return true;
  }

  function swap(project,card,position){
    const group=groupFor(project,card);
    if(!group)return false;
    const from=group.memberIds.indexOf(card.id),to=grid(group).tiles.findIndex(tile=>tile.id===position);
    if(to<0||to===from)return false;
    [group.memberIds[from],group.memberIds[to]]=[group.memberIds[to],group.memberIds[from]];
    sync(project,group);
    return true;
  }

  function attach(project,group,card,position){
    if(!project.cardAssemblies.includes(group)||groupFor(project,card))return false;
    if(group.kind==='mega'&&card.family!=='Mega'||group.kind!=='mega'&&card.family==='Mega')return false;
    const index=grid(group).tiles.findIndex(tile=>tile.id===position);
    if(index<0||group.memberIds[index])return false;
    group.memberIds[index]=card.id;card.assemblyId=group.id;
    return applyToCard(project,card,{recordEdits:true});
  }

  function remove(project,card){
    const group=groupFor(project,card);
    if(!group)return false;
    group.memberIds[group.memberIds.indexOf(card.id)]='';
    delete card.assemblyId;
    MNC_OUTER_BORDER.setJoin(card,null);
    if(!group.memberIds.some(Boolean))project.cardAssemblies=project.cardAssemblies.filter(item=>item!==group);
    return true;
  }

  function fillMissing(project,group,seed,cloneMember){
    const tiles=grid(group).tiles,created=[];
    for(const [index,id] of group.memberIds.entries()){
      if(id&&project.cards.some(card=>card.id===id))continue;
      const card=cloneMember(seed,tiles[index],index,group);
      if(!card?.id||project.cards.some(other=>other.id===card.id))throw Error('A new piece must have a unique card ID.');
      card.assemblyId=group.id;
      group.memberIds[index]=card.id;
      project.cards.push(card);created.push(card);
    }
    sync(project,group,{recordEdits:true});
    return created;
  }

  function rect(card,normal,width=750,height=1050){
    const join=placement(card);
    return join?{x:-join.col*width,y:-join.row*height,w:join.cols*width,h:join.rows*height}:normal;
  }

  function partLabel(card){
    const join=placement(card);
    if(!join)return '';
    const pos=grid(join).tiles.findIndex(tile=>tile.id===join.position)+1;
    const name=join.label==='Middle'&&join.arrangement==='horizontal'?'Center':join.label;
    return 'Part '+pos+'/'+(join.rows*join.cols)+' · '+name;
  }

  function megaGroup(project,card){
    const group=groupFor(project,card);
    if(!group||group.kind!=='mega'||group.arrangement!=='horizontal'||group.pieces!==3)return null;
    const pieces=members(project,group);
    return pieces.length===3&&pieces.every(piece=>piece?.family==='Mega'&&!piece.catalogUnlisted)?group:null;
  }

  function isMegaPlay(project,cards){
    if(cards.length!==3||cards.some(card=>card?.family!=='Mega')||new Set(cards.map(card=>card.id)).size!==3)return null;
    const group=megaGroup(project,cards[0]);
    return group&&group.memberIds.every(id=>cards.some(card=>card.id===id))?group:null;
  }

  return {layouts,artworkKeys,cropKeys,filmKeys,grid,groupFor,placement,members,restore,create,sync,applyToCard,
    propagate,setEditLink,normalizeLinks,updateArtwork,updateFilm,updateBorder,borderFingerprint,swap,attach,remove,fillMissing,rect,partLabel,megaGroup,isMegaPlay,counters,artwork};
})();
