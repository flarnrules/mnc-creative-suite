'use strict';

/* Captured foil is a reusable image asset plus an independent layout layer.
   Original artwork, text and fills are never replaced. */
globalThis.MNC_FOIL_IMPRINTS=(()=>{
  const LIMIT=32, legacyId='foilImprint';
  const legalId=id=>id===legacyId||/^imprint:[\w-]{1,96}$/.test(String(id||''));
  const legalTarget=id=>id===''||(!legalId(id)&&/^[\w:-]{1,100}$/.test(id));
  const blendModes=[['source-over','Normal'],['screen','Screen'],['soft-light','Soft light'],['overlay','Overlay'],['multiply','Multiply']];
  const clean=(s,m=100)=>String(s??'').trim().slice(0,m);
  const copy=v=>JSON.parse(JSON.stringify(v));
  function normalize(value){
    const seen=new Set(),out=[];
    for(const r of Array.isArray(value)?value.slice(0,LIMIT):[]){
      if(!r||!legalId(r.id)||seen.has(r.id)||typeof r.assetId!=='string'||!r.assetId||r.assetId.length>250)continue;
      seen.add(r.id);
      out.push({id:r.id,assetId:r.assetId,name:clean(r.name)||'Holo imprint',target:legalTarget(r.target||'')?r.target||'':'',
        opacity:Number.isFinite(r.opacity)?Math.max(0,Math.min(1,r.opacity)):1,
        blend:blendModes.some(([v])=>v===r.blend)?r.blend:'source-over',
        capture:r.capture==='texture'?'texture':'coverage',createdAt:Number.isFinite(r.createdAt)?r.createdAt:0});
    }
    return out;
  }
  function list(card){
    const records=normalize(card?.foilImprints);
    if(card?.foilImprintAssetId&&!records.some(r=>r.id===legacyId)){
      records.unshift({id:legacyId,assetId:card.foilImprintAssetId,name:'Original foil imprint',target:'',opacity:1,blend:'source-over',capture:'coverage',createdAt:0});
    }
    return records;
  }
  function editable(card){
    card.foilImprints=list(card);
    delete card.foilImprintAssetId;
    return card.foilImprints;
  }
  function restore(card){if(card.foilImprints!==undefined)card.foilImprints=normalize(card.foilImprints);return card;}
  const get=(card,id)=>list(card).find(r=>r.id===id);
  const latest=card=>list(card).at(-1);
  const hidden=(card,id)=>card?.layoutDesign?.layers?.[id]?.hidden===true;
  function toggle(card,id,show=hidden(card,id)){
    if(!get(card,id))return false;
    const layout=MNC_LAYOUT.editable(card),edit=layout.layers[id]??={};
    if(show)delete edit.hidden;else edit.hidden=true;
    if(!Object.keys(edit).length)delete layout.layers[id];
    return show;
  }
  function set(card,id,patch){
    const record=editable(card).find(r=>r.id===id);if(!record)return;
    const previous=record.target;
    Object.assign(record,normalize([{...record,...patch}])[0]||record);
    if(previous!==record.target){
      // Returning to an element means the texture follows that element.
      const layout=card.layoutDesign;
      if(layout?.layers?.[id])for(const key of ['x','y','w','h'])delete layout.layers[id][key];
      if(layout?.order)layout.order=layout.order.filter(v=>v!==id);
    }
    return record;
  }
  function add(card,assetId,{target='',name='',capture='texture',opacity,blend}={}){
    if(list(card).length>=LIMIT)throw Error('This card has reached its 32-imprint limit. Remove an unused layer first; its artwork is retained.');
    const records=editable(card);
    let id;do{id='imprint:'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}while(records.some(r=>r.id===id));
    const r=normalize([{id,assetId,name:name||'Holo '+(records.length+1),target,capture,
      opacity:opacity??(target==='background'?.58:target?.65:1),blend:blend||'source-over',createdAt:Date.now()}])[0];
    if(!r)throw Error('Invalid captured foil asset.');
    records.push(r);return r;
  }
  function remove(card,id){
    // Detach the layer only. The captured texture remains in Artwork.
    card.foilImprints=editable(card).filter(r=>r.id!==id);
    if(card.layoutDesign?.layers)delete card.layoutDesign.layers[id];
    if(card.layoutDesign?.order)card.layoutDesign.order=card.layoutDesign.order.filter(v=>v!==id);
  }
  function targets(layers){return layers.filter(l=>!legalId(l.id)&&!l.internal&&!l.empty&&l.id!=='foil').map(l=>({id:l.id,label:l.label||l.id,hidden:!!l.hidden}));}
  function label(r,scene){return '✦ '+r.name+(r.target?' → '+(scene?.layer(r.target)?.label||r.target):r.capture==='coverage'?' · Lab coverage':' · Free layer');}
  function addLayers(scene,card){
    for(const r of list(card)){
      const bound=r.target?scene.layer(r.target):null;
      const base=bound?.rect||MNC_LAYOUT.full();
      const source=assetURI(artById(r.assetId));
      scene.add(r.id,base,async()=>{},{
        label:label(r,scene),empty:!source||!!r.target&&(!bound||bound.empty||bound.hidden),
        hit:r.target||r.id===legacyId?'none':'inside',adjustBox:true,imprint:r,
        ...(r.target?{rect:base}:{}),foilText:false
      });
    }
  }
  async function image(r){return imgLoad(assetURI(artById(r.assetId)));}
  function backgroundReady(card,project=typeof state!=='undefined'?state:null){
    return list(card).some(r=>{const a=project?.assets?.find(a=>a.id===r.assetId);return r.target==='background'&&!hidden(card,r.id)&&r.opacity>0&&!!(a&&(a.dataURI||a.file||a.diskPath));});
  }
  // A reusable layout never carries another card's capture or visibility.
  function withoutImprints(layout){
    if(!layout)return layout;const q=copy(layout);
    if(q.layers)for(const id of Object.keys(q.layers))if(legalId(id))delete q.layers[id];
    if(q.order)q.order=q.order.filter(id=>!legalId(id));
    return q;
  }
  function withImprints(card,incoming){
    const entries=list(card),prior=card.layoutDesign;
    if(!entries.length)return withoutImprints(incoming);
    const next=withoutImprints(incoming)||{version:1,layers:{},order:[]};
    next.layers??={};next.order??=[];
    const ids=new Set(entries.map(r=>r.id)),order=prior?.order||[];
    for(const id of ids)if(prior?.layers?.[id])next.layers[id]=copy(prior.layers[id]);
    // Preserve explicitly placed imprints relative to surviving immediately
    // preceding layers. New attached imprints still follow their targets.
    if(!next.order.length&&order.some(id=>ids.has(id)))next.order=order.filter(id=>!legalId(id)||ids.has(id));
    else for(const id of order.filter(id=>ids.has(id))){
      const pos=order.indexOf(id),after=order.slice(0,pos).reverse().find(x=>next.order.includes(x)),before=order.slice(pos+1).find(x=>next.order.includes(x));
      next.order.splice(after?next.order.indexOf(after)+1:before?next.order.indexOf(before):next.order.length,0,id);
    }
    return next;
  }
  return {LIMIT,legalId,legalTarget,blendModes,normalize,list,restore,get,latest,hidden,toggle,set,add,remove,targets,addLayers,image,backgroundReady,withoutImprints,withImprints};
})();
