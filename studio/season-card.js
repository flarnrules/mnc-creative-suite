'use strict';

/* Season summaries derive from the private episode library. Public-only
   scores are identified explicitly and are never passed off as all critics. */
globalThis.MNC_SEASON_CARD=(()=>{
  const F=MNC_FRONT, clean=(v,n=300)=>String(v??'').trim().slice(0,n);
  const ordinal=n=>{const one=['','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth','Thirteenth','Fourteenth','Fifteenth','Sixteenth','Seventeenth','Eighteenth','Nineteenth','Twentieth'];if(one[n])return one[n];const suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th';return n+suffix;};
  const number=c=>Math.max(1,Math.min(999,parseInt(c?.seasonNumber,10)||1));
  const title=n=>'The '+ordinal(n)+' Season';
  const seasons=p=>[...new Set(MNC_MOVIE_DATA.library(p).episodes.map(r=>parseInt(r.season,10)).filter(n=>n>=1&&n<1000))].sort((a,b)=>a-b);
  function seasonRows(p,n){
    const lib=MNC_MOVIE_DATA.library(p);
    return lib.episodes.filter(r=>Number(r.season)===n).sort((a,b)=>Number(a.episode)-Number(b.episode)).map(r=>{
      const marks=MNC_MOVIE_DATA.memberScoreRows(String(r.memberRatings||'').split(/\n/));
      const full=r.reviewerCoverage==='all';
      const raw=r.mncAverage;
      const avg=raw!==''&&raw!==null&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<=5?Number(raw):null;
      return {episode:Number(r.episode),film:clean(r.film),unit:clean(r.ratingUnit),count:marks.length,average:avg,date:clean(r.date),coverage:full?'all':r.reviewerCoverage==='official'?'official':'unknown',marked:marks.some(m=>m.mark)};
    });
  }
  function normalizeSnapshot(raw,n){
    if(raw?.season!==n||!Array.isArray(raw.rows))return [];
    const seen=new Set();return raw.rows.slice(0,50).flatMap(r=>{
      if(!Number.isInteger(r.episode)||r.episode<1||seen.has(r.episode)||!clean(r.film))return [];
      seen.add(r.episode);return [{episode:r.episode,film:clean(r.film),unit:clean(r.unit),count:Number.isSafeInteger(r.count)&&r.count>=0?r.count:0,
        average:Number.isFinite(r.average)&&r.average>=0&&r.average<=5?r.average:null,date:clean(r.date),coverage:['all','official'].includes(r.coverage)?r.coverage:'unknown',marked:!!r.marked}];
    });
  }
  function data(c,p=typeof state!=='undefined'?state:{}){
    const n=number(c),fresh=seasonRows(p,n),old=normalizeSnapshot(c.seasonData,n),by=new Map(old.map(r=>[r.episode,r]));
    for(const r of fresh){const prior=by.get(r.episode);if(!prior||r.coverage==='all'||prior.coverage!=='all')by.set(r.episode,r);}
    const rows=[...by.values()].sort((a,b)=>a.episode-b.episode);
    const full=rows.length>0&&rows.every(r=>r.coverage==='all');
    const rated=rows.filter(r=>r.average!==null);
    const average=rated.length? rated.reduce((a,r)=>a+r.average,0)/rated.length:null;
    return {season:n,rows,full,average,reviewCount:rows.reduce((s,r)=>s+r.count,0),marked:rows.some(r=>r.marked)};
  }
  function snapshot(c,p){const d=data(c,p);c.seasonData={version:1,season:d.season,rows:d.rows.map(r=>({...r}))};}
  function init(card,n=1,{style=true,rename=true}={}){
    card.family='Season';card.template='Standard';card.seasonNumber=Math.max(1,Math.min(999,parseInt(n,10)||1));
    if(rename)card.title=title(card.seasonNumber);
    card.classification='Secret';card.rarity='Secret Rare';card.rarityGlyph='✦';card.collectionCode=card.collectionCode||'LX26';card.showPower=false;
    if(style){
      Object.assign(card,{mainColor:'#171b2c',borderColor:'#c9d1e4',accent:'#a7c9dc',nameplate:'solid',useTypeColor:false,artworkProfile:'custom'});
      const l=MNC_LAYOUT.editable(card);
      l.background={mode:'gradient',gradient:MNC_FRONT_EFFECTS.gradient({kind:'linear',angle:125,stops:[{at:0,color:'#302449'},{at:.5,color:'#131c2e'},{at:1,color:'#16424a'}]})||MNC_FRONT_EFFECTS.ramp('#302449','#16424a',125)};
      F.centerHeader(card);
    }
    snapshot(card,typeof state!=='undefined'?state:{});return card;
  }
  function shortDate(v){
    const m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m)return clean(v);
    const date=new Date(m[0]+'T00:00:00Z');return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date):clean(v);
  }
  function period(d){const dates=d.rows.map(r=>r.date).filter(Boolean).sort();return dates.length?shortDate(dates[0])+(dates.at(-1)===dates[0]?'':' – '+shortDate(dates.at(-1))):'Season '+d.season;}
  function wrap(ctx,text,width,limit=Infinity){
    let lines=[],line='';for(const word of clean(text).split(/\s+/)){
      const test=line?line+' '+word:word;
      if(line&&ctx.measureText(test).width>width){lines.push(line);line=word;}else line=test;
    }
    if(line)lines.push(line);
    if(lines.length<=limit)return lines;
    const head=lines.slice(0,limit-1),last=lines.slice(limit-1).join(' ');
    let out=last;while(out.length>1&&ctx.measureText(out+'…').width>width)out=out.slice(0,-1);
    return [...head,out+'…'];
  }
  function grid(ctx,c,r,d){
    if(r.w<4||r.h<4)return;ctx.save();
    ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,Math.min(15,r.h*.04));ctx.clip();
    const panel=F.hex(c.seasonPanelColor)?c.seasonPanelColor:'#141a28',opacity=Number.isFinite(c.seasonPanelOpacity)?Math.max(.4,Math.min(1,c.seasonPanelOpacity)):.88;
    ctx.globalAlpha=opacity;ctx.fillStyle=panel;ctx.fillRect(r.x,r.y,r.w,r.h);ctx.globalAlpha=1;
    const ink='#f4f2ec',quiet='#c6cdd9',rows=d.rows,pad=Math.min(16,r.w*.025),x=r.x+pad,w=r.w-pad*2,headingH=Math.min(42,r.h*.10);
    const countW=w*.15,avgW=w*.19,filmW=w-countW-avgW,reviewX=x+filmW+countW/2,avgX=x+w-avgW/2;
    const baseSize=Math.min(17,headingH*.47,w*.035);
    ctx.textBaseline='middle';ctx.font='700 '+baseSize+'px system-ui';ctx.fillStyle=quiet;ctx.textAlign='left';
    ctx.fillText('EPISODE / RATING UNIT',x,r.y+headingH/2,filmW-7);
    ctx.textAlign='center';ctx.fillText('REVIEWS',reviewX,r.y+headingH/2,countW-3);ctx.fillText('AVG /5',avgX,r.y+headingH/2,avgW-3);
    if(!rows.length){ctx.fillStyle=ink;ctx.font='500 '+Math.min(24,w*.04)+'px system-ui';ctx.fillText('Import the episode database to fill this table.',r.x+r.w/2,r.y+r.h/2,w);ctx.restore();return;}
    const noteH=d.marked?Math.min(23,r.h*.045):0,available=r.h-headingH-noteH-6,rowH=available/rows.length;
    // Fit every episode; long titles wrap, and the rating unit sits below it.
    const font=Math.min(24,rowH*.36),unitSize=Math.min(16,rowH*.27);
    rows.forEach((v,i)=>{
      const y=r.y+headingH+i*rowH;
      if(i%2===0){ctx.fillStyle='#ffffff09';ctx.fillRect(r.x,y,r.w,rowH);}
      ctx.fillStyle='#ffffff28';ctx.fillRect(x,y,w,1);
      const name=v.episode+'. '+v.film;
      ctx.textAlign='left';ctx.font='700 '+font+'px system-ui';ctx.fillStyle=ink;
      let rowFont=font,lines=wrap(ctx,name,filmW-10);
      while(lines.length>2&&rowFont>font*.7){
        rowFont-=.5;ctx.font='700 '+rowFont+'px system-ui';lines=wrap(ctx,name,filmW-10);
      }
      const unit=v.unit||'',unitH=unitSize*1.1;
      if(lines.length>1){
        rowFont=Math.min(rowFont,Math.max(5,(rowH-(unit?unitH+5:2)-4)/(2*1.13)));
        ctx.font='700 '+rowFont+'px system-ui';lines=wrap(ctx,name,filmW-10,2);
      }
      const lineH=rowFont*1.13;
      const total=lines.length*lineH+(unit?unitH+3:0);
      let yy=y+(rowH-total)/2+lineH/2;
      for(const line of lines){ctx.fillText(line,x,yy,filmW-10);yy+=lineH;}
      if(unit){ctx.font='500 '+unitSize+'px system-ui';ctx.fillStyle=quiet;ctx.fillText(unit,x,yy-lineH/2+unitH/2+3,filmW-10);}
      ctx.textAlign='center';ctx.font='600 '+Math.min(23,rowH*.42)+'px system-ui';ctx.fillStyle=ink;
      ctx.fillText(v.count?String(v.count):'—',reviewX,y+rowH/2,countW-4);
      const h=Math.min(rowH*.62,39),bW=avgW-12;
      if(v.average!==null){const tint=MNC_MOVIE_DATA.averageTint(v.average);ctx.fillStyle=tint.background;ctx.beginPath();ctx.roundRect(avgX-bW/2,y+(rowH-h)/2,bW,h,Math.min(8,h/4));ctx.fill();ctx.fillStyle=tint.ink;ctx.font='700 '+Math.min(23,h*.64)+'px system-ui';ctx.fillText(v.average.toFixed(2)+(v.marked?'*':''),avgX,y+rowH/2,bW-4);}
      else{ctx.fillStyle=quiet;ctx.fillText('—',avgX,y+rowH/2,bW);}
    });
    if(d.marked){ctx.font='500 '+Math.min(13,noteH*.7)+'px system-ui';ctx.textAlign='left';ctx.fillStyle=quiet;ctx.fillText('* Annotated scores excluded from workbook averages.',x,r.y+r.h-noteH/2-2,w);}
    ctx.restore();
  }
  function addLayers(scene,ctx,c,{foil,recipe}={}){
    const palette=window.MNC_standardPalette(c),ink=palette.ink,accent=palette.accent,d=data(c),layout=MNC_LAYOUT;
    scene.add('background',layout.full(),paint=>layout.background(paint,c,()=>layout.linear(paint,[[0,'#302449'],[.5,'#131c2e'],[1,'#16424a']])));
    MNC_OUTER_BORDER.addLayer(scene,c);
    F.addHeader(scene,ctx,c,{x:54,y:128,ink,quiet:accent,standard:true});
    const titleBox=F.box(c,'title',{x:49,y:135,w:652,h:75});
    scene.add('plate',titleBox,(paint,r)=>{paint.fillStyle='#111725df';paint.beginPath();paint.roundRect(r.x,r.y,r.w,r.h,13);paint.fill();},{adjustBox:true});
    layout.addTitle(scene,ctx,c,titleBox,{size:47,min:22,weight:800,family:'system-ui',color:'#f8f4ed',inset:40,baseline:.32});
    const meta={x:58,y:218,w:634,h:63};
    scene.add('seasonMeta',meta,(paint,r)=>{
      paint.save();paint.fillStyle='#111725b8';paint.beginPath();paint.roundRect(r.x,r.y,r.w,r.h,10);paint.fill();paint.textAlign='center';paint.textBaseline='middle';paint.fillStyle='#f4f2ec';paint.font='600 '+Math.min(21,r.h*.33)+'px system-ui';
      paint.fillText(period(d),r.x+r.w/2,r.y+r.h*.28,r.w);
      paint.fillStyle=accent;paint.font='700 '+Math.min(17,r.h*.3)+'px system-ui';
      paint.fillText(d.rows.length+' FILMS · '+d.reviewCount+' REVIEWS'+(d.full?'':' · PARTIAL / OFFICIAL SCORES'),r.x+r.w/2,r.y+r.h*.75,r.w);paint.restore();
    },{label:'Season information',adjustBox:true,foilText:true});
    const divider=F.characterDivider(c,{x:57,y:1008}),fallback=Math.min(967+F.offset(c,'footer').y,F.attributionBox(c,{x:57,y:1008}).y-8);
    const footerTop=divider?.rect.y??fallback;
    scene.add('seasonGrid',{x:49,y:288,w:652,h:Math.max(200,footerTop-305)},(paint,r)=>grid(paint,c,r,d),{label:'Season film scorecard',adjustBox:true});
    if(!F.addFooterBacking(scene,c))scene.add('footerPanel',{x:43,y:footerTop,w:664,h:1024-footerTop},paint=>{paint.fillStyle='#10141fee';paint.fillRect(43,footerTop,664,1024-footerTop);});
    if(divider)F.addFooterDivider(scene,c,{...divider,color:accent});
    else scene.add('footerLine',{x:52,y:footerTop-3,w:644,h:6},paint=>{paint.strokeStyle=accent;paint.lineWidth=1.5;paint.beginPath();paint.moveTo(52,footerTop);paint.lineTo(696,footerTop);paint.stroke();});
    layout.addCredits(scene,c,{x:57,y:1008,ink});F.addCollection(scene,ctx,c,{x:694,y:1008,ink});
    layout.addIcon(scene,c,ink);layout.addOverlay(scene,c);if(foil)addFoilLayer(scene,c,recipe);
  }
  function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  function button(host,text,fn){const b=el('button',text);b.type='button';b.onclick=fn;host.append(b);return b;}
  function importControl(host,refresh){
    const label=el('label','Import full private scores (JSON / workbook)','label'),file=el('input');file.type='file';file.accept='.json,.xlsm,.xlsx';label.append(file);host.append(label);
    file.onchange=async()=>{if(!file.files[0])return;file.disabled=true;try{await MNC_MOVIE_DATA.importFile(file.files[0]);refresh();}catch(e){alert(e.message);}finally{file.disabled=false;}};
  }
  function renderPanel(host,c,{mutate,refresh,openLayout,openFoil,preview=false}={}){
    host.replaceChildren();const d=data(c),project=state;
    const l=el('label','Season number','label'),select=el('select');l.append(select);host.append(l);
    for(const n of [...new Set([number(c),...seasons(state)])].sort((a,b)=>a-b)){let o=el('option','Season '+n);o.value=n;select.append(o);}select.value=String(d.season);
    select.onchange=()=>mutate(card=>{card.seasonNumber=Number(select.value);card.title=title(card.seasonNumber);delete card.seasonData;snapshot(card,state);});
    host.append(el('p',d.rows.length+' films · '+d.reviewCount+' recorded reviews'+(d.full?' · full private source':' · incomplete/official source — import the full database before printing.'),'muted'));
    if(!preview)importControl(host,()=>{if(project===state&&host.isConnected){mutate(card=>snapshot(card,state));refresh?.();}});
    const bar=el('div','','buttonbar');host.append(bar);
    if(openFoil){
      const ready=MNC_FOIL_IMPRINTS.backgroundReady(c);
      bar.append(el('span',ready?'✓ Holo background applied':'✦ Secret Rare: create a holographic background','muted tiny'));
      button(bar,ready?'Create another Background holo':'Create holo background',openFoil);
    }
    if(openLayout)button(bar,'Resize season grid',openLayout);
    const details=el('details');details.className='inspector-subsection';details.append(el('summary','Episode summary'));
    for(const r of d.rows)details.append(el('p',r.episode+'. '+r.film+' · '+r.count+' reviews · '+(r.average===null?'—':r.average.toFixed(2)+'/5')+(r.unit?' '+r.unit:''),'muted tiny'));
    host.append(details);
    if(!seasons(state).length&&!preview&&!host.dataset.seasonFetchAttempt){host.dataset.seasonFetchAttempt='1';MNC_MOVIE_DATA.refreshPublic().then(()=>{if(project===state&&host.isConnected)refresh?.();}).catch(()=>{});}
  }
  async function choose(defaultNumber=1){
    const dialog=el('dialog','','panel');dialog.style.cssText='width:min(92vw,460px);max-height:80dvh;overflow:auto;padding:18px';
    const h=el('h3','Choose a season'),status=el('p','','muted'),input=el('select');input.id='seasonPicker';input.setAttribute('aria-label','Season');
    const label=el('label','Season','label');label.append(input);const buttons=el('div','','buttonbar');dialog.append(h,status,label);
    let value=null;
    const rebuild=()=>{const selected=Number(input.value)||defaultNumber;input.replaceChildren();for(const n of [...new Set([defaultNumber,...seasons(state)])].sort((a,b)=>a-b)){
      const d=seasonRows(state,n),o=el('option','Season '+n+(d.length?' · '+d.length+' films':''));o.value=n;input.append(o);}
      input.value=String(selected);status.textContent=MNC_MOVIE_DATA.libraryStatus(state);};
    importControl(dialog,rebuild);
    button(buttons,'Create Season card',()=>{value=Number(input.value)||defaultNumber;dialog.close();});button(buttons,'Cancel',()=>dialog.close());dialog.append(buttons);
    document.body.append(dialog);rebuild();dialog.showModal();MNC_MOVIE_DATA.refreshPublic().then(()=>{if(dialog.isConnected)rebuild();}).catch(()=>{});
    return new Promise(resolve=>dialog.addEventListener('close',()=>{dialog.remove();resolve(value);},{once:true}));
  }
  return {number,title,seasons,seasonRows,data,snapshot,init,addLayers,renderPanel,choose};
})();
