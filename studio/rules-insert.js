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
    kind:'mnc-quick-rules',version:2,setCode:'LX26',editionLabel:'',
    frontTitle:'Movie Night Club Trading Card Game (MNC TCG)',frontSubtitle:'First Edition Rules (2026-12-12)',
    headingStyle:'auto',sectionDividers:true,compactLayout:true,
    numberMode:'copies',paperOpacity:.88,
    parts:[{"frontTitle":"Movie Night Club Trading Card Game (MNC TCG)","frontSubtitle":"First Edition Rules (2026-12-12)","editionLabel":"","headingStyle":"stacked","sectionDividers":true,"compactLayout":false,"bodyMax":32,"paperOpacity":0.88,"front":[{"heading":"Deck building","body":"Prizes are separate stakes; ≤ means up to.","layout":"columns","columns":[{"heading":"Base Deck","body":"- 1 Critic\n- 1 Prize\n- 3 Characters\n- 1 Item","footer":"5 deck cards"},{"heading":"Advanced Deck","body":"- 1 Critic\n- 2 Prizes\n- 3–5 Characters\n- 1–2 Items\n- ≤1 Movie\n- ≤1 Jupie Award","footer":"≤10 deck cards"},{"heading":"Expert Deck","body":"- 1 Critic\n- 3 Prizes\n- 3–6 Characters\n- 1–3 Items\n- ≤1 Movie\n- ≤1 Jupie Award\n- ≤1 Season","footer":"≤13 deck cards"}]},{"heading":"Prize stakes","body":"Your stake unlocks your deck tier. A larger deck gives you more options but puts more Prizes at risk. Season cards are unlocked at Expert only."}]},{"frontTitle":"Movie Night Club Trading Card Game (MNC TCG)","frontSubtitle":"First Edition Rules (2026-12-12)","editionLabel":"","headingStyle":"stacked","sectionDividers":true,"compactLayout":false,"bodyMax":42,"paperOpacity":0.88,"front":[{"heading":"Setup","body":"Place your Prize cards face down to your left. Place your Critic face up to your right.\nObserve each other’s Critic and number of Prizes staked. Play begins as a sequence of matchups.","layout":"diagram","diagram":{"title":"Your side of the table","left":"PRIZES","leftCaption":"Face down","center":"MATCHUP","centerCaption":"Play here","right":"CRITIC","rightCaption":"Face up","backMark":"MNC","centerMark":"?"}}]},{"frontTitle":"Movie Night Club Trading Card Game (MNC TCG)","frontSubtitle":"First Edition Rules (2026-12-12)","editionLabel":"","headingStyle":"auto","sectionDividers":true,"compactLayout":false,"bodyMax":42,"paperOpacity":0.88,"front":[{"heading":"Matchups","body":"Both commit Character card(s) face down. Reveal together; 5 seconds to act."},{"heading":"Actions","body":"- Do nothing (pass)\n- Use your Character’s special power\n- Play an Item card"},{"heading":"Timing","body":"Plays resolve in order. Items follow card text; some are anytime or for laughs. Optional: at most 1 gameplay action ahead (gags exempt)."},{"heading":"Resolve","body":"Compare matchup symbols and card effects. Survivors return to hand; defeated Characters go to Graveyard."}]},{"frontTitle":"Movie Night Club Trading Card Game (MNC TCG)","frontSubtitle":"First Edition Rules (2026-12-12)","editionLabel":"","headingStyle":"stacked","sectionDividers":true,"compactLayout":false,"bodyMax":42,"paperOpacity":0.88,"front":[{"heading":"Fatal plays","body":"Normal plays stop. Only applicable protection, revival or last-stand effects may respond. Self Destruct can defeat both; either may protect."},{"heading":"Game over","body":"When a player has lost 3 Characters to their Graveyard, the game ends. Winner takes all the opponent’s Prize cards."},{"heading":"Narrow victory","body":"If both lose their third Character in one matchup, count cards in hand after final plays. The smaller hand wins only 1 opposing Prize. Equal hands draw; return all other stakes."}]}],
    front:[
      {"heading":"Deck","body":"1 Critic; stake 1–3 Prizes separately.\n- 1 Prize: 3 Characters + 1 Item (5 cards).\n- 2 Prizes: 3–5 Characters + 1–2 Items.\n- 3 Prizes: 3–6 Characters + 1–3 Items.\n2+: 1 each Movie, Jupie Award, Season (opt.)."},
      {"heading":"Setup","body":"Prizes face down left; Critic face up right. Check Critics & Prize counts."},
      {"heading":"Matchup","body":"Commit Character(s) face down; reveal together. 5 sec: pass, use own power or play Item. Resolve in order; compare symbols."},
      {"heading":"Items","body":"Follow card timing/effects; some anytime, some just jokes. Optional: max 1 action ahead (gags exempt)."},
      {"heading":"Fatal","body":"Stop normal plays. Only applicable protection, revival or last-stand effects. Self Destruct can defeat both; either may protect."},
      {"heading":"Win","body":"Survivors to hand; defeated to Graveyard. Lose 3 Characters: opponent takes all your Prizes. Both lose 3rd together? Smaller hand after final plays wins 1 opposing Prize. Equal hands draw; return other stakes."}
    ]
  };
  // A master can contain several rule parts. Physical pack copies retain
  // their own identity and holo; the ordinal alone selects the part.
  const MAX_PARTS=12;
  const DRAFT_TEXT='DRAFT — add the remaining rules before printing.';
  const hasParts=data=>Array.isArray(data?.parts)&&data.parts.length>=1&&data.parts.length<=MAX_PARTS;
  const partCount=data=>hasParts(data)?data.parts.length:1;
  const partIndex=(data,ordinal)=>((Math.max(1,Math.trunc(Number(ordinal)||1))-1)%partCount(data));
  function partForCard(c,data){
    return Number.isInteger(c?.rulesPreviewPart)?Math.max(0,Math.min(partCount(data)-1,c.rulesPreviewPart)):partIndex(data,c?.rulesCopy?.number);
  }
  function editPart(data,i=0){return hasParts(data)?data.parts[i]:data;}
  function pageView(data,i=0){
    if(!hasParts(data))return data;
    const part=data.parts[i]||{};
    const view={...data,...part,kind:data.kind,version:data.version,setCode:data.setCode,numberMode:data.numberMode,front:part.front};
    delete view.parts;return view;
  }
  function partFrom(data){
    const out={};
    for(const k of ['frontTitle','frontSubtitle','editionLabel','headingStyle','sectionDividers','compactLayout','bodyMax','paperOpacity','front'])if(data[k]!==undefined)out[k]=copy(data[k]);
    return out;
  }
  function newPart(data){
    return {...partFrom(editPart(data,0)),front:[{heading:'',body:''}],editionLabel:''};
  }
  function ensureFive(data){
    if(!hasParts(data))data.parts=[partFrom(data)];
    while(data.parts.length<5){
      const part=newPart(data);part.front=[{heading:'Additional rules',body:DRAFT_TEXT}];data.parts.push(part);
    }
    return data;
  }
  function draftParts(data){
    return Array.from({length:partCount(data)},(_,i)=>i).filter(i=>editPart(data,i)?.front?.some(row=>String(row.body||'').includes(DRAFT_TEXT)));
  }
  function serialLabels(c,p,index,count){
    const total=c?.rulesCopy?.total||packList(p).length;
    return {pack:'PACK '+(c?.rulesCopy?pad(c.rulesCopy.number)+'/'+pad(total||1):'—/'+pad(total||1)),
      rule:'RULE '+pad(index+1)+'/'+pad(count)};
  }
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
    if(d.setCode!=='LX26'){d.frontSubtitle='Rules';for(const part of d.parts||[])part.frontSubtitle='Rules';ensureFive(d);}
    if(previous?.frontTitle)d.frontTitle=text(previous.frontTitle).slice(0,120);
    if(previous?.editionLabel)d.editionLabel=text(previous.editionLabel).slice(0,100);
    return d;
  }
  function freshId(p,prefix='MNC-RULES-'){
    let n=1,id;do{id=prefix+pad(n++);}while(p.cards.some(c=>c.id===id));
    return id;
  }
  function record(p,data){
    return {
      id:freshId(p),title:partCount(data)>1?'Rules series — '+data.setCode+' ('+partCount(data)+' parts)':'Quick Rules — '+data.setCode,family:'Archive',template:'Archive',rulesInsert:copy(data),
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
    if(i<0)return 'RULES';
    const total=packList(p).length,n=partCount(m.rulesInsert);
    return n>1?pad(i+1)+'/'+pad(total)+' · '+pad(partIndex(m.rulesInsert,i+1)+1)+'/'+pad(n):'R'+pad(i+1)+'-R'+pad(total);
  }
  function titleForCopy(c){
    const n=partCount(c.rulesInsert);
    return 'Rules '+number(c)+' · '+c.rulesInsert.setCode+(n>1?' · Part '+(partIndex(c.rulesInsert,c.rulesCopy?.number)+1)+'/'+n:'');
  }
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
  // Preserve explicit line breaks and recognize common bullet syntax, including
  // pasted "-1 CRITIC" lines. Blank lines between bullets stay compact.
  const cleanBody=v=>typeof v==='string'?v.replace(/\r\n?/g,'\n').replace(/&(?:#x20|#32|nbsp);/gi,' '):'';
  function bodyBlocks(value){
    const blocks=[];let blank=false;
    for(const raw of cleanBody(value).split('\n')){
      const t=raw.trim();
      if(!t){if(blocks.length)blank=true;continue;}
      if(/^[-–*+•]$/.test(t))continue; // unfinished bullet, not printed
      const match=t.match(/^(?:[•]\s*|[-–*+]\s+|[-–](?=\d))(.+)$/);
      const bullet=!!match,s=(match?match[1]:t).trim();
      if(!s)continue;
      blocks.push({s,bullet,spaced:blank&&!(bullet&&blocks.at(-1)?.bullet)});
      blank=false;
    }
    return blocks;
  }
  const headingMode=data=>['auto','stacked','inline'].includes(data?.headingStyle)?data.headingStyle:'auto';
  function structuralIssues(data){
    const out=[];
    if(data?.kind!=='mnc-quick-rules'||data.version!==2)return ['Open Edit rules card and save the new single-sided reference.'];
    if(!/^[A-Z0-9-]{1,12}$/.test(text(data.setCode)))out.push('Enter a set code of 1–12 letters, numbers or hyphens.');
    if(data.numberMode!=='copies')out.push('Choose one independently numbered rules card per pack.');
    for(const [k,max,label] of [['frontTitle',120,'title'],['frontSubtitle',120,'subtitle'],['editionLabel',100,'footer label']]){
      if(data[k]!=null&&(typeof data[k]!=='string'||text(data[k]).length>max))out.push('Enter a '+label+' of '+max+' characters or fewer (or leave it blank).');
    }
    if(!Array.isArray(data.front)||data.front.length<1||data.front.length>8)return [...out,'Add 1–8 rules sections.'];
    for(const [i,r] of data.front.entries()){
      if(typeof r?.heading!=='string'||text(r.heading).length>80)out.push('Section '+(i+1)+': heading must be 80 characters or fewer.');
      const special=r?.layout==='columns'||r?.layout==='diagram';
      if(typeof r?.body!=='string'||text(r.body).length>1200||(!special&&!bodyBlocks(r.body).length))out.push('Section '+(i+1)+': enter rules text (up to 1200 characters).');
      if(r?.layout==='columns'){
        if(!Array.isArray(r.columns)||r.columns.length!==3)out.push('Section '+(i+1)+': provide three columns.');
        else for(const [j,c] of r.columns.entries()){
          if(!c||typeof c.heading!=='string'||c.heading.length>80||typeof c.body!=='string'||c.body.length>1200||!bodyBlocks(c.body).length||typeof c.footer!=='string'||c.footer.length>100)
            out.push('Section '+(i+1)+', column '+(j+1)+': provide a valid list and editable labels.');
        }
      }
      if(r?.layout==='diagram'){
        if(!r.diagram||['title','left','leftCaption','center','centerCaption','right','rightCaption','backMark','centerMark'].some(k=>typeof r.diagram[k]!=='string'||r.diagram[k].length>80))
          out.push('Section '+(i+1)+': enter valid diagram labels.');
      }
    }
    return out;
  }
  const words=(v,b=false)=>text(v).split(/\s+/).filter(Boolean).map(s=>({s,b}));
  // The same wrapping function measures the preview and final print. Bullet
  // first and continuation lines share an indent; only the first gets a dot.
  function wrapRuns(ctx,items,{size,width=W-2*X,indent=0,bullet=false,before=0,boldWeight=700,regularWeight=400}={}){
    const bold=boldWeight+' '+size+'px Arial, sans-serif',regular=regularWeight+' '+size+'px Arial, sans-serif';
    const measure=(s,b)=>{ctx.font=b?bold:regular;return ctx.measureText(s).width;};
    const capacity=width-indent;
    let lines=[],runs=[],used=indent;
    function push(){
      if(runs.length)lines.push({runs,bullet:bullet&&!lines.length,before:lines.length?0:before,indent});
      runs=[];used=indent;
    }
    for(const w of items){
      let parts=[w.s];
      if(measure(w.s,w.b)>capacity){
        parts=[];let piece='';
        for(const ch of w.s){
          if(piece&&measure(piece+ch,w.b)>capacity){parts.push(piece);piece=ch;}else piece+=ch;
        }
        if(piece)parts.push(piece);
      }
      for(const [i,s] of parts.entries()){
        const len=measure(s,w.b),gap=runs.length?measure(' ',w.b):0;
        if(runs.length&&(i>0||used+gap+len>width))push();
        if(runs.length)used+=measure(' ',w.b);
        runs.push({s,b:w.b,x:used});used+=len;
      }
    }
    push();return lines;
  }
  function columnRows(ctx,cols,size,compact){
    const width=W-2*X,gutter=8,cw=(width-2*gutter)/3;
    const dividers=[cw+gutter/2,2*(cw+gutter)-gutter/2],result=[];
    // Narrow cells may use a tiny bullet and at most 8% horizontal
    // condensation. Longer text uses the same word wrapping as normal rules.
    function cell(value,{font=size,bold=false,bullet=false,center=false,before=0}={}){
      const s=text(value).replace(/\s+/g,' ');if(!s)return [];
      const indent=bullet?Math.ceil(font*.4):0,cap=cw-indent-(center?8:0);
      ctx.font=(bold?700:400)+' '+font+'px Arial, sans-serif';
      if(ctx.measureText(s).width<=cap*1.08)
        return [{runs:[{s,b:bold,x:center?cw/2:indent,size:font,maxWidth:cap,align:center?'center':'left'}],bullet,indent,before}];
      return wrapRuns(ctx,words(s,bold),{size:font,width:cw,indent,bullet,before}).map(l=>({...l,runs:l.runs.map(w=>({...w,size:font,maxWidth:cw-w.x}))}));
    }
    function append(cells,font=size,footer=false){
      const height=Math.max(...cells.map(l=>l.length));
      for(let row=0;row<height;row++){
        const l={runs:[],markers:[],before:0,lead:Math.ceil(font*(compact?1.09:1.3)),columnDividers:dividers,columnFooter:footer&&row===0};
        for(let i=0;i<3;i++){
          const chosen=cells[i][row];if(!chosen)continue;
          const offset=i*(cw+gutter);
          l.before=Math.max(l.before,chosen.before||0);
          if(chosen.bullet)l.markers.push({x:offset,size:font,maxWidth:Math.max(5,chosen.indent-2)});
          l.runs.push(...chosen.runs.map(w=>({...w,x:w.x+offset})));
        }
        if(l.columnFooter)l.before+=3;
        result.push(l);
      }
    }
    const headSize=Math.max(MIN_SIZE,Math.min(29,size-1));
    append(cols.map(c=>cell(c.heading,{font:headSize,bold:true,center:true})),headSize);
    if(result.length)result[0].before+=4;
    const blocks=cols.map(c=>bodyBlocks(c.body));
    for(let row=0;row<Math.max(...blocks.map(l=>l.length));row++)
      append(blocks.map(list=>list[row]?cell(list[row].s,{bullet:list[row].bullet,before:list[row].spaced?3:0}):[]));
    const footerSize=Math.max(MIN_SIZE,Math.min(30,size-1));
    append(cols.map(c=>cell(c.footer,{font:footerSize,bold:true,center:true})),footerSize,true);
    return result;
  }

  function drawSetupDiagram(ctx,d,y,h,size){
    const w=W-2*X,gap=18,cw=(w-2*gap)/3,top=y+Math.round(size*1.47);
    const cardW=Math.min(140,cw-34),cardH=Math.min(190,h-115);
    line(ctx,text(d.title),W/2,y,w,Math.min(size,34),700,palette.label,'center');
    for(let i=0;i<3;i++){
      const cx=X+i*(cw+gap)+cw/2,x=cx-cardW/2;
      if(i===0){
        for(let k=2;k>=0;k--){
          ctx.fillStyle=palette.navy;ctx.fillRect(x+k*5,top-k*5,cardW,cardH);
          ctx.strokeStyle=palette.gold;ctx.lineWidth=3;ctx.strokeRect(x+k*5+2,top-k*5+2,cardW-4,cardH-4);
        }
        line(ctx,text(d.backMark),cx,top+Math.round(cardH*.41),cardW-20,Math.min(size+3,36),800,palette.gold,'center');
      }else if(i===1){
        ctx.save();ctx.strokeStyle=palette.label;ctx.lineWidth=3;ctx.setLineDash([9,8]);ctx.strokeRect(x+2,top+2,cardW-4,cardH-4);ctx.restore();
        line(ctx,text(d.centerMark),cx,top+Math.round(cardH*.33),cardW-20,Math.min(size+12,48),800,palette.label,'center');
      }else{
        ctx.fillStyle='#fff9eb';ctx.fillRect(x,top,cardW,cardH);
        ctx.strokeStyle=palette.label;ctx.lineWidth=3;ctx.strokeRect(x+2,top+2,cardW-4,cardH-4);
        ctx.fillStyle=palette.gold;ctx.fillRect(x+12,top+15,cardW-24,19);
        ctx.fillStyle=palette.navy;ctx.beginPath();ctx.arc(cx,top+Math.round(cardH*.47),22,0,Math.PI*2);ctx.fill();
        ctx.fillRect(x+20,top+cardH-37,cardW-40,10);
      }
      const key=['left','center','right'][i],labelY=top+cardH+12;
      line(ctx,text(d[key]),cx,labelY,cw,Math.min(size,32),700,palette.label,'center');
      line(ctx,text(d[key+'Caption']),cx,labelY+Math.min(size,32)+4,cw,Math.min(size-1,30),400,palette.ink,'center');
    }
  }
  function headerLayout(ctx,data={}){
    ctx.save();
    try{
      const lines=[];let y=30;const compact=data.compactLayout===true;
      function add(value,max,min,weight,color){
        const items=words(text(value).slice(0,120),true);
        if(!items.length)return;
        let best=null;
        if(compact){
          const full=items.map(w=>w.s).join(' '),limit=W-2*X;
          // Fit a long header on one line with at most modest horizontal
          // compression; never reduce the body's established minimum size.
          for(let size=max;size>=min;size--){
            ctx.font=weight+' '+size+'px Arial, sans-serif';
            if(ctx.measureText(full).width<=limit*1.07){
              if(lines.length)y+=5;
              lines.push({runs:[{s:full,b:true,x:0}],size,weight,color,y});
              y+=Math.ceil(size*1.13);
              return;
            }
          }
        }
        // Prefer a legible single line. A longer title may use two or
        // more lines automatically; its body region adjusts to match.
        for(const goal of [1,2]){
          for(let size=max;size>=min;size--){
            const wrapped=wrapRuns(ctx,items,{size,boldWeight:weight});
            if(wrapped.length<=goal){best={size,wrapped};break;}
          }
          if(best)break;
        }
        if(!best)best={size:min,wrapped:wrapRuns(ctx,items,{size:min,boldWeight:weight})};
        if(lines.length)y+=5;
        for(const l of best.wrapped){
          lines.push({runs:l.runs,size:best.size,weight,color,y});
          y+=Math.ceil(best.size*1.13);
        }
      }
      add(data.frontTitle,compact?38:46,30,800,palette.paper);
      add(data.frontSubtitle,compact?26:29,22,700,palette.gold);
      const panelTop=lines.length?y+(compact?6:9):32;
      return {lines,panelTop,bodyTop:panelTop+(compact?12:17)};
    }finally{ctx.restore();}
  }
  function fit(ctx,rows,header,style,compact=false,maxSize=MAX_SIZE){
    if(!Array.isArray(rows)||!rows.length)return null;
    const available=BODY_BOTTOM-header.bodyTop;
    ctx.save();
    try{
      for(let size=maxSize;size>=MIN_SIZE;size--){
        const lead=Math.ceil(size*(compact?1.12:1.18)),gap=compact?5:8,paraGap=compact?3:Math.max(4,Math.round(size*.18));
        const sections=rows.map(r=>{
          const blocks=bodyBlocks(r.body),head=words(r.heading,true),lines=[];
          const stacked=style==='stacked'||!blocks.length||!!blocks[0]?.bullet||(style==='auto'&&blocks.length>1);
          if(head.length&&stacked)lines.push(...wrapRuns(ctx,head,{size}));
          for(const [i,b] of blocks.entries()){
            const items=words(b.s);
            if(i===0&&head.length&&!stacked){
              const label=head.map((w,j)=>({...w,s:w.s+(j===head.length-1?' ·':'')}));
              items.unshift(...label);
            }
            const indent=b.bullet?Math.ceil(size*1.12):0;
            lines.push(...wrapRuns(ctx,items,{size,indent,bullet:b.bullet,before:b.spaced?paraGap:0}));
          }
          if(r.layout==='columns')lines.push(...columnRows(ctx,r.columns,size,compact));
          if(r.layout==='diagram')lines.push({runs:[],before:10,lead:350,diagram:r.diagram});
          return lines;
        });
        const height=sections.reduce((sum,lines)=>sum+lines.reduce((h,l)=>h+(l.before||0)+(l.lead??lead),0),0)+(sections.length-1)*gap;
        if(height<=available)return {sections,lead,gap,size,height};
      }
      return null;
    }finally{ctx.restore();}
  }
  function preflightSingle(data,ctx){
    ctx??=document.createElement('canvas').getContext('2d');
    const header=headerLayout(ctx,data||{}),errors=structuralIssues(data);
    if(errors.length)return {errors,front:null,header};
    const maxSize=Math.max(MIN_SIZE,Math.min(48,Math.round(Number(data.bodyMax)||MAX_SIZE)));
    const front=fit(ctx,data.front,header,headingMode(data),data.compactLayout===true,maxSize);
    if(!front)errors.push('Rules text is too long for a readable single face. Enable compact spacing, use inline headings, or shorten sections.');
    return {errors,front,header};
  }
  function preflight(data,ctx,selected=0,all=true){
    ctx??=document.createElement('canvas').getContext('2d');
    const count=partCount(data),i=Math.max(0,Math.min(count-1,Math.trunc(Number(selected)||0)));
    const current=preflightSingle(pageView(data,i),ctx),errors=[];
    if(data?.parts!==undefined&&!hasParts(data))errors.push('A rules series needs 1–'+MAX_PARTS+' parts.');
    for(let j=0;j<count;j++){
      if(j!==i&&!all)continue;
      const check=j===i?current:preflightSingle(pageView(data,j),ctx);
      errors.push(...check.errors.map(message=>count>1?'Part '+(j+1)+': '+message:message));
    }
    return {...current,errors,partIndex:i,partCount:count};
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
    for(const i of draftParts(c.rulesInsert))errors.push('Rules part '+(i+1)+' still has draft placeholder wording. Replace it before production.');
    if(c.rulesInsert.numberMode==='copies'){
      let list;try{list=packCopies(p,c);}catch(e){return [...errors,e.message];}
      if(list.length&&list.length<partCount(c.rulesInsert))errors.push('The pack plan has fewer packs than rules parts; some parts would never print.');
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
  function panel(ctx,c,check){
    const top=check.header.panelTop;
    const opacity=Math.max(.76,Math.min(1,Number.isFinite(c.rulesInsert.paperOpacity)?c.rulesInsert.paperOpacity:.88));
    ctx.fillStyle='rgba(255,249,235,'+opacity+')';ctx.fillRect(22,top,W-44,Math.max(0,987-top));
    ctx.fillStyle=palette.gold;ctx.fillRect(22,top-4,W-44,4);ctx.fillRect(22,987,W-44,4);
  }
  function lettering(ctx,c,p,check){
    const data=c.rulesInsert,fitData=check.front,header=check.header;
    // Header wording is entirely user-owned. Empty title/subtitle reclaim
    // space rather than rendering the previous fixed MNC/players strap.
    ctx.fillStyle='rgba(25,37,48,.72)';
    if(header.lines.length)ctx.fillRect(30,25,W-60,Math.max(0,header.panelTop-34));
    ctx.fillRect(28,994,W-56,39);
    for(const h of header.lines)for(const w of h.runs)
      line(ctx,w.s,X+w.x,h.y,W-2*X-w.x,h.size,h.weight,h.color);
    if(check.partCount>1){
      const labels=serialLabels(c,p,check.partIndex,check.partCount);
      line(ctx,labels.pack,X,999,244,23,800,palette.gold);
      if(text(data.editionLabel))line(ctx,text(data.editionLabel),W/2,1001,W-2*X-480,17,700,palette.paper,'center');
      line(ctx,labels.rule,W-X,999,244,23,800,palette.gold,'right');
    }else{
      if(text(data.editionLabel))line(ctx,text(data.editionLabel),X,1001,380,20,700,palette.paper);
      line(ctx,number(c,p),W-X,999,260,25,800,palette.gold,'right');
    }
    if(!fitData){line(ctx,'Edit rules text before printing.',X,header.bodyTop,W-2*X,30,700,palette.label);return;}
    let y=header.bodyTop;
    for(const [i,lines] of fitData.sections.entries()){
      if(i&&data.sectionDividers!==false){ctx.strokeStyle='#d7c9ac';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X,y-4);ctx.lineTo(W-X,y-4);ctx.stroke();}
      for(const l of lines){
        y+=l.before||0;
        const lead=l.lead??fitData.lead;
        if(l.diagram){drawSetupDiagram(ctx,l.diagram,y,lead,fitData.size);y+=lead;continue;}
        if(data.sectionDividers!==false&&l.columnDividers){
          ctx.strokeStyle='#d7c9ac';ctx.lineWidth=1;ctx.beginPath();
          for(const x of l.columnDividers){ctx.moveTo(X+x,y);ctx.lineTo(X+x,y+lead);}
          if(l.columnFooter){ctx.moveTo(X,y-2);ctx.lineTo(W-X,y-2);}
          ctx.stroke();
        }
        if(l.bullet)line(ctx,'•',X+3,y,Math.max(10,l.indent-5),fitData.size,700,palette.ink);
        for(const dot of l.markers||[]){
          ctx.fillStyle=palette.ink;ctx.beginPath();ctx.arc(X+dot.x+4,y+Math.round(dot.size*.55),Math.max(2,dot.size*.085),0,Math.PI*2);ctx.fill();
        }
        for(const w of l.runs)line(ctx,w.s,X+w.x,y,w.maxWidth??(W-2*X-w.x),w.size??fitData.size,w.b?700:400,w.b?palette.label:palette.ink,w.align||'left');
        y+=lead;
      }
      y+=fitData.gap;
    }
  }
  function paint(ctx,c,p=typeof state!=='undefined'?state:null,validation=null){
    const root=c.rulesInsert?.version===2?c.rulesInsert:draft(p||{},c);
    const check=validation||preflight(root,ctx,partForCard(c,root),false);
    const shown={...c,rulesInsert:pageView(root,check.partIndex??0)};
    ctx.save();try{paper(ctx,shown);panel(ctx,shown,check);lettering(ctx,shown,p,check);}finally{ctx.restore();}
    return !!check.front;
  }
  function addLayers(scene,ctx,c,p){
    const root=c.rulesInsert?.version===2?c.rulesInsert:draft(p||{},c);
    const bounds={x:0,y:0,w:W,h:H},check=preflight(root,ctx,partForCard(c,root),false);
    const shown={...c,rulesInsert:pageView(root,check.partIndex)};
    scene.add('background',bounds,paint=>paper(paint,shown),{label:'Rules holo background'});
    scene.add('rulesPanel',bounds,paint=>panel(paint,shown,check),{label:'Readable rules paper',rect:bounds,hit:'none'});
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
    c.rulesInsert=copy(data);c.title=partCount(data)>1?'Rules series — '+data.setCode+' ('+partCount(data)+' parts)':'Quick Rules — '+data.setCode;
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
    effective,hasHolo,visibleHolo,repeatedHolo,batchPending,structuralIssues,preflight,issues,runIssues,paint,addLayers,canvas,backKey,printAssetIds,save,MIN_SIZE,MAX_SIZE,MAX_PARTS,partCount,partIndex,partForCard,editPart,partFrom,newPart,serialLabels,ensureFive,draftParts};
})();
