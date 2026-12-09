'use strict';

/* A non-collectible, editable two-sided reference. It renders from text at
   the same 750 x 1050 canvas size as the deck; no artwork asset is required. */
globalThis.MNC_RULES_CARD=(()=>{
  const W=750,H=1050,X=53,BODY_TOP=168,BODY_BOTTOM=967,MIN_SIZE=29,MAX_SIZE=35;
  const palette={paper:'#fff9eb',navy:'#192530',ink:'#182530',gold:'#c7a35b',label:'#72521c'};
  const copy=v=>JSON.parse(JSON.stringify(v));
  const text=v=>typeof v==='string'?v.trim():'';
  const is=c=>c?.rulesInsert?.kind==='mnc-quick-rules';
  const defaults={
    kind:'mnc-quick-rules',version:1,setCode:'LX26',editionLabel:'FIRST EDITION · PLAYTEST RULES',
    frontTitle:'QUICK RULES',backTitle:'SPECIAL PLAYS',
    front:[
      {heading:'BUILD YOUR HAND',body:'Choose 3 distinct Characters + up to 3 extra distinct Redshirts. Reveal a Critic; hold up to 1 Item. Optional Movie beside Critic.'},
      {heading:'COMMIT & REVEAL',body:'Play 1 Character, 2 Redshirts (mark lead) or 3 matching Mega parts face down. Reveal together. Resolve passives and On reveal powers.'},
      {heading:'COMPARE & RESOLVE',body:'Hero beats Villain; Villain beats Creature; Creature beats Hero. Same types draw (see reverse). Resolve After matchup & End of round powers.'},
      {heading:'WIN THE MATCH',body:'Defeated Characters go to loss pile; ordinary winners & draws return to hand. Lose 3 Characters: lose the match. Both reach 3: draw. Resolve Before match ends Items first.'}
    ],
    back:[
      {heading:'REDSHIRTS',body:'Solo: draws solo, loses to all else. Pair beats Villain/solo; draws Hero, Sidekick or pair; loses to Creature/Mega. Only the lead uses its rule. Pair loss = 2.'},
      {heading:'SIDEKICKS',body:'Draw Hero, Sidekick & pair; beat solo; lose to Villain/Creature. If your named partner was revealed earlier, even if lost: beat Animal, draw Monster.'},
      {heading:'MEGA',body:'3 matching parts act as one. Only named counters (see center) beat it; Mega vs Mega draws. Discard all 3 after any result; loss = 1. Agree on Mega allowance.'},
      {heading:'ITEMS & JUPIES',body:'One Item use per match at its timing. A Jupie needs a displayed Character from its film, or its Movie beside your Critic. Printed rules override defaults.'}
    ]
  };
  function draft(project={},card=null){
    if(is(card))return copy(card.rulesInsert);
    const d=copy(defaults),code=text(project.setPlan?.code).toUpperCase();
    if(/^[A-Z0-9-]{1,12}$/.test(code))d.setCode=code;
    return d;
  }
  function record(project,data){
    let n=1,id;do{id='MNC-RULES-'+String(n++).padStart(3,'0');}while(project.cards.some(c=>c.id===id));
    return {
      id,title:'Quick Rules — '+data.setCode,family:'Archive',template:'Archive',rulesInsert:copy(data),
      sourceAssetId:'',collectorNumber:'',collectionCode:'',set:'',classification:'Reference',rarity:'Unassigned',
      catalogStatus:'Rules insert',accent:palette.gold,tags:['rules insert'],fit:'cover',zoom:1,panX:0,panY:0,
      cutRadius:38,showStats:false,gameData:{},releaseReady:false
    };
  }
  function structuralIssues(data){
    const out=[];
    if(data?.kind!=='mnc-quick-rules'||data.version!==1)return ['Unsupported rules-card format.'];
    if(!/^[A-Z0-9-]{1,12}$/.test(text(data.setCode)))out.push('Enter a set code of 1–12 letters, numbers or hyphens.');
    for(const k of ['frontTitle','backTitle','editionLabel']){
      if(!text(data[k])||text(data[k]).length>60)out.push('Enter a short '+(k==='editionLabel'?'edition label':'side title')+'.');
    }
    for(const side of ['front','back']){
      if(!Array.isArray(data[side])||data[side].length!==4){out.push('Add four sections to the '+side+'.');continue;}
      for(const [i,r] of data[side].entries()){
        if(!text(r?.heading)||text(r.heading).length>40)out.push(side+' section '+(i+1)+': enter a short heading.');
        if(!text(r?.body)||text(r.body).length>400)out.push(side+' section '+(i+1)+': enter 1–400 characters of rules text.');
      }
    }
    return out;
  }
  function wrap(ctx,value,width){
    const lines=[];
    for(const para of String(value).split(/\r?\n/)){
      const words=para.trim().split(/\s+/).filter(Boolean);
      let line='';
      for(const word of words){
        // Long pasted IDs/words must not extend past the safe margin.
        let pieces=[word];
        if(ctx.measureText(word).width>width){
          pieces=[];let piece='';
          for(const ch of word){
            if(piece&&ctx.measureText(piece+ch).width>width){pieces.push(piece);piece=ch;}else piece+=ch;
          }
          if(piece)pieces.push(piece);
        }
        for(const [i,part] of pieces.entries()){
          const next=line?line+' '+part:part;
          if(line&&(i>0||ctx.measureText(next).width>width)){lines.push(line);line=part;}else line=next;
        }
      }
      if(line)lines.push(line);else if(!words.length)lines.push('');
    }
    return lines;
  }
  function fit(ctx,rows){
    if(!Array.isArray(rows)||rows.length!==4)return null;
    const width=W-2*X;
    ctx.save();
    try{
      for(let size=MAX_SIZE;size>=MIN_SIZE;size--){
        const headingSize=Math.max(24,Math.round(size*.81)),headingLine=Math.ceil(headingSize*1.13),lineHeight=Math.ceil(size*1.18);
        const sections=rows.map(r=>{
          ctx.font='700 '+headingSize+'px Arial, sans-serif';
          const headings=wrap(ctx,text(r.heading).toUpperCase(),width);
          ctx.font='400 '+size+'px Arial, sans-serif';
          const lines=wrap(ctx,text(r.body),width);
          return {headings,lines,height:headings.length*headingLine+5+lines.length*lineHeight};
        });
        const height=sections.reduce((s,r)=>s+r.height,0),gap=16,available=BODY_BOTTOM-BODY_TOP;
        if(height+gap*(sections.length-1)<=available)return {size,headingSize,headingLine,lineHeight,sections,gap:Math.min(26,(available-height)/(sections.length-1)),height};
      }
      return null;
    }finally{ctx.restore();}
  }
  function preflight(data,ctx){
    const errors=structuralIssues(data);
    if(errors.length)return {errors,front:null,back:null};
    ctx??=document.createElement('canvas').getContext('2d');
    const front=fit(ctx,data.front),back=fit(ctx,data.back);
    if(!front)errors.push('Front text is too long for readable card-size printing. Shorten it.');
    if(!back)errors.push('Reverse text is too long for readable card-size printing. Shorten it.');
    return {errors,front,back};
  }
  function issues(card){
    if(!is(card))return ['Not a generated rules reference.'];
    const out=preflight(card.rulesInsert).errors;
    if(card.slotCopy?.number||text(card.collectorNumber))out.push('Rules insert must not have a collector number.');
    return out;
  }
  function line(ctx,s,x,y,width,size,weight,color,align='left'){
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial, sans-serif';
    ctx.textAlign=align;ctx.textBaseline='top';
    ctx.fillText(s,x,y,width);
  }
  function band(ctx,data,side){
    ctx.fillStyle=palette.paper;ctx.fillRect(0,0,W,H);
    ctx.fillStyle=palette.navy;ctx.fillRect(0,0,W,145);ctx.fillRect(0,988,W,62);
    ctx.fillStyle=palette.gold;ctx.fillRect(0,145,W,6);ctx.fillRect(0,982,W,6);
    line(ctx,'MNC TCG  /  '+(text(data?.setCode)||'LX26')+'  /  2 PLAYERS',X,32,W-2*X,25,700,palette.gold);
    line(ctx,text(side==='front'?data?.frontTitle:data?.backTitle)||'RULES',X,67,W-2*X,53,800,palette.paper);
    line(ctx,text(data?.editionLabel)||'RULES REFERENCE',X,995,W-2*X-70,21,700,palette.paper);
    line(ctx,side==='front'?'1 / 2':'2 / 2',W-X,995,65,21,700,palette.gold,'right');
  }
  function paint(ctx,card,side='front',validation=null){
    const data=card.rulesInsert,check=validation||preflight(data,ctx),fitData=check[side];
    ctx.save();
    try{
      band(ctx,data,side);
      if(!fitData){line(ctx,'Edit rules text before printing.',X,BODY_TOP,W-2*X,30,700,palette.label);return false;}
      let y=BODY_TOP;
      for(const [i,r] of fitData.sections.entries()){
        if(i){
          ctx.strokeStyle='#d8c8a8';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(X,y-fitData.gap*.47);ctx.lineTo(W-X,y-fitData.gap*.47);ctx.stroke();
        }
        for(const heading of r.headings){
          line(ctx,heading,X,y,W-2*X,fitData.headingSize,700,palette.label);y+=fitData.headingLine;
        }
        y+=5;
        for(const body of r.lines){line(ctx,body,X,y,W-2*X,fitData.size,400,palette.ink);y+=fitData.lineHeight;}
        y+=fitData.gap;
      }
      return true;
    }finally{ctx.restore();}
  }
  function canvas(card,side='front',{w=W,h=H,rounded=false}={}){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');ctx.setTransform(w/W,0,0,h/H,0,0);
    if(rounded){ctx.beginPath();ctx.roundRect(0,0,W,H,Math.max(0,Math.min(80,Number(card.cutRadius??38)||0)));ctx.clip();}
    paint(ctx,card,side);return cv;
  }
  function backKey(card,reg){return is(card)&&reg==null?'rules:'+card.id:'shared:'+String(reg??'');}
  // A rules insert has no required artwork. Season is also a generated face:
  // its enabled imprint images must load, not an absent art-window image.
  function printAssetIds(card){
    if(!card)return [''];
    if(is(card))return [];
    if(card.family==='Season'){
      const imprints=globalThis.MNC_FOIL_IMPRINTS;
      return (imprints?.list(card)||[]).filter(r=>!imprints.hidden(card,r.id)&&r.opacity>0).map(r=>r.assetId);
    }
    return [card.sourceAssetId||''];
  }
  function linked(p){return p.cards.find(c=>c.id===p.setOrganizerProduction?.rulesId)||null;}
  function save(p,data,existing=null,{link=false}={}){
    const validation=preflight(data);
    if(validation.errors.length)throw Error(validation.errors[0]);
    if(existing&&(!is(existing)||!p.cards.includes(existing)))throw Error('Rules card changed; reopen it.');
    if(link&&!p.setOrganizerProduction)throw Error('Load a production roster before linking a rules card.');
    const c=existing||record(p,data);
    if(!existing)p.cards.push(c);
    c.rulesInsert=copy(data);c.title='Quick Rules — '+data.setCode;
    if(link&&p.setOrganizerProduction.rulesId!==c.id){p.setOrganizerProduction.rulesId=c.id;p.setOrganizerProduction.queue=null;}
    return c;
  }
  return {is,draft,record,structuralIssues,preflight,issues,paint,canvas,backKey,printAssetIds,linked,save,MIN_SIZE,MAX_SIZE};
})();
