'use strict';

/* Single-face reference inserts, outside the numbered collectible roster.
   Numbered production copies share wording but own independent foil layers. */
globalThis.MNC_RULES_CARD=(()=>{
  const W=750,H=1050,X=43,BODY_TOP=143,BODY_BOTTOM=970,MIN_SIZE=27,MAX_SIZE=33;
  const palette={paper:'#fff9eb',navy:'#192530',ink:'#182530',gold:'#f0ce80',label:'#755323'};
  const copy=v=>JSON.parse(JSON.stringify(v)),text=v=>typeof v==='string'?v.trim():'';
  const is=c=>c?.rulesInsert?.kind==='mnc-quick-rules';
  const isCopy=c=>is(c)&&typeof c.rulesCopy?.masterId==='string'&&typeof c.rulesCopy?.packId==='string';
  const pad=n=>String(n).padStart(3,'0');
  const defaults={
    kind:'mnc-quick-rules',version:2,setCode:'LX26',editionLabel:'FIRST EDITION · RULES',frontTitle:'QUICK RULES',
    numberMode:'copies',paperOpacity:.88,
    front:[
      {heading:'SETUP',body:'3 distinct Characters + up to 3 extra distinct Redshirts. Reveal a Critic; hold up to 1 Item. Optional Movie beside Critic.'},
      {heading:'ROUND',body:'Commit 1 Character, 2 Redshirts (mark lead) or 3 matching Mega parts face down. Reveal together.'},
      {heading:'MATCH',body:'Hero > Villain > Creature > Hero (beats). Same types draw. Passives/On reveal → matchup → After matchup → End of round. Printed rules override.'},
      {heading:'SPECIALS',body:'Redshirt pair: lead rule only, defeat = 2. Sidekick: bonus after named partner appears earlier. Mega: named counters only, discard all 3 regardless, defeat = 1. Agree Mega allowance.'},
      {heading:'ITEM',body:'One Item use per match at its timing. Jupie needs a displayed Character from its winning film or its Movie beside your Critic.'},
      {heading:'WIN',body:'Ordinary winners/draws return to hand; defeated out. Lose 3 Characters = lose; both at 3 = draw. Resolve Before match ends powers first.'}
    ]
  };
  function master(p,c){
    if(!isCopy(c))return is(c)?c:null;
    return p?.cards?.find(x=>x.id===c.rulesCopy.masterId&&is(x)&&!isCopy(x))||null;
  }
  function linked(p){return p?.cards?.find(c=>c.id===p.setOrganizerProduction?.rulesId)||null;}
  function draft(p={},card=null){
    const c=master(p,card)||card;
    if(is(c)&&c.rulesInsert.version===2)return copy(c.rulesInsert);
    const d=copy(defaults),previous=c?.rulesInsert,code=text(previous?.setCode||p.setPlan?.code).toUpperCase();
    if(/^[A-Z0-9-]{1,12}$/.test(code))d.setCode=code;
    if(previous?.frontTitle)d.frontTitle=text(previous.frontTitle).slice(0,60);
    if(previous?.editionLabel)d.editionLabel=text(previous.editionLabel).slice(0,60);
    return d;
  }
  function freshId(p,prefix='MNC-RULES-'){
    let n=1,id;do{id=prefix+pad(n++);}while(p.cards.some(c=>c.id===id));
    return id;
  }
  function record(p,data){
    return {
      id:freshId(p),title:'Quick Rules — '+data.setCode,family:'Archive',template:'Archive',rulesInsert:copy(data),
      sourceAssetId:'',collectorNumber:'',collectionCode:'',set:'',classification:'Reference',rarity:'Unassigned',
      catalogStatus:'Rules insert',accent:palette.gold,mainColor:palette.navy,tags:['rules insert'],fit:'cover',zoom:1,panX:0,panY:0,
      cutRadius:38,showStats:false,gameData:{},releaseReady:false
    };
  }
  const packList=p=>p?.setOrganizerProduction?.plans?.[p.setOrganizerProduction.count]?.packs||[];
  function packCopies(p,c=linked(p)){
    if(!is(c)||isCopy(c)||c.rulesInsert.numberMode!=='copies')return [];
    const by=new Map();
    for(const item of p.cards.filter(x=>isCopy(x)&&x.rulesCopy.masterId===c.id)){
      const k=item.rulesCopy.packId;
      if(by.has(k))throw Error('Duplicate rules copy for '+k+'; preserve and review the two records.');
      by.set(k,item);
    }
    const packs=packList(p);
    if(new Set(packs.map(k=>k.id)).size!==packs.length)throw Error('The plan has duplicate pack IDs.');
    return packs.map((pack,i)=>({pack:pack.id,index:i+1,total:packs.length,card:by.get(pack.id)||null}));
  }
  function number(c,p){
    if(isCopy(c)){
      const m=c.rulesCopy;
      return 'R'+pad(m.number)+'-R'+pad(m.total);
    }
    const n=c?.rulesInsert?.numberMode;
    if(n==='copies'){
      const total=packList(p).length;
      return total?'R001–'+pad(total):'RULES SERIES';
    }
    return 'R001-R001';
  }
  function serialForPack(p,pack){
    const m=linked(p);
    if(!is(m))return 'RULES';
    if(m.rulesInsert.numberMode!=='copies')return number(m,p);
    const i=packList(p).findIndex(x=>x.id===pack);
    return i<0?'RULES':'R'+pad(i+1)+'-R'+pad(packList(p).length);
  }
  function titleForCopy(c){return 'Rules '+number(c)+' · '+c.rulesInsert.setCode;}
  // Explicit Save/Prepare only. Existing numbered copies are found by pack ID,
  // preserving their independent imprints and IDs when plans are rebuilt.
  function prepareCopies(p,c=linked(p)){
    if(!is(c)||isCopy(c)||c.rulesInsert.version!==2||c.rulesInsert.numberMode!=='copies')return {added:0,cards:[]};
    const list=packCopies(p,c);let added=0;
    for(const entry of list){
      let child=entry.card;
      if(!child){
        child=copy(c);child.id=freshId(p,'MNC-RULES-COPY-');
        delete child.rulesInsertV1Backup;
        // Each physical copy gets its own texture, never a shared duplicate.
        delete child.foilImprints;delete child.foilImprintAssetId;delete child.prismRecipe;
        if(child.layoutDesign)child.layoutDesign=MNC_FOIL_IMPRINTS.withoutImprints(child.layoutDesign);
        p.cards.push(child);added++;
      }
      child.rulesCopy={...child.rulesCopy,version:1,masterId:c.id,packId:entry.pack,number:entry.index,total:entry.total};
      child.rulesInsert=copy(c.rulesInsert);
      child.title=titleForCopy(child);
      entry.card=child;
    }
    if(added&&p.setOrganizerProduction)p.setOrganizerProduction.queue=null;
    return {added,cards:list.map(x=>x.card)};
  }
  function copyForPack(p,pack){
    const c=linked(p);
    if(!is(c)||c.rulesInsert.numberMode!=='copies')return c;
    return packCopies(p,c).find(x=>x.pack===pack)?.card||null;
  }
  function effective(c,p){
    if(!isCopy(c))return c;
    const m=master(p,c);
    return m?{...c,rulesInsert:m.rulesInsert}:c;
  }
  function visibleHolo(p,c){
    if(!is(c))return [];
    const imprints=globalThis.MNC_FOIL_IMPRINTS;
    return imprints.list(c).filter(r=>r.target==='background'&&!imprints.hidden(c,r.id)&&r.opacity>0&&p.assets.some(a=>a.id===r.assetId&&(a.dataURI||a.file||a.diskPath)));
  }
  const hasHolo=(p,c)=>visibleHolo(p,c).length>0;
  // Detect an accidental reuse of the same captured asset anywhere in this run.
  // Named records may have multiple independently captured layers.
  function repeatedHolo(p,entries){
    const seen=new Map(),repeated=new Set();
    for(const {card} of entries){
      if(!card)continue;
      for(const r of visibleHolo(p,card).slice(-1)){
        const a=p.assets.find(x=>x.id===r.assetId);
        const keys=['id:'+r.assetId,...(a?.rulesHoloDigest?['digest:'+a.rulesHoloDigest]:[])];
        for(const key of keys){
          const previous=seen.get(key);
          if(previous&&previous!==card.id){repeated.add(previous);repeated.add(card.id);}
          seen.set(key,card.id);
        }
      }
    }
    return repeated;
  }
  function batchPending(p,c=linked(p)){
    const list=packCopies(p,c);
    const dup=repeatedHolo(p,list);
    return list.filter(x=>x.card&&(!hasHolo(p,x.card)||dup.has(x.card.id)));
  }
  function structuralIssues(data){
    const out=[];
    if(data?.kind!=='mnc-quick-rules'||data.version!==2)return ['Open Edit rules card and save the new single-sided reference.'];
    if(!/^[A-Z0-9-]{1,12}$/.test(text(data.setCode)))out.push('Enter a set code of 1–12 letters, numbers or hyphens.');
    if(data.numberMode!=='copies')out.push('Choose one independently numbered rules card per pack.');
    for(const k of ['frontTitle','editionLabel'])if(!text(data[k])||text(data[k]).length>60)out.push('Enter a short '+(k==='frontTitle'?'title':'footer label')+'.');
    if(!Array.isArray(data.front)||data.front.length<1||data.front.length>8)return [...out,'Add 1–8 rules sections.'];
    for(const [i,r] of data.front.entries()){
      if(typeof r?.heading!=='string'||text(r.heading).length>40)out.push('Section '+(i+1)+': heading must be 40 characters or fewer.');
      if(!text(r?.body)||text(r.body).length>400)out.push('Section '+(i+1)+': enter 1–400 characters.');
    }
    return out;
  }
  // Mixed-weight labels and body share the same line. This avoids spending
  // eight entire 30px rows on section headings on a poker-sized card.
  function fit(ctx,rows){
    if(!Array.isArray(rows)||!rows.length)return null;
    const width=W-2*X,available=BODY_BOTTOM-BODY_TOP;
    ctx.save();
    try{
      for(let size=MAX_SIZE;size>=MIN_SIZE;size--){
        const lead=Math.ceil(size*1.18),gap=8;
        const bold='700 '+size+'px Arial, sans-serif',regular='400 '+size+'px Arial, sans-serif';
        const measure=(s,b)=>{ctx.font=b?bold:regular;return ctx.measureText(s).width;};
        const sections=rows.map(r=>{
          const words=[...text(r.heading).toUpperCase().split(/\s+/).filter(Boolean).map((v,i,a)=>({s:v+(i===a.length-1?' ·':''),b:true})),
                       ...text(r.body).split(/\s+/).filter(Boolean).map(s=>({s,b:false}))];
          let lines=[],line=[],used=0;
          const push=()=>{if(line.length)lines.push(line);line=[];used=0;};
          for(const w of words){
            let parts=[w.s];
            if(measure(w.s,w.b)>width){
              parts=[];let piece='';
              for(const ch of w.s){
                if(piece&&measure(piece+ch,w.b)>width){parts.push(piece);piece=ch;}else piece+=ch;
              }
              if(piece)parts.push(piece);
            }
            for(const [i,s] of parts.entries()){
              const gapW=line.length?measure(' ',w.b):0,len=measure(s,w.b);
              if(line.length&&(i>0||used+gapW+len>width))push();
              if(line.length)used+=gapW;
              line.push({s,b:w.b,x:used});used+=len;
            }
          }
          push();return lines;
        });
        const height=sections.reduce((s,lines)=>s+lines.length*lead,0)+(sections.length-1)*gap;
        if(height<=available)return {sections,lead,gap,size,height};
      }
      return null;
    }finally{ctx.restore();}
  }
  function preflight(data,ctx){
    const errors=structuralIssues(data);
    if(errors.length)return {errors,front:null};
    ctx??=document.createElement('canvas').getContext('2d');
    const front=fit(ctx,data.front);
    if(!front)errors.push('Rules text is too long for a readable single face. Shorten one or more sections.');
    return {errors,front};
  }
  function issues(c,p=typeof state!=='undefined'?state:null){
    if(!is(c))return ['Not a generated rules reference.'];
    const out=preflight((master(p,c)||c).rulesInsert).errors;
    if(c.slotCopy?.number||text(c.collectorNumber))out.push('Rules insert must not use a regular collector number.');
    if(isCopy(c)&&!master(p,c))out.push('Rules master is missing.');
    if(c.layoutDesign?.layers?.rulesText?.hidden)out.push('Rules lettering is hidden.');
    return out;
  }
  function runIssues(p,c){
    if(!is(c)||c.rulesInsert.version!==2)return issues(c,p);
    const errors=issues(c,p);
    if(c.rulesInsert.numberMode==='copies'){
      let list;try{list=packCopies(p,c);}catch(e){return [...errors,e.message];}
      if(!list.length||list.some(x=>!x.card||x.card.rulesCopy.number!==x.index||x.card.rulesCopy.total!==x.total))errors.push('Prepare the numbered rules copies before printing.');
      const missing=list.filter(x=>x.card&&!hasHolo(p,x.card)).length;
      if(missing)errors.push(missing+' numbered rules copies need their own background holo. Use Generate missing holos in Foil Lab.');
      if(repeatedHolo(p,list).size)errors.push('Two or more rules copies share a captured holo; use a different independent imprint on each.');
      for(const item of list)if(item.card&&(item.card.layoutDesign?.layers?.rulesText?.hidden||item.card.slotCopy?.number||text(item.card.collectorNumber)))errors.push(number(item.card,p)+' lettering hidden or regular collector number present.');
    }
    return errors;
  }
  const line=(ctx,s,x,y,max,size,weight,color,align='left')=>{
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.textAlign=align;ctx.textBaseline='top';
    ctx.fillText(s,x,y,max);
  };
  function paper(ctx,c){
    ctx.fillStyle=/^#[0-9a-f]{6}$/i.test(c.mainColor||'')?c.mainColor:palette.navy;
    ctx.fillRect(0,0,W,H);
  }
  function panel(ctx,c){
    // Foil remains visible in the outside trim and upper/lower bands.
    // A translucent, pale text field keeps the printed rules readable.
    const opacity=Math.max(.76,Math.min(1,Number.isFinite(c.rulesInsert.paperOpacity)?c.rulesInsert.paperOpacity:.88));
    ctx.fillStyle='rgba(255,249,235,'+opacity+')';ctx.fillRect(22,126,W-44,861);
    ctx.fillStyle=palette.gold;ctx.fillRect(22,122,W-44,4);ctx.fillRect(22,987,W-44,4);
  }
  function lettering(ctx,c,p,check){
    const data=c.rulesInsert,fitData=check.front;
    // Local dark strips protect the title and serial against bright randomized foil.
    ctx.fillStyle='rgba(25,37,48,.72)';ctx.fillRect(30,25,W-60,87);ctx.fillRect(28,994,W-56,39);
    line(ctx,'MNC TCG / '+(text(data.setCode)||'LX26')+' / 2 PLAYERS',X,30,W-2*X,23,700,palette.gold);
    line(ctx,text(data.frontTitle)||'QUICK RULES',X,61,W-2*X,49,800,palette.paper);
    line(ctx,text(data.editionLabel)||'RULES REFERENCE',X,1001,380,20,700,palette.paper);
    line(ctx,number(c,p),W-X,999,260,25,800,palette.gold,'right');
    if(!fitData){line(ctx,'Edit rules text before printing.',X,BODY_TOP,W-2*X,30,700,palette.label);return;}
    let y=BODY_TOP;
    for(const [i,lines] of fitData.sections.entries()){
      if(i){ctx.strokeStyle='#d7c9ac';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X,y-4);ctx.lineTo(W-X,y-4);ctx.stroke();}
      for(const l of lines){
        for(const w of l)line(ctx,w.s,X+w.x,y,W-2*X-w.x,fitData.size,w.b?700:400,w.b?palette.label:palette.ink);
        y+=fitData.lead;
      }
      y+=fitData.gap;
    }
  }
  function paint(ctx,c,p=typeof state!=='undefined'?state:null,validation=null){
    const shown=c.rulesInsert?.version===2?c:{...c,rulesInsert:draft(p||{},c)};
    const check=validation||preflight(shown.rulesInsert,ctx);
    ctx.save();try{paper(ctx,shown);panel(ctx,shown);lettering(ctx,shown,p,check);}finally{ctx.restore();}
    return !!check.front;
  }
  function addLayers(scene,ctx,c,p){
    const shown=c.rulesInsert?.version===2?c:{...c,rulesInsert:draft(p||{},c)};
    const bounds={x:0,y:0,w:W,h:H},check=preflight(shown.rulesInsert,ctx);
    scene.add('background',bounds,paint=>paper(paint,shown),{label:'Rules holo background'});
    scene.add('rulesPanel',bounds,paint=>panel(paint,shown),{label:'Readable rules paper',rect:bounds,hit:'none'});
    scene.add('rulesText',bounds,paint=>lettering(paint,shown,p,check),{label:'Rules text & separate serial',rect:bounds,hit:'none',foilText:true});
  }
  function canvas(c,{w=W,h=H,rounded=false,p=typeof state!=='undefined'?state:null}={}){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');ctx.setTransform(w/W,0,0,h/H,0,0);
    if(rounded){ctx.beginPath();ctx.roundRect(0,0,W,H,Math.max(0,Math.min(80,Number(c.cutRadius??38)||0)));ctx.clip();}
    paint(ctx,c,p);return cv;
  }
  const backKey=(_card,reg)=>'shared:'+String(reg??'');
  function printAssetIds(c,p=typeof state!=='undefined'?state:null){
    if(!c)return [''];
    if(is(c)||c.family==='Season'){
      const imprints=globalThis.MNC_FOIL_IMPRINTS,shown=is(c)?effective(c,p):c;
      return (imprints?.list(shown)||[]).filter(r=>!imprints.hidden(shown,r.id)&&r.opacity>0).map(r=>r.assetId);
    }
    return [c.sourceAssetId||''];
  }
  function save(p,data,existing=null,{link=false}={}){
    const validation=preflight(data);
    if(validation.errors.length)throw Error(validation.errors[0]);
    if(existing&&(!is(existing)||isCopy(existing)||!p.cards.includes(existing)))throw Error('Open the rules master to edit its wording.');
    if(link&&!p.setOrganizerProduction)throw Error('Load a production roster before linking rules.');
    if(link&&existing)packCopies(p,existing); // detect duplicates before touching saved data
    const c=existing||record(p,data);
    if(!existing)p.cards.push(c);
    if(c.rulesInsert.version===1&&!c.rulesInsertV1Backup)c.rulesInsertV1Backup=copy(c.rulesInsert);
    const changedMode=c.rulesInsert?.numberMode!==data.numberMode;
    c.rulesInsert=copy(data);c.title='Quick Rules — '+data.setCode;
    if(!c.mainColor)c.mainColor=palette.navy;
    // Keep every existing print copy and its hologram even if the user changes
    // series mode. Only active matching packs are used in the final queue.
    for(const child of p.cards.filter(x=>isCopy(x)&&x.rulesCopy.masterId===c.id)){
      child.rulesInsert=copy(data);child.title=titleForCopy(child);
    }
    if(link){
      if(p.setOrganizerProduction.rulesId!==c.id||changedMode)p.setOrganizerProduction.queue=null;
      p.setOrganizerProduction.rulesId=c.id;
      prepareCopies(p,c);
    }
    return c;
  }
  return {is,isCopy,master,linked,draft,record,packList,packCopies,prepareCopies,copyForPack,number,serialForPack,
    effective,hasHolo,visibleHolo,repeatedHolo,batchPending,structuralIssues,preflight,issues,runIssues,paint,addLayers,canvas,backKey,printAssetIds,save,MIN_SIZE,MAX_SIZE};
})();
