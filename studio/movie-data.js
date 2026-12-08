'use strict';
/* Movie data stays in a project or private local dataset. No private records are bundled on Pages. */
globalThis.MNC_MOVIE_DATA=(()=>{
 const definitions=[
 ['movieFilm','Film details',['film','year','runtime','director','genre'],19],
 ['movieEpisode','Episode information',['season','episode','week','date','picker'],22],
 ['movieAverage','MNC average score',['mncAverage','groupAverage','totalUnits'],35],
 ['movieExternal','External scores',['imdb','rtCritics','rtAudience','metacritic','metaUser','criticBenchmark'],18],
 ['movieMembers','Individual member ratings',['memberRatings'],17],
 ['movieAnalytics','Score analytics',['criticDifference','minRating','maxRating','stdDev','groupEfficiency','jupieVotes'],17],
 ['movieUnit','Unit of Measure',['ratingUnit'],18],
 ['movieAwards','Awards & recognition',['awards'],19],
 ['movieTrivia','Trivia',['triviaQuestion','triviaWinner'],17],
 ['movieRule','Special rule',[],18],
 ['movieScoreGrid','Score grid',['mncAverage','criticBenchmark','imdb','rtCritics','rtAudience','metacritic'],28],
 ['movieMarks','Movie symbols',['awards'],22],
 ['movieCustom1','Custom group 1',[],18],
 ['movieCustom2','Custom group 2',[],18],
 ['movieCustom3','Custom group 3',[],18],
 ['movieCustom4','Custom group 4',[],18],
 ['movieCustom5','Custom group 5',[],18],
 ['movieCustom6','Custom group 6',[],18],
 ['movieCustom7','Custom group 7',[],18],
 ['movieCustom8','Custom group 8',[],18]
 ].map(([id,label,fields,size])=>({id,label,fields,size}));
 const names={film:'Film title',year:'Release year',runtime:'Runtime (minutes)',director:'Director',producer:'Producer',writer:'Writer',cinematographer:'Cinematographer',composer:'Composer',studio:'Production studio',cast:'Principal cast',genre:'Genre / category',season:'Season',episode:'Episode',week:'Week',date:'Episode date',picker:'Picked by',mncAverage:'MNC average / 5',groupAverage:'Group average / 5',totalUnits:'Total rating units',imdb:'IMDb / 10',rtCritics:'RT critics (%)',rtAudience:'RT audience (%)',metacritic:'Metacritic / 100',metaUser:'Metacritic user / 10',criticBenchmark:'Critic benchmark / 5',memberRatings:'Member ratings (Name: score, one per line)',criticDifference:'Difference from critics',minRating:'Minimum score',maxRating:'Maximum score',stdDev:'Standard deviation',groupEfficiency:'Group efficiency',jupieVotes:'Jupie votes',ratingUnit:'Unit of Measure',awards:'Awards (one per line)',triviaQuestion:'Trivia question',triviaWinner:'Trivia winner'};
 const productionFields=[{"key":"director","label":"Director","short":"DIR.","id":"movieCreditDirector"},{"key":"producer","label":"Producer","short":"PROD.","id":"movieCreditProducer"},{"key":"writer","label":"Writer","short":"WRITTEN BY","id":"movieCreditWriter"},{"key":"cinematographer","label":"Cinematographer","short":"DP","id":"movieCreditCinematographer"},{"key":"composer","label":"Composer","short":"MUSIC","id":"movieCreditComposer"},{"key":"studio","label":"Production studio","short":"STUDIO","id":"movieCreditStudio"},{"key":"cast","label":"Principal cast","short":"CAST","id":"movieCreditCast"}];
 function normalizeCredits(v){
   if(!v||typeof v!=='object')return undefined;
   return {mode:['production','combined','original'].includes(v.mode)?v.mode:'production',visible:productionFields.filter(x=>(Array.isArray(v.visible)?v.visible:['director','producer','writer']).includes(x.key)).map(x=>x.key),labels:v.labels!==false};
 }
 function creditSettings(c){
   return normalizeCredits(MNC_FRONT.effective(c).movieCredits)||normalizeCredits({mode:active(c)?'production':'original'});
 }
 function editCredits(c,fn){const next=creditSettings(c);fn(next);MNC_FRONT.editable(c).movieCredits=normalizeCredits(next);}
 function creditRows(c){
   if(c.family!=='Movie')return [];
   const d=creditSettings(c),v=values(c);
   if(d.mode==='original')return [];
   return productionFields.filter(x=>d.visible.includes(x.key)&&v[x.key]).map(x=>({id:x.id,name:v[x.key],label:d.labels?x.short:''}));
 }
 const keys=Object.keys(names),long=new Set(['memberRatings','ratingUnit','awards','triviaQuestion']);
 const collector=['movieFilm','movieEpisode','movieAverage','movieExternal','movieUnit','movieAwards','movieRule'];
 const customIds=["movieCustom1","movieCustom2","movieCustom3","movieCustom4","movieCustom5","movieCustom6","movieCustom7","movieCustom8"];
 const scorecard=['movieEpisode','movieMembers','movieExternal','movieAwards'];
 function parseMemberScore(raw){
   if(raw===null||raw===undefined||String(raw).trim()==='')return null;
   const m=String(raw).trim().match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(\*+)?$/);
   if(!m)return null;
   const score=Number(m[1]);
   return score>=0&&score<=5&&Number.isFinite(score)?{score,mark:m[2]||''}:null;
 }
 const markedScore=raw=>{const v=parseMemberScore(raw);return v?String(v.score)+v.mark:'';};
 const clean=(v,max=500)=>typeof v==='string'||typeof v==='number'?String(v).trim().slice(0,max):'';
 const key=v=>clean(v).toLowerCase().replace(/^the\s+/,'').replace(/\s*\(\d{4}\)$/,'').replace(/[^a-z0-9]/g,'');
 const color=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'';
 const n=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
 const clone=v=>JSON.parse(JSON.stringify(v));
 function normalizeDesign(v){
   if(!v||typeof v!=='object')return undefined;
   const variant=['archive','scorecard'].includes(v.variant)?v.variant:'collector',blocks={},custom={};
   for(const id of customIds){const x=v.custom?.[id];if(x&&typeof x==='object')custom[id]={fields:keys.filter(k=>Array.isArray(x.fields)&&x.fields.includes(k)),labels:x.labels!==false};}
   for(const {id} of definitions){const x=v.blocks?.[id];if(x)blocks[id]={background:color(x.background),opacity:n(x.opacity,.18,0,1),border:color(x.border),width:n(x.width,0,0,12),padding:n(x.padding,6,0,25),heading:x.heading!==false,headingText:typeof x.headingText==='string'?clean(x.headingText,80):undefined};}
   return {enabled:v.enabled!==false,variant,scorecardRevision:[2,3,4].includes(v.scorecardRevision)?v.scorecardRevision:1,scorecardLayout:normalizeScorecardLayout(v.scorecardLayout),visible:definitions.filter(d=>(variant!=='scorecard'||d.id!=='movieScoreGrid')&&(!customIds.includes(d.id)||custom[d.id])&&(Array.isArray(v.visible)?v.visible:variant==='archive'?definitions.map(d=>d.id).filter(id=>!customIds.includes(id)&&!['movieScoreGrid','movieMarks'].includes(id)):variant==='scorecard'?scorecard:collector).includes(d.id)).map(d=>d.id),blocks,custom,marks:{jupie:v.marks?.jupie!==false,cult:v.marks?.cult!==false,award:v.marks?.award!==false,access:v.marks?.access!==false},memberMode:['bars','segments','table'].includes(v.memberMode)?v.memberMode:variant==='scorecard'?'segments':'table'};
 }
 const design=c=>normalizeDesign(MNC_FRONT.effective(c).movieDataDesign);
 const blockDefs=d=>definitions.filter(x=>!customIds.includes(x.id)||d?.custom?.[x.id]).map(x=>({...x,fields:d?.custom?.[x.id]?.fields||x.fields,label:d?.blocks?.[x.id]?.headingText||x.label}));
 function normalizeScorecardLayout(v){return {episodeHeight:n(v?.episodeHeight,66,26,180),gridWidth:n(v?.gridWidth,94,65,100),cellGap:n(v?.cellGap,2,0,12),cellFill:n(v?.cellFill,.84,.4,.98)};}
 function setScorecardLayout(c,patch){editDesign(c,d=>{d.scorecardLayout=normalizeScorecardLayout({...d.scorecardLayout,...patch});});if(Object.hasOwn(patch,'episodeHeight')){const e=MNC_LAYOUT.get(c,'movieEpisode');if(e){delete e.h;MNC_LAYOUT.cleanLayer(c,'movieEpisode');}}}
 function createGroup(c){const d=design(c),id=customIds.find(k=>!d?.custom?.[k]);if(!id)throw Error('Eight custom groups are already in use.');editDesign(c,x=>{x.custom[id]={fields:['film'],labels:true};x.visible.push(id);});return id;}
 const active=c=>c?.family==='Movie'&&c.template==='Standard'&&design(c)?.enabled===true;
 function editDesign(c,fn){const d=design(c)||normalizeDesign({});fn(d);MNC_FRONT.editable(c).movieDataDesign=normalizeDesign(d);}

 // A full private workbook/JSON is distinct from the official-scorer subset.
 // This metadata travels with linked records; no private rows ship with Pages.
 const coverage=raw=>['all','official','unknown'].includes(raw?.reviewerCoverage)?raw.reviewerCoverage:/\bworkbook\b|cached mnc and jupies/i.test((typeof raw?.source==='string'?raw.source:raw?.sourceName)||'')?'all':/public database/i.test((typeof raw?.source==='string'?raw.source:raw?.sourceName)||'')?'official':'unknown';
 const scoreFields=new Set(['memberRatings','mncAverage','groupAverage','totalUnits','ratingUnit','criticDifference','minRating','maxRating','stdDev','groupEfficiency']);
 function aliases(raw){
   return Object.fromEntries(Object.entries(raw?.reviewerAliases||{}).slice(0,100).filter(([a,b])=>clean(a)&&clean(b)).map(([a,b])=>[clean(a,100),clean(b,100)]));
 }
 function displayReviewer(name,mapping={}){
   const a=clean(name,100);return Object.hasOwn(mapping,a)?mapping[a]:a;
 }
 function normalizedScores(text,mapping={}){
   // Use exact alias mappings; distinct people are never fuzzy-matched.
   return memberScoreRows(clean(text,4000).split(/\n/)).map(row=>displayReviewer(row.name,mapping)+': '+String(row.score)+row.mark).join('\n');
 }
 function sanitize(row,scope='unknown',mapping={}){
   const out=Object.fromEntries(keys.map(k=>[k,clean(row?.[k],long.has(k)?4000:500)]));
   out.reviewerCoverage=['all','official','unknown'].includes(row?.reviewerCoverage)?row.reviewerCoverage:scope;
   out.memberRatings=normalizedScores(out.memberRatings,mapping);
   return out;
 }
 function normalizeLibrary(raw){
   if(raw?.format!=='mnc-movie-episodes'||!Array.isArray(raw.episodes)||!raw.episodes.length||raw.episodes.length>5000)throw Error('Choose a valid MNC episode database JSON.');
   const scope=coverage(raw),mapping=aliases(raw);
   const episodes=raw.episodes.map(row=>sanitize(row,scope,mapping)),ids=new Set();
   for(const row of episodes){if(!/^\d+$/.test(row.episode)||!row.film||ids.has(row.episode))throw Error('Episode IDs must be unique numbers and each film must have a title.');ids.add(row.episode);}
   return {format:'mnc-movie-episodes',version:1,source:clean(raw.source),reviewerCoverage:scope,reviewerAliases:mapping,revision:Number.isSafeInteger(raw.revision)?raw.revision:0,importedAt:clean(raw.importedAt,40),episodes:episodes.sort((a,b)=>Number(a.episode)-Number(b.episode))};
 }
 const PUBLIC_URL='https://flarnrules.github.io/mnc-db/versions/v2-season-28/data/actor-data.json';
 let publicLibrary=null,publicRequest=null,publicError='',mergedCache=null,publicAliases={};
 const privateCacheKey='mnc-private-movie-episodes-v1';
 let cachedPrivate=null,cacheRead=false,privateCacheWarning='';
 const normalizedLibraries=new WeakMap();
 const uniqueNames=rows=>[...new Set((Array.isArray(rows)?rows:[]).map(x=>clean(x?.name)).filter(Boolean))].join(', ');
 function fromPublic(raw){
   if(!Array.isArray(raw?.films)||!raw.films.length||raw.films.length>5000)throw Error('Unexpected MNC database format.');
   const mapped={};for(const f of raw.films)for(const r of Array.isArray(f.scores)?f.scores:[]){const raw=clean(r.scorer,100),shown=clean(r.display,100);if(raw&&shown&&raw!==shown)mapped[raw]=shown;}
   publicAliases=Object.fromEntries(Object.entries(mapped));
   const episodes=raw.films.map(f=>{
     const i=f.industry||{},writers=Array.isArray(i.writers)?i.writers:[],producers=Array.isArray(i.producers)?i.producers:[];
     const principal=Array.isArray(f.cast)?f.cast.filter(x=>Number(x.order)>0&&Number(x.order)<=5).sort((a,b)=>a.order-b.order):[];
     const preferred=(rows,jobs)=>{const selected=rows.filter(x=>jobs.includes(String(x.job||'').toLowerCase()));return uniqueNames(selected.length?selected:rows);};
     return {episode:f.episode,film:f.title,year:f.year,date:f.date,season:f.season,week:f.week,picker:f.chooser,mncAverage:f.status==='planned'?'':f.rating,
       director:uniqueNames(i.directors),producer:preferred(producers,['producer','co-producer']),writer:preferred(writers,['screenplay','writer','screenwriter','written by']),
       studio:uniqueNames(i.studios),cast:uniqueNames(principal),memberRatings:f.status==='planned'?'':(Array.isArray(f.scores)?f.scores:[]).filter(x=>parseMemberScore(x.value)&&clean(x.display||x.scorer)).map(x=>clean(x.display||x.scorer)+': '+markedScore(x.value)).join('\n')};
   });
   return normalizeLibrary({format:'mnc-movie-episodes',source:'MNC public database · v2-season-28',reviewerCoverage:'official',reviewerAliases:publicAliases,episodes});
 }

 function safeLibrary(raw){
   if(!raw||typeof raw!=='object')return null;
   if(normalizedLibraries.has(raw))return normalizedLibraries.get(raw);
   let v=null;try{v=normalizeLibrary(raw);}catch{}
   normalizedLibraries.set(raw,v);return v;
 }
 function readPrivateCache(){
   if(!cacheRead){cacheRead=true;try{const raw=globalThis.localStorage?.getItem(privateCacheKey);if(raw)cachedPrivate=normalizeLibrary(JSON.parse(raw));}catch{}}
   return cachedPrivate;
 }
 function compatible(a,b){
   return a&&b&&key(a.film)===key(b.film)&&(!a.year||!b.year||a.year===b.year);
 }
 function mergeLibraries(local,pub){
   if(!local?.episodes?.length)return pub||{episodes:[],source:'',reviewerCoverage:'unknown',reviewerAliases:{}};
   if(!pub?.episodes?.length)return local;
   const rows=new Map(pub.episodes.map(x=>[x.episode,x]));
   for(const row of local.episodes){
     const other=rows.get(row.episode);
     if(!compatible(row,other)){rows.set(row.episode,row);continue;}
     // Score coverage takes priority over a newer incomplete/public snapshot.
     const scoreRow=coverage(row)==='all'||coverage(other)!=='all'?row:other;
     rows.set(row.episode,{...Object.fromEntries(keys.map(k=>[k,scoreFields.has(k)?scoreRow[k]||'':row[k]||other[k]||''])),reviewerCoverage:coverage(scoreRow)});
   }
   const mapping={...aliases(pub),...aliases(local)};
   return {format:'mnc-movie-episodes',version:1,source:local.source||pub.source,reviewerCoverage:[...rows.values()].some(r=>coverage(r)==='all')?'all':coverage(local),reviewerAliases:mapping,revision:Math.max(local.revision||0,pub.revision||0),episodes:[...rows.values()].sort((a,b)=>Number(a.episode)-Number(b.episode))};
 }
 function library(p){
   // Prefer explicit private imports and newer corrected datasets; incomplete
   // records can fill production metadata but never replace complete scores.
   const bundled=safeLibrary(globalThis.MNC_MOVIE_EPISODES_LOCAL),project=safeLibrary(p?.movieEpisodeLibrary),cache=readPrivateCache();
   if(mergedCache?.bundled===bundled&&mergedCache?.project===project&&mergedCache?.cache===cache&&mergedCache?.pub===publicLibrary)return mergedCache.value;
   const inputs=[bundled,project,cache].filter(Boolean).sort((a,b)=>{
     const time=x=>Date.parse(x.importedAt)||0;
     return time(a)-time(b)||(a.revision||0)-(b.revision||0);
   });
   let value=publicLibrary;
   for(const data of inputs)value=mergeLibraries(data,value);
   value=value||{episodes:[],source:'',reviewerCoverage:'unknown',reviewerAliases:{}};
   mergedCache={bundled,project,cache,pub:publicLibrary,value};return value;
 }
 function libraryStatus(p){
   const lib=library(p),complete=lib.episodes.filter(r=>coverage(r)==='all').length;
   return complete?complete+' episodes with complete private reviewer data (on this device).'+(privateCacheWarning?' '+privateCacheWarning:''):lib.episodes.length?'Public records only — import the full workbook or private episode JSON to include hidden critics, units and external ratings.':'Import your private episode database or choose from the public records when they load.';
 }
 async function refreshPublic(force=false){
   if(publicRequest)return publicRequest;if(publicLibrary&&!force)return publicLibrary;
   publicError='';
   publicRequest=(async()=>{const response=await fetch(PUBLIC_URL,{cache:force?'no-cache':'default'});if(!response.ok)throw Error('MNC database HTTP '+response.status);
     const length=Number(response.headers.get('content-length'));if(length>25000000)throw Error('MNC database file too large.');
     const body=await response.text();if(body.length>25000000)throw Error('MNC database file too large.');
     publicLibrary=fromPublic(JSON.parse(body));mergedCache=null;return publicLibrary;
   })();
   try{return await publicRequest;}catch(e){publicError=e.message||'Public database unavailable';throw e;}finally{publicRequest=null;}
 }
 function compatibleRecord(c,rows){
   const src=c.movieData?.source||{},ep=clean(src.episode||c.episode),film=key(src.film||c.film||c.title);
   const yr=clean(src.year||String(c.film||c.title||'').match(/\((\d{4})\)\s*$/)?.[1]);
   const match=row=>key(row.film)===film&&(!yr||!row.year||String(row.year)===yr);
   if(ep){return rows.find(row=>String(row.episode)===ep&&(!film||match(row)))||null;}
   const matches=rows.filter(match);return matches.length===1?matches[0]:null;
 }
 function findRecord(c,p){return compatibleRecord(c,library(p).episodes||[]);}

 function scoreSource(c){
   const p=typeof state!=='undefined'?state:{};
   const lib=library(p),src=c.movieData?.source;
   const row=compatibleRecord(c,lib.episodes);
   const snapshot=src?sanitize(src,coverage(c.movieData),lib.reviewerAliases):null;
   const chosen=coverage(row)==='all'?row:coverage(snapshot)==='all'?snapshot:row||snapshot;
   return {lib,row,snapshot,chosen,scope:coverage(chosen)};
 }
 function values(c){
   const o=c.movieData?.overrides||{},fallback={film:c.film||c.title,episode:c.episode,picker:c.picker};
   const {lib,row,snapshot,chosen,scope}=scoreSource(c);
   const mapping={...publicAliases,...lib.reviewerAliases};
   const output=Object.fromEntries(keys.map(k=>{
     let value;
     if(Object.hasOwn(o,k))value=o[k];
     else if(scoreFields.has(k)&&chosen&&(scope==='all'||k==='memberRatings'))value=chosen[k];
     else value=row?.[k]||snapshot?.[k]||fallback[k];
     return [k,clean(value,long.has(k)?4000:500)];
   }));
   output.memberRatings=normalizedScores(output.memberRatings,mapping);
   // Manual score edits should not leave a stale database average alongside
   // a different list. Annotated cells retain their mark and the workbook's
   // numeric-only average policy, unless the user explicitly sets an average.
   if(Object.hasOwn(o,'memberRatings')&&!Object.hasOwn(o,'mncAverage')){
     const numeric=memberScoreRows(output.memberRatings.split(/\n/)).filter(r=>!r.mark);
     output.mncAverage=numeric.length?String(numeric.reduce((s,r)=>s+r.score,0)/numeric.length):'';
   }
   return output;
 }
 function scoreStatus(c){
   const {scope}=scoreSource(c),o=c.movieData?.overrides||{},v=values(c);
   const rows=memberScoreRows(v.memberRatings.split(/\n/)),manual=Object.hasOwn(o,'memberRatings')||Object.hasOwn(o,'mncAverage');
   return {scope,manual,count:rows.length,external:externalRows(v).length,unit:v.ratingUnit};
 }
 function resetScores(c){
   const o={...c.movieData?.overrides};
   for(const k of ['memberRatings','mncAverage','groupAverage','totalUnits'])delete o[k];
   editCardFields(c,{movieData:{...c.movieData,version:1,overrides:o}});
 }
 function link(c,row,sourceName){
   const source=sanitize(row,coverage({sourceName}));
   if(c.movieData?.source?.episode===source.episode){
     const old=c.movieData.source,keep=coverage(old)==='all'&&coverage(source)!=='all';
     for(const k of keys)if(scoreFields.has(k)){if(keep)source[k]=old[k]||'';}else if(!source[k]&&old[k])source[k]=old[k];
     if(keep)source.reviewerCoverage='all';
   }
   editCardFields(c,{movieData:{version:1,source,sourceName:clean(sourceName),overrides:{...c.movieData?.overrides}},film:source.film+(source.year?' ('+source.year+')':''),episode:source.episode,picker:source.picker});
   if(c.movieAutoTitle||!c.title||c.title==='Untitled'){editCardFields(c,{title:c.film});delete c.movieAutoTitle;}
 }
 function override(c,k,v){if(keys.includes(k))editCardFields(c,{movieData:{...c.movieData,version:1,overrides:{...c.movieData?.overrides,[k]:clean(v,long.has(k)?4000:500)}}});}
 function resetField(c,k){const o={...c.movieData?.overrides};delete o[k];editCardFields(c,{movieData:{...c.movieData,version:1,overrides:o}});}
 function applyPreset(c,variant,p){
   if(c.family!=='Movie')return;
   variant=['archive','scorecard'].includes(variant)?variant:'collector';
   if(!c.movieLayoutBackup)c.movieLayoutBackup={template:c.template,artWindow:clone(c.artWindow||null),artworkProfile:c.artworkProfile??null,layoutDesign:clone(c.layoutDesign||null),plateHeight:c.frontLayout?.plateHeight??null,oldDesign:clone(c.frontLayout?.movieDataDesign||null)};
   c.template='Standard';if(variant==='scorecard')c.artworkProfile='custom';c.artWindow={x:.07,y:.14,w:.86,h:variant==='archive'?.23:variant==='scorecard'?.225:.32};
   const layout=MNC_LAYOUT.editable(c);
   for(const id of ['art','plate','title','copyRule',...definitions.map(d=>d.id)]){const e=layout.layers[id];if(e){for(const k of ['x','y','w','h','hidden'])delete e[k];MNC_LAYOUT.cleanLayer(c,id);}}
   layout.artFlow=0;delete layout.contentTop;delete layout.followArt;
   MNC_FRONT.editable(c).plateHeight=66;
   const old=design(c);MNC_FRONT.editable(c).movieDataDesign=normalizeDesign({variant,scorecardRevision:variant==='scorecard'?4:1,scorecardLayout:old?.scorecardLayout,blocks:old?.blocks,custom:old?.custom,marks:old?.marks,memberMode:variant==='scorecard'?'segments':old?.memberMode,visible:[...(variant==='scorecard'?scorecard:variant==='archive'?definitions.filter(d=>!customIds.includes(d.id)&&!['movieScoreGrid','movieMarks'].includes(d.id)).map(d=>d.id):collector),...(old?.visible||[]).filter(id=>customIds.includes(id))]});
   if(!c.movieData?.source){const row=findRecord(c,p);if(row)link(c,row,library(p).source);}
 }
 function upgradeScorecard(c){
   if(c.family!=='Movie')return false;
   // Preserve a private undo snapshot of exactly the design being upgraded.
   if(!c.movieScorecardRevisionBackup)c.movieScorecardRevisionBackup={template:c.template,artWindow:clone(c.artWindow||null),
     artworkProfile:c.artworkProfile??null,layoutDesign:clone(c.layoutDesign||null),frontLayout:clone(c.frontLayout||null),headerAlignment:MNC_FRONT.effective(c).headerAlignment||''};
   applyPreset(c,'scorecard',typeof state!=='undefined'?state:{});
   return true;
 }
 function undoScorecardUpgrade(c){
   const b=c.movieScorecardRevisionBackup;if(!b)return;
   for(const k of ['template','artWindow','artworkProfile','layoutDesign','frontLayout']){if(b[k]===null||b[k]===undefined)delete c[k];else c[k]=clone(b[k]);}
   delete c.movieScorecardRevisionBackup;
 }
 function restoreLayout(c){const b=c.movieLayoutBackup;if(!b){editDesign(c,d=>d.enabled=false);return;}
 c.template=b.template;if(Object.hasOwn(b,'artworkProfile')){if(b.artworkProfile===null)delete c.artworkProfile;else c.artworkProfile=b.artworkProfile;}if(b.artWindow)c.artWindow=clone(b.artWindow);else delete c.artWindow;if(b.layoutDesign)c.layoutDesign=clone(b.layoutDesign);else delete c.layoutDesign;
 const f=MNC_FRONT.editable(c);if(b.plateHeight===null)delete f.plateHeight;else f.plateHeight=b.plateHeight;f.movieDataDesign=b.oldDesign||normalizeDesign({enabled:false});delete c.movieLayoutBackup;}
 const join=(...s)=>s.filter(Boolean).join(' · '),pre=(p,v)=>v?p+v:'',suf=(v,s)=>v?v+s:'';
 const displayNum=v=>v!==''&&Number.isFinite(Number(v))?String(Math.round((Number(v)+Number.EPSILON)*100)/100):v;
 const displayKeys=['mncAverage','groupAverage','criticBenchmark','criticDifference','groupEfficiency','minRating','maxRating','stdDev','totalUnits','imdb','metaUser','jupieVotes','rtCritics','rtAudience','metacritic'];
 function content(c,id,v=values(c)){
   v={...v};for(const k of displayKeys)v[k]=displayNum(v[k]||'');
   const d=design(c);
   if(customIds.includes(id))return (d?.custom?.[id]?.fields||[]).filter(k=>v[k]).map(k=>(d.custom[id].labels?names[k].replace(/ \(.+\)$/,'')+': ':'')+v[k]);
   switch(id){
   case 'movieFilm':return [join(v.year,suf(v.runtime,' min'),v.genre),creditRows(c).some(r=>r.id==='movieCreditDirector')?'':pre('Dir. ',v.director)].filter(Boolean);
   case 'movieEpisode':return [join(pre('S',v.season),pre('EP ',v.episode),pre('WK ',v.week)),join(v.date,pre('Pick: ',v.picker))].filter(Boolean);
   case 'movieAverage':return v.mncAverage?[suf(v.mncAverage,'/5'),join(v.groupAverage?'Group '+v.groupAverage+'/5':'',suf(v.totalUnits,' units'))].filter(Boolean):[join(v.groupAverage?'Group '+v.groupAverage+'/5':'',suf(v.totalUnits,' units'))].filter(Boolean);
   case 'movieExternal':if(d?.variant==='scorecard'&&d.scorecardRevision>=2)return externalRows(v).map(row=>row.label+' '+row.score);return [join(v.imdb?'IMDb '+v.imdb+'/10':'',v.criticBenchmark?'Critics '+v.criticBenchmark+'/5':''),join(pre('RT ',suf(v.rtCritics,'%')),pre('Aud ',suf(v.rtAudience,'%'))),join(pre('Meta ',suf(v.metacritic,'/100')),pre('User ',suf(v.metaUser,'/10')))].filter(Boolean);
   case 'movieMembers':return memberScoreRows(v.memberRatings.split(/\n/)).map(row=>row.name+': '+displayNum(row.score)+row.mark);
   case 'movieAnalytics':return [join(pre('Δ critics ',v.criticDifference),v.minRating&&v.maxRating?'Range '+v.minRating+'–'+v.maxRating:''),join(pre('SD ',v.stdDev),pre('Eff. ',v.groupEfficiency),pre('Jupie votes ',v.jupieVotes))].filter(Boolean);
   case 'movieUnit':return v.ratingUnit?[v.ratingUnit.trim().replace(/^\p{L}/u,m=>m.toUpperCase())]:[];
   case 'movieAwards':return v.awards.split(/\n/).map(s=>s.trim()).filter(Boolean);
   case 'movieTrivia':return [v.triviaQuestion,pre('Winner: ',v.triviaWinner)].filter(Boolean);
   case 'movieScoreGrid':return ['mncAverage','criticBenchmark','imdb','rtCritics','rtAudience','metacritic'].filter(k=>v[k]).map(k=>v[k]);
   case 'movieMarks':return marks(c).map(x=>x.label);
   case 'movieRule':return c.showPower!==false?[clean(c.ruleTitle),clean(c.ruleText||c.effectText,4000)].filter(Boolean):[];
   default:return [];
   }
 }
 function marks(c){const d=design(c),a=values(c).awards.split(/\n/).filter(Boolean),out=[];if(d?.marks.jupie&&a.some(s=>/jupie/i.test(s)))out.push({kind:'telescope',label:'Jupie'});if(d?.marks.cult&&a.some(s=>/cult classic/i.test(s)))out.push({kind:1,label:'Cult Classic'});if(d?.marks.award&&a.some(s=>!/jupie|cult classic/i.test(s)))out.push({kind:'diamond',label:'Award'});if(d?.marks.access)out.push({kind:'access',label:'Film link'});return out;}
 const groups=[['movieFilm','movieEpisode'],['movieAverage','movieExternal'],['movieScoreGrid'],['movieMembers'],['movieMarks'],['movieAnalytics'],['movieUnit'],['movieAwards'],['movieTrivia'],['movieRule'],...customIds.map(id=>[id])];
 function externalRows(v){
   return [['IMDb','imdb','/10'],['RT CRITICS','rtCritics','%'],['RT AUDIENCE','rtAudience','%'],['METACRITIC','metacritic','/100'],['META USER','metaUser','/10']]
     .filter(([,k])=>v[k]!==''&&v[k]!=null&&Number.isFinite(Number(v[k])))
     .map(([label,k,suffix])=>({label,score:displayNum(v[k])+suffix}));
 }
 const revisedGroups=[['movieEpisode'],['movieFilm'],['movieMembers'],['movieExternal'],['movieMarks'],['movieUnit'],['movieAwards'],['movieAverage'],['movieAnalytics'],['movieTrivia'],['movieRule'],...customIds.map(id=>[id])];
 function revisedPositions(c,start,end,d,v){
   const rows=revisedGroups.flatMap(row=>row.filter(id=>d.visible.includes(id)&&content(c,id,v).length));
   const gap=5,x=52,w=646,available=Math.max(1,end-start-gap*Math.max(0,rows.length-1));
   const heights=rows.map(id=>id==='movieMembers'?0:id==='movieEpisode'?52:id==='movieExternal'?50:id==='movieMarks'?24:id==='movieUnit'?24:id==='movieAwards'?Math.min(58,12+19*content(c,id,v).length):34);
   if(d.scorecardRevision>=3){
     const desired=rows.map(id=>{
       if(id==='movieMembers'){
         const scores=memberScoreRows(v.memberRatings.split(/\n/));
         const note=scores.some(row=>row.mark);
         return 10+26+(v.ratingUnit?20:0)+scores.length*30+(note?18:0);
       }
       if(id==='movieEpisode')return d.scorecardLayout.episodeHeight;
       if(id==='movieExternal')return 48;
       if(id==='movieAwards')return Math.min(60,10+19*content(c,id,v).length);
       return heights[rows.indexOf(id)];
     });
     // Reserve real space for the episode strip first. The remaining height
     // goes to support rows and the single reviewer grid. Geometry overrides
     // on individual layers remain editable and are accounted for when
     // placing the automatically positioned blocks below.
     const ei=rows.indexOf('movieEpisode'),mi=rows.indexOf('movieMembers');
     const epEdit=MNC_LAYOUT.get(c,'movieEpisode');
     const epWant=ei>=0?(Number.isFinite(epEdit?.h)?epEdit.h:desired[ei]):0;
     const epH=Math.min(epWant,Math.max(1,available*(mi>=0?.42:1)));
     const rest=Math.max(1,available-epH),support=desired.reduce((sum,h,i)=>sum+(i===ei||i===mi?0:h),0);
     const reserve=mi>=0?Math.min(desired[mi],rest*.74):0;
     const supportScale=Math.min(1,Math.max(0,rest-reserve)/Math.max(1,support));
     const gridH=mi>=0?Math.max(1,Math.min(desired[mi],rest-support*supportScale)):0;
     let y=start;const boxes={};
     rows.forEach((id,i)=>{
       const h=i===ei?epH:i===mi?gridH:desired[i]*supportScale;
       const width=id==='movieMembers'?w*d.scorecardLayout.gridWidth/100:w;
       const base={x:x+(w-width)/2,y,w:width,h};
       boxes[id]=base;
       const placed=MNC_LAYOUT.geometry(c,id,base);
       y=Math.max(y+h,placed.y+placed.h)+gap;
     });
     for(const {id} of definitions)if(!boxes[id])boxes[id]={x,y:start,w,h:40};
     return boxes;
   }
   const memberIndex=rows.indexOf('movieMembers'),support=heights.reduce((sum,h)=>sum+h,0);
   let scale=1;
   if(memberIndex>=0){
     const count=content(c,'movieMembers',v).length,ideal=24+count*25;
     scale=Math.min(1,Math.max(0,available-Math.min(ideal,available*.65))/Math.max(1,support));
     heights[memberIndex]=Math.max(1,available-support*scale);
   }else if(support>available)scale=available/support;
   let y=start;const boxes={};
   rows.forEach((id,i)=>{const h=i===memberIndex?heights[i]:heights[i]*scale;boxes[id]={x,y,w,h};y+=h+gap;});
   for(const {id} of definitions)if(!boxes[id])boxes[id]={x,y:start,w,h:40};
   return boxes;
 }
 function positions(c,start,end){
   const d=design(c),v=values(c);
   if(d.variant==='scorecard'&&d.scorecardRevision>=2)return revisedPositions(c,start,end,d,v);
   const rows=groups.map(row=>row.filter(id=>d.visible.includes(id)&&content(c,id,v).length)).filter(row=>row.length);
   const gap=5,x=52,w=646,available=Math.max(30,end-start-gap*Math.max(0,rows.length-1));
   const weights=rows.map(row=>Math.max(...row.map(id=>id==='movieScoreGrid'?3.3:id==='movieMarks'?.85:id==='movieAverage'||id==='movieExternal'?1.65:id==='movieMembers'?(d.memberMode==='segments'?Math.max(6.4,content(c,id,v).length*.85):1.55):id==='movieAwards'?1+Math.min(2,Math.max(0,content(c,id,v).length-1)*.4):1)));
   const sum=weights.reduce((a,b)=>a+b,0)||1,boxes={};let y=start;
   rows.forEach((row,i)=>{const h=available*weights[i]/sum,cell=(w-gap*(row.length-1))/row.length;row.forEach((id,j)=>boxes[id]={x:x+j*(cell+gap),y,w:cell,h});y+=h+gap;});
   for(const {id} of definitions)if(!boxes[id])boxes[id]={x,y:start,w,h:40};return boxes;
 }
 const styleBlock=(d,id)=>({background:'',opacity:.18,border:'',width:0,padding:6,heading:true,...d.blocks[id]});
 function paintBlock(ctx,c,id,rect,lines,theme,d){
   const def=blockDefs(d).find(a=>a.id===id),cfg=styleBlock(d,id),pad=Math.min(cfg.padding,rect.h*.15,rect.w*.12);
   ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
   if(cfg.background&&cfg.opacity){ctx.save();ctx.globalAlpha*=cfg.opacity;ctx.fillStyle=cfg.background;ctx.fillRect(rect.x,rect.y,rect.w,rect.h);ctx.restore();}
   if(cfg.width&&cfg.border){ctx.strokeStyle=cfg.border;ctx.lineWidth=cfg.width;ctx.strokeRect(rect.x+cfg.width/2,rect.y+cfg.width/2,Math.max(0,rect.w-cfg.width),Math.max(0,rect.h-cfg.width));}
   const x=rect.x+pad,w=Math.max(4,rect.w-2*pad),limit=rect.y+rect.h-pad;let y=rect.y+pad;
   const labelSize=Math.min(15,Math.max(8,rect.h*.22));
   const spec=MNC_FRONT.style(c,id,{size:def.size,weight:id==='movieAverage'?700:500,color:theme.ink,family:'system-ui',align:id==='movieScoreGrid'||id==='movieMarks'?'center':'left'});
   const revised=d.variant==='scorecard'&&d.scorecardRevision>=2,compact=revised&&d.scorecardRevision>=3;
   if(compact&&id==='movieMembers'&&d.memberMode==='segments'){paintCompactGrid(ctx,c,lines,{x,y,w,h:Math.max(0,limit-y)},spec,theme,cfg);ctx.restore();return;}
   if(revised&&id==='movieEpisode'){
     paintEpisodeStrip(ctx,values(c),{x,y,w,h:Math.max(0,limit-y)},spec,theme);ctx.restore();return;
   }
   if(revised&&id==='movieExternal'){
     paintExternalStrip(ctx,externalRows(values(c)),{x,y,w,h:Math.max(0,limit-y)},spec,theme,compact);ctx.restore();return;
   }
   if(cfg.heading&&(!revised||id!=='movieAwards'||d.blocks[id]?.headingText!==undefined)){
     ctx.font='700 '+labelSize+'px system-ui';ctx.fillStyle=theme.quiet||theme.ink;ctx.textBaseline='top';
     const memberGrid=id==='movieMembers'&&d.memberMode==='segments';
     const heading=cfg.headingText===undefined?(memberGrid?'MNC CRITIC SCORES':def.label.toUpperCase()):cfg.headingText;
     const avg=memberGrid?values(c).mncAverage:'';
     if(avg!==''&&Number.isFinite(Number(avg))){
       const avgText='AVG '+displayNum(avg)+'/5',avgW=Math.min(w*.42,ctx.measureText(avgText).width+4);
       ctx.textAlign='left';ctx.fillText(heading,x,y,Math.max(1,w-avgW-8));
       ctx.textAlign='right';ctx.fillStyle=spec.color;ctx.fillText(avgText,x+w,y,Math.max(1,avgW));
     }else{
       ctx.textAlign=spec.align||'left';ctx.fillText(heading,ctx.textAlign==='center'?x+w/2:ctx.textAlign==='right'?x+w:x,y,w);
     }
     y+=labelSize+2;
   }
   const available=Math.max(0,limit-y),explicit=Number.isFinite(MNC_FRONT.effective(c).text?.[id]?.size),size=explicit?spec.size:Math.min(spec.size,Math.max(8,available/(id==='movieAverage'?1.65:Math.max(1,Math.min(lines.length,3))*1.13)));
   const setFont=s=>{ctx.font=(spec.italic?'italic ':'')+spec.weight+' '+s+'px '+spec.family;ctx.fillStyle=spec.color;ctx.textBaseline='top';};
   const align=spec.align||'left',tx=align==='center'?x+w/2:align==='right'?x+w:x;
   const text=(v,at,s)=>{setFont(s);ctx.textAlign=align;ctx.fillText(v,tx,at,w);};
   if(id==='movieScoreGrid'){paintScoreGrid(ctx,c,{x,y,w,h:Math.max(0,limit-y)},spec,theme);}
   else if(id==='movieMarks'){paintMarks(ctx,c,{x,y,w,h:Math.max(0,limit-y)},spec);}
   else if(id==='movieAverage'&&lines.length){const hasAverage=!!values(c).mncAverage;text(lines[0],y,hasAverage?size:Math.min(18,size));y+=size*1.04;if(lines[1]&&y<limit)text(lines[1],y,Math.min(15,size*.5,Math.max(8,limit-y)));}
   else if(id==='movieAwards'){setFont(size);ctx.textAlign='left';const step=size*1.16;
     for(const line of lines){if(y+step>limit+1)break;const icon=/jupie.*mark|golden jupie|the jupie|🔭/i.test(line)?'telescope':/cult classic/i.test(line)?1:'diamond';
       const span=Math.min(w,size*1.12+ctx.measureText(line).width),left=align==='center'?x+(w-span)/2:align==='right'?x+w-span:x;MNC_FRONT.drawRarity(ctx,icon,left+size*.46,y+size*.55,size*.9,spec.color);ctx.fillText(line,left+size*1.12,y,Math.max(4,span-size*1.12));y+=step;}
   }else if(id==='movieMembers'&&d.memberMode==='segments'){
     paintMemberSegments(ctx,lines,{x,y,w,h:available},spec,theme);
   }else if(id==='movieMembers'&&d.memberMode==='bars'){
     const cols=lines.length>8?3:2,cell=w/cols,count=Math.ceil(lines.length/cols),s=explicit?size:Math.min(size,Math.max(8,available/Math.max(1,count)/1.2));setFont(s);ctx.textAlign='left';
     lines.forEach((line,i)=>{const xx=x+i%cols*cell,yy=y+Math.floor(i/cols)*s*1.2;if(yy+s>limit)return;const m=line.match(/^(.*):\s*(-?\d+(?:\.\d+)?)$/);if(!m){ctx.fillText(line,xx,yy,cell-4);return;}
       ctx.fillText(m[1],xx,yy,cell*.43);const bw=cell*.28;ctx.save();ctx.globalAlpha=.22;ctx.fillRect(xx+cell*.46,yy+s*.27,bw,s*.45);ctx.restore();ctx.fillRect(xx+cell*.46,yy+s*.27,bw*Math.min(1,Math.max(0,Number(m[2])/5)),s*.45);ctx.fillText(m[2],xx+cell*.77,yy,cell*.21);});
   }else{
     setFont(size);const rows=(id==='movieMembers'?[lines.join('   ·   ')]:lines).flatMap(line=>MNC_FRONT.wrap(ctx,line,w)),step=size*1.17,max=Math.max(0,Math.floor((limit-y)/step+.1));
     for(let i=0;i<Math.min(max,rows.length);i++)text(i===max-1&&rows.length>max?rows[i]+'…':rows[i],y+i*step,size);
   }ctx.restore();
 }
 function averageTint(value){
   const v=Math.min(5,Math.max(0,Number(value))),stops=[[185,49,64],[165,109,33],[37,134,72]];
   const i=v<=2.5?0:1,t=v<=2.5?v/2.5:(v-2.5)/2.5;
   const rgb=stops[i].map((a,j)=>Math.round(a+(stops[i+1][j]-a)*t));
   const lum=rgb.map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((s,x,j)=>s+x*[.2126,.7152,.0722][j],0);
   return {background:'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join(''),ink:lum>.179?'#101319':'#ffffff'};
 }
 function paintCompactGrid(ctx,c,lines,r,spec,theme,cfg){
   const rows=memberScoreRows(lines);if(!rows.length||r.h<=0||r.w<=0)return;
   const v=values(c),status=scoreStatus(c),marked=rows.some(row=>row.mark);
   const unit=v.ratingUnit.trim().replace(/^\p{L}/u,m=>m.toUpperCase()),hasAvg=v.mncAverage!==''&&Number.isFinite(Number(v.mncAverage)),header=cfg.heading;
   const scale=Math.min(1,r.h/Math.max(1,(header?26:0)+(unit?20:0)+(marked?17:0)+rows.length*20));
   let y=r.y;
   ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';
   if(header){
     const h=26*scale,heading=cfg.headingText??'MNC CRITIC SCORES';
     const avgLabel=status.manual?'EDITED AVG':status.scope==='official'?'GROUP AVG':'MNC AVG';
     const avgText=hasAvg?avgLabel+' '+Number(v.mncAverage).toFixed(2)+'/5':'';
     const badgeFont=Math.min(17,Math.max(5,h*.69));ctx.font='700 '+badgeFont+'px system-ui';
     const badgeW=avgText?Math.min(r.w*.45,ctx.measureText(avgText).width+18*scale):0;
     ctx.fillStyle=theme.quiet||spec.color;ctx.font='700 '+Math.min(18,Math.max(5,h*.7))+'px system-ui';
     ctx.fillText(heading,r.x,y+h/2,Math.max(1,r.w-badgeW-8));
     if(avgText){
       const tint=averageTint(v.mncAverage),bx=r.x+r.w-badgeW;
       ctx.fillStyle=tint.background;ctx.beginPath();ctx.roundRect(bx,y,badgeW,h,Math.min(5,h/3));ctx.fill();
       ctx.fillStyle=tint.ink;ctx.textAlign='center';ctx.font='700 '+badgeFont+'px system-ui';ctx.fillText(avgText,bx+badgeW/2,y+h/2,Math.max(1,badgeW-5));ctx.textAlign='left';
     }
     y+=h;
   }
   if(unit){
     const h=20*scale;ctx.font='500 '+Math.min(16,Math.max(5,h*.83))+'px system-ui';ctx.fillStyle=theme.quiet||spec.color;
     ctx.fillText('Unit of Measure: '+unit,r.x,y+h/2,r.w);y+=h;
   }
   const noteH=marked?17*scale:0,gridH=Math.max(0,r.y+r.h-y-noteH);
   const explicit=Number.isFinite(MNC_FRONT.effective(c).text?.movieMembers?.size);
   paintMemberSegments(ctx,lines,{x:r.x,y,w:r.w,h:gridH},{...spec,size:explicit?spec.size:21},theme,true,design(c).scorecardLayout);
   if(marked){
     ctx.fillStyle=theme.quiet||spec.color;ctx.font='500 '+Math.min(13,Math.max(5,noteH*.8))+'px system-ui';
     ctx.textAlign='left';ctx.fillText('* Annotated score; excluded from workbook average',r.x,y+gridH+noteH/2,r.w);
   }
   ctx.restore();
 }
 function ratingSegments(value){
   const n=Number(value);if(value===''||value==null||!Number.isFinite(n))return null;
   return Array.from({length:5},(_,i)=>Math.min(1,Math.max(0,n-i)));
 }
 function memberScoreRows(lines){
   return lines.flatMap(line=>{
     const m=String(line).match(/^(.+):\s*(.+)$/);if(!m||!m[1].trim())return [];
     const score=parseMemberScore(m[2]);
     return score?[{name:m[1].trim(),...score}]:[];
   });
 }
 function paintMemberSegments(ctx,lines,r,spec,theme,compact=false,tuning=normalizeScorecardLayout()){
   const rows=memberScoreRows(lines);
   if(!rows.length||r.h<=0||r.w<=0)return;
   const rh=r.h/rows.length,font=Math.min(spec.size,rh*(compact?.78:.72)),barH=rh*(compact?tuning.cellFill:.73);
   ctx.save();ctx.textBaseline='middle';ctx.font=(spec.italic?'italic ':'')+spec.weight+' '+font+'px '+spec.family;
   const labelGap=Math.min(compact?5:10,r.w*.025);
   const nameW=Math.min(r.w*.31,Math.max(r.w*(compact?.12:.16),...rows.map(row=>ctx.measureText(row.name).width+3)));
   const scoreW=Math.min(r.w*.18,Math.max(r.w*.07,...rows.map(row=>ctx.measureText(displayNum(row.score)+row.mark).width+3)));
   const barW=r.w-nameW-scoreW-2*labelGap;
   const gap=Math.min(compact?tuning.cellGap:5,barW*.025),segW=(barW-4*gap)/5;
   if(segW<=0){ctx.restore();return;}
   const bx=r.x+nameW+labelGap;
   rows.forEach((row,i)=>{
     const yy=r.y+(i+.5)*rh,top=yy-barH/2;
     ctx.fillStyle=spec.color;ctx.textAlign='left';ctx.fillText(row.name,r.x,yy,Math.max(1,nameW));
     ratingSegments(row.score).forEach((part,j)=>{
       const x=bx+j*(segW+gap);
       ctx.save();ctx.globalAlpha*=.13;ctx.fillRect(x,top,segW,barH);ctx.restore();
       if(part>0)ctx.fillRect(x,top,segW*part,barH);
       ctx.save();ctx.globalAlpha*=.65;ctx.strokeStyle=spec.color;ctx.lineWidth=.85;
       ctx.strokeRect(x+.45,top+.45,Math.max(0,segW-.9),Math.max(0,barH-.9));ctx.restore();
     });
     ctx.textAlign='right';ctx.fillText(displayNum(row.score)+row.mark,r.x+r.w,yy,scoreW);
   });ctx.restore();
 }
 function shortDate(value){
   const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
   return m&&+m[2]>=1&&+m[2]<=12?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+Number(m[3])+', '+m[1]:clean(value);
 }
 function paintEpisodeStrip(ctx,v,r,spec,theme){
   const date=shortDate(v.date),lines=[join(v.season?'S'+v.season:'',v.episode?'EP '+v.episode:'',date),pre('Picked by ',v.picker)].filter(Boolean);
   if(!lines.length)return;
   const height=r.h/lines.length,size=Math.max(6,Math.min(spec.size,height*.78));
   ctx.save();ctx.textBaseline='middle';ctx.textAlign='center';
   lines.forEach((line,i)=>{ctx.font=(i?'500 ':'700 ')+size+'px '+spec.family;ctx.fillStyle=i?theme.quiet||spec.color:spec.color;ctx.fillText(line,r.x+r.w/2,r.y+(i+.5)*height,r.w);});
   ctx.restore();
 }
 function paintExternalStrip(ctx,rows,r,spec,theme,compact=false){
   if(!rows.length||!r.w||!r.h)return;
   const gap=5,w=(r.w-gap*(rows.length-1))/rows.length;
   ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
   rows.forEach((row,i)=>{
     const x=r.x+i*(w+gap);ctx.fillStyle=spec.color;ctx.save();ctx.globalAlpha*=.11;ctx.fillRect(x,r.y,w,r.h);ctx.restore();
     ctx.font='700 '+Math.min(compact?14:12,r.h*.3)+'px system-ui';ctx.fillStyle=theme.quiet||spec.color;ctx.fillText(row.label,x+w/2,r.y+r.h*.23,w-4);
     ctx.font='700 '+Math.min(compact?24:21,r.h*.49)+'px '+spec.family;ctx.fillStyle=spec.color;ctx.fillText(row.score,x+w/2,r.y+r.h*.67,w-4);
   });
   ctx.restore();
 }
 function paintScoreGrid(ctx,c,r,spec,theme){
   const v=values(c),gap=4,topH=Math.max(0,(r.h-gap)*.55),bottomH=Math.max(0,r.h-gap-topH);
   const rows=[[['MNC AVG',v.mncAverage,'/5'],['CRITIC BENCHMARK',v.criticBenchmark,'/5']],[['IMDb',v.imdb,'/10'],['RT CRITICS',v.rtCritics,'%'],['RT AUDIENCE',v.rtAudience,'%'],['METACRITIC',v.metacritic,'/100']]];
   rows.forEach((row,i)=>{const h=i?bottomH:topH,y=r.y+(i?topH+gap:0),w=(r.w-gap*(row.length-1))/row.length;
     row.forEach(([label,value,suffix],j)=>{const x=r.x+j*(w+gap);ctx.save();ctx.globalAlpha*=.12;ctx.fillStyle=spec.color;ctx.fillRect(x,y,w,h);ctx.restore();ctx.save();ctx.globalAlpha*=.4;ctx.strokeStyle=spec.color;ctx.lineWidth=.8;ctx.strokeRect(x+.4,y+.4,Math.max(0,w-.8),Math.max(0,h-.8));ctx.restore();
       const ls=Math.min(12,Math.max(6,h*.24)),vs=Math.min(spec.size,Math.max(6,h*.52));ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+ls+'px system-ui';ctx.fillStyle=theme.quiet||spec.color;ctx.fillText(label,x+w/2,y+h*.22,w-6);ctx.font=(spec.italic?'italic ':'')+spec.weight+' '+vs+'px '+spec.family;ctx.fillStyle=spec.color;if(value)ctx.fillText(displayNum(value)+suffix,x+w/2,y+h*.68,w-6);});
   });
 }
 function paintMarks(ctx,c,r,spec){
   const items=marks(c),step=Math.min(r.w/Math.max(1,items.length),110),start=spec.align==='left'?r.x:spec.align==='right'?r.x+r.w-step*items.length:r.x+(r.w-step*items.length)/2;
   const size=Math.min(spec.size,r.h*.68,step*.35);
   items.forEach((item,i)=>{const x=start+i*step+step/2,y=r.y+r.h*.4;if(item.kind==='access'){ctx.save();ctx.strokeStyle=spec.color;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x-size*.19,y-size*.12,size*.2,0,Math.PI*2);ctx.moveTo(x,y+size*.02);ctx.lineTo(x+size*.36,y+size*.4);ctx.lineTo(x+size*.49,y+size*.27);ctx.moveTo(x+size*.23,y+size*.28);ctx.lineTo(x+size*.36,y+size*.15);ctx.stroke();ctx.restore();}else MNC_FRONT.drawRarity(ctx,item.kind,x,y,size,spec.color);
     ctx.font='600 '+Math.min(11,Math.max(6,r.h*.24))+'px system-ui';ctx.fillStyle=spec.color;ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(item.label,x,r.y+r.h,step-3);});
 }
 function addLayers(scene,ctx,c,{start,end,ink,quiet}){
   if(!active(c))return false;const d=design(c),v=values(c),boxes=positions(c,start,end);
   for(const def of blockDefs(d)){const lines=content(c,def.id,v);scene.add(def.id,boxes[def.id],(paint,rect)=>paintBlock(paint,c,def.id,rect,lines,{ink,quiet},d),{label:def.label,adjustBox:true,empty:!d.visible.includes(def.id)||!lines.length,text:{key:def.id,value:lines.join('\n'),size:def.size,color:ink},foilText:true});}return true;
 }
 async function readWorkbook(file){
   if(file.size>30*1024*1024)throw Error('Workbook exceeds 30 MiB. Import episode JSON instead.');
   if(!globalThis.JSZip)throw Error('Workbook reader unavailable.');
   const zip=await JSZip.loadAsync(await file.arrayBuffer());
   const xml=async path=>{const entry=zip.file(path);if(!entry)return null;if(entry._data?.uncompressedSize>48*1024*1024)throw Error('Worksheet too large.');const s=await entry.async('string');if(s.length>48*1024*1024)throw Error('Worksheet too large.');const d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagNameNS('*','parsererror').length)throw Error('Invalid workbook XML.');return d;};
   const list=(el,t)=>Array.from(el?.getElementsByTagNameNS('*',t)||[]),first=(el,t)=>list(el,t)[0];
   const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');if(!wb||!rels)throw Error('Missing workbook structure.');
   const strings=list(await xml('xl/sharedStrings.xml'),'si').map(si=>list(si,'t').map(t=>t.textContent).join(''));
   const date1904=['1','true'].includes(first(wb,'workbookPr')?.getAttribute('date1904'));
   const sheet=async name=>{
     const s=list(wb,'sheet').find(e=>e.getAttribute('name').toLowerCase()===name);if(!s)return [];
     const id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'),target=list(rels,'Relationship').find(r=>r.getAttribute('Id')===id)?.getAttribute('Target');
     if(!target)throw Error('Missing '+name+' worksheet.');const path=target.startsWith('/')?target.slice(1):'xl/'+target;if(!/^xl\/worksheets\/[a-zA-Z0-9_.-]+\.xml$/.test(path))throw Error('Unexpected worksheet path.');
     const rows=list(first(await xml(path),'sheetData'),'row');if(rows.length>12000)throw Error('Too many worksheet rows.');
     return rows.map(r=>{const out={};for(const c of list(r,'c')){const col=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];if(!col)continue;const t=c.getAttribute('t'),raw=first(c,'v')?.textContent||'',v=t==='e'?'':t==='s'&&raw!==''?strings[Number(raw)]||'':t==='inlineStr'?list(c,'t').map(t=>t.textContent).join(''):raw;if(v!=='')out[col]=v;}return out;});
   };
   const rows=await sheet('mnc'),awards=await sheet('jupies'),h=rows.find(r=>r.A==='FILM NAME'&&r.K==='Ep.');if(!h||h.O!=='Film Length'||h.BB!=='Average Score')throw Error('MNC workbook column layout not recognized. Import episode JSON instead.');
   const fields={film:'A',year:'N',runtime:'O',director:'BS',genre:'S',episode:'K',season:'M',week:'L',picker:'G',ratingUnit:'BN',triviaQuestion:'BP',triviaWinner:'BQ'};
   const nums={mncAverage:'BB',groupAverage:'BC',criticBenchmark:'AC',criticDifference:'BD',groupEfficiency:'BG',minRating:'BH',maxRating:'BI',stdDev:'BJ',totalUnits:'BM',imdb:'T',metaUser:'X',jupieVotes:'BR'};
   const number=v=>v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null,fmt=v=>number(v)===null?'':String(Math.round((number(v)+Number.EPSILON)*100)/100),pct=v=>number(v)===null?'':String(Math.round(number(v)*100));
   // Read every named reviewer between the cult-classic mark and Average Score,
    // including Excel's hidden columns. The XML reader intentionally ignores visibility.
    const colIndex=c=>[...c].reduce((v,ch)=>v*26+ch.charCodeAt(0)-64,0);
    const ratings=Object.keys(h).filter(c=>colIndex(c)>colIndex('AE')&&colIndex(c)<colIndex('BB')&&h[c]).sort((a,b)=>colIndex(a)-colIndex(b));
   const episodes=rows.filter(r=>r.A&&/^\d+$/.test(r.K||'')).map(r=>{
     const v=Object.fromEntries(Object.entries(fields).map(([k,c])=>[k,r[c]||'']));for(const [k,c] of Object.entries(nums))v[k]=number(r[c])===null?'':String(r[c]);for(const [k,c] of [['rtCritics','U'],['rtAudience','V'],['metacritic','W']])v[k]=pct(r[c]);
     const dt=number(r.I);v.date=dt!==null&&dt>0&&dt<100000?new Date((Math.floor(dt)+(date1904?1462:0)-25569)*86400000).toISOString().slice(0,10):'';
     v.memberRatings=ratings.filter(c=>h[c]&&parseMemberScore(r[c])).map(c=>h[c]+': '+markedScore(r[c])).join('\n');
     const found=[];if((r.B||'').includes('🔭'))found.push('Jupie mark (recorded)');if(r.AE)found.push('MNC Cult Classic Mark of Approval');
     for(const a of awards)if(a.C&&a.B===r.M&&key(a.D)===key(r.A))found.push(a.C);v.awards=[...new Set(found)].join('\n');return v;
   });
   return normalizeLibrary({format:'mnc-movie-episodes',version:1,source:file.name+' — cached mnc and jupies values',reviewerCoverage:'all',episodes});
 }
 async function importFile(file){
   const project=state;
   const data=/\.xls[mx]$/i.test(file.name)?await readWorkbook(file):normalizeLibrary(JSON.parse(await file.text()));
   data.importedAt=new Date().toISOString();
   cacheRead=true;cachedPrivate=data;mergedCache=null;privateCacheWarning='';
   // Save the derived records, never the source workbook. Browser and project
   // storage are private to the device/session and are not uploaded to MNCDB.
   try{if(globalThis.localStorage)globalThis.localStorage.setItem(privateCacheKey,JSON.stringify(data));}
   catch{privateCacheWarning='Browser cache is full; keep a project backup or reimport when needed.';}
   if(state===project){project.movieEpisodeLibrary=data;persist();}
   return data;
 }
 function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
 function button(host,label,fn){const b=el('button',label);b.type='button';b.onclick=fn;host.append(b);return b;}
 function label(host,text,control){const l=el('label',text,'label');l.append(control);host.append(l);return control;}
 function renderPanel(host,c,{mutate,refresh,preview=false,openLayout,openLayer}={}){
   const keep=host.dataset.movieCard===c.id,advancedOpen=keep&&host.querySelector('[data-movie-advanced]')?.open,manualOpen=keep&&host.querySelector('[data-movie-manual]')?.open,query=keep?host.querySelector('[data-movie-search]')?.value||'':'',previousChoice=keep?host.querySelector('[data-movie-episode]')?.value||'':'';
   host.replaceChildren();host.dataset.movieCard=c.id||'';const d=design(c),lib=library(state);
   host.append(el('p',active(c)?'Movie data layout · '+(d.variant==='archive'?'Archive':d.variant==='scorecard'?'Scorecard':'Collector'):'Choose a Movie data layout. Artwork and content are retained.','muted'));
   if(!preview)host.append(el('p','Choose an episode and artwork. Film-linked items and Awards specify their own eligibility and effects; Movie cards need no special rule by default.','muted'));
   const primary=el('div',null,'buttonbar');host.append(primary);
   if(d?.variant!=='scorecard'||!active(c))button(primary,'Use Movie Scorecard',()=>{if(confirm('Apply Movie Scorecard? Artwork/title and movie-data positions will reset. Prior layout can be restored.'))mutate(card=>applyPreset(card,'scorecard',state));});
   if(active(c)&&d?.variant==='scorecard'&&d.scorecardRevision<3)button(primary,'Use revised Scorecard',()=>{
     if(confirm('Apply the updated Movie Scorecard with compact critic rows, rating unit, average color, episode strip and external ratings? Card artwork, title and content are retained. Layout positions reset; the prior layout can be restored.'))mutate(card=>upgradeScorecard(card));
   });
   if(c.movieScorecardRevisionBackup)button(primary,'Undo revised layout',()=>mutate(card=>undoScorecardUpgrade(card)));
   if(openLayout)button(primary,'Open Layout Designer',openLayout);
   if(openLayer&&active(c)){
     button(primary,'Resize episode information',()=>openLayer('movieEpisode'));
     button(primary,'Resize critic grid',()=>openLayer('movieMembers'));
     button(primary,'Adjust image inside window',()=>openLayer('art'));
   }
   // Primary movie adjustments: image position is independent of the window.
   if(!preview){
     const crop=el('details');crop.className='inspector-subsection';crop.open=keep&&!!host.dataset.movieCropOpen;
     crop.append(el('summary','Image inside window'));
     crop.ontoggle=()=>{host.dataset.movieCropOpen=crop.open?'yes':'';};
     const fit=el('select');for(const [v,t] of [['cover','Fill window'],['contain','Fit whole image']]){const o=el('option',t);o.value=v;fit.append(o);}fit.value=c.fit||'cover';
     label(crop,'Fit',fit);fit.onchange=()=>mutate(card=>{card.fit=fit.value;});
     for(const [k,t,min,max,step] of [['zoom','Image zoom',.2,6,.05],['panX','Move image left / right',-1,1,.01],['panY','Move image up / down',-1,1,.01]]){
       const control=el('input');control.type='range';control.min=min;control.max=max;control.step=step;control.value=c[k]??(k==='zoom'?1:0);label(crop,t,control);
       control.onchange=()=>mutate(card=>{setCardCrop(card,{[k]:Number(control.value)});if(k!=='zoom')card.movieFreePan=true;});
     }
     button(crop,'Reset image crop',()=>mutate(card=>{setCardCrop(card,{zoom:1,panX:0,panY:0});delete card.movieFreePan;}));
     host.append(crop);
   }
   if(active(c)&&d?.variant==='scorecard'){
     const sizing=el('details');sizing.className='inspector-subsection';sizing.open=keep&&!!host.dataset.movieSizeOpen;
     sizing.append(el('summary','Scorecard spacing & size'));
     sizing.ontoggle=()=>{host.dataset.movieSizeOpen=sizing.open?'yes':'';};
     for(const [k,t,min,max,step] of [['episodeHeight','Episode strip height (px)',26,180,1],['gridWidth','Critic grid width (%)',65,100,1],['cellGap','Space between score cells (px)',0,12,.5],['cellFill','Cell height / row',.4,.98,.01]]){
       const control=el('input');control.type='range';control.min=min;control.max=max;control.step=step;control.value=d.scorecardLayout[k];label(sizing,t,control);
       control.onchange=()=>mutate(card=>setScorecardLayout(card,{[k]:Number(control.value)}));
     }
     sizing.append(el('p','Automatic blocks reflow when the episode strip grows. Use Layout Designer for individual position and size overrides.','muted'));
     host.append(sizing);
   }
   const advanced=el('details');advanced.className='inspector-subsection';advanced.dataset.movieAdvanced='';advanced.open=preview||!!advancedOpen;
   advanced.append(el('summary','Advanced movie layout options'));
   const buttons=el('div',null,'buttonbar');advanced.append(buttons);
   for(const [variant,title] of [['collector','Movie Collector'],['archive','Movie Archive'],['scorecard','Reset Movie Scorecard']])button(buttons,title,()=>{if(confirm('Apply '+title+'? Artwork/title and movie-data positions will reset. Prior layout can be restored.'))mutate(card=>applyPreset(card,variant,state));});
   if(d?.enabled||c.movieLayoutBackup)button(buttons,'Restore prior layout',()=>{if(confirm('Restore prior layout geometry? Movie data remains saved.'))mutate(restoreLayout);});
   if(!preview){
     const stats=scoreStatus(c);
     const status=el('p',libraryStatus(state),'muted');host.append(status);
     const detail=stats.count+' recorded critic '+(stats.count===1?'score':'scores')+' · '+(stats.scope==='all'?'Complete reviewer source':stats.scope==='official'?'Official reviewer subset':'Source coverage unknown')+(stats.manual?' · Manual edits':'')+' · '+stats.external+' external ratings';
     host.append(el('p',detail,'muted'));
     if(stats.manual&&stats.scope==='all')button(host,'Use complete database scores',()=>{if(confirm('Replace this card’s manual score/average edits with complete database values?'))mutate(resetScores);});
     const projectAtRender=state;
     const refreshIfCurrent=()=>{if(state===projectAtRender&&host.isConnected&&host.dataset.movieCard===(c.id||''))refresh?.();};
     const publicStatus=el('p',publicLibrary?'Public database loaded · local values take priority.':publicError?'Public database unavailable: '+publicError:'Public database not loaded yet.','muted');host.append(publicStatus);
     const sync=button(host,'Refresh MNC public database',async()=>{sync.disabled=true;publicStatus.textContent='Loading public episode and production records…';try{await refreshPublic(true);refreshIfCurrent();}catch(e){publicStatus.textContent=e.message+' · Local data remains available.';}finally{sync.disabled=false;}});
     const url=el('a','Open MNC public database');url.href='https://flarnrules.github.io/mnc-db/';url.target='_blank';url.rel='noopener noreferrer';host.append(url);
     if(!publicLibrary&&!publicError){refreshPublic().then(refreshIfCurrent).catch(e=>{publicStatus.textContent=e.message+' · Import local JSON or try refreshing.';});}
     const file=el('input');file.type='file';file.accept='.json,.xlsx,.xlsm';label(host,'Import full private scores (JSON / MNC workbook)',file);
     host.append(el('p','Imported episode records are saved on this device and in the project backup. They are not published to the public website.','muted'));
     file.onchange=async()=>{const f=file.files[0];if(!f)return;file.disabled=true;try{await importFile(f);refresh?.();}catch(e){status.textContent=e.message;}finally{file.disabled=false;}};
     const search=el('input');search.dataset.movieSearch='';search.value=query;search.placeholder='Search film, season or episode';label(host,'Find episode',search);
     const select=el('select');select.dataset.movieEpisode='';label(host,'Episode',select);const candidate=findRecord(c,state);
     const rebuild=()=>{const q=search.value.trim().toLowerCase();select.replaceChildren();const blank=el('option','Choose an episode…');blank.value='';select.append(blank);
       for(const row of (lib.episodes||[]).filter(r=>!q||('ep '+r.episode+' season '+r.season+' '+r.film+' '+r.year).toLowerCase().includes(q))){const opt=el('option','EP '+row.episode+' · '+row.film+(row.year?' ('+row.year+')':'')+' · S'+(row.season||'?'));opt.value=row.episode;select.append(opt);}const chosen=previousChoice||candidate?.episode;if(chosen&&[...select.options].some(o=>o.value===chosen))select.value=chosen;};
     rebuild();search.oninput=rebuild;
     button(host,c.movieData?.source?'Link / refresh selected episode':'Link selected episode',()=>{const row=(lib.episodes||[]).find(r=>r.episode===select.value);if(!row){status.textContent='Choose an episode first.';return;}if(c.movieData?.source&&c.movieData.source.episode!==row.episode&&!confirm('Link a different episode? Manual overrides are retained.'))return;mutate(card=>link(card,row,lib.source));});
     host.append(el('p',c.movieData?.source?'Linked snapshot: EP '+c.movieData.source.episode+' · '+c.movieData.source.film+' · '+(c.movieData.sourceName||'MNC database'):'No episode linked. Manual data can still be entered.','muted'));
     if(Object.keys(c.movieData?.overrides||{}).length)button(host,'Reset all data overrides…',()=>{if(confirm('Restore all database values on this card?'))mutate(card=>editCardFields(card,{movieData:{...card.movieData,overrides:{}}}));});
   }else {
     host.append(el('p','Layout draft: only geometry, visibility and styling are saved as defaults.','muted'));
     const samples=el('select');label(host,'Preview episode (not saved to cards)',samples);const blank=el('option','Choose a preview…');blank.value='';samples.append(blank);
     for(const row of lib.episodes||[]){const opt=el('option','EP '+row.episode+' · '+row.film);opt.value=row.episode;samples.append(opt);}
     samples.value=c.movieData?.source?.episode||'';samples.onchange=()=>{const row=(lib.episodes||[]).find(r=>r.episode===samples.value);if(row)mutate(card=>link(card,row,lib.source));};
   }
   host.append(advanced);
   if(d?.enabled){advanced.append(el('h4','Visible data blocks'));button(advanced,'Add custom group',()=>{if(customIds.every(id=>d.custom[id])){alert('Eight custom groups are already in use.');return;}mutate(card=>createGroup(card));});for(const def of blockDefs(d)){const row=el('div',null,'buttonbar'),cb=el('input');cb.type='checkbox';cb.checked=d.visible.includes(def.id);const l=el('label',def.label,'toggle');l.prepend(cb);row.append(l);advanced.append(row);
     cb.onchange=()=>mutate(card=>editDesign(card,x=>{x.visible=definitions.filter(a=>a.id===def.id?cb.checked:x.visible.includes(a.id)).map(a=>a.id);}));
     if(openLayer)button(row,'Edit',()=>openLayer(def.id));}}
   if(!preview){const manual=el('details');manual.dataset.movieManual='';manual.open=!!manualOpen;manual.append(el('summary','Edit individual movie data values'));host.append(manual);const v=values(c);
     for(const k of keys){const control=el(long.has(k)?'textarea':'input');control.value=v[k];label(manual,names[k],control);control.onchange=()=>mutate(card=>override(card,k,control.value));}}
 }
 return {normalizeScorecardLayout,setScorecardLayout,libraryStatus,scoreStatus,averageTint,resetScores,upgradeScorecard,undoScorecardUpgrade,parseMemberScore,memberScoreRows,externalRows,revisedPositions,definitions,ratingSegments,paintMemberSegments,blockDefs,customIds,createGroup,marks,fromPublic,mergeLibraries,refreshPublic,names,keys,long,productionFields,normalizeCredits,creditSettings,editCredits,creditRows,normalizeDesign,design,active,editDesign,values,link,override,resetField,applyPreset,restoreLayout,content,positions,styleBlock,paintBlock,addLayers,normalizeLibrary,library,findRecord,readWorkbook,importFile,renderPanel};
})();