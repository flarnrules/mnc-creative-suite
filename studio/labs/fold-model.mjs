import {familyIds,treeGenerationLimit} from './fractal-families.mjs?v=0.9.25';

export const defaults={"labMode": "fractal", "colorAmount": 0.65, "colorHue": 0.045, "colorPulse": 0.12, "colorSaturation": 0.12, "colorDrift": 0, "layerRed": 1, "layerYellow": 0.7, "layerGreen": 1, "layerCyan": 1, "layerBlue": 0.7, "layerMagenta": 0.7, "layerDark": 0.1, "artFrequency": 1.7, "artDrift": 0.37, "artMemory": 0.35, "dimensionMix": 0, "sliceZ": 0, "sliceW": 0, "rotateXZ": 0, "rotateXW": 0, "rotateYW": 0, "rotateZW": 0, "depthWave": 0, "recurrenceSpin": 0, "power": 2, "juliaMorph": 0, "bailout": 8, "quaternionZ": 0.12, "quaternionW": 0.03, "dragonTurn": 90, "dragonScale": 1,treeGenerations:7,treeSpread:32,treeScale:.71,treeCurl:7,repeatStyle:'mirror',repeatDensity:3,repeatOffsetX:0,repeatOffsetY:0,repeatHue:0,family:'fold',artSource:'',artName:'',artMode:0,fractalAmount:1,artMix:.8,artWarp:.25,rotationZ:0,tiltX:0,tiltY:0,juliaReal:-.7,juliaImag:.27,depth:64,foldX:.43,foldY:.31,foldGain:1,foldTrap:0,foldRadius:.5,foldPhase:0,foldPanX:0,foldPanY:0,iterations:8,zoom:1,twist:35,scale:2.6,contrast:1,hue:.12,view:'spectrum'};
export const controls={
 repeatDensity:[.5,16,.01,'Tile density','repeatControls','Artwork tiles per viewport height at 1× zoom. The image aspect ratio is preserved.'],
 repeatOffsetX:[-2,2,.001,'Tile offset X','repeatControls','Shift horizontally in tile widths. Two tiles form a complete repeat in either tiling style.'],
 repeatOffsetY:[-2,2,.001,'Tile offset Y','repeatControls','Shift vertically in tile heights. Dragging wraps instead of stopping at a boundary.'],
 repeatHue:[0,1,.001,'Tile hue shift','repeatControls','Zero preserves the original artwork colors. A full turn of one connects seamlessly in a loop.'],
 fractalAmount:[0,1,.01,'Fractal amount','artControls','Zero fits the original artwork in the preview. Raise this to blend in the fractal.'],"colorAmount":[0, 1, 0.001, "Living color strength", "colorLayers", "Mix the color animation with your original drawing. Zero restores the original image."],"colorHue":[0, 0.25, 0.001, "Hue breathing", "colorLayers", "Maximum hue shift in turns. Small values preserve the original color identity."],"colorPulse":[0, 0.4, 0.001, "Light pulse", "colorLayers", "Gentle luminance changes within the selected color layers."],"colorSaturation":[0, 0.5, 0.001, "Saturation breathing", "colorLayers", "Changes color intensity while preserving the image structure."],"colorDrift":[0, 0.02, 0.0001, "Bounded drift \u00b7 image fraction", "colorLayers", "Zero means no spatial warp. Maximum is 2% of the image dimension; edges stay anchored."],"artFrequency":[0.1, 8, 0.001, "Artwork sampling scale", "artControls", "Size of the artwork field sampled inside each iteration."],"artDrift":[0, 2, 0.001, "Artwork travel per iteration", "artControls", "Moves artwork sampling through the orbit rather than stamping it on screen."],"artMemory":[0, 0.95, 0.001, "Artwork memory", "artControls", "Smooths the recursive artwork influence between successive steps."],"dimensionMix":[0, 1, 0.001, "Higher-dimensional coupling", "dimensions", "Mixes internal X/Y/Z/W evolution into the planar recurrence. Quaternion Julia is always four-dimensional."],"sliceZ":[-2, 2, 0.001, "Z slice \u00b7 depth", "dimensions", "Moves the visible cross-section through the internal depth coordinate."],"sliceW":[-2, 2, 0.001, "W slice \u00b7 fourth dimension", "dimensions", "Moves through the fourth coordinate."],"depthWave":[0, 2, 0.001, "Internal depth wave", "dimensions", "Bends the slice through the hidden dimensions."],"recurrenceSpin":[-180, 180, 0.1, "Rotation per iteration", "familyControls", "Changes the internal recurrence rather than rotating the screen."],"power":[1.5, 6, 0.001, "Complex power", "familyControls", "Two gives quadratic sets; cubic uses this value plus one."],"juliaMorph":[0, 1, 0.001, "Mandelbrot \u2194 Julia morph", "familyControls", "Mixes pixel coordinates with the Julia constant."],"bailout":[2, 32, 0.01, "Escape radius", "familyControls", "Radius at which an orbit escapes."],"quaternionZ":[-1.5, 1.5, 0.001, "Quaternion constant Z", "familyControls", "Third component of the quaternion constant."],"quaternionW":[-1.5, 1.5, 0.001, "Quaternion constant W", "familyControls", "Fourth component of the quaternion constant."],"dragonTurn":[45, 135, 0.1, "Dragon recursive turn", "familyControls", "90 degrees recovers the classic Heighway dragon."],"dragonScale":[0.65, 1.12, 0.0001, "Dragon branch magnification", "familyControls", "Scale of each new recursive branch."],"rotateXZ":[-180, 180, 0.1, "X\u2013Z internal rotation", "dimensions", "Rotates these coordinates inside each iteration."],"rotateXW":[-180, 180, 0.1, "X\u2013W internal rotation", "dimensions", "Rotates these coordinates inside each iteration."],"rotateYW":[-180, 180, 0.1, "Y\u2013W internal rotation", "dimensions", "Rotates these coordinates inside each iteration."],"rotateZW":[-180, 180, 0.1, "Z\u2013W internal rotation", "dimensions", "Rotates these coordinates inside each iteration."],"layerRed":[0, 1, 0.01, "Red layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerYellow":[0, 1, 0.01, "Yellow layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerGreen":[0, 1, 0.01, "Green layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerCyan":[0, 1, 0.01, "Cyan layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerBlue":[0, 1, 0.01, "Blue layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerMagenta":[0, 1, 0.01, "Magenta layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],"layerDark":[0, 1, 0.01, "Dark layer response", "colorLayers", "Zero anchors this color range. Higher values let it respond independently; adjacent ranges blend softly."],
 rotationZ:[-180,180,.1,'Whole-pattern Z rotation','spatial','Rotates the entire pattern without changing the internal fold rule.'],
 tiltX:[-60,60,.1,'Perspective tilt X','spatial','Tilts the pattern plane in perspective. This is a flat fractal plane, not a volumetric fractal.'],
 tiltY:[-60,60,.1,'Perspective tilt Y','spatial','Tilts the pattern plane sideways. Included in recordings and exports.'],
 artMix:[0,1,.01,'Artwork color blend','artControls','Mix the original spectrum with colors sampled from your artwork.'],
 artWarp:[0,3,.001,'Artwork influence','artControls','Light and dark parts of your artwork bend the starting coordinates.'],
 juliaReal:[-1.5,1.5,.001,'Julia constant · real','familyControls','Real part of the constant c in z² + c.'],
 juliaImag:[-1.5,1.5,.001,'Julia constant · imaginary','familyControls','Imaginary part of the constant c in z² + c.'],
 depth:[8,192,1,'Escape iterations','familyControls','Maximum escape-time steps. Higher values reveal more boundary detail and cost more rendering time.'],
 twist:[0,360,1,'Rotation / twist','geometry','Rotation changes which direction the next mirrored fold travels.'],
 foldX:[-2,2,.01,'Offset X','geometry','Horizontal translation after each fold. Try tiny changes.'],
 foldY:[-2,2,.01,'Offset Y','geometry','Vertical translation after each fold. Unequal offsets break the symmetry.'],
 foldGain:[.5,1.8,.0001,'Iteration magnification','geometry','Multiplies the folded coordinates at each step. One reproduces the original formula.'],
 iterations:[1,24,1,'Iterations','geometry','The number of steps in the fractal. Kaleidoscope at 1 shows loaded artwork before folding it.'],
 treeGenerations:[1,treeGenerationLimit,1,'Generations','familyControls','One shows the stem. Each additional generation repeats it at the branch tips.'],
 treeSpread:[12,72,.1,'Branch spread','familyControls','The angle of each new branch from its parent.'],
 treeScale:[.45,.79,.001,'Branch scale','familyControls','How large each branch is relative to its parent.'],
 treeCurl:[-32,32,.1,'Stem curl','familyControls','The bend repeated along each branch.'],
 foldRadius:[.05,2,.01,'Ring radius','bands','The ring trap measures distance to a circular boundary.'],
 scale:[.5,8,.1,'Band density','bands','Multiplies the orbit-trap distance inside the cosine, producing more or fewer bands.'],
 contrast:[.3,3,.01,'Contrast','bands','Raises the band brightness to this power. Higher values make narrower bright regions.'],
 foldPhase:[0,6.283,.01,'Pattern phase','bands','Moves the cosine bands, or travels horizontally through repeated artwork tiles.'],
 zoom:[.3,6,.01,'Zoom','appearance','Magnifies the coordinate domain. It does not increase the iteration count.'],
 foldPanX:[-4,4,.01,'Pan X','appearance','Moves the starting position before folding.'],
 foldPanY:[-4,4,.01,'Pan Y','appearance','Moves the starting position before folding.'],
 hue:[0,1,.01,'Palette hue','appearance','Colors the preview only. Foil Lab uses its own angle-driven rainbow and lighting.']};
export const studies={original:{},petal:{twist:60,foldX:.62,foldY:.26,foldGain:1.12,foldTrap:1,foldRadius:.38,scale:2,iterations:12},glass:{twist:137,foldX:.81,foldY:-.24,foldGain:1.35,foldTrap:2,iterations:15,scale:3.1},ripple:{twist:17,foldX:.18,foldY:.57,foldGain:.92,foldTrap:1,foldRadius:.7,iterations:10,scale:4.2},cross:{twist:45,foldX:.61,foldY:.61,foldGain:1.08,foldTrap:3,scale:1.8,iterations:14}};
export function validate(data){const s={...defaults};if(!data||typeof data!=='object')return s;for(const [key,[min,max,step]]of Object.entries(controls))if(Number.isFinite(data[key]))s[key]=Math.max(min,Math.min(max,step===1?Math.round(data[key]):data[key]));if(Number.isInteger(data.foldTrap)&&data.foldTrap>=0&&data.foldTrap<=3)s.foldTrap=data.foldTrap;if(familyIds.includes(data.family))s.family=data.family;if([0,1,2,3,4,5,6].includes(data.artMode))s.artMode=data.artMode;if(typeof data.artSource==='string'&&data.artSource.length<900000&&(/^$/.test(data.artSource)||/^assets\/fractal-art\/(?:[1-9]|262|demo)\.webp$/.test(data.artSource)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(data.artSource)))s.artSource=data.artSource;if(typeof data.artName==='string')s.artName=data.artName.slice(0,80);if(['fractal','living','repeat'].includes(data.labMode))s.labMode=data.labMode;if(['mirror','straight'].includes(data.repeatStyle))s.repeatStyle=data.repeatStyle;if(['spectrum','mono','reverse'].includes(data.view))s.view=data.view;return s;}
// Studies contain only pattern geometry. Artwork, mode, colors, camera, phase,
// current recordings and other exploration settings are not defaulted again.
const studyGeometryKeys=Object.keys(controls).filter(key=>
 ['geometry','familyControls','dimensions'].includes(controls[key][4]));
const studyGeometry={...Object.fromEntries(studyGeometryKeys.map(key=>[key,defaults[key]])),
 foldTrap:defaults.foldTrap,foldRadius:defaults.foldRadius,scale:defaults.scale};
export const studyRecipes={
 ...Object.fromEntries(Object.entries(studies).map(([id,params])=>[id,{family:'fold',params}])),
 living:{family:'fold',params:{scale:1.2}},
 ink:{family:'fold',params:{iterations:14,foldGain:1.09,twist:63},
   art:{artMode:4,artWarp:.2,artFrequency:1.1,artDrift:.41,artMemory:.45}},
 hyperfold:{family:'fold',params:{dimensionMix:1,sliceZ:.25,sliceW:-.3,rotateXZ:24,rotateXW:38,rotateYW:-17,rotateZW:12,depthWave:.35,iterations:14,foldGain:1.12,twist:60}},
 quaternion:{family:'quaternion',params:{juliaReal:-.28,juliaImag:.65,sliceZ:.2,sliceW:.15,rotateXW:18,rotateZW:30,dimensionMix:1,depth:48,twist:0}}
};
function addArtworkFallback(state,fallback){
 if(state.artSource||!fallback?.artSource)return state;
 return validate({...state,artSource:fallback.artSource,artName:fallback.artName});
}
export function selectMode(state,mode,fallback){
 const next=validate({...state,labMode:mode});
 return next.labMode==='fractal'?next:addArtworkFallback(next,fallback);
}
export function applyStudy(state,selection,fallback){
 if(familyIds.includes(selection))return validate({...state,family:selection});
 if(typeof selection!=='string'||!selection.startsWith('study:'))return validate(state);
 const id=selection.slice(6);
 if(!Object.hasOwn(studyRecipes,id))return validate(state);
 const recipe=studyRecipes[id];
 const next=validate({...state,...studyGeometry,...recipe.params,...recipe.art,family:recipe.family});
 // Only the explicitly artwork-driven Recursive ink study changes the art coupling.
 return recipe.art?addArtworkFallback(next,fallback):next;
}
export function selectedStudy(state){
 for(const [id,recipe] of Object.entries(studyRecipes)){
  if(state.family!==recipe.family)continue;
  if(Object.entries({...studyGeometry,...recipe.params,...recipe.art}).every(([key,value])=>state[key]===value))
   return 'study:'+id;
 }
 return state.family;
}
export const repeatPeriod=2;
export function wrapTileOffset(value){return ((value+1)%repeatPeriod+repeatPeriod)%repeatPeriod-1;}
export function panRepeatingArtwork(state,dx,dy,aspect=1){
 const angle=state.rotationZ*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const scale=state.repeatDensity/state.zoom;
 return validate({...state,
  repeatOffsetX:wrapTileOffset(state.repeatOffsetX-(c*dx+s*dy)*scale/Math.max(.001,aspect)),
  repeatOffsetY:wrapTileOffset(state.repeatOffsetY-(-s*dx+c*dy)*scale)});
}
export function freezeMotionFrame(frame){
 if(frame.labMode!=='repeat')return validate(frame);
 const cycle=(value,period)=>((value%period)+period)%period;
 return validate({...frame,repeatOffsetX:wrapTileOffset(frame.repeatOffsetX),
  repeatOffsetY:wrapTileOffset(frame.repeatOffsetY),repeatHue:cycle(frame.repeatHue,1),
  foldPhase:cycle(frame.foldPhase,Math.PI/4)});
}
export function artworkBaseline(state){
 if(state.labMode==='repeat')return validate({...state,repeatDensity:1,repeatOffsetX:0,repeatOffsetY:0,repeatHue:0,
   repeatStyle:'mirror',foldPhase:0,zoom:1,rotationZ:0,tiltX:0,tiltY:0});
 const repeat=Object.fromEntries(Object.keys(defaults).filter(key=>key.startsWith('repeat')).map(key=>[key,state[key]??defaults[key]]));
 const next=validate({...defaults,...repeat,family:state.family,labMode:state.labMode,artSource:state.artSource,artName:state.artName,
   fractalAmount:state.artSource?0:1,artMode:state.artSource?1:0,artMix:1,artWarp:0,
   ...(state.family==='tree'?{treeGenerations:controls.treeGenerations[0]}:{}),
   iterations:controls.iterations[0],depth:controls.depth[0],foldX:0,foldY:0,twist:0,scale:controls.scale[0]});
 // Living color strength is the baseline control in Living Artwork, rather
 // than switching the lab to mathematics or leaving a second zero blend.
 if(next.labMode==='living')return validate({...next,fractalAmount:1,colorAmount:0,colorDrift:0,artMode:state.artMode});
 return next;
}
export function orbit(s,start=[.27,.19]){const a=s.twist*Math.PI/180,c=Math.cos(a),n=Math.sin(a);let [x,y]=start;const points=[[x,y]];for(let i=0;i<s.iterations;i++){const ax=Math.abs(x),ay=Math.abs(y);x=s.foldGain*(c*ax+n*ay)-s.foldX;y=s.foldGain*(-n*ax+c*ay)-s.foldY;points.push([x,y]);}return points;}
export function transfer(s,region){const out={version:1,region:region===2?2:1};for(const key of ['foldX','foldY','foldGain','foldTrap','foldRadius','foldPhase','foldPanX','foldPanY','iterations','zoom','twist','scale','contrast'])out[key]=s[key];return out;}
export function vary(s,random=Math.random){
 const n={...s};
 const keys=s.labMode==='repeat'?['repeatDensity','repeatOffsetX','repeatOffsetY']:s.family==='tree'?['treeSpread','treeScale','treeCurl']:['twist','foldX','foldY','foldGain','scale'];
 for(const key of keys){const [min,max]=controls[key];n[key]+=(random()-.5)*(max-min)*.08;}
 return validate(n);
}

export function showsOriginalArtwork(s){
 return !!s.artSource&&s.labMode!=='repeat'&&(s.fractalAmount===0||(s.labMode==='living'&&s.colorAmount===0)||(s.labMode==='fractal'&&s.family==='fold'&&s.iterations===1));
}

export function needsCapturedPattern(s){
 // Foil Lab's editable fold settings start at three. Capture earlier steps as they look here.
 return s.iterations<3||(s.artSource&&s.fractalAmount<1)||s.labMode!=='fractal'||s.family!=='fold'||s.artMode!==0||s.rotationZ!==0||s.tiltX!==0||s.tiltY!==0||s.dimensionMix!==0||s.recurrenceSpin!==0;
}
