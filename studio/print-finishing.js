'use strict';
// Print-only processing. Saved cards, source art, the foil editor and PNG
// exports never pass through these functions.
(() => {
  const DEFAULTS=Object.freeze({
    enabled:true,luminosity:3,saturation:2,contrast:2,backs:false,
    edgeMarks:true,edgeInset:0.10,cornerMarks:true
  });
  const bounded=(value,fallback,min,max)=>{
    if(value===null||value===''||typeof value==='boolean')return fallback;
    const n=Number(value);
    return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  };
  function settings(project) {
    const s=project?.printFinishing||{};
    return {
      enabled:s.enabled!==false,
      luminosity:bounded(s.luminosity,3,-15,15),
      saturation:bounded(s.saturation,2,-15,15),
      contrast:bounded(s.contrast,2,-15,15),
      backs:s.backs===true,
      edgeMarks:s.edgeMarks!==false,
      edgeInset:bounded(s.edgeInset,0.10,0.08,0.25),
      cornerMarks:s.cornerMarks!==false
    };
  }
  function effective(s,project,back) {
    return s.enabled&&(!back||(s.backs&&project?.backMode!=='calibration'))&&
      !!(s.luminosity||s.saturation||s.contrast);
  }
  // Saturation and contrast are relative changes around neutral grey. Positive
  // luminosity is a small lift toward paper white, not a multiply that leaves
  // black at zero. Compute the combined matrix once and clamp only at output.
  function adjustPixels(data,s) {
    const light=s.luminosity/100, sat=1+s.saturation/100, contrast=1+s.contrast/100;
    const scale=1-Math.abs(light);
    const common=contrast*scale, colour=sat*common, grey=(1-sat)*common;
    const offset=127.5*(1-contrast)*scale+255*Math.max(0,light);
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2];
      const neutral=(.2126*r+.7152*g+.0722*b)*grey+offset;
      data[i]=r*colour+neutral;
      data[i+1]=g*colour+neutral;
      data[i+2]=b*colour+neutral;
      // Alpha is intentionally unchanged.
    }
    return data;
  }
  function correct(source,project,back=false){
    const s=settings(project);
    if(!source||!effective(s,project,back))return source;
    const cv=document.createElement('canvas');
    cv.width=source.width;cv.height=source.height;
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0);
    const im=ctx.getImageData(0,0,cv.width,cv.height);
    adjustPixels(im.data,s);
    ctx.putImageData(im,0,0);
    return cv;
  }

  const GROUP_STYLES=Object.freeze({
    trim:{rgb:[.19,.24,.30],width:.32},
    edge:{rgb:[.12,.16,.20],width:.48},
    white:{rgb:[1,1,1],width:.85},
    corner:{rgb:[0,0,0],width:.32}
  });
  function unique(values) {
    return Array.from(new Set(values.map(v=>Number(v.toFixed(4))))).sort((a,b)=>a-b);
  }
  // All coordinates are PDF points measured from the top-left of a Letter
  // sheet. Reuse the existing trim rectangles, never the bleed or padded art.
  function guides({project,back,slit,refs,slot,width,height,trim=[]}){
    const s=settings(project);
    const groups=[{...GROUP_STYLES.trim,segments:trim}];
    if(back||(!s.edgeMarks&&!s.cornerMarks)||!refs.some(Boolean))return groups;
    const rects=Array.from({length:8},(_,i)=>slot(i));
    const active=slit?rects:rects.filter((_,i)=>!!refs[i]);
    if(s.edgeMarks){
      const x0=Math.min(...rects.map(r=>r.x)),x1=Math.max(...rects.map(r=>r.x+r.w));
      const y0=Math.min(...rects.map(r=>r.top)),y1=Math.max(...rects.map(r=>r.top+r.h));
      const xs=unique(active.flatMap(r=>[r.x,r.x+r.w]));
      const ys=unique(active.flatMap(r=>[r.top,r.top+r.h]));
      const inset=s.edgeInset*72, e=[];
      // Reserve a narrow band for the sheet title/footer; the inner legacy
      // trim ticks remain as a second alignment point. Longer outer side
      // ticks are useful even if a printer clips the first few points.
      const topEnd=Math.min(24,y0-1.5),bottomEnd=Math.max(height-24,y1+1.5);
      const leftEnd=x0-1.5,rightEnd=x1+1.5;
      for(const x of xs){
        if(topEnd-inset>=1)e.push([x,inset,x,topEnd]);
        if(height-inset-bottomEnd>=1)e.push([x,bottomEnd,x,height-inset]);
      }
      for(const y of ys){
        if(leftEnd-inset>=1)e.push([inset,y,leftEnd,y]);
        if(width-inset-rightEnd>=1)e.push([rightEnd,y,width-inset,y]);
      }
      if(e.length)groups.push({...GROUP_STYLES.edge,segments:e});
    }
    if(s.cornerMarks){
      const points=new Map(),crosses=[];
      for(const r of active)for(const x of [r.x,r.x+r.w])for(const y of [r.top,r.top+r.h])
        points.set(x.toFixed(4)+'|'+y.toFixed(4),[x,y]);
      // Each arm is 3 pt (~1.06 mm). Both thin strokes fit in the waste
      // of a correctly centred 3 mm or larger corner rounder.
      for(const [x,y] of points.values()){
        crosses.push([x-3,y,x+3,y],[x,y-3,x,y+3]);
      }
      if(crosses.length){
        groups.push({...GROUP_STYLES.white,segments:crosses});
        groups.push({...GROUP_STYLES.corner,segments:crosses});
      }
    }
    return groups;
  }
  function labelPositions(project,back,height){
    return !back&&settings(project).edgeMarks?
      {heading:33,foot:height-27}:{heading:24,foot:height-19};
  }
  function drawGuides(ctx,groups){
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap='butt';
    for(const group of groups){
      if(!group.segments.length)continue;
      ctx.strokeStyle='rgb('+group.rgb.map(n=>Math.round(n*255)).join(',')+')';
      ctx.lineWidth=group.width;
      ctx.beginPath();
      for(const [x0,y0,x1,y1] of group.segments){ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);}
      ctx.stroke();
    }
    ctx.restore();
  }
  const ids={
    enabled:'printFinishEnabled',luminosity:'printLuminosity',
    saturation:'printSaturation',contrast:'printContrast',backs:'printFinishBacks',
    edgeMarks:'printEdgeMarks',edgeInset:'printEdgeInset',cornerMarks:'printCornerMarks'
  };
  const booleans=new Set(['enabled','backs','edgeMarks','cornerMarks']);
  function sync(project){
    const s=settings(project);
    for(const [key,id] of Object.entries(ids)){
      const input=document.getElementById(id);
      if(!input)continue;
      if(booleans.has(key))input.checked=s[key];else input.value=String(s[key]);
      if(['luminosity','saturation','contrast','backs'].includes(key))input.disabled=!s.enabled;
      if(key==='edgeInset')input.disabled=!s.edgeMarks;
    }
  }
  function bind(getProject,saveAndRefresh) {
    for(const [key,id] of Object.entries(ids)){
      const input=document.getElementById(id);
      if(!input)throw new Error('Missing print-finishing control: '+id);
      input.addEventListener('change',()=>{
        const project=getProject(),old=settings(project);
        const value=booleans.has(key)?input.checked:input.valueAsNumber;
        project.printFinishing=settings({printFinishing:{...old,[key]:typeof value==='number'&&!Number.isFinite(value)?old[key]:value}});
        sync(project);
        saveAndRefresh();
      });
    }
    document.getElementById('printFinishReset').addEventListener('click',()=>{
      const project=getProject();
      project.printFinishing={...DEFAULTS};
      sync(project);
      saveAndRefresh();
    });
    sync(getProject());
  }
  globalThis.MNC_PRINT_FINISH=Object.freeze({settings,effective,adjustPixels,correct,guides,labelPositions,drawGuides,sync,bind});
})();
