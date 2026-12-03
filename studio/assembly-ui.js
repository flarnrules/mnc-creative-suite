'use strict';

(() => {
  const model=MNC_ASSEMBLY,current=()=>cardById(currentId);
  const label=tile=>tile.label==='Middle'&&tile.col===1&&tile.row===0?'Center':tile.label;
  let view='single',previewGroup=null,previewProject=null,tileSignature='',inspectorKey='';
  let displayed=new Set(),testProject=null;

  function element(tag,text,cls){
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  }
  function selectChoices(el,choices,value=el.value){
    const selected=choices.some(([id])=>String(id)===String(value))?String(value):String(choices[0]?.[0]??'');
    const signature=JSON.stringify(choices);
    if(el.dataset.choices!==signature){
      dropDownOptions(el,choices,selected);
      el.dataset.choices=signature;
    }else if(el.value!==selected)el.value=selected;
    return selected;
  }
  const pick=(card)=>card?card.title+' ['+card.id+']':'';
  const saved=filter=>state.cards.filter(card=>!card.catalogUnlisted&&filter(card));
  const ordinary=()=>saved(card=>card.family==='Character');
  const items=()=>saved(game.isItem);
  const critics=()=>saved(card=>card.family==='Critic');
  const movies=()=>saved(card=>card.family==='Movie');
  function choices(list,placeholder='None',selected=''){
    const result=[['',placeholder],...list.map(card=>[card.id,pick(card)])];
    if(selected&&!result.some(([id])=>id===selected))result.push([selected,'Missing or unavailable · '+selected]);
    return result;
  }

  function selectPart(id){
    const target=cardById(id);
    if(!target||id===currentId)return;
    const oldGroup=model.groupFor(state,current());
    if(!oldGroup||!oldGroup.memberIds.includes(id))return;
    currentId=id;
    refreshStudio(); // Retain the open inspector section and its scroll position.
  }

  function prepare(card){
    const group=model.groupFor(state,card),tools=$('assemblyPreviewTools'),board=$('assemblyPreview');
    const same=group&&previewGroup===group.id&&previewProject===state;
    if(!same){
      previewGroup=group?.id||null;previewProject=state;view='single';tileSignature='';
    }
    tools.hidden=!group;
    const linkHost=$('assemblyEditLinks');
    const linkSignature=JSON.stringify([card?.id,group?.id,group?.editLinks||[]]);
    if(linkHost&&linkHost.dataset.signature!==linkSignature){linkHost.dataset.signature=linkSignature;editLinks(linkHost,card,null,()=>refreshStudio());}
    const assembly=!!group&&view==='assembly';
    $('cardPreview').hidden=!card||assembly;
    board.hidden=!assembly;
    if(!group)return false;
    const geometry=model.grid(group),cards=model.members(state,group);
    $('assemblySingle').setAttribute('aria-pressed',String(!assembly));
    $('assemblyAll').setAttribute('aria-pressed',String(assembly));
    selectChoices($('assemblyActivePart'),cards.flatMap((piece,index)=>piece?[[piece.id,(index+1)+'/'+cards.length+' · '+label(geometry.tiles[index])+' — '+piece.title]]:[]),card.id);
    if(!assembly)return false;
    board.style.setProperty('--assembly-cols',geometry.cols);
    board.style.setProperty('--assembly-rows',geometry.rows);
    board.style.setProperty('--assembly-ratio',geometry.cols*CW/(geometry.rows*CH));
    const signature=JSON.stringify([group.id,group.memberIds,cards.map(piece=>piece?.title)]);
    if(tileSignature!==signature){
      tileSignature=signature;
      board.replaceChildren(...cards.map((piece,index)=>{
        const tile=geometry.tiles[index],button=element('button',undefined,'assembly-tile');
        button.type='button';
        if(!piece){
          button.disabled=true;button.textContent='Missing '+label(tile);
          return button;
        }
        button.dataset.cardId=piece.id;
        button.setAttribute('aria-label','Edit '+label(tile)+' — '+piece.title);
        button.title=label(tile)+' · '+piece.title;
        const canvas=element('canvas');canvas.width=375;canvas.height=525;
        canvas.setAttribute('aria-hidden','true');
        button.append(canvas);
        button.onclick=()=>selectPart(piece.id);
        return button;
      }));
    }
    for(const button of board.children)button.setAttribute('aria-pressed',String(button.dataset.cardId===card.id));
    return true;
  }

  async function draw(card,valid){
    const group=model.groupFor(state,card);
    if(!group)return;
    const board=$('assemblyPreview');
    const parts=model.members(state,group).map(piece=>piece?deep(piece):null);
    const targets=[...board.children];
    const renders=await Promise.all(parts.map(piece=>piece?cardCanvas(piece,{w:375,h:525,rounded:true}):null));
    if(!valid()||view!=='assembly'||group.id!==previewGroup)return;
    for(const [index,render] of renders.entries()){
      const canvas=targets[index]?.querySelector('canvas');
      if(!canvas||!render||!canvas.isConnected)continue;
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(render,0,0);
    }
  }

  function showView(next){
    if(!model.groupFor(state,current()))return;
    view=next;drawStudioPreview();
  }
  $('assemblySingle').onclick=()=>showView('single');
  $('assemblyAll').onclick=()=>showView('assembly');
  $('assemblyActivePart').onchange=event=>selectPart(event.target.value);

  function status(message,error=false){
    $('assemblyStatus').textContent=message;
    $('assemblyStatus').classList.toggle('mnc-error',error);
  }

  function setupPositions(card){
    const layout=model.layouts.find(item=>item.id===$('assemblyLayout').value)||model.layouts[1];
    const geometry=model.grid(layout),previous=$('assemblyStartPosition').value;
    const defaultPosition=geometry.tiles[Math.floor(geometry.tiles.length/2)]?.id||'';
    selectChoices($('assemblyStartPosition'),geometry.tiles.map(tile=>[tile.id,label(tile)]),previous||defaultPosition);
    $('assemblySetupSize').textContent=geometry.tiles.length+' separate cards · master trim '+(geometry.cols*CW)+' × '+(geometry.rows*CH)+' px';
    $('assemblyCreate').textContent='Create '+geometry.tiles.length+' linked pieces';
  }

  const openGroups=card=>(state.cardAssemblies||[]).filter(group=>
    group.memberIds.some(id=>!id||!cardById(id))&&((group.kind==='mega')===(card.family==='Mega')));
  function attachPositions(card){
    const groups=openGroups(card);
    $('assemblyAttachControls').hidden=!groups.length;
    if(!groups.length)return;
    const id=selectChoices($('assemblyAttachGroup'),groups.map(group=>[group.id,group.name+' ['+group.id+']']));
    const group=groups.find(item=>item.id===id);
    const geometry=model.grid(group);
    const available=geometry.tiles.filter((tile,index)=>!group.memberIds[index]||!cardById(group.memberIds[index]));
    selectChoices($('assemblyAttachPosition'),available.map(tile=>[tile.id,label(tile)]));
  }

  function counterRows(group,card){
    const host=$('megaCounterRows');
    const characters=ordinary(),redshirts=characters.filter(piece=>piece.characterCategory==='Redshirt'),availableItems=items();
    host.replaceChildren();
    for(let index=0;index<2;index++){
      const value=group.counters?.[index]||{cardIds:[],itemId:''};
      const row=element('div',undefined,'mega-counter-row');
      row.append(element('h5','Counter '+(index+1)));
      function field(title,list,selected){
        const wrap=element('label',title,'label'),control=element('select');
        control.setAttribute('aria-label','Counter '+(index+1)+' · '+title);
        dropDownOptions(control,choices(list,'None',selected),selected||'');
        wrap.append(control);row.append(wrap);return control;
      }
      const lead=field('Character',characters,value.cardIds[0]||'');
      const support=field('Redshirt partner (instead of Item)',redshirts.filter(piece=>piece.id!==lead.value),value.cardIds[1]||'');
      const item=field('Item (instead of partner)',availableItems,value.itemId||'');
      support.disabled=!lead.value||cardById(lead.value)?.characterCategory!=='Redshirt';
      item.disabled=!lead.value;
      const note=element('p','', 'status-line');
      function noteFor(counter){
        const name=game.counterName(counter,state),started=counter.cardIds.length||counter.itemId;
        note.textContent=name?'Valid counter: '+name:started?'Incomplete — choose a valid pair or Character + Item.':'No counter assigned.';
        note.classList.toggle('mnc-error',!name&&!!started);
      }
      noteFor(value);
      const clear=element('button','Clear counter');
      clear.type='button';clear.disabled=!value.cardIds.length&&!value.itemId;
      const commit=(changed)=>{
        if(model.groupFor(state,current())!==group)return;
        if(changed==='clear'){lead.value='';support.value='';item.value='';}
        else if(changed==='lead'){
          if(!lead.value){support.value='';item.value='';}
          if(cardById(lead.value)?.characterCategory!=='Redshirt'||lead.value===support.value)support.value='';
        }else if(changed==='support'&&support.value)item.value='';
        else if(changed==='item'&&item.value)support.value='';
        while(group.counters.length<=index)group.counters.push({cardIds:[],itemId:''});
        group.counters[index]={cardIds:[lead.value,support.value].filter(Boolean),itemId:item.value};
        group.counters=model.counters(group.counters);
        persist();refreshStudio();
      };
      lead.onchange=()=>commit('lead');support.onchange=()=>commit('support');item.onchange=()=>commit('item');
      clear.onclick=()=>commit('clear');
      row.append(note,clear);host.append(row);
    }
  }

  function syncAssembly(card){
    const panel=$('assemblyPanel');
    panel.hidden=!card;
    if(!card)return;
    const group=model.groupFor(state,card),isMega=card.family==='Mega'||group?.kind==='mega';
    const key=group?.id||card.id;
    panel.dataset.mega=String(isMega);
    if(inspectorKey!==key){
      inspectorKey=key;status('');
      panel.open=isMega;
    }
    $('assemblyPanelTitle').textContent=group?(group.kind==='mega'?'Mega assembly':'Linked artwork'):'Joined artwork';
    $('assemblySetup').hidden=!!group;$('assemblyEditing').hidden=!group;
    if(!group){
      const legacy=MNC_OUTER_BORDER.joinPlacement(card);
      const suggested=model.layouts.find(item=>item.arrangement===legacy?.arrangement&&item.pieces===legacy?.pieces)?.id;
      const available=card.family==='Mega'?model.layouts.filter(item=>item.id==='h3'):model.layouts;
      selectChoices($('assemblyLayout'),available.map(item=>[item.id,item.label]),card.family==='Mega'?'h3':suggested||$('assemblyLayout').value||'h3');
      $('assemblyLayout').disabled=card.family==='Mega';
      $('assemblySetupHint').textContent=card.family==='Mega'?
        'A Mega requires three matching pieces. Keep one wide source image; generate the missing card records or attach this saved part to an empty spot.':
        'One master image spans separate cards. Source, crop and exterior border are shared; names, interior layouts and numbers stay individual. Use full-art windows for uninterrupted seams.';
      if(legacy?.position)$('assemblyStartPosition').value=legacy.position;
      setupPositions(card);attachPositions(card);return;
    }
    const geometry=model.grid(group),pieces=model.members(state,group),position=model.placement(card);
    $('assemblySummary').textContent=model.partLabel(card)+' · '+pieces.filter(Boolean).length+'/'+pieces.length+' cards · '+(CW*geometry.cols)+' × '+(CH*geometry.rows)+' px master trim';
    $('assemblyGroupName').value=group.name;
    selectChoices($('assemblyPosition'),geometry.tiles.map((tile,index)=>[tile.id,label(tile)+(pieces[index]&&pieces[index].id!==card.id?' · swap with '+pieces[index].title:!pieces[index]?' · empty':' · current')]),position?.position);
    $('assemblySharedHelp').textContent='Source image, fit, zoom, pan and exterior perimeter styling update every linked piece. Titles, quotes, powers, card numbers and interior layouts remain local.'+
      (group.kind==='mega'?' The source film and episode are shared for this Mega.':'');
    const complete=pieces.every(Boolean);
    $('assemblyFill').hidden=complete;
    $('assemblyFill').disabled=group.kind==='mega'&&card.family!=='Mega';
    $('assemblyQueue').disabled=!complete;
    $('megaCounterPanel').hidden=group.kind!=='mega';
    if(group.kind==='mega')counterRows(group,card);
  }

  $('assemblyLayout').onchange=()=>setupPositions(current());
  $('assemblyAttachGroup').onchange=()=>attachPositions(current());
  $('assemblyCreate').onclick=()=>{
    const card=current();
    if(!card||model.groupFor(state,card))return;
    try{
      createLinkedAssembly(card,{layoutId:$('assemblyLayout').value,position:$('assemblyStartPosition').value});
      persist();refreshAll();$('assemblyPanel').open=true;
      status('Created the linked group. Use Single card or Assembly above.');
    }catch(error){status(error.message,true);}
  };
  $('assemblyAttach').onclick=()=>{
    const card=current(),group=openGroups(card).find(item=>item.id===$('assemblyAttachGroup').value);
    if(!card||!group)return;
    if(!confirm('Link this card to '+group.name+'? Its source, crop and perimeter will follow that assembly. Its content and number stay unchanged.'))return;
    if(model.attach(state,group,card,$('assemblyAttachPosition').value)){
      persist();refreshAll();$('assemblyPanel').open=true;status('Linked this card to '+group.name+'.');
    }else status('That position is no longer available.',true);
  };
  $('assemblyGroupName').onchange=event=>{
    const group=model.groupFor(state,current());
    if(!group)return;
    group.name=event.target.value.trim().slice(0,96)||group.name;
    persist();refreshStudio();status('Assembly name updated; individual titles are unchanged.');
  };
  $('assemblyPosition').onchange=event=>{
    const card=current(),group=model.groupFor(state,card);
    if(!group)return;
    if(model.swap(state,card,event.target.value)){
      persist();refreshStudio();status('Position updated. Existing pieces swap rather than overwrite each other.');
    }
  };
  $('assemblyEditArt').onclick=()=>{
    window.MNC_editCardSection?.('art');
    const card=current();
    if(!card)return;
    const host=game.isGameCard(card)?$('gameArtwork'):$('legacyFields');
    host.open=true;host.scrollIntoView({block:'nearest'});
  };
  $('assemblyFill').onclick=()=>{
    const card=current(),group=model.groupFor(state,card);
    if(!group)return;
    try{
      const made=model.fillMissing(state,group,card,assemblyCloneFactory());
      persist();refreshAll();$('assemblyPanel').open=true;status(made.length+' missing piece(s) restored with new card IDs.');
    }catch(error){status(error.message,true);}
  };
  $('assemblyQueue').onclick=()=>{
    const group=model.groupFor(state,current());
    if(!group||model.members(state,group).some(piece=>!piece))return;
    const geometry=model.grid(group),start=state.sheets.length;
    for(let firstRow=0;firstRow<geometry.rows;firstRow+=2){
      const slots=Array(8).fill('');
      for(const [i,tile] of geometry.tiles.entries()){
        if(tile.row>=firstRow&&tile.row<firstRow+2)slots[(tile.row-firstRow)*4+tile.col]=group.memberIds[i];
      }
      state.sheets.push(newPrintSheet(state.sheets.length+1,slots,'slit'));
    }
    persist();renderSheets();
    status('Queued in trim order on '+(state.sheets.length-start)+' new slit-cut sheet(s). You can switch the cut method in Print Sheets.');
  };
  $('assemblyDetach').onclick=()=>{
    const card=current(),group=model.groupFor(state,card);
    if(!group)return;
    if(!confirm('Detach this piece from '+group.name+'? The saved card remains, but its artwork will use its own independent crop. Other cards are kept.'))return;
    model.remove(state,card);
    persist();refreshAll();$('assemblyPanel').open=true;status('Detached the card; its group has an open position.');
  };

  const filmPresets=globalThis.MNC_JUPIE_PRESETS||[];
  const filmIndex=globalThis.MNC_FILM_INDEX||[];
  function syncAward(card){
    $('jupieAwardPanel').hidden=card?.family!=='Jupie Award';
    if(card?.family!=='Jupie Award')return;
    $('jupieAwardCategory').value=card.roleSubtype||card.subtype||'';
    $('jupieAwardSeason').value=card.jupieSeason||'';
    $('jupieWinningFilm').value=card.film||'';
    $('jupieAwardEpisode').value=card.episode||'';
    const titles=[...new Set([...filmIndex.map(entry=>entry.film),...state.cards.map(game.filmTitle)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    const datalist=$('jupieFilmOptions');
    const signature=JSON.stringify(titles);
    if(datalist.dataset.titles!==signature){datalist.replaceChildren(...titles.map(title=>new Option(title,title)));datalist.dataset.titles=signature;}
    const chosen=filmPresets.findIndex(entry=>entry.category===(card.roleSubtype||card.subtype)&&
      String(entry.season)===String(card.jupieSeason||'')&&entry.film===card.film);
    selectChoices($('jupiePreset'),[['','Enter an award manually'],...filmPresets.map((entry,index)=>[String(index),'S'+entry.season+' · '+entry.category+' — '+entry.film])],chosen>=0?String(chosen):'');
    $('jupieEligibilityNote').textContent=card.film?
      'Use only if a displayed Character is from '+card.film+', OR your active Movie is '+card.film+' alongside your Critic.':
      'Enter the winning film to define eligibility.';
  }

  $('jupiePreset').onchange=event=>{
    const card=current(),entry=event.target.value!==''&&filmPresets[Number(event.target.value)];
    if(card?.family!=='Jupie Award'||!entry)return;
    editCardFields(card,{roleSubtype:entry.category,subtype:entry.category,jupieSeason:entry.season,film:entry.film,episode:entry.episode});
    // The award and its film are real source metadata. Its effect and title
    // remain the user's own design, and are never invented by the preset.
    persist();refreshStudio();
  };
  for(const [id,key] of [['jupieAwardCategory','roleSubtype'],['jupieAwardSeason','jupieSeason'],['jupieWinningFilm','film'],['jupieAwardEpisode','episode']]){
    $(id).onchange=event=>{
      const card=current();
      if(card?.family!=='Jupie Award')return;
      const value=event.target.value.trim(),patch={[key]:value};
      if(key==='roleSubtype')patch.subtype=value;
      editCardFields(card,patch);persist();refreshStudio();
    };
  }
  for(const id of ['gameFilm','gameEpisode','roleSubtype','stdSubtype'])$(id).addEventListener('change',()=>syncAward(current()));

  function syncInspector(){
    const card=current();
    syncAssembly(card);syncAward(card);
  }
  const priorRefresh=window.refreshStudio;
  window.refreshStudio=()=>{priorRefresh();syncInspector();};

  // A scenario checker rather than a second game engine. No cards are played
  // or discarded in the project while experimenting with these selectors.
  function testAward(){
    const result=game.jupieEligibility(cardById($('testJupieAward').value),{
      displayedCharacters:[...displayed].map(cardById).filter(Boolean),
      critic:cardById($('testJupieCritic').value),movie:cardById($('testJupieMovie').value),
      itemUsed:$('testJupieItemUsed').checked,project:state});
    $('testJupieResult').textContent=result.reason;
    $('testJupieResult').classList.toggle('mnc-error',!result.eligible&&!!$('testJupieAward').value);
  }

  function displayChips(){
    const host=$('testJupieDisplayed');
    host.replaceChildren(...[...displayed].map(id=>{
      const card=cardById(id),button=element('button',(card?.title||id)+' · Remove');
      button.type='button';button.setAttribute('aria-label','Remove '+(card?.title||id)+' from displayed cards');
      button.onclick=()=>{displayed.delete(id);renderTests();};
      return button;
    }));
    if(!displayed.size)host.append(element('p','No Characters displayed.','muted tiny'));
  }

  function testMega(){
    const group=(state.cardAssemblies||[]).find(item=>item.id===$('testMegaGroup').value);
    const lead=cardById($('testMegaOpponent').value),support=cardById($('testMegaSupport').value);
    const item=cardById($('testMegaItem').value);
    $('testMegaSupport').disabled=lead?.characterCategory!=='Redshirt';
    $('testMegaJupieContext').hidden=item?.family!=='Jupie Award';
    const output=$('testMegaResult');
    if(!group||!lead){output.textContent='Choose a complete Mega and an opposing Character.';return;}
    const pieces=model.members(state,group);
    const opponents=lead.characterCategory==='Redshirt'&&support?[lead,support]:[lead];
    const result=game.resolveRound(pieces,opponents,{project:state,secondItem:item,
      secondItemUsed:$('testMegaItemUsed').checked,secondCritic:cardById($('testMegaCritic').value),secondMovie:cardById($('testMegaMovie').value)});
    if(!result){output.textContent='Choose a legal opposing play and all three matching Mega pieces.';return;}
    const outcome=result.result===1?'Mega wins.':result.result===-1?'The named counter defeats the Mega.':'Draw.';
    output.textContent=outcome+' All '+result.first.discarded.length+' Mega pieces are discarded. Mega player takes '+result.first.defeats+
      ' defeat(s); opponent takes '+result.second.defeats+' defeat(s).';
  }

  function renderTests(){
    if(testProject!==state){testProject=state;displayed.clear();}
    const shown=saved(game.isCharacter),available=new Set(shown.map(card=>card.id));
    for(const id of displayed)if(!available.has(id))displayed.delete(id);
    selectChoices($('testJupieAward'),choices(saved(card=>card.family==='Jupie Award'),'Choose an award'));
    selectChoices($('testJupieCharacter'),choices(shown.filter(card=>!displayed.has(card.id)),'Choose a displayed card'));
    selectChoices($('testJupieCritic'),choices(critics(),'No Critic displayed'));
    selectChoices($('testJupieMovie'),choices(movies(),'No Movie displayed'));
    $('testJupieAdd').disabled=displayed.size>=6||!$('testJupieCharacter').value;
    displayChips();testAward();
    const megaGroups=(state.cardAssemblies||[]).filter(group=>{
      const piece=cardById(group.memberIds[0]);return !!piece&&model.megaGroup(state,piece)===group;
    });
    selectChoices($('testMegaGroup'),[['','Choose a complete Mega'],...megaGroups.map(group=>[group.id,group.name+' ['+group.id+']'])]);
    selectChoices($('testMegaOpponent'),choices(ordinary(),'Choose a Character'));
    const lead=cardById($('testMegaOpponent').value);
    selectChoices($('testMegaSupport'),choices(ordinary().filter(card=>card.characterCategory==='Redshirt'&&card.id!==lead?.id),'None'));
    selectChoices($('testMegaItem'),choices(items(),'No Item'));
    selectChoices($('testMegaCritic'),choices(critics(),'No Critic displayed'));
    selectChoices($('testMegaMovie'),choices(movies(),'No Movie displayed'));
    testMega();
  }
  $('testJupieCharacter').onchange=()=>{$('testJupieAdd').disabled=displayed.size>=6||!$('testJupieCharacter').value;};
  $('testJupieAdd').onclick=()=>{
    const card=cardById($('testJupieCharacter').value);
    if(card&&game.isCharacter(card)&&displayed.size<6)displayed.add(card.id);
    renderTests();
  };
  for(const id of ['testJupieAward','testJupieCritic','testJupieMovie','testJupieItemUsed'])$(id).onchange=testAward;
  for(const id of ['testMegaGroup','testMegaOpponent','testMegaSupport','testMegaItem','testMegaItemUsed','testMegaCritic','testMegaMovie'])$(id).onchange=renderTests;
  const priorGame=window.MNC_renderGamePage;
  window.MNC_renderGamePage=()=>{priorGame?.();renderTests();};

  function editLinks(host,card,layer,refresh){
    host.replaceChildren();
    const group=model.groupFor(state,card);
    host.hidden=group?.kind!=='mega';
    if(host.hidden)return;
    const options=[
      ['Type heading content',['roleSubtype','subtype']],
      ['Card name',['title']],
      ['Quote',['quote','lore']],
      ['Power text',['ruleTitle','ruleText','effectText']],
      ['Accent color',['accent','useTypeColor']],
      ['Type icon',['typeIconGlyph','typeIconAsset']],
      ['Set symbol',['setGlyph','setGlyphAsset']]
    ];
    if(layer&&!MNC_FRONT.isSharedFooterLayer(card,layer.id)&&layer.id!=='border'&&layer.id!=='background'){
      const p='layoutDesign.layers.'+layer.id+'.', t='frontLayout.text.'+(layer.text?.key||layer.id)+'.';
      for(const [label,keys] of [['X position',['x']],['Y position',['y']],['Width',['w']],['Height',['h']],['Visibility',['hidden']],['Fill',['fill']],['Outline',['outline']],['Shadow',['shadow']]])
        options.push([layer.label+' · '+label,keys.map(k=>p+k)]);
      if(layer.text)for(const [label,keys] of [['Font',['font']],['Font size',['size']],['Text color',['color']],['Weight',['style']],['Alignment',['align']]])
        options.push([layer.label+' · '+label,keys.map(k=>t+k)]);
    }
    const details=element('details',undefined,'mega-edit-links');
    details.open=!!layer;
    details.append(element('summary','Linked fields'+(layer?' · '+layer.label:'')));
    details.append(element('p','Link copies the selected piece’s settings to all parts. Unlink keeps their current values. Card numbers stay independent.','muted'));
    const links=new Set(group.editLinks||[]);
    for(const [label,paths] of options){
      const row=element('label',undefined,'mega-edit-link');
      const box=element('input');box.type='checkbox';box.checked=paths.every(p=>links.has(p));
      box.indeterminate=!box.checked&&paths.some(p=>links.has(p));
      box.onchange=()=>{
        if(box.checked&&!confirm('Copy '+label+' from this piece to all Mega pieces and link future edits?')){box.checked=false;return;}
        model.setEditLink(state,card,paths,box.checked);persist();refresh();
      };
      row.append(box,document.createTextNode(label));details.append(row);
    }
    host.append(details);
  }
  window.MNC_ASSEMBLY_UI={prepare,draw,syncInspector,showView,editLinks};
})();
