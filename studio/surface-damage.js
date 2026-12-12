'use strict';
// MNC surface effects: deterministic, bounded, one WebGL context, no animation loop.
(() => {
  const presets=Object.freeze([
    Object.freeze({id:'LX26-D030',number:30,title:'Mario Mario',film:'Super Mario Bros.',paths:[[[-.03,.055],[.13,.14],[.40,.37],[.53,.48],.013,1], [[-.04,.64],[.12,.77],[.39,.93],[.63,1.035],.038,1]]}),
    Object.freeze({id:'LX26-D032',number:32,title:'Frank Dux',film:'Bloodsport',paths:[[[-.04,.31],[.27,.22],[.61,.29],[1.04,.39],.018,.82], [[-.04,.60],[.20,.47],[.43,.29],[.62,.34],.040,1]]}),
    Object.freeze({id:'LX26-D028',number:28,title:'Tank Girl',film:'Tank Girl',paths:[[[.88,.11],[.95,.28],[.66,.53],[.87,.74],.032,1], [[.84,.22],[.86,.36],[.73,.47],[.82,.63],.011,.40]]}),
    Object.freeze({id:'LX26-D031',number:31,title:'The Phantom of the Paradise',film:'Phantom of the Paradise',paths:[[[.27,1.04],[.55,.81],[.79,.75],[1.04,.62],.032,1], [[-.03,.78],[.09,.85],[.13,.94],[.26,1.04],.013,.65]]})
  ]);
  const norm=v=>String(v??'').toLowerCase().replace(/\(\d{4}\)/g,'').replace(/^the\s+/,'').replace(/[^a-z0-9]/g,'');
  const bounded=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d;
  function match(c){
    const role=String(c?.characterCategory||c?.gameType||c?.characterSubtype||'').toLowerCase();
    if(role&&role!=='hero'&&role!=='character')return null;
    const film=norm(c?.film||c?.movieData?.film),title=norm(c?.title);
    return presets.find(p=>norm(p.title)===title&&norm(p.film)===film)||null;
  }
  function normalize(value){
    if(!value||!presets.some(p=>p.id===value.preset))return null;
    return {version:1,preset:value.preset,enabled:value.enabled!==false,height:bounded(value.height,.75,0,1.5),width:bounded(value.width,1,.3,2),reflection:bounded(value.reflection,.85,0,1.5),shadow:bounded(value.shadow,.45,0,1),light:bounded(value.light,35,0,360)};
  }
  const suggested=c=>normalize({preset:match(c)?.id});
  function effective(c,project){
    if(c?.damageRecipe!=null)return normalize(c.damageRecipe);
    // Only automatic on explicit future collection identities. The original
    // physical LX26 errors must not silently alter the saved digital masters.
    const set=String(c?.collectionCode||project?.catalogCollections?.[c?.collectionId]?.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(set&&set!=='LX26'&&set!=='LE26P')return suggested(c);
    return null;
  }
  const VERT=`attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
  const FRAG=`precision highp float;
    varying vec2 uv;uniform sampler2D source;uniform vec2 size;
    uniform vec2 p0[2],p1[2],p2[2],p3[2];uniform vec2 profile[2];
    uniform float height,width,reflection,shadow,light;
    vec2 bezier(vec2 a,vec2 b,vec2 c,vec2 d,float t){float u=1.-t;return u*u*u*a+3.*u*u*t*b+3.*u*t*t*c+t*t*t*d;}
    // Piecewise closest points on a curved air pocket, with a varying
    // cross-section. Distance is measured in card-width units.
    float pocket(vec2 q,vec2 a,vec2 b,vec2 c,vec2 d,vec2 pr){
      vec2 aspect=vec2(1.,size.y/size.x);q*=aspect;a*=aspect;b*=aspect;c*=aspect;d*=aspect;
      vec2 low=min(min(a,b),min(c,d))-vec2(pr.x*width),high=max(max(a,b),max(c,d))+vec2(pr.x*width);
      if(any(lessThan(q,low))||any(greaterThan(q,high)))return 0.;
      float nearest=100.,bestT=0.;vec2 old=a;
      for(int j=1;j<=12;j++){float t=float(j)/12.;vec2 next=bezier(a,b,c,d,t);vec2 v=next-old;
        float f=clamp(dot(q-old,v)/max(dot(v,v),.0000001),0.,1.);
        float dist=length(q-(old+f*v));if(dist<nearest){nearest=dist;bestT=(float(j-1)+f)/12.;}old=next;}
      float shape=.28+.72*pow(max(0.,sin(bestT*3.14159265)),.65);
      float w=pr.x*width*shape;float r=nearest/max(w,.0001);
      float membrane=pow(max(0.,1.-r*r),2.);
      float taper=smoothstep(0.,.045,bestT)*(1.-smoothstep(.955,1.,bestT));
      return membrane*taper*pr.y*(.55+.45*shape)*height*.018;
    }
    float field(vec2 q){float h=0.;for(int i=0;i<2;i++)h=max(h,pocket(q,p0[i],p1[i],p2[i],p3[i],profile[i]));return h;}
    void main(){
      vec4 original=texture2D(source,uv);float h=field(uv);
      if(h<.0000001||original.a<.001){gl_FragColor=original;return;}
      vec2 eps=max(vec2(.0007),1./size);
      vec2 g=vec2((field(uv+vec2(eps.x,0.))-field(uv-vec2(eps.x,0.)))/(2.*eps.x),(field(uv+vec2(0.,eps.y))-field(uv-vec2(0.,eps.y)))/(2.*eps.y)*size.x/size.y);
      vec3 N=normalize(vec3(-g,1.));float a=light*.0174532925;
      vec3 L=normalize(vec3(cos(a)*.95,sin(a)*.95,1.));vec3 H=normalize(L+vec3(0.,0.,1.));
      float flat=pow(max(H.z,0.),62.);float spec=max(0.,pow(max(dot(N,H),0.),62.)-flat);
      vec3 H2=normalize(vec3(-.42,.14,1.));float spec2=max(0.,pow(max(dot(N,H2),0.),110.)-pow(H2.z,110.));
      float mask=smoothstep(.000005,.0009,h);float fres=pow(1.-max(N.z,0.),2.);
      vec2 displacement=clamp(g*.0025,vec2(-.012),vec2(.012));
      vec4 through=texture2D(source,clamp(uv+displacement,vec2(0.),vec2(1.)));
      vec3 color=mix(original.rgb,through.rgb,mask*through.a*.9);
      float dark=clamp(dot(g,normalize(L.xy))*.36,0.,.5);
      color*=1.-dark*shadow*mask;
      color=mix(color,color*.87+vec3(.055),mask*.34);
      vec3 reflected=vec3(.99,.98,.95);color=mix(color,reflected,clamp((spec*.92+spec2*.40+fres*.16)*reflection*mask,0.,.94));
      gl_FragColor=vec4(clamp(color,0.,1.),original.a);
    }`;
  let engine=null,unavailable=false;
  function init(){
    if(engine||unavailable)return engine;
    try{
      const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});
      if(!gl)throw Error('WebGL unavailable');
      const shader=(type,code)=>{const x=gl.createShader(type);gl.shaderSource(x,code);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
      const vs=shader(gl.VERTEX_SHADER,VERT),fs=shader(gl.FRAGMENT_SHADER,FRAG),program=gl.createProgram();
      gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      const buffer=gl.createBuffer(),texture=gl.createTexture();gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const u={};for(const key of ['source','size','p0[0]','p1[0]','p2[0]','p3[0]','profile[0]','height','width','reflection','shadow','light'])u[key]=gl.getUniformLocation(program,key);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable=true;engine=null;},{once:true});
      engine={canvas,gl,program,u,texture};return engine;
    }catch(e){unavailable=true;console.warn('Damage Lab disabled:',e);return null;}
  }
  function applyGPU(target,recipe){
    const r=normalize(recipe);if(!r?.enabled||!r.height||!target?.width||!target?.height)return false;
    const e=init();if(!e)return false;const {canvas,gl,u}=e;
    try{
      if(gl.isContextLost()||target.width>gl.getParameter(gl.MAX_TEXTURE_SIZE)||target.height>gl.getParameter(gl.MAX_TEXTURE_SIZE))return false;
      if(canvas.width!==target.width)canvas.width=target.width;if(canvas.height!==target.height)canvas.height=target.height;
      gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(e.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,e.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,target);
      gl.uniform1i(u.source,0);gl.uniform2f(u.size,target.width,target.height);
      const p=presets.find(p=>p.id===r.preset);for(let i=0;i<4;i++)gl.uniform2fv(u['p'+i+'[0]'],new Float32Array(p.paths.flatMap(a=>a[i])));
      gl.uniform2fv(u['profile[0]'],new Float32Array(p.paths.flatMap(a=>[a[4],a[5]])));
      for(const k of ['height','width','reflection','shadow','light'])gl.uniform1f(u[k],r[k]);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return false;
      const ctx=target.getContext('2d');ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='copy';ctx.drawImage(canvas,0,0);}finally{ctx.restore();}return true;
    }catch(e){console.warn('Damage render skipped:',e);return false;}
  }

  // One bounded height field, reused when only lighting changes.
  let cached=null,lastBackend='none';
  function heightField(w,h,r){
    const key=[w,h,r.preset,r.height,r.width].join('|');
    if(cached?.key===key)return cached;
    const f=new Float32Array(w*h);let left=w,top=h,right=-1,bottom=-1;
    const p=presets.find(x=>x.id===r.preset);
    for(const [a,b,c,d,pr,amp] of p.paths){
      const point=t=>{const u=1-t;return [(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0])*w,(u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1])*h];};
      const steps=40,pad=Math.ceil(pr*r.width*w)+2;
      let start=point(0);
      for(let j=1;j<=steps;j++){
        const end=point(j/steps),dx=end[0]-start[0],dy=end[1]-start[1],den=Math.max(1e-8,dx*dx+dy*dy);
        const x0=Math.max(0,Math.floor(Math.min(start[0],end[0])-pad)),x1=Math.min(w-1,Math.ceil(Math.max(start[0],end[0])+pad));
        const y0=Math.max(0,Math.floor(Math.min(start[1],end[1])-pad)),y1=Math.min(h-1,Math.ceil(Math.max(start[1],end[1])+pad));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const u=Math.max(0,Math.min(1,((x+.5-start[0])*dx+(y+.5-start[1])*dy)/den)),t=(j-1+u)/steps;
          const shape=.28+.72*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.65),radius=Math.max(.01,pr*r.width*shape*w);
          const xx=x+.5-start[0]-u*dx,yy=y+.5-start[1]-u*dy,q=(xx*xx+yy*yy)/(radius*radius);
          if(q>=1)continue;
          const taper=Math.max(0,Math.min(1,t/.045,(1-t)/.045)),z=(1-q)**2*taper*amp*(.55+.45*shape)*r.height*.018*w;
          const i=y*w+x;if(z>f[i])f[i]=z;
          if(z>0){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
        }
        start=end;
      }
    }
    cached={key,f,left,top,right,bottom};return cached;
  }
  function software(target,r){
    const w=target.width,h=target.height;if(w*h>2400000)return false;
    const ctx=target.getContext('2d');if(!ctx)return false;
    const {f,left,top,right,bottom}=heightField(w,h,r);if(right<left)return false;
    const im=ctx.getImageData(0,0,w,h),src=im.data.slice(),out=im.data;
    const a=r.light*Math.PI/180,lx=Math.cos(a),ly=Math.sin(a);
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const i=y*w+x,j=i*4,z=f[i];if(z<=0||!src[j+3])continue;
      const gx=(f[y*w+Math.min(w-1,x+1)]-f[y*w+Math.max(0,x-1)])*.5,gy=(f[Math.min(h-1,y+1)*w+x]-f[Math.max(0,y-1)*w+x])*.5;
      const n=1/Math.hypot(gx,gy,1),nx=-gx*n,ny=-gy*n,side=nx*lx+ny*ly,slope=Math.hypot(nx,ny);
      const mask=Math.min(1,z/(.00065*w));
      // Broad contact shadow plus narrow directional reflection lobes on the raised membrane.
      const shadow=1-Math.min(.70,Math.max(0,-side)*1.7)*r.shadow*mask;
      const spec=Math.exp(-Math.pow((side-.40)/.16,2)),rim=Math.exp(-Math.pow((slope-.58)/.15,2));
      const opposite=Math.exp(-Math.pow((side+.52)/.09,2));
      const ref=Math.min(.94,(spec*.76+rim*.14+opposite*.14)*Math.min(1,slope*4)*r.reflection*mask);
      const sx=Math.max(0,Math.min(w-1,Math.round(x+Math.max(-.012,Math.min(.012,gx*.003))*w))),sy=Math.max(0,Math.min(h-1,Math.round(y+Math.max(-.012,Math.min(.012,gy*.003))*w)));
      const k=(sy*w+sx)*4,blend=mask*src[k+3]/255*.9;
      for(let ch=0;ch<3;ch++){let v=(src[j+ch]*(1-blend)+src[k+ch]*blend)*shadow;v=v*(1-mask*.045)+4*mask;out[j+ch]=v*(1-ref)+(ch===0?252:ch===1?250:242)*ref;}
    }
    ctx.putImageData(im,0,0);return true;
  }
  function apply(target,recipe){
    const r=normalize(recipe);lastBackend='none';
    if(!r?.enabled||!r.height||!target?.width||!target?.height)return false;
    // Use the same deterministic software renderer on mobile and desktop.
    // WebGL remains available as a fallback for larger surfaces.
    try{if(software(target,r)){lastBackend='Software shader';return true;}}catch(e){console.warn('Damage software render skipped:',e);}
    if(applyGPU(target,r)){lastBackend='WebGL';return true;}return false;
  }
  // Return copies so the historical geometry cannot be edited accidentally.
  globalThis.MNC_DAMAGE=Object.freeze({presets:()=>JSON.parse(JSON.stringify(presets)),match:c=>match(c)?.id||'',normalize,suggested,effective,apply,backend:()=>lastBackend,available:()=>true});
})();
