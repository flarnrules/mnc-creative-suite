'use strict';
/* Local organizer compatibility adapter. Recognize the existing two-page
   rendered DOM; do not copy, replace, reorder or mutate its card assignments. */
globalThis.MNC_BINDER_FIT=(()=>{
 function size(w,h){
   // Two 3 x 3 pages with 8px page padding, 5px pocket gaps and one 12px gutter.
   return Math.max(1,Math.floor(Math.min((w-76)/6,(h-66)/3*5/7)));
 }
 const marker=['mnc-fit-spread','mnc-fit-page','mnc-fit-page-grid','mnc-fit-pocket','mnc-fit-art','mnc-fit-chain','mnc-fit-hide','mnc-fit-empty','mnc-fit-scroll','mnc-fit-vertical'];
 let root=null,observer=null,queued=false,enabled=true;
 const add=(n,c)=>n?.classList.add(c);
 function clear(){
   if(!root)return;
   for(const c of marker)root.querySelectorAll('.'+c).forEach(n=>n.classList.remove(c));
   root.classList.remove('mnc-fit-active');root.style.removeProperty('--mnc-fit-width');
 }
 const pocket=n=>n.matches('button,[draggable],div,li,article')&&(!!n.querySelector('canvas,img')||/empty pocket/i.test(n.textContent)||/^\s*\d{3}(?:\s|$)/.test(n.textContent));
 function pageFor(title){
   let parent=title.parentElement;
   for(let depth=0;parent&&parent!==root&&depth<5;depth++,parent=parent.parentElement){
     const grids=[...parent.querySelectorAll('div,section,ul')].filter(g=>g.children.length>=1&&g.children.length<=9&&[...g.children].every(pocket));
     grids.sort((a,b)=>b.children.length-a.children.length);
     if(grids.length&&grids[0].children.length>=1&&!grids[0].contains(title))return {page:parent,grid:grids[0]};
   }return null;
 }
 function hideSiblings(n,cell){
   while(n&&n!==cell){const p=n.parentElement;if(!p)return;for(const s of p.children)if(s!==n)add(s,'mnc-fit-hide');if(p!==cell)add(p,'mnc-fit-chain');n=p;}
 }
 function apply(){
   queued=false;if(!root||!root.isConnected||!root.getClientRects().length)return;
   const view=[...root.querySelectorAll('select')].find(s=>[...s.options].some(o=>/open binder/i.test(o.textContent)));
   if(!view)return;
   installControls(view);
   const note=root.querySelector('.mnc-binder-note');
   const notice=text=>{if(note&&note.textContent!==text)note.textContent=text;};
   clear();
   // The old extra slider is redundant with the grid viewport's native scrollbar.
   for(const input of root.querySelectorAll('input[type="range"]')){
     const rect=input.getBoundingClientRect();
     if(rect.height>Math.max(25,rect.width*1.5))add(input,'mnc-fit-vertical');
   }
   const binder=/open binder/i.test(view.selectedOptions[0]?.textContent||'');
   if(!binder||!enabled){notice('');return;}
   const titles=[...root.querySelectorAll('div,span,p,h2,h3,h4,h5')].filter(n=>n.children.length===0&&/^page\s+\d+$/i.test(n.textContent.trim()));
   const pages=titles.map(pageFor).filter(Boolean);
   if(pages.length!==2||pages[0].page===pages[1].page||pages[0].page.contains(pages[1].page)||pages[1].page.contains(pages[0].page)){
     notice('Fit unavailable for this layout; original view retained.');return;
   }
   let spread=pages[0].page.parentElement;while(spread&&spread!==root&&!spread.contains(pages[1].page))spread=spread.parentElement;
   if(!spread||spread===root||spread.children.length!==2){notice('Fit unavailable for this spread; original view retained.');return;}
   const viewport=spread.parentElement,rect=spread.getBoundingClientRect(),vr=viewport.getBoundingClientRect();
   const width=Math.max(1,Math.min(viewport.clientWidth||vr.width,innerWidth-rect.left-8));
   const height=Math.max(1,Math.min(innerHeight-rect.top-12,viewport.clientHeight>100?viewport.clientHeight:Infinity));
   const cardWidth=size(width,height);if(cardWidth<24){notice('Increase the window size to fit both pages.');return;}notice('');
   root.style.setProperty('--mnc-fit-width',cardWidth+'px');root.classList.add('mnc-fit-active');add(spread,'mnc-fit-spread');
   // Hide overflow only in ancestors dedicated to the card viewport, not the candidate pane.
   let scroll=spread.parentElement;
   while(scroll&&scroll!==root&&![...scroll.querySelectorAll('input,select,textarea')].some(n=>!spread.contains(n)&&n.type!=='range')){
     const style=getComputedStyle(scroll);if(/auto|scroll/.test(style.overflowY))add(scroll,'mnc-fit-scroll');
     if(scroll.children.length>1)break;scroll=scroll.parentElement;
   }
   for(const {page,grid} of pages){add(page,'mnc-fit-page');add(grid,'mnc-fit-page-grid');
     for(const cell of grid.children){add(cell,'mnc-fit-pocket');
       const art=[...cell.querySelectorAll('canvas,img')].sort((a,b)=>b.getBoundingClientRect().width*b.getBoundingClientRect().height-a.getBoundingClientRect().width*a.getBoundingClientRect().height)[0];
       if(art){add(art,'mnc-fit-art');hideSiblings(art,cell);}
       else {const empty=[...cell.querySelectorAll('*')].find(n=>n.children.length===0&&/empty pocket/i.test(n.textContent.trim()));if(empty){add(empty,'mnc-fit-empty');hideSiblings(empty,cell);}}
       if(!cell.getAttribute('aria-label')){const label=cell.textContent.trim().replace(/\s+/g,' ');if(label)cell.setAttribute('aria-label',label);}
     }
   }
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(apply);}}
 function installControls(view){
   if(!root.querySelector('.mnc-binder-toggle')){
     const toolbar=view.parentElement,label=document.createElement('label');label.className='mnc-binder-toggle';const cb=document.createElement('input');cb.type='checkbox';cb.checked=enabled;cb.onchange=()=>{enabled=cb.checked;schedule();};label.append(cb,document.createTextNode(' Fit binder'));
     const note=document.createElement('span');note.className='mnc-binder-note';note.setAttribute('role','status');toolbar.after(label,note);
   }
   if(!root.querySelector('.mnc-organizer-print')){
     const head=root.querySelector('.sectionhead')||root.querySelector('h2')?.parentElement;
     if(head){const b=document.createElement('button');b.className='mnc-organizer-print';b.type='button';b.textContent='Assemble print batch';b.onclick=()=>window.MNC_openPrintBatch?.();head.append(b);}
   }
 }
 function init(){
   root=document.getElementById('collectionOrganizer');if(!root)return;
   observer=new MutationObserver(schedule);observer.observe(root,{childList:true,subtree:true});root.addEventListener('change',schedule);window.addEventListener('resize',schedule);
   const older=window.MNC_tabChanged;window.MNC_tabChanged=name=>{older?.(name);schedule();};schedule();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 return {size,refresh:schedule};
})();