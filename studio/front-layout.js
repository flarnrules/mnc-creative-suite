'use strict';

globalThis.MNC_FRONT = (() => {
  const groups = {
    art: 'Artwork window',
    type: 'Family and type text',
    cornerIcon: 'Top-right type icon',
    title: 'Nameplate and title',
    match: 'Matchups',
    typeRule: 'Shared type rule',
    rule: 'Special rule',
    quote: 'Quote',
    artist: 'Attribution and source',
    footer: 'Set Abbrev',
    number: 'Card number',
    episodeBadge: 'Cassette badge'
  };
  const textFields = {
    family: ['Family label','type',19],
    typeLabel: ['Type / subtype','type',35],
    headerSubtype: ['Character subtype','type',19],
    rarity: ['Rarity','type',15],
    role: ['Header badge text','type',15],
    roleGlyph: ['Header badge icon','type',34],
    title: ['Card title','title',54],
    matchLabel: ['Beats / beaten by labels','match',15],
    matchValue: ['Matchup names','match',23],
    ruleTitle: ['Rule name','rule',23],
    timing: ['Rule timing','rule',14],
    typeRule: ['Shared type rule','typeRule',20],
    rule: ['Special rule text','rule',23],
    quote: ['Quote','quote',19],
    artLabel: ['Credit label','artist',13],
    artist: ['Illustration credit','artist',16],
    concept: ['Concept credit','artist',16],
    actor: ['Actor credit','artist',16],
    film: ['Film title','artist',15],
    episode: ['Episode / picker','artist',14],
    movieCreditDirector: ['Director','artist',14],
    movieCreditProducer: ['Producer','artist',14],
    movieCreditWriter: ['Writer','artist',14],
    movieCreditCinematographer: ['Cinematographer','artist',14],
    movieCreditComposer: ['Composer','artist',14],
    movieCreditStudio: ['Production studio','artist',14],
    movieCreditCast: ['Principal cast','artist',14],
    edition: ['Collection / edition / card number','footer',17],
    number: ['Card number','number',36],
    source: ['Episode / picker (previous layout)','footer',15],
    rarityGlyph: ['Rarity glyph','type',28],
    movieFilm: ['Film details','rule',19],
    movieEpisode: ['Episode information','rule',18],
    movieAverage: ['MNC average score','rule',35],
    movieExternal: ['External scores','rule',18],
    movieMembers: ['Individual member ratings','rule',17],
    movieAnalytics: ['Score analytics','rule',17],
    movieUnit: ['Rating unit','rule',18],
    movieAwards: ['Awards & recognition','rule',19],
    movieTrivia: ['Trivia','rule',17],
    movieRule: ['Movie special rule','rule',18],
    movieScoreGrid: ['Score grid','rule',28],
    movieMarks: ['Movie symbols','rule',22],
    movieCustom1: ['Custom group 1','rule',18],
    movieCustom2: ['Custom group 2','rule',18],
    movieCustom3: ['Custom group 3','rule',18],
    movieCustom4: ['Custom group 4','rule',18],
    movieCustom5: ['Custom group 5','rule',18],
    movieCustom6: ['Custom group 6','rule',18],
    movieCustom7: ['Custom group 7','rule',18],
    movieCustom8: ['Custom group 8','rule',18]
  };
  const defaults = {
    game:{plateWidth:656,plateHeight:62,plateStrokeWidth:1,creditMode:'byline'},
    standard:{plateWidth:646,plateHeight:91,plateStrokeWidth:0,creditMode:'byline'}
  };
  const styleByFont = {
    sans:'Arial, sans-serif', serif:'Georgia, serif', mono:'"Courier New", monospace', system:'system-ui'
  };
  const clampNumber = (n,min,max) => Math.max(min,Math.min(max,n));
  const hex = value => typeof value==='string' && /^#[\da-f]{6}$/i.test(value);
  const channels = color=>color.slice(1).match(/../g).map(value=>parseInt(value,16));
  const emojiFont = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  const sharedFooterLayers=['artist','footer','number','setIcon','footerRarity','footerBacking','setBadge','badgeRarity','badgeIcon','badgeCode','badgeNumber','footerLine'];
  const characterFooterLayers=sharedFooterLayers;
  const footerMode=card=>card?.collectionFooterMode==='character'&&card.family==='Character'?'character':
    card?.collectionFooterMode==='shared'?'shared':'custom';
  const usesSharedFooter=card=>footerMode(card)!=='custom';
  const footerLayers=mode=>mode==='character'?characterFooterLayers:sharedFooterLayers;
  const isSharedFooterLayer=(card,id)=>usesSharedFooter(card)&&footerLayers(footerMode(card)).includes(id)&&(id!=='artist'||footerSettingsFor(state,footerMode(card))?.creditLayout?.enabled===true||footerTreatment(footerSettingsFor(state,footerMode(card))?.treatment).badgeMode==='badge');
  const footerSettingsFor=(project,mode)=>mode==='character'?project.characterFooter:project.sharedFooter;
  const cornerFooter={codeSize:23,numberSize:19,markSize:42};
  const characterCorner={codeSize:30,numberSize:21,markSize:52};

  function footerTreatment(v={}){
    v=v||{};const n=(k,d,max)=>Number.isFinite(v[k])?clampNumber(v[k],0,max):d;
    return {badgeMode:v.badgeMode==='legacy'?'legacy':'badge',badgeSize:Math.max(64,n('badgeSize',72,180)),badgePadding:n('badgePadding',4,24),badgeFill:hex(v.badgeFill)?v.badgeFill:'#141a22',badgeOpacity:n('badgeOpacity',.32,1),badgeStroke:hex(v.badgeStroke)?v.badgeStroke:'',badgeStrokeWidth:n('badgeStrokeWidth',0,12),badgeRadius:n('badgeRadius',6,40),badgeDividers:v.badgeDividers===true,badgeSplitCode:v.badgeSplitCode===true,badgeRaritySize:n('badgeRaritySize',25,100),badgeIconSize:n('badgeIconSize',27,100),badgeCodeSize:n('badgeCodeSize',23,144),badgeNumberSize:n('badgeNumberSize',23,144),badgeNumberAlign:['left','center','right'].includes(v.badgeNumberAlign)?v.badgeNumberAlign:'center',badgeCodeAlign:['left','center','right'].includes(v.badgeCodeAlign)?v.badgeCodeAlign:'center',background:['native','transparent','solid'].includes(v.background)?v.background:'native',color:hex(v.color)?v.color:'#141a22',opacity:n('opacity',1,1),stroke:hex(v.stroke)?v.stroke:'#b8a788',strokeWidth:n('strokeWidth',0,32),radius:n('radius',0,100),rarityVisible:v.rarityVisible!==false,raritySize:n('raritySize',24,100),rarityColor:hex(v.rarityColor)?v.rarityColor:'',rarityPosition:['center','right'].includes(v.rarityPosition)?v.rarityPosition:'auto'};
  }
  function creditLayoutSettings(value){
    const v=value||{},out={enabled:v.enabled===true,autoFit:v.autoFit!==false,autoFitExplicit:v.autoFitExplicit===true,align:['left','center','right'].includes(v.align)?v.align:'left',verticalAlign:['top','center','bottom'].includes(v.verticalAlign)?v.verticalAlign:'center',gap:Number.isFinite(v.gap)?clampNumber(v.gap,0,24):2,width:Number.isFinite(v.width)?clampNumber(v.width,80,400):216};
    if(Number.isFinite(v.size))out.size=clampNumber(v.size,7,48);
    // Opt-in only. Older cards retain their original rendering and size.
    if(v.freeform===true)out.freeform=true;
    if(Number.isFinite(v.textScale)&&v.textScale!==1)out.textScale=clampNumber(v.textScale,.25,4);
    if(Object.hasOwn(styleByFont,v.font))out.font=v.font;
    if(['normal','bold','italic','bold-italic'].includes(v.style))out.style=v.style;
    if(hex(v.color))out.color=v.color;
    return out;
  }
  function sharedFooterSettings(value,mode='shared'){
    const corner=mode==='character'?characterCorner:cornerFooter;
    const size=(key,fallback,min,max)=>Number.isFinite(value?.[key])?clampNumber(Math.round(value[key]),min,max):fallback;
    const text=settings({text:{edition:value?.text?.edition,number:value?.text?.number}}).text;
    for(const style of Object.values(text)){
      for(const key of ['size','color','x','y'])if(key!=='color'||footerTreatment(value?.treatment).badgeMode!=='badge')delete style[key];
    }
    const layers=MNC_LAYOUT.normalize({version:1,layers:Object.fromEntries(
      footerLayers(mode).map(id=>[id,value?.layers?.[id]])
    )}).layers;
    for(const [id,layer] of Object.entries(layers))if(!['footerLine','footerRarity','footerBacking','setBadge','badgeRarity','badgeIcon','badgeCode','badgeNumber'].includes(id))delete layer.hidden;
    // Migrate only the exact old stock badge appearance; retain edited treatments
    // and any explicitly positioned badge layers. Versioning prevents repeat migrations.
    const old=value?.treatment;
    const stock=old&&[96,108].includes(old.badgeSize)&&old.badgeOpacity===0&&old.badgeStrokeWidth===1.5&&old.badgeDividers===true&&old.badgeMode!=='legacy'&&old.badgeSplitCode!==true&&old.badgePadding===5&&old.badgeRaritySize===34&&old.badgeIconSize===36&&old.badgeCodeSize===24&&[26,28].includes(old.badgeNumberSize)&&!old.badgeStroke&&old.badgeFill==='#141a22'&&old.badgeRadius===7&&!['setBadge','badgeIcon','badgeRarity','badgeCode','badgeNumber'].some(id=>['x','y','w','h'].some(k=>Number.isFinite(layers[id]?.[k])));
    const v2Stock=old&&old.badgeMode==='badge'&&old.badgeSize===80&&old.badgeCodeSize===19&&old.badgePadding===4&&old.badgeStrokeWidth===0&&old.badgeDividers===false&&!old.badgeSplitCode&&!['badgeCode','setBadge'].some(id=>['x','y','w','h'].some(k=>Number.isFinite(layers[id]?.[k])));
    const treatment=footerTreatment(!value?.footerStyleVersion&&stock?{...old,badgeSize:80,badgePadding:4,badgeOpacity:.32,badgeStrokeWidth:0,badgeDividers:false,badgeRadius:6,badgeRaritySize:25,badgeIconSize:27,badgeCodeSize:23,badgeNumberSize:23}:(value?.footerStyleVersion??0)<3&&v2Stock?{...old,badgeCodeSize:23}:old);
    const credits=creditLayoutSettings(value?.creditLayout??{enabled:true});
    if(value?.footerStyleVersion!==4&&treatment.badgeMode==='badge'&&!credits.enabled){credits.enabled=true;credits.verticalAlign='center';}
    if(value?.footerStyleVersion!==4&&treatment.badgeMode==='badge'&&treatment.badgeSize===80&&treatment.badgeStrokeWidth===0&&!treatment.badgeDividers&&treatment.badgeOpacity===.32){treatment.badgeSize=72;}
    return {footerStyleVersion:4,position:value?.position==='center'?'center':'right',codeSize:size('codeSize',corner.codeSize,7,144),
      numberSize:size('numberSize',corner.numberSize,7,144),markSize:size('markSize',corner.markSize,0,200),
      creditLayout:credits,autoContrast:value?.autoContrast!==false,useForNewCards:value?.useForNewCards===true,newCardPolicy:value?.newCardPolicy===true,symbol:value?.symbol?MNC_SYMBOLS.normalize(value.symbol,'collection'):null,text,layers,treatment};
  }

  function startingFooterMode(project,card){
    if(card.family!=='Character')return 'shared';
    return !project.characterFooter?.useForNewCards&&project.sharedFooter?.useForNewCards?'shared':'character';
  }

  function mix(a,b,weight) {
    const from=channels(a),to=channels(b);
    return '#'+from.map((value,i)=>Math.round(value*(1-weight)+to[i]*weight).toString(16).padStart(2,'0')).join('');
  }

  function tone(color,amount=0) {
    const strength=clampNumber(Number(amount)||0,-60,60)/100;
    return mix(color,strength<0?'#000000':'#fffaf0',Math.abs(strength));
  }

  function luminance(r,g,b) {
    const linear=value=>{
      const s=value/255;
      return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
    };
    return .2126*linear(r)+.7152*linear(g)+.0722*linear(b);
  }

  function surfaceText(color) {
    const ink=luminance(...channels(color))>.183?'#171b1b':'#fff8eb';
    return {ink,quiet:mix(color,ink,.83)};
  }

  function values(card) {
    const standard=card.template==='Standard';
    const promo=MNC_CARD_METADATA.isPromo(card,collectionFor(card));
    const options=effective(card);
    const layout={footerPosition:promo?'center':'right',printEdition:!promo,numberFormat:'fraction',numberBadge:'none',
      ...defaults[standard?'standard':'game'],...options};
    if(standard&&card.nameplate==='outline'&&options.plateStrokeWidth===undefined)layout.plateStrokeWidth=4;
    // Existing Movie cards may predate compact credit settings. Center the
    // complete credit stack against the set badge, not its old bottom baseline.
    if(autoFooter(card,layout)&&!layout.creditLayout?.freeform){
      layout.creditLayout=creditLayoutSettings({...layout.creditLayout,enabled:true,verticalAlign:'center',width:Math.min(220,layout.creditLayout?.width??216)});
    }
    layout.typeIcon=typeIconSize(card);
    return layout;
  }

  function settings(value) {
    const offsets = {}, text = {};
    for (const id of Object.keys(groups)) {
      const p=value?.offsets?.[id];
      if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) {
        offsets[id]={x:clampNumber(p.x,-750,750),y:clampNumber(p.y,-1050,1050)};
      }
    }
    for (const id of Object.keys(textFields)) {
      const item=value?.text?.[id];
      if (!item || typeof item!=='object') continue;
      const style={};
      if (Number.isFinite(item.size)) style.size=clampNumber(item.size,7,144);
      for(const [key,limit] of [['x',750],['y',1050]]){
        if(Number.isFinite(item[key]))style[key]=clampNumber(item[key],-limit,limit);
      }
      if (Object.hasOwn(styleByFont,item.font)) style.font=item.font;
      if (['normal','bold','italic','bold-italic'].includes(item.style)) style.style=item.style;
      if (hex(item.color)) style.color=item.color;
      if (['left','center','right'].includes(item.align)) style.align=item.align;
      if (Object.keys(style).length) text[id]=style;
    }
    const next={offsets,text};
    if(value?.footerTreatment)next.footerTreatment=footerTreatment(value.footerTreatment);
    if(value?.creditLayout)next.creditLayout=creditLayoutSettings(value.creditLayout);
    const movieDataDesign=globalThis.MNC_MOVIE_DATA?.normalizeDesign(value?.movieDataDesign);if(movieDataDesign)next.movieDataDesign=movieDataDesign;
    const movieCredits=globalThis.MNC_MOVIE_DATA?.normalizeCredits(value?.movieCredits);if(movieCredits)next.movieCredits=movieCredits;
    if (['stacked','line','byline','hidden'].includes(value?.creditMode)) next.creditMode=value.creditMode;
    if (['left','center','right'].includes(value?.creditAlign)) next.creditAlign=value.creditAlign;
    if (typeof value?.creditLabel==='string') next.creditLabel=value.creditLabel.slice(0,32);
    if (['right','center'].includes(value?.footerPosition)) next.footerPosition=value.footerPosition;
    const independent=value?.independentFooter;
    if(Number.isFinite(independent?.markSpace)&&Number.isFinite(independent?.numberSpace)){
      next.independentFooter={markSpace:clampNumber(independent.markSpace,0,209),numberSpace:clampNumber(independent.numberSpace,0,149)};
      if(independent.copiedShared===true)next.independentFooter.copiedShared=true;
      if(independent.fixedBoxes===true){
        next.independentFooter.fixedBoxes=true;
        next.independentFooter.autoContrast=independent.autoContrast!==false;
        if(independent.character===true)next.independentFooter.character=true;
      }
    }
    if(value?.headerAlignment==='center')next.headerAlignment='center';
    if (['number','fraction','label'].includes(value?.numberFormat)) next.numberFormat=value.numberFormat;
    if (['none','outline','pill'].includes(value?.numberBadge)) next.numberBadge=value.numberBadge;
    if (['columns','stacked'].includes(value?.matchLayout)) next.matchLayout=value.matchLayout;
    if (['wins-first','losses-first'].includes(value?.matchOrder)) next.matchOrder=value.matchOrder;
    for(const key of ['matchLabels','matchIcons','matchNames','printCollectionCode','printEdition','footerRule','showCharacterSubtype']){
      if(typeof value?.[key]==='boolean')next[key]=value[key];
    }
    for(const key of ['winLabel','lossLabel'])if(typeof value?.[key]==='string')next[key]=value[key].slice(0,48);
    if (['none','tint','solid','outline'].includes(value?.matchStyle)) next.matchStyle=value.matchStyle;
    if (hex(value?.matchColor)) next.matchColor=value.matchColor;
    for (const [key,lo,hi] of [['matchOpacity',0,1],['matchGap',4,180],['matchIcon',0,60],
      ['typeIcon',0,250],['setIcon',0,200],['matchIconX',-300,300],['matchIconY',-300,300],['setIconX',-300,300],['setIconY',-300,300],['episodeBadgeSize',12,80],['titleSafe',0,45],['creditWidth',120,640]]) {
      if (Number.isFinite(value?.[key])) next[key]=clampNumber(value[key],lo,hi);
    }
    if (hex(value?.episodeBadgeColor)) next.episodeBadgeColor=value.episodeBadgeColor;
    if (hex(value?.plateFill)) next.plateFill=value.plateFill;
    if (hex(value?.plateStroke)) next.plateStroke=value.plateStroke;
    if (Number.isFinite(value?.plateOpacity)) next.plateOpacity=clampNumber(value.plateOpacity,0,1);
    if (Number.isFinite(value?.plateStrokeWidth)) next.plateStrokeWidth=clampNumber(value.plateStrokeWidth,0,16);
    if (Number.isFinite(value?.plateHeight)) next.plateHeight=clampNumber(value.plateHeight,24,140);
    if (Number.isFinite(value?.plateWidth)) next.plateWidth=clampNumber(value.plateWidth,130,706);
    return next;
  }

  function editable(card) {
    return card.frontLayout ??= settings();
  }

  function collectionMark(card){
    const {symbol,id}=MNC_SYMBOLS.cardSymbol(state,card,'collection');
    return {symbol,id};
  }

  function copySharedFooter(card,layout,from){
    const {symbol}=collectionMark(card);
    const mode=footerMode(card),shared=footerSettingsFor(state,mode);
    Object.assign(layout,{footerPosition:from.footerPosition,numberFormat:from.numberFormat,numberBadge:from.numberBadge,
      footerTreatment:footerTreatment(shared.treatment),printCollectionCode:from.printCollectionCode,printEdition:from.printEdition,setIcon:from.setIcon,setIconX:0,setIconY:0,
      independentFooter:{markSpace:from.setIcon+9,numberSpace:from.text.number.size+5,copiedShared:true,
        fixedBoxes:true,autoContrast:shared.autoContrast}});
    if(mode==='character'){
      layout.independentFooter.character=true;
      layout.footerRule=from.footerRule;
    }
    const offsets=layout.offsets??={},text=layout.text??={};
    offsets.number={x:0,y:0};
    text.edition={...from.text.edition};
    text.number={...from.text.number};
    layout.creditLayout=creditLayoutSettings(shared.creditLayout);
    for(const id of footerLayers(mode)){
      if(id==='artist'&&!layout.creditLayout.enabled)continue;
      delete card.layoutDesign?.layers?.[id];
      const layer=shared.layers[id];
      if(layer)Object.assign(MNC_LAYOUT.layerEdit(card,id),deep(layer));
    }
    editCardFields(card,{collectionSymbol:symbol,collectionSymbolMode:symbol.source==='hidden'?'hidden':'custom'});
  }

  function setFooterMode(card,mode,{copyShared=false}={}){
    if(mode==='custom'){
      const layout=editable(card),from=values(card);
      if(usesSharedFooter(card)&&(copyShared||!layout.independentFooter))copySharedFooter(card,layout,from);
      else if(!layout.independentFooter)layout.independentFooter={markSpace:(from.setIcon??29)+9,
        numberSpace:(from.text?.number?.size??36)+5};
    }
    editCardFields(card,{collectionFooterMode:mode});
  }

  // Freeze the rendered footer, not the template's rectangles. Keep the
  // adaptive text-fitting rules, but allow explicit geometry to take priority.
  // No project default, non-footer layer, card content, or art is altered.
  function unlockFooter(card,measuredLayers){
    const before=values(card),linked=usesSharedFooter(card);
    const ids=new Set([...footerLayers(footerMode(card)),'episodeBadge']);
    const snapshot=(measuredLayers||[]).filter(l=>ids.has(l.id)&&l.rect&&
      ['x','y','w','h'].every(k=>Number.isFinite(l.rect[k]))&&l.rect.w>0&&l.rect.h>0)
      .map(l=>[l.id,{x:l.rect.x,y:l.rect.y,w:l.rect.w,h:l.rect.h}]);
    if(!snapshot.length)return false;
    if(linked)setFooterMode(card,'custom',{copyShared:true});
    editable(card).creditLayout=creditLayoutSettings({...before.creditLayout,freeform:true});
    for(const [id,rect] of snapshot)Object.assign(MNC_LAYOUT.layerEdit(card,id),rect);
    return true;
  }

  // The compact credits and badge type use fit-to-box painting instead of
  // the normal scene transform. Scale their actual lettering when a corner
  // handle or the quick size buttons scale the box; legacy text already
  // scales with its normal layer transform.
  function scaleFooterText(card,original,id,scale){
    if(!Number.isFinite(scale)||scale<=0)return;
    const source=values(original),target=editable(card);
    if(id==='artist'&&source.creditLayout?.enabled){
      target.creditLayout=creditLayoutSettings({...values(card).creditLayout,
        textScale:(source.creditLayout.textScale??1)*scale});
    }else if(id==='badgeNumber'||id==='badgeCode'){
      const key=id==='badgeNumber'?'badgeNumberSize':'badgeCodeSize';
      target.footerTreatment={...footerTreatment(values(card).footerTreatment),
        [key]:clampNumber(footerTreatment(source.footerTreatment)[key]*scale,7,144)};
    }
  }

  function effective(card) {
    return globalThis.MNC_TYPE_DESIGN?MNC_TYPE_DESIGN.layout(state,card):card.frontLayout||{};
  }

  function offset(card,id) {
    return effective(card).offsets?.[id] ?? {x:0,y:0};
  }

  function box(card,id,rect) {
    const delta=offset(card,id);
    return {...rect,x:rect.x+delta.x,y:rect.y+delta.y};
  }

  function style(card,id,base) {
    const edit=effective(card).text?.[id] || {};
    const size=edit.size??base.size;
    const family=styleByFont[edit.font]??base.family??'Arial, sans-serif';
    const weight=edit.style ? (edit.style.includes('bold')?700:400) : (base.weight??500);
    const italic=edit.style ? edit.style.includes('italic') : !!base.italic;
    return {...base,...edit,size,weight,italic,family,font:`${italic?'italic ':''}${weight} ${size}px ${family}`};
  }

  function textOffset(card,id) {
    const delta=effective(card).text?.[id];
    return {x:delta?.x??0,y:delta?.y??0};
  }

  function draw(ctx,card,id,value,x,y,base) {
    const options=style(card,id,base), delta=textOffset(card,id);
    ctx.font=options.font;ctx.fillStyle=options.color;
    ctx.textAlign=options.align||'left';ctx.textBaseline='alphabetic';
    const previous=ctx.letterSpacing;
    if('letterSpacing' in ctx)ctx.letterSpacing=(options.spacing??0)+'px';
    if(options.width)ctx.fillText(String(value),x+delta.x,y+delta.y,options.width);
    else ctx.fillText(String(value),x+delta.x,y+delta.y);
    if('letterSpacing' in ctx)ctx.letterSpacing=previous;
    return options;
  }

  // New defaults and an explicit opt-in for saved cards. No legacy geometry
  // is migrated automatically. Measure the visible ink, not baseline boxes.
  function centerHeader(card,reset=false){
    const f=editable(card);f.headerAlignment='center';f.typeIcon=74;
    if(reset){
      for(const id of ['family','typeLabel','headerSubtype','cornerIcon']){
        if(f.text?.[id])for(const key of ['x','y'])delete f.text[id][key];
        const layer=MNC_LAYOUT.get(card,id);
        if(layer){for(const key of ['x','y','w','h'])delete layer[key];MNC_LAYOUT.cleanLayer(card,id);}
      }
      if(f.offsets?.cornerIcon)delete f.offsets.cornerIcon;
    }
  }

  function centeredHeaderRows(card,{ink,quiet=ink,standard=false}={}){
    const category=MNC_GAME.categoryFor(card.characterCategory);
    const top={size:16,weight:700,color:quiet,family:'system-ui',spacing:1.6};
    const main={size:38,weight:700,color:ink,family:standard?'system-ui':'Georgia, serif'};
    const sub={size:18,weight:500,color:quiet,family:'system-ui'};
    if(card.family==='Character'){
      const creature=category?.id==='creature';
      const type=creature?String(card.characterType||'Creature').trim():category?.name||'Character';
      const subtype=String(card.characterSubtype||'').trim();
      const show=effective(card).showCharacterSubtype??true;
      return [
        ...(creature?[{id:'family',value:'CREATURE',base:top}]:[]),
        {id:'typeLabel',value:type,base:main},
        ...(show&&subtype?[{id:'headerSubtype',value:subtype,base:sub}]:[])
      ];
    }
    const subtype=card.family==='Movie'?(globalThis.MNC_MOVIE_DATA?.values(card)?.season?'SEASON '+MNC_MOVIE_DATA.values(card).season:''):
      card.family==='Season'?'S'+String(card.seasonNumber||1).padStart(2,'0'):
      card.family==='Mega'?(card.roleSubtype?.trim()||globalThis.MNC_ASSEMBLY?.partLabel(card)||''):
      card.family==='Jupie Award'?[card.roleSubtype||card.subtype,card.jupieSeason?'S'+String(card.jupieSeason).replace(/^S/i,''):''].filter(Boolean).join(' · '):
      card.roleSubtype||(!/^episode\b/i.test(card.subtype||'')?card.subtype:'');
    return subtype?[{id:'family',value:String(card.family||'Card').toUpperCase(),base:['Movie','Season'].includes(card.family)?{...main,size:36}:top},
      {id:'typeLabel',value:subtype,base:['Movie','Season'].includes(card.family)?sub:{...main,size:34}}]:
      [{id:'family',value:String(card.family||'Card').toUpperCase(),base:main}];
  }
  function centeredHeaderGeometry(ctx,card,options){
    const rows=centeredHeaderRows(card,options).filter(r=>r.value),delta=offset(card,'type');
    const icon=typeIconBox(card),edit=MNC_LAYOUT.get(card,'cornerIcon')||{};
    const ix=Number.isFinite(edit.x)?edit.x:icon.x,iy=Number.isFinite(edit.y)?edit.y:icon.y,ih=Number.isFinite(edit.h)?edit.h:icon.h;
    const center=iy+ih/2,x=options.x+delta.x,width=Math.max(55,ix-x-16);
    const metrics=r=>{
      const spec=style(card,r.id,r.base);ctx.font=spec.font;
      const m=ctx.measureText(r.value),a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent;
      return {...r,ascent:Number.isFinite(a)&&a>0?a:spec.size*.8,descent:Number.isFinite(d)&&d>=0?d:spec.size*.2};
    };
    let measured=rows.map(metrics),gap=5;
    const height=rs=>rs.reduce((sum,r)=>sum+r.ascent+r.descent,0)+gap*Math.max(0,rs.length-1);
    // Shrink only default font sizes, respecting explicit typography overrides.
    if(height(measured)>86){const scale=86/height(measured);measured=rows.map(r=>metrics({...r,base:{...r.base,size:Math.max(10,r.base.size*scale)}}));}
    let cursor=center-height(measured)/2;
    return measured.map(r=>{const baseline=cursor+r.ascent;cursor+=r.ascent+r.descent+gap;
      return {...r,x,y:baseline,base:{...r.base,width}};});
  }

  function addHeader(scene,ctx,card,{x=47,y=99,ink,quiet=ink,standard=false}={}) {
    if(effective(card).headerAlignment==='center'){
      for(const row of centeredHeaderGeometry(ctx,card,{x,y,ink,quiet,standard})){
        MNC_LAYOUT.textLayer(scene,ctx,card,row.id,row.value,row.x,row.y,row.base);
      }
      return;
    }
    const delta=offset(card,'type');
    x+=delta.x;y+=delta.y;
    const heading=(id,value,baseline,style)=>MNC_LAYOUT.textLayer(scene,ctx,card,id,value,x,baseline,style);
    const category=MNC_GAME.categoryFor(card.characterCategory);
    if(card.family==='Character'){
      const creature=category?.id==='creature'?String(card.characterType||'').trim():'';
      const subtype=String(card.characterSubtype||'').trim();
      const showSubtype=category?.id!=='creature'&&(effective(card).showCharacterSubtype??category?.id==='villain');
      if(creature)heading('family','CREATURE',y-36,{size:17,weight:700,color:quiet,spacing:2,width:430});
      heading('typeLabel',creature||category?.name||'Character',y-(showSubtype&&subtype?16:2),
        {size:39,weight:700,family:'Georgia, serif',color:ink,width:545});
      if(category?.id!=='creature')heading('headerSubtype',showSubtype?subtype:'',y+8,
        {size:19,weight:400,family:'Georgia, serif',italic:true,color:quiet,width:520});
      return;
    }
    const type=card.family==='Mega'?(card.roleSubtype?.trim()||globalThis.MNC_ASSEMBLY?.partLabel(card)||'Unlinked part'):
      card.family==='Jupie Award'?[card.roleSubtype||card.subtype,card.jupieSeason?'S'+String(card.jupieSeason).replace(/^S/i,''):''].filter(Boolean).join(' · '):
      card.roleSubtype||(standard&&!/^episode\b/i.test(card.subtype||'')?card.subtype:'');
    heading('family',String(card.family||'Card').toUpperCase(),y-(standard?29:34),
      {size:standard?37:19,weight:standard?900:700,family:standard?'system-ui':'Arial, sans-serif',
        color:standard?ink:quiet,width:390,spacing:standard?0:2.1});
    heading('typeLabel',type,y,{size:standard?20:35,weight:700,
      family:standard?'system-ui':'Georgia, serif',color:standard?quiet:ink,width:518});
  }

  function nameplatePath(card,rect,appearance,radius=4) {
    const custom=MNC_SHAPES.forCard(card,'plate',state);
    if(custom)return MNC_SHAPES.path(custom,rect);
    const preset=MNC_SHAPES.platePath(card.nameplatePreset,rect);
    if(preset)return preset;
    const path=new Path2D();
    path.roundRect(rect.x,rect.y,rect.w,rect.h,appearance==='pill'?rect.h/2:radius);
    return path;
  }

  function paintNameplate(ctx,card,rect,appearance,{fill,stroke,weight=0,radius=4}) {
    if(appearance==='none')return;
    const layout=effective(card), outline=nameplatePath(card,rect,appearance,radius);
    ctx.save();
    ctx.globalAlpha=layout.plateOpacity??1;
    const gradient=MNC_LAYOUT.get(card,'plate')?.gradient;
    ctx.fillStyle=gradient?MNC_FRONT_EFFECTS.paintGradient(ctx,rect,gradient):layout.plateFill||fill;
    if(appearance!=='outline')ctx.fill(outline,'evenodd');
    const lineWidth=layout.plateStrokeWidth??weight;
    if(lineWidth>0){
      ctx.strokeStyle=layout.plateStroke||stroke;
      ctx.lineWidth=lineWidth;ctx.stroke(outline);
    }
    if(!MNC_SHAPES.forCard(card,'plate',state)&&['scroll','ribbon'].includes(card.nameplatePreset)){
      const scroll=card.nameplatePreset==='scroll';
      ctx.strokeStyle=layout.plateStroke||stroke;
      ctx.lineWidth=Math.max(1,Math.min(2.5,lineWidth));
      ctx.beginPath();
      for(const side of [.09,.91]){
        const x=rect.x+rect.w*(scroll?side:side<.5?.14:.86);
        const y=rect.y+rect.h*(scroll?.17:.24);
        ctx.moveTo(x,y);
        ctx.lineTo(x,rect.y+rect.h*(scroll?.83:.78));
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function creditLabel(c) {
    return MNC_CARD_METADATA.creditType(c)==='Actor'?'ACTOR':'ILLUS.';
  }

  function attributionLayout(c,{x=46,y=1007,width}={}) {
    const info=MNC_CARD_METADATA.attribution(c), layout=values(c);
    width=width??layout.creditWidth??265;y-=footerReserve(c);
    const anchor=box(c,'artist',{x,y,w:width,h:0});
    const align=layout.creditAlign||'left', rows=[];
    if(layout.creditMode!=='hidden'){
      const split=layout.creditMode==='stacked'&&c.artistFirst&&c.artistLast;
      if(info.illustration){
        rows.push({id:'artist',name:split?c.artistFirst:info.illustration,label:layout.creditLabel??'ILLUS.'});
        if(split)rows.push({id:'artist',name:c.artistLast,label:''});
      }
      if(info.concept)rows.push({id:'concept',name:info.concept,label:'CONCEPT'});
      if(info.actor){
        const legacy=MNC_CARD_METADATA.creditType(c)==='Actor';
        rows.push({id:legacy&&!layout.text?.actor?'artist':'actor',name:info.actor,
          label:legacy?(layout.creditLabel??'ACTOR'):'ACTOR'});
      }
    }
    if(layout.creditMode==='line'&&rows.length>1){
      const name=rows.map(row=>[row.label,row.name].filter(Boolean).join(' ')).join(' · ');
      rows.splice(0,rows.length,{id:'artist',name,label:''});
    }
    const production=c.family==='Movie'?globalThis.MNC_MOVIE_DATA?.creditRows(c)||[]:[];
    const mode=c.family==='Movie'?globalThis.MNC_MOVIE_DATA?.creditSettings(c)?.mode:'original';
    // Film credits lead; actual artwork/concept attribution is retained.
    if(production.length)rows.unshift(...production);
    if(mode!=='production'||!production.length){
      if(info.film)rows.push({id:'film',name:info.film,label:''});
      const episode=[info.episode&&'EP '+info.episode,info.picker&&'PICK '+info.picker].filter(Boolean).join(' · ');
      if(episode)rows.push({id:'episode',name:episode,label:''});
    }

    let baseline=anchor.y, top=anchor.y-20;
    for(const row of [...rows].reverse()){
      const size=style(c,row.id,{size:textFields[row.id][2]}).size;
      row.baseline=baseline;
      top=Math.min(top,baseline-size+textOffset(c,row.id).y);
      baseline-=Math.max(19,size+4);
    }
    return {rows,align,x:anchor.x,top,width,baseline:anchor.y};
  }

  function autoFooter(card,layout=values(card)){
    return hasAlignedFooter(card,layout)&&badgeActive(layout)&&layout.creditLayout?.autoFit!==false&&(card.footerAutoLayout===true||layout.creditLayout?.autoFitExplicit===true);
  }
  function footerBand(c,layout=values(c)){
    const t=footerTreatment(layout.footerTreatment),cfg=layout.creditLayout||creditLayoutSettings({enabled:true});
    const count=attributionLayout(c).rows.length;
    // Normal credits fit within the badge height. Large lists get additional
    // space rather than being squeezed into illegible microtype.
    const rowHeight=Math.max(12,Math.min(18,(cfg.size??11)*1.15));
    const h=Math.max(t.badgeSize,6+count*rowHeight+Math.max(0,count-1)*Math.min(3,Math.max(0,(cfg.gap??2)-1)));
    return {x:42,y:1008-h,w:CW-84,h,mid:1008-h/2};
  }
  function autoFooterGeometry(c,id){
    if(!['artist','setBadge','badgeRarity','badgeIcon','badgeCode','badgeNumber','footerLine','footerBacking','episodeBadge'].includes(id))return false;
    const layout=values(c);
    return !layout.creditLayout?.freeform&&autoFooter(c,layout);
  }
  function compactCreditBox(c,layout=values(c)){
    const cfg=layout.creditLayout;
    if(!cfg?.enabled)return null;
    if(autoFooter(c,layout)){const band=footerBand(c,layout);return {x:42,y:band.y,w:cfg.width,h:band.h};}
    // Use the actual badge rectangle as the common vertical reference. No dependency on the divider or credit bounds.
    const badge=badgeActive(layout)?MNC_LAYOUT.geometry(c,'setBadge',badgeBase(layout,c)):{y:917,h:86};
    return {x:42,y:badge.y,w:cfg.width,h:badge.h};
  }
  function attributionBox(c,at) {
    const compact=compactCreditBox(c);
    if(compact)return values(c).creditLayout?.freeform?MNC_LAYOUT.geometry(c,'artist',compact):compact;
    const block=attributionLayout(c,at);
    return {x:block.x,y:block.top,w:block.width,h:block.baseline-block.top+10};
  }

  function outlined(ctx,c,id,value,x,y,options,outline) {
    if(outline){
      const s=style(c,id,options), shift=textOffset(c,id);
      ctx.save();
      ctx.font=s.font;ctx.textAlign=s.align||'left';ctx.textBaseline='alphabetic';ctx.lineJoin='round';
      ctx.strokeStyle='#11131b';ctx.lineWidth=3;
      ctx.strokeText(value,x+shift.x,y+shift.y,s.width);
      ctx.restore();
    }
    draw(ctx,c,id,value,x,y,options);
  }

  function drawCredit(ctx,c,{x,y,ink,muted=ink,outline=false,rect}={}) {
    const block=attributionLayout(c,{x,y}),layout=values(c),cfg=layout.creditLayout;
    if(cfg?.enabled){
      const r=rect||MNC_LAYOUT.geometry(c,'artist',compactCreditBox(c)),pad=3,automatic=autoFooter(c,layout),gap=automatic?Math.min(3,Math.max(0,cfg.gap-1)):cfg.gap;
      if(!block.rows.length)return;
      const rows=block.rows.map(row=>{
        const base=style(c,row.id,{size:Math.min(automatic?12:14,textFields[row.id][2]),weight:400,family:'system-ui',color:row.id==='film'||row.id==='episode'?muted:ink});
        const font=styleByFont[cfg.font]||base.family,weight=cfg.style?(cfg.style.includes('bold')?700:400):base.weight,italic=cfg.style?cfg.style.includes('italic'):base.italic;
        const size=cfg.textScale?clampNumber((cfg.size??base.size)*cfg.textScale,7,48):cfg.size??base.size;
        return {text:[row.label,row.name].filter(Boolean).join(' '),label:row.label,name:row.name,size,font,weight,italic,color:cfg.color||base.color,explicitColor:!!(cfg.color||effective(c).text?.[row.id]?.color)};
      });
      const heights=rows.map(row=>row.size*1.15),natural=heights.reduce((a,b)=>a+b,0)+gap*Math.max(0,rows.length-1);
      const fit=Math.min(1,Math.max(1,r.h-2*pad)/Math.max(1,natural)),height=natural*fit;
      let top=r.y+pad+(cfg.verticalAlign==='center'?(r.h-2*pad-height)/2:cfg.verticalAlign==='bottom'?r.h-2*pad-height:0);
      const tx=r.x+(cfg.align==='center'?r.w/2:cfg.align==='right'?r.w-pad:pad),width=Math.max(1,r.w-2*pad);
      ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();ctx.textAlign=cfg.align;ctx.textBaseline='middle';
      for(let i=0;i<rows.length;i++){
        const row=rows[i],lineH=heights[i]*fit,yy=top+lineH/2;
        const font=(size,weight=row.weight)=>(row.italic?'italic ':'')+weight+' '+size+'px '+row.font;
        ctx.font=font(row.size*fit);ctx.fillStyle=row.color;
        if(cfg.align==='left'&&row.label){
          const labelSize=row.size*fit*.86;
          ctx.font=font(labelSize,500);const labelW=ctx.measureText(row.label).width;
          ctx.font=font(row.size*fit);const nameW=ctx.measureText(row.name).width;
          const scale=Math.min(1,width/Math.max(1,labelW+5+nameW));
          ctx.save();if(!row.explicitColor)ctx.globalAlpha*=.62;
          ctx.font=font(labelSize*scale,500);ctx.fillText(row.label,tx,yy);ctx.restore();
          ctx.save();if(!row.explicitColor)ctx.globalAlpha*=.86;
          ctx.font=font(row.size*fit*scale);ctx.fillText(row.name,tx+labelW*scale+5*scale,yy);ctx.restore();
        }else{
          ctx.save();if(!row.explicitColor)ctx.globalAlpha*=.82;
          if(outline){ctx.strokeStyle='#11131b';ctx.lineWidth=1;ctx.lineJoin='round';ctx.strokeText(row.text,tx,yy,width);}
          ctx.fillText(row.text,tx,yy,width);ctx.restore();
        }
        top+=lineH+gap*fit;
      }
      ctx.restore();return;
    }
    const {align,width}=block;
    const alignedX=block.x+(align==='left'?0:align==='center'?width/2:width);
    for(const {id,name,label,baseline} of block.rows){
      const options={size:textFields[id][2],weight:600,family:'system-ui',
        color:id==='film'||id==='episode'?muted:ink,align,width};
      if(id==='artist'&&label&&align==='left'&&effective(c).text?.artLabel){
        const tag={size:13,weight:700,color:muted,width:95};
        const tagStyle=style(c,'artLabel',tag);
        ctx.font=tagStyle.font;
        const indent=Math.min(tag.width,ctx.measureText(label).width)+8;
        outlined(ctx,c,'artLabel',label,alignedX,baseline,tag,outline);
        outlined(ctx,c,id,name,alignedX+indent,baseline,{...options,width:width-indent},outline);
      }else{
        outlined(ctx,c,id,[label,name].filter(Boolean).join(' '),alignedX,baseline,options,outline);
      }
    }
  }

  function typeIconSize(c) {
    const layout=effective(c);
    const legacy=c.family==='Character'?null:layout.text?.[MNC_GAME.isGameCard(c)?'roleGlyph':'rarityGlyph'];
    return layout.typeIcon??(layout.headerAlignment==='center'?74:Math.min(65,legacy?.size??38));
  }

  function typeIconBox(c) {
    const type=offset(c,'type'), size=typeIconSize(c);
    return box(c,'cornerIcon',{x:697-size+type.x,y:65-size/2+type.y,w:size,h:size});
  }

  async function drawTypeIcon(ctx,c,color) {
    const r=typeIconBox(c);
    if(!r.w)return;
    if(effective(c).headerAlignment==='center'){
      const {symbol,id}=MNC_SYMBOLS.cardSymbol(state,c);
      // Opt-in centered defaults use measured glyph bounds, leaving user offsets,
      // custom backdrops and image symbols under the normal symbol controls.
      if(symbol.source!=='hidden'&&symbol.backdrop==='none'&&!symbol.offsetX&&!symbol.offsetY){
        const stamp=await MNC_SYMBOLS.centeredPreview(symbol,160,160,color,id,.90);
        ctx.drawImage(stamp,r.x,r.y,r.w,r.h);return;
      }
    }
    await MNC_SYMBOLS.drawCard(ctx,c,r.x+r.w/2,r.y+r.h/2,r.w,color);
  }

  function hasAlignedFooter(card,layout=values(card)) {
    return usesSharedFooter(card)||layout.independentFooter?.fixedBoxes===true;
  }

  function hasCharacterFooter(card,layout){
    return footerMode(card)==='character'||layout.independentFooter?.character===true&&!usesSharedFooter(card);
  }

  function alignedFooterBox(layout,id) {
    const centered=layout.footerPosition==='center',right=708,bottom=1002;
    const markSize=layout.setIcon??cornerFooter.markSize;
    const codeSize=layout.text?.edition?.size??cornerFooter.codeSize;
    const numberSize=layout.text?.number?.size??cornerFooter.numberSize;
    const t=footerTreatment(layout.footerTreatment),reserve=centered&&t.rarityVisible&&t.rarityPosition!=='center'?t.raritySize+10:0;
    const codeBaseline=bottom-(centered?reserve:numberSize+7);
    if(id==='setIcon'){
      const y=centered?1009-markSize-reserve:(codeBaseline-codeSize+bottom+3-markSize)/2;
      return {x:right-markSize,y,w:markSize,h:markSize};
    }
    const textRight=right-(markSize?markSize+10:0), width=144;
    if(id==='footer')return {x:textRight-width,y:codeBaseline-codeSize,w:width,h:codeSize+5};
    return {x:centered?225:textRight-width,y:bottom-numberSize,w:centered?300:width,h:numberSize+5};
  }

  function alignedBox(card,layout,id){
    if(badgeActive(layout))return badgeBoxes(card,layout)[{footer:'badgeCode',number:'badgeNumber',setIcon:'badgeIcon'}[id]];
    if(!hasCharacterFooter(card,layout)||layout.footerPosition==='center')return alignedFooterBox(layout,id);
    const {codeSize,numberSize,markSize}=characterCorner;
    const code=layout.text?.edition?.size??codeSize,number=layout.text?.number?.size??numberSize;
    const mark=layout.setIcon??markSize,right=706,bottom=995,width=87;
    const numberY=bottom-code-number-4;
    if(id==='setIcon')return {x:right-mark,y:(numberY+bottom+3-mark)/2,w:mark,h:mark};
    const x=right-mark-(mark?6:0)-width;
    return id==='number'?{x,y:numberY,w:width,h:number+5}:{x,y:bottom-code,w:width,h:code+5};
  }

  function characterDivider(card,creditAt){
    const layout=values(card);
    if(!hasCharacterFooter(card,layout)&&!(hasAlignedFooter(card,layout)&&badgeActive(layout)))return null;
    if(autoFooter(card,layout)){const band=footerBand(card,layout),base={x:42,y:band.y-8,w:CW-84,h:4};
      return {base,rect:layout.creditLayout?.freeform?MNC_LAYOUT.geometry(card,'footerLine',base):base};}
    const base={x:42,y:929,w:CW-84,h:6};
    const rect=MNC_LAYOUT.geometry(card,'footerLine',base);
    if(layout.creditLayout?.freeform)return {base,rect};
    const tops=badgeActive(layout)?[MNC_LAYOUT.geometry(card,'setBadge',badgeBase(layout,card)).y]:['footer','number','setIcon'].map(id=>MNC_LAYOUT.geometry(card,id,alignedBox(card,layout,id)).y);
    const credit=MNC_LAYOUT.geometry(card,'artist',attributionBox(card,creditAt));
    const badge=episodeBadgeBox(card);
    const top=Math.min(...tops,credit.y,badge?MNC_LAYOUT.geometry(card,'episodeBadge',badge).y:CH);
    return {base,rect:{...rect,y:Math.min(rect.y,top-12-rect.h)}};
  }

  function addFooterDivider(scene,card,{base,rect=base,color}){
    scene.add('footerLine',base,paint=>{
      const y=base.y+base.h/2;
      paint.strokeStyle=color;paint.lineWidth=1.5;
      paint.beginPath();paint.moveTo(base.x,y);paint.lineTo(base.x+base.w,y);paint.stroke();
    },{rect,empty:values(card).footerRule===false});
  }

  let contrastSampler;
  function footerInk(ctx,rect,fallback) {
    const {a,d,e,f}=ctx.getTransform();
    const {width,height}=ctx.canvas;
    const left=clampNumber(Math.floor(rect.x*a+e),0,width),top=clampNumber(Math.floor(rect.y*d+f),0,height);
    const right=clampNumber(Math.ceil((rect.x+rect.w)*a+e),0,width),bottom=clampNumber(Math.ceil((rect.y+rect.h)*d+f),0,height);
    if(right<=left||bottom<=top)return {ink:fallback};
    try{
      if(!contrastSampler){
        contrastSampler=MNC_FRONT_EFFECTS.canvas(21,9).getContext('2d',{willReadFrequently:true});
        contrastSampler.imageSmoothingEnabled=false;
      }
      const sample=contrastSampler;
      sample.clearRect(0,0,21,9);
      sample.drawImage(ctx.canvas,left,top,right-left,bottom-top,0,0,21,9);
      const pixels=sample.getImageData(0,0,21,9).data;
      let darkest=1,lightest=0,count=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]<128)continue;
        const level=luminance(pixels[i],pixels[i+1],pixels[i+2]);
        darkest=Math.min(darkest,level);
        lightest=Math.max(lightest,level);
        count++;
      }
      if(!count)return {ink:fallback};
      const white=1.05/(lightest+.05),black=(darkest+.05)/.05;
      const light=white>=black;
      return {ink:light?'#ffffff':'#000000',halo:Math.max(white,black)<4.5?(light?'#000000':'#ffffff'):null};
    }catch{
      // An imported image can prevent reading back canvas pixels.
      contrastSampler=null;
      return {ink:fallback};
    }
  }

  const rarityKinds={'Common':'circle','Uncommon':'diamond','Rare':1,'Double Rare':2,'Ultra Rare':3,'Hyper Mega Rare':'telescope','Secret Rare':'secret'};
  function rarityKind(rarity){return Object.hasOwn(rarityKinds,rarity)?rarityKinds[rarity]:null;}
  function drawRarity(ctx,kind,x,y,size,color){
    if(!kind||!size)return;
    ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.lineCap='round';ctx.lineJoin='round';
    if(kind==='circle'){ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();}
    else if(kind==='diamond'){ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(8,0);ctx.lineTo(0,10);ctx.lineTo(-8,0);ctx.closePath();ctx.stroke();}
    else if(kind==='secret'){ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(3,-3);ctx.lineTo(11,0);ctx.lineTo(3,3);ctx.lineTo(0,11);ctx.lineTo(-3,3);ctx.lineTo(-11,0);ctx.lineTo(-3,-3);ctx.closePath();ctx.fill();}
    else if(kind==='telescope'){
      ctx.beginPath();ctx.moveTo(-8,-3);ctx.lineTo(7,-10);ctx.lineTo(11,-4);ctx.lineTo(-5,3);ctx.closePath();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-1,1);ctx.lineTo(-1,5);ctx.lineTo(-8,11);ctx.moveTo(-1,5);ctx.lineTo(6,11);ctx.moveTo(-1,5);ctx.lineTo(-1,11);ctx.stroke();
    }else for(const [cx,cy,scale] of (kind===1?[[0,0,1]]:kind===2?[[-5,-5,.57],[5,5,.57]]:[[0,-6,.56],[-6,5,.56],[6,5,.56]])){
      ctx.beginPath();
      for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=(i%2?4.3:10)*scale,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
      ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  async function drawCardRarity(ctx,card,x,y,size,color){
    const kind=rarityKind(card.rarity);
    if(kind!=='secret')return drawRarity(ctx,kind,x,y,size,color);
    const id='rarity-secret';
    let symbol=MNC_SYMBOLS.profileSymbol(state,id);
    if(card.secretRarityGlyph)symbol=MNC_SYMBOLS.normalize({...symbol,source:'text',assetId:'',glyph:card.secretRarityGlyph},id);
    if(JSON.stringify(symbol)===JSON.stringify(MNC_SYMBOLS.defaults(id)))
      return drawRarity(ctx,kind,x,y,size,color);
    return MNC_SYMBOLS.drawBadge(ctx,symbol,x,y,size,color,id);
  }
  function addFooterBacking(scene,c){
    const layout=values(c);if(!hasAlignedFooter(c,layout))return false;
    const t=footerTreatment(layout.footerTreatment),top=autoFooter(c,layout)?footerBand(c,layout).y-8:916,base={x:0,y:top,w:CW,h:CH-top};
    scene.add('footerBacking',base,(ctx,rect)=>{
      ctx.beginPath();ctx.roundRect(rect.x,rect.y,rect.w,rect.h,Math.min(t.radius,rect.w/2,rect.h/2));
      if(t.background==='solid'){ctx.save();ctx.globalAlpha*=t.opacity;ctx.fillStyle=t.color;ctx.fill();ctx.restore();}
      if(t.strokeWidth){ctx.strokeStyle=t.stroke;ctx.lineWidth=t.strokeWidth;ctx.stroke();}
    },{adjustBox:true,empty:t.background!=='solid'&&!t.strokeWidth,hit:'edge'});
    return t.background!=='native';
  }
  // Explicitly added per-card layer. Never alter or replace the native footer.
  function addStandaloneRarity(scene,ctx,c){
    const spec=MNC_LAYOUT.get(c,'standaloneRarity');
    if(spec?.enabled!==true)return;
    const size=40,base={x:(CW-size)/2,y:(CH-size)/2,w:size,h:size};
    scene.add('standaloneRarity',base,(paint,rect)=>{
      const ink=spec.color||footerInk(ctx,rect,'#ffffff').ink;
      return drawCardRarity(paint,c,rect.x+rect.w/2,rect.y+rect.h/2,Math.min(rect.w,rect.h),ink);
    },{adjustBox:true,empty:!rarityKind(c.rarity),foilText:true});
  }

  function addRarity(scene,ctx,c,layout,ink){
    const t=footerTreatment(layout.footerTreatment),kind=rarityKind(c.rarity),right=t.rarityPosition==='right'||t.rarityPosition==='auto'&&layout.footerPosition==='center';
    const width=t.raritySize,base={x:right?708-width:(CW-width)/2,y:1020-t.raritySize,w:width,h:t.raritySize};
    scene.add('footerRarity',base,async(paint,rect)=>{
      const color=t.rarityColor||footerInk(ctx,rect,ink).ink;
      MNC_LAYOUT.transform(paint,base,rect);
      const count=typeof kind==='number'?kind:1;
      await drawCardRarity(paint,c,base.x+base.w/2,base.y+base.h/2,t.raritySize,color);
    },{adjustBox:true,empty:!kind||!t.rarityVisible||!t.raritySize,foilText:true});
  }
  const badgeActive=layout=>layout.footerTreatment?.badgeMode==='badge';
  function badgeCodeParts(value){
    const code=String(value||'').trim().toUpperCase();
    const match=code.match(/^([A-Z0-9-]*[A-Z-])([0-9]+)$/);
    return match&&/[A-Z]/.test(match[1])?[match[1],match[2]]:null;
  }
  function badgeBase(layout,card){
    const size=footerTreatment(layout.footerTreatment).badgeSize;
    const mid=card&&autoFooter(card,layout)?footerBand(card,layout).mid:1008-size/2;
    return {x:CW-42-size,y:mid-size/2,w:size,h:size};
  }
  function badgeBoxes(card,layout){
    const t=footerTreatment(layout.footerTreatment),b=MNC_LAYOUT.geometry(card,'setBadge',badgeBase(layout,card));
    const halfW=b.w/2,halfH=b.h/2,pad=Math.min(t.badgePadding,halfW*.2,halfH*.2);
    const box=(cx,cy,size)=>{const s=Math.max(0,Math.min(size,halfW-2*pad,halfH-2*pad));return {x:cx-s/2,y:cy-s/2,w:s,h:s};};
    const numberW=autoFooter(card,layout)?160:200,numberH=Math.max(4,t.badgeNumberSize*1.35);
    return {setBadge:b,badgeRarity:box(b.x+halfW/2,b.y+halfH/2,t.badgeRaritySize),
      badgeIcon:box(b.x+halfW*1.5,b.y+halfH/2,t.badgeIconSize),
      badgeCode:{x:b.x+pad,y:b.y+halfH+pad,w:Math.max(4,b.w-2*pad),h:Math.max(4,halfH-2*pad)},
      badgeNumber:{x:(CW-numberW)/2,y:b.y+b.h/2-numberH/2,w:numberW,h:numberH}};
  }
  function addSetBadge(scene,ctx,c,layout,parts,{ink,glyphColor}){
    const t=footerTreatment(layout.footerTreatment),boxes=badgeBoxes(c,layout),base=badgeBase(layout,c);
    const code=layout.printCollectionCode===false?'':parts.code||'',split= t.badgeSplitCode?badgeCodeParts(code):null;
    const auto=usesSharedFooter(c)?footerSettingsFor(state,footerMode(c)).autoContrast:layout.independentFooter?.autoContrast!==false;
    const color=(rect,fallback,override)=>override||(auto?footerInk(ctx,rect,fallback).ink:fallback);
    scene.add('setBadge',base,(paint,rect)=>{
      const stroke=t.badgeStroke||color(rect,ink);
      paint.beginPath();paint.roundRect(rect.x,rect.y,rect.w,rect.h,Math.min(t.badgeRadius,rect.w/2,rect.h/2));
      if(t.badgeOpacity){paint.save();paint.globalAlpha*=t.badgeOpacity;paint.fillStyle=t.badgeFill;paint.fill();paint.restore();}
      if(t.badgeStrokeWidth){paint.strokeStyle=stroke;paint.lineWidth=t.badgeStrokeWidth;paint.stroke();}
      if(t.badgeDividers){
        paint.save();paint.strokeStyle=stroke;paint.lineWidth=Math.max(.8,t.badgeStrokeWidth*.75);
        const mx=rect.x+rect.w/2,my=rect.y+rect.h/2;
        paint.beginPath();paint.moveTo(rect.x,my);paint.lineTo(rect.x+rect.w,my);
        paint.moveTo(mx,rect.y);paint.lineTo(mx,split?rect.y+rect.h:my);paint.stroke();paint.restore();
      }
    },{hit:'edge',adjustBox:true});
    const kind=rarityKind(c.rarity);
    scene.add('badgeRarity',boxes.badgeRarity,(paint,rect)=>drawCardRarity(paint,c,rect.x+rect.w/2,rect.y+rect.h/2,Math.min(rect.w,rect.h),color(rect,ink,t.rarityColor)),{adjustBox:true,empty:!kind||!t.rarityVisible||!t.badgeRaritySize,foilText:true});
    const mark=collectionMark(c);
    scene.add('badgeIcon',boxes.badgeIcon,async(paint,rect)=>{
      await MNC_SYMBOLS.drawBadge(paint,mark.symbol,rect.x+rect.w/2,rect.y+rect.h/2,Math.min(rect.w,rect.h),color(rect,glyphColor,mark.symbol.color),mark.id);
    },{adjustBox:true,empty:!t.badgeIconSize||mark.symbol.source==='hidden'});
    const number=layout.numberFormat==='number'&&!c.slotCopy?.number?parts.number.split('/')[0]:parts.number;
    for(const [id,key,value,size] of [['badgeCode','edition',code,t.badgeCodeSize],['badgeNumber','number',number,t.badgeNumberSize]]){
      const spec=style(c,key,{size,weight:700,family:id==='badgeCode'?'system-ui':'Georgia, serif',color:ink,align:'center'});
      const alignment=id==='badgeNumber'?t.badgeNumberAlign:t.badgeCodeAlign;
      scene.add(id,boxes[id],(paint,rect)=>{
        const fontSize=Math.min(size,rect.h*.86);
        paint.font=`${spec.italic?'italic ':''}${spec.weight} ${fontSize}px ${spec.family}`;paint.fillStyle=color(rect,ink,layout.text?.[key]?.color);
        const prevSpacing=paint.letterSpacing;
        if(id==='badgeCode'&&!split&&'letterSpacing' in paint){
          const natural=paint.measureText(value).width;
          paint.letterSpacing=Math.max(0,Math.min(fontSize*.075,(rect.w-natural)/Math.max(1,value.length)))+'px';
        }
        paint.textAlign=alignment;paint.textBaseline='middle';
        if(id==='badgeCode'&&split){
          const [left,right]=split;
          paint.textAlign='center';paint.fillText(left,rect.x+rect.w/4,rect.y+rect.h/2,rect.w/2-2);
          paint.fillText(right,rect.x+rect.w*3/4,rect.y+rect.h/2,rect.w/2-2);
        }else paint.fillText(value,rect.x+(alignment==='left'?0:alignment==='right'?rect.w:rect.w/2),rect.y+rect.h/2,rect.w);
        if('letterSpacing' in paint)paint.letterSpacing=prevSpacing;
      },{adjustBox:true,empty:!value||!size,text:{key,value,size,color:ink},foilText:true});
    }
  }
  function addAlignedFooter(scene,ctx,c,layout,parts,{ink,glyphColor,outline}) {
    if(badgeActive(layout)){addSetBadge(scene,ctx,c,layout,parts,{ink,glyphColor});return;}
    const activeMode=footerMode(c),character=hasCharacterFooter(c,layout)&&layout.footerPosition==='right';
    const auto=usesSharedFooter(c)?footerSettingsFor(state,activeMode).autoContrast:layout.independentFooter.autoContrast;
    const contrast=(rect,color,override)=>auto&&!override?footerInk(ctx,rect,color):{ink:override||color};
    addRarity(scene,ctx,c,layout,ink);
    const mark=collectionMark(c),symbol=alignedBox(c,layout,'setIcon');
    scene.add('setIcon',symbol,async (paint,rect)=>{
      const colors=contrast(rect,glyphColor,mark.symbol.color);
      MNC_LAYOUT.transform(paint,symbol,rect);
      if(colors.halo){paint.shadowColor=colors.halo;paint.shadowBlur=3;}
      await MNC_SYMBOLS.drawBadge(paint,mark.symbol,symbol.x+symbol.w/2,symbol.y+symbol.h/2,symbol.w,colors.ink,mark.id);
    },{adjustBox:true,empty:!symbol.w||mark.symbol.source==='hidden'});

    const abbrev=[layout.printCollectionCode===false?'':parts.code,layout.printEdition===false?'':parts.edition].filter(Boolean).join(' · ');
    const number=layout.numberFormat==='number'&&!c.slotCopy?.number?parts.number.split('/')[0]:
      (layout.numberFormat==='label'&&parts.number?'CARD ':'')+parts.number;
    for(const [id,key,value,options] of [
      ['footer','edition',abbrev,{size:character?characterCorner.codeSize:cornerFooter.codeSize,family:'system-ui',align:character?'left':'right'}],
      ['number','number',number,{size:character?characterCorner.numberSize:cornerFooter.numberSize,family:'Georgia, serif',align:character?'left':layout.footerPosition}]
    ]){
      const base=alignedBox(c,layout,id);
      const text=style(c,key,{...options,weight:700,color:ink,width:base.w});
      const badge=id==='number'&&layout.numberBadge&&layout.numberBadge!=='none';
      const paintText=(paint,rect,showBadge=true)=>{
        const colors=contrast(rect,ink,layout.text?.[key]?.color);
        MNC_LAYOUT.transform(paint,base,rect);
        if(badge&&showBadge){
          paint.save();paint.fillStyle=paint.strokeStyle=colors.ink;paint.lineWidth=1.5;
          paint.beginPath();paint.roundRect(base.x,base.y,base.w,base.h,Math.min(12,base.h/2));
          if(layout.numberBadge==='pill'){paint.globalAlpha=.12;paint.fill();}else paint.stroke();
          paint.restore();
        }
        const {x:dx,y:dy}=textOffset(c,key);
        const x=base.x+(text.align==='left'?0:text.align==='center'?base.w/2:base.w)+dx;
        const y=base.y+text.size+dy;
        paint.font=text.font;paint.textAlign=text.align;paint.textBaseline='alphabetic';
        const halo=colors.halo||(!auto&&outline?'#11131b':null);
        if(halo){
          paint.lineJoin='round';paint.lineWidth=3;paint.strokeStyle=halo;
          paint.strokeText(value,x,y,text.width);
        }
        paint.fillStyle=colors.ink;paint.fillText(value,x,y,text.width);
      };
      scene.add(id,base,paintText,{adjustBox:true,empty:!value,text:{key,value,size:text.size,color:text.color},
        foilText:badge?(paint,rect)=>paintText(paint,rect,false):true});
    }
  }

  function addCollection(scene,ctx,c,{x=699,y=1007,ink,glyphColor=ink,outline=false}) {
    const collection=collectionFor(c);
    const promo=MNC_CARD_METADATA.isPromo(c,collection);
    const total=promo?(c.slotCopy?.baseTarget||state.setOrganizerProduction?.baseTarget||state.setPlan.target):Number(state.setTotals?.[c.set])||collection?.regularTarget||
      (game.isGameCard(c)?Math.max(0,...state.cards.filter(card=>card.set===c.set)
        .map(card=>Number(card.collectorNumber)||0)):0);
    const layout=values(c), parts=MNC_CARD_METADATA.collectionParts(promo?{...c,edition:state.setPlan.edition}:c,collection,total);
    if(hasAlignedFooter(c,layout)){
      addAlignedFooter(scene,ctx,c,layout,parts,{ink,glyphColor,outline});
      return;
    }
    // Secret Rare has an editable symbol even on older unaligned footers.
    if(c.rarity==='Secret Rare')addRarity(scene,ctx,c,layout,ink);
    const delta=layout.independentFooter?.copiedShared?{x:0,y:0}:offset(c,'footer');
    const centered=layout.footerPosition==='center';
    const independent=!!layout.independentFooter,separateNumber=centered||independent;
    const label=[layout.printCollectionCode===false?'':parts.code,separateNumber?'':parts.number,layout.printEdition===false?'':parts.edition].filter(Boolean).join(' · ');
    const size=layout.setIcon??29,right=(independent?708:x)+delta.x;
    const baseline=independent?1002-(centered?0:layout.independentFooter.numberSpace)+delta.y:y+delta.y-footerReserve(c);
    const mark=collectionMark(c),active=mark.symbol.source!=='hidden';
    const symbol=collectionIconBox(c,{x,y});
    scene.add('setIcon',symbol,ctx=>{
      const mx=symbol.x+size/2,my=symbol.y+size/2;
      return MNC_SYMBOLS.drawBadge(ctx,mark.symbol,mx,my,size,glyphColor,mark.id);
    },
      {empty:!size||!active});
    const gap=size>0&&active?(layout.independentFooter?.markSpace??size+9):0;
    const editionStyle={size:17,weight:700,family:'system-ui',color:ink,align:'right',width:Math.max(40,309-gap)};
    scene.add('footer',MNC_LAYOUT.textBox(ctx,c,'edition',label,right-gap,baseline,editionStyle),
      ctx=>outlined(ctx,c,'edition',label,right-gap,baseline,editionStyle,outline),
      {empty:!label,text:{key:'edition',value:label,size:editionStyle.size,color:ink}});
    if(separateNumber){
      const value=layout.numberFormat==='number'&&!c.slotCopy?.number?parts.number.split('/')[0]:
        (layout.numberFormat==='label'?'CARD ':'')+parts.number;
      const r=numberBox(c),textStyle=style(c,'number',{size:36,weight:700,family:'Georgia, serif',color:ink});
      const rightAligned=independent&&!centered;
      const badge=layout.numberBadge&&layout.numberBadge!=='none';
      const paintNumber=(ctx,textOnly)=>{
        if(badge&&!textOnly){
          ctx.save();ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=1.5;
          ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,Math.min(12,r.h/2));
          if(layout.numberBadge==='pill'){ctx.globalAlpha=.12;ctx.fill();}else ctx.stroke();
          ctx.restore();
        }
        outlined(ctx,c,'number',value,rightAligned?r.x+r.w:r.x+r.w/2,r.y+r.h-9,
          {...textStyle,align:rightAligned?'right':'center',width:r.w-20},outline);
      };
      scene.add('number',r,ctx=>paintNumber(ctx,false),{
        empty:!value,text:{key:'number',value,size:36,color:ink},foilText:badge?ctx=>paintNumber(ctx,true):true
      });
    }
  }

  function footerReserve(c) {
    return !(hasAlignedFooter(c)&&badgeActive(values(c)))&&values(c).footerPosition==='center'?Math.max(44,style(c,'number',{size:36}).size+24):0;
  }

  function numberBox(c) {
    const layout=values(c),centered=layout.footerPosition==='center';
    if(hasAlignedFooter(c,layout))return alignedBox(c,layout,'number');
    if(!centered&&!layout.independentFooter)return null;
    const size=style(c,'number',{size:36}).size;
    if(!centered){
      const right=708-layout.independentFooter.markSpace;
      const rect={x:right-188,y:1002-size-7,w:188,h:size+16};
      return box(c,'number',rect);
    }
    return box(c,'number',{x:225,y:1004-size-7,w:300,h:size+16});
  }

  function collectionIconBox(c,{x=699,y=1007}={}) {
    const layout=values(c),size=layout.setIcon??29;
    if(hasAlignedFooter(c,layout))return alignedBox(c,layout,'setIcon');
    const delta=layout.independentFooter?.copiedShared?{x:0,y:0}:offset(c,'footer');
    if(layout.independentFooter)return {x:708-size+delta.x+(layout.setIconX||0),
      y:1009-size+delta.y+(layout.setIconY||0),w:size,h:size};
    return {x:x+delta.x-size+(layout.setIconX||0),y:y+delta.y-footerReserve(c)-size*.75+(layout.setIconY||0),w:size,h:size};
  }

  const tapePath=new Path2D('M3 2h30a3 3 0 0 1 3 3v16a3 3 0 0 1 -3 3H3a3 3 0 0 1 -3 -3V5a3 3 0 0 1 3 -3zM7 7h22v9H7zM7 21l3-3h16l3 3zM10 11.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0 -5 0zM21 11.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0 -5 0zM16 11h4v1h-4z');

  function episodeBadgeBox(c) {
    if (!MNC_CARD_METADATA.hasCassette(c)) return null;
    const size=effective(c).episodeBadgeSize??32, footer=offset(c,'footer');
    if(autoFooter(c)){const band=footerBand(c),s=Math.min(size,22);return {x:270,y:band.mid-s*13/36,w:s,h:s*26/36};}
    return box(c,'episodeBadge',{x:((hasAlignedFooter(c)&&badgeActive(values(c)))?attributionBox(c).x+attributionBox(c).w-size/2: c.template==='Standard'?320:331)-size/2+footer.x,
      y:((hasAlignedFooter(c)&&badgeActive(values(c)))?attributionBox(c).y-12:984)-size*13/36+footer.y-footerReserve(c),w:size,h:size*26/36});
  }

  function drawEpisodeBadge(ctx,c,color) {
    const badge=episodeBadgeBox(c);
    if(!badge)return;
    ctx.save();
    ctx.translate(badge.x,badge.y);
    ctx.scale(badge.w/36,badge.w/36);
    ctx.fillStyle=effective(c).episodeBadgeColor||color;
    ctx.fill(tapePath,'evenodd');
    ctx.restore();
  }

  function wrap(ctx,value,width) {
    const lines=[];
    for(const paragraph of value.split(/\r?\n/)){
      let row='';
      for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
        const candidate=row?row+' '+word:word;
        if(row&&ctx.measureText(candidate).width>width){
          lines.push(row);row=word;
        }else row=candidate;
      }
      lines.push(row);
    }
    return lines;
  }

  return {groups,textFields,settings,editable,effective,offset,box,style,textOffset,draw,paintNameplate,drawCredit,creditLabel,
    addHeader,centerHeader,centeredHeaderGeometry,attributionBox,addCollection,footerReserve,numberBox,collectionIconBox,typeIconBox,drawTypeIcon,
    badgeCodeParts,footerMode,usesSharedFooter,isSharedFooterLayer,hasAlignedFooter,sharedFooterSettings,footerSettingsFor,startingFooterMode,
    setFooterMode,unlockFooter,scaleFooterText,footerLayers,creditLayoutSettings,autoFooter,autoFooterGeometry,footerBand,compactCreditBox,characterDivider,addFooterDivider,footerTreatment,addFooterBacking,rarityKind,drawRarity,drawCardRarity,addStandaloneRarity,badgeActive,badgeBase,badgeBoxes,
    episodeBadgeBox,drawEpisodeBadge,wrap,values,hex,mix,tone,surfaceText,emojiFont};
})();
