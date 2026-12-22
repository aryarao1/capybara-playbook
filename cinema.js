// Cover performance followed by a 3D bedroom and movable actor.
(() => {
  'use strict';
  const T = window.THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => { const t = clamp(x); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  let renderer, scene, camera, actor, quilt;
  let cancel = () => {};
  let ready = false;

  const canvas = document.createElement('canvas');
  canvas.className = 'movie-actor';
  canvas.setAttribute('aria-hidden','true');
  const group = (parent,x=0,y=0,z=0) => {
    const node = new T.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  };
  const paint = color => new T.MeshStandardMaterial({color,roughness:.79});
  function mesh(parent,geometry,material,x,y,z) {
    const node = new T.Mesh(geometry,material.isMaterial ? material : paint(material));
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  let sphere, ankle;
  function oval(parent,material,x,y,z,w,h,d) {
    const m = mesh(parent,sphere,material,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function line(parent,points,radius,material) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(parent,new T.TubeGeometry(path,12,radius,6,false),material,0,0,0);
  }

  // Short radial fibers catch the rim light around the soft toy's silhouette.
  function fuzz(surface,count,color) {
    const vertices = [], colors = [];
    const base = new T.Color(color);
    let seed=825;
    const random = () => (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<count;i++){
      const z=2*random()-1, a=2*Math.PI*random(), r=Math.sqrt(1-z*z);
      const x=r*Math.cos(a), y=r*Math.sin(a);
      const len=.012+.02*random();
      vertices.push(x*.997,y*.997,z*.997,x*(1+len),y*(1+len)-.012,z*(1+len));
      const b=.52+.45*random()+y*.32+x*-.12;
      for(const v of [b*.76,b*1.22]) colors.push(base.r*v,base.g*v,base.b*v);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    surface.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.45,depthWrite:false})));
  }

  function makeActor() {
    const root=group(scene), body=group(root), head=group(body,0,.67,0);
    const fur=0xf1a053, cocoa=0xa45232, brown=0x512316;
    const torso=oval(body,fur,0,-.42,0,1.14,1.14,.81);
    fuzz(torso,1600,fur);
    const face=oval(head,fur,0,0,0,1.13,.93,.85);
    fuzz(face,2600,fur);
    const muzzle=oval(head,0xb36643,0,-.084,.768,.47,.335,.185);
    fuzz(muzzle,500,0xb36643);
    const eyes=[],arms=[],feet=[],legs=[],lids=[];
    const glass=new T.MeshStandardMaterial({color:0x271319,roughness:.17});
    const highlight=new T.MeshBasicMaterial({color:0xfffaff});
    const mask=group(head,0,.09,.87);
    for (const side of [-1,1]) {
      const ear=oval(head,cocoa,.69*side,.695,-.046,.245,.242,.16);
      fuzz(ear,220,cocoa);
      oval(head,0x80402e,.69*side,.695,.032,.153,.145,.11);
      const eye=group(head,.485*side,.116,.775);
      oval(eye,glass,0,0,0,.077,.081,.068);
      oval(eye,highlight,-.018,.031,.062,.017,.017,.009);
      eyes.push(eye);
      lids.push(line(head,[[.485*side-.085,.12,.796],[.485*side,.09,.817],[.485*side+.085,.12,.796]],.014,brown));
      oval(head,0xff8190,.68*side,-.063,.685,.147,.083,.037).rotation.y=side*.54;
      oval(head,brown,side*.137,-.016,.946,.049,.029,.014).rotation.z=side*.5;
      line(head,[[0,-.139,.958],[side*.046,-.20,.948],[side*.138,-.201,.934],[side*.188,-.142,.931]],.015,0x542113);
      const arm=group(body,side*.801,-.25,.37);
      oval(arm,fur,0,-.25,0,.272,.458,.258);
      oval(arm,cocoa,0,-.58,0,.212,.191,.201);
      arms.push(arm);
      const leg=group(body,side*.46,-.91,.14);
      oval(leg,fur,0,-.36,0,.36,.56,.34);
      legs.push(leg);
      const foot=group(body,side*.57,-1.205,.512);
      oval(foot,cocoa,0,0,0,.316,.326,.29);
      for (let j=-1;j<=1;j+=2) line(foot,[[j*.057,.233,.194],[j*.07,.165,.245],[j*.07,.081,.277]],.01,0x70381f);
      feet.push(foot);
      oval(mask,0x9a65c6,side*.34,0,0,.491,.244,.157);
      line(mask,[[side*.39-.159,.021,.157],[side*.39,-.055,.165],[side*.39+.159,.021,.157]],.016,0x512c66);
      for(const k of [-1,0,1]) line(mask,[[side*.39+k*.092,-.032,.167],[side*.39+k*.119,-.098,.168]],.011,0x512c66);
    }
    return {root,body,head,arms,feet,legs,eyes,lids,mask,torso};
  }

  function makeQuilt() {
    const geometry=new T.PlaneGeometry(1,1,64,36);
    const tile=document.createElement('canvas');
    tile.width=640;tile.height=384;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#fff5dc';ctx.fillRect(0,0,640,384);
    ctx.fillStyle='#ffca58';
    for(let y=0;y<6;y++)for(let x=y%2;x<10;x+=2)ctx.fillRect(x*64,y*64,64,64);
    ctx.strokeStyle='#ec9362';ctx.lineWidth=22;ctx.strokeRect(0,0,640,384);
    ctx.strokeStyle='#fff6d8';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(6,6,628,372);
    const fabric=new T.CanvasTexture(tile);
    fabric.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshStandardMaterial({map:fabric,side:T.DoubleSide,roughness:1});
    return mesh(scene,geometry,material,0,0,0);
  }
  function init(){
    if(!T || !canvas.getContext('webgl2',{alpha:true,antialias:true}))return false;
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-5.725,5.725,6.87,-6.87,.1,55);
    camera.position.z=24;
    ankle=new T.Vector3();
    sphere=new T.SphereGeometry(1,24,16);
    scene.add(new T.HemisphereLight(0xfffaff,0xffcdc3,1.58));
    for(const [x,y,z,power] of [[-4,6,7,1.94],[1,4,-3,3.4],[6,2,4,.69]]){
      const light=new T.DirectionalLight(0xfff3e6,power);
      light.position.set(x,y,z);scene.add(light);
    }
    actor=makeActor();quilt=makeQuilt();
    return true;
  }

  function attach(parent,frame,playing=false){
    cancel();
    parent.append(canvas);
    let id, last=-1, time=0;
    const resize=()=>{
      const width=parent.clientWidth;
      if(width)renderer.setSize(width,parent.clientHeight,false);
    };
    const observer=new ResizeObserver(resize);
    observer.observe(parent);resize();
    function tick(now){
      if(!parent.isConnected || canvas.parentNode!==parent)return;
      if(last>=0 && !playing && now-last<31){id=requestAnimationFrame(tick);return;}
      if(last>=0)time+=Math.min(250,now-last)/1000;
      last=now;
      frame(time);
      renderer.render(scene,camera);
      id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
    cancel=()=>{cancelAnimationFrame(id);observer.disconnect();canvas.remove();};
  }

  function pose(time,closed,look=0){
    const {body,head,eyes,lids,arms,feet,mask,torso}=actor;
    const breathe=reduce.matches?0:Math.sin(time*2.72);
    body.position.set(0,.016*breathe,0);
    body.rotation.set(0,0,0);
    torso.scale.y=1.14+.026*breathe;
    torso.scale.x=1.14+.019*breathe;
    head.position.set(0,.67+.014*breathe,.085);
    head.rotation.set(0,look*.14,0);
    const blink=closed?0:reduce.matches?1:clamp(Math.abs(time%3.32-2.22)*10);
    mask.visible=false;
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      eyes[i].scale.y=Math.max(.01,blink);
      eyes[i].position.x=.485*s+look*.022;
      eyes[i].visible=blink>.14;lids[i].visible=!eyes[i].visible;
      actor.legs[i].visible=false;
      feet[i].visible=true;
      arms[i].scale.y=1;
      arms[i].position.set(s*.801,-.25,.37);
      arms[i].rotation.set(-.35,0,-s*.32);
      feet[i].position.set(s*.57,-1.205,.512);feet[i].scale.y=1;feet[i].rotation.set(0,0,0);
    }
  }
  const sips=[ [0.25,2.15,.23],[2.45,3.5,.23],[3.84,4.65,.22],[4.96,5.73,.18],[6.04,6.77,.14] ];
  function drinkAt(time){
    let consumed=0,suck=0;
    for(const [start,end,amount] of sips){
      const p=ease((time-start)/(end-start));
      consumed+=p*amount;
      suck+=Math.sin(p*Math.PI);
    }
    return {left:clamp(1-consumed),suck};
  }
  // Keep the approved cover photo visible. Only the inside of the cup is
  // revealed from the empty prop, so the original face never gets replaced.
  function cover(stage,button,unlock){
    cancel();
    const layer=(file,cls)=>{
      const img=new Image();
      img.className=cls;
      img.alt='';
      img.draggable=false;
      img.src='assets/play/'+file+'.png';
      return img;
    };
    const original=stage.querySelector('img');
    const pink=layer('pink-set','pink-set');
    const empty=layer('empty-cup','cup-interior');
    const steps=layer('steps','poses');
    const actor=document.createElement('div');
    actor.className='portrait';
    const walker=document.createElement('div');
    walker.className='walker';
    walker.append(steps);
    const shadow=document.createElement('div');
    shadow.className='step-shadow';
    const eyes=[0,1].map(()=>{
      const glint=document.createElement('span');
      glint.className='glance';
      return glint;
    });
    actor.append(original,empty,...eyes);
    stage.append(pink,actor,shadow,walker);
    let lastSip=-1, id, cancelled=false;
    const label=text=>{
      if(button.textContent!==text){
        button.textContent=text;
        button.setAttribute('aria-label',text);
      }
    };
    const finish=()=>{
      label('Open my book');
      button.disabled=false;
      stage.removeAttribute('aria-disabled');
      walker.remove();
      shadow.remove();
      if(actor.style.opacity==='0'){
        // After the actor has left the set, dissolve back to the printed cover.
        actor.replaceChildren(original);
        actor.style.transform='none';
        actor.style.transition='opacity .62s ease';
        actor.style.opacity='1';
      }
      unlock();
    };
    // One cycle has two weight transfers. Use the contact and passing poses
    // to time the horizontal advance, with a small rise on each push-off.
    // Horizontal travel in the 443px pose cells, measured from the toe of
    // the weight-bearing paw. The leading foot changes at poses 0 and 4.
    const stride=[0,48,91,126,200,263,316,355,400];
    function walk(seconds){
      const phase=seconds*1.16;
      const frame=phase*8, i=Math.floor(frame)%8, sub=frame%1;
      const distance=Math.floor(phase)*400+mix(stride[i],stride[i+1],sub);
      const x=-9+distance/443*100;
      const rise=.32*(1-Math.cos(4*Math.PI*phase))/2;
      walker.style.transform='translate3d('+x+'%,'+(-rise)+'%,0)';
      steps.style.transform='translate3d('+(-25*(i%4))+'%,'+(i<4?0:-50)+'%,0)';
      shadow.style.transform='translate3d('+(-50+x*.79/.63)+'%,0,0)';
      shadow.style.opacity=String((.33-rise*.06)*ease(seconds*8));
    }
    function start(){
      if(cancelled)return;
      let last=performance.now(),t=0;
      const moving=!reduce.matches && steps.naturalWidth && pink.naturalWidth;
      const bedroomSet=new Image();
      bedroomSet.src='assets/play/bedroom-wide.png';
      bedroomSet.decode().catch(()=>{});
      function tick(now){
        t+=Math.min(80,Math.max(0,now-last))/1000;
        last=now;
        const {left,suck}=drinkAt(t);
        // The boundary follows the tilted rim and never wipes across the face.
        const y=62.7+32.1*(1-left);
        empty.style.clipPath='polygon(42.6% 63%,79.5% 60.8%,79.5% '+(y-1)+'%,42.6% '+(y+1)+'%)';
        const sip=sips.findIndex(([a,b])=>t>=a&&t<b);
        if(sip>=0&&lastSip!==sip){
          lastSip=sip;
          if(window.AudioContext||window.webkitAudioContext)window.CapySound.play('sip');
        }
        if(moving && t<8.52){
          const gaze=Math.tanh(2.3*Math.sin(t*1.63));
          for(const eye of eyes)eye.style.transform='translateX('+gaze*23+'%)';
          const breath=Math.sin(t*2.8)*.0024;
          actor.style.transform='scaleY('+(1+breath-suck*.003)+')';
          if(t>=6.88){
            label('Off to bed…');
            const rise=ease((t-6.88)/.36);
            actor.style.opacity=String(1-rise);
            walker.style.opacity=String(rise);
            walk(Math.max(0,t-7.15));
          }
        }
        if(t>=(moving?8.84:7.1))finish();
        else id=requestAnimationFrame(tick);
      }
      id=requestAnimationFrame(tick);
    }
    cancel=()=>{cancelled=true;cancelAnimationFrame(id);};
    Promise.allSettled([original,empty,pink,steps].map(img=>img.decode())).then(start);
  }
  // A turn on the pillow, two grips, a push with the feet and a long stretch.
  // Use separate beats for each limb instead of oscillating the whole body.
  const beat=(t,start,peak,hold,end)=>ease((t-start)/(peak-start))-ease((t-hold)/(end-hold));
  function motion(t){
    return {
      roll:beat(t,.68,1.49,1.66,2.45)-.76*beat(t,1.87,2.57,2.68,3.27),
      push:clamp((t-2.61)/1.94),
      stretch:beat(t,4.1,5.02,5.32,6.33)
    };
  }

  // The lower half rests on the bed. Each strip of the top half turns over
  // its crease. Both ends lift first and the heavy middle follows them.
  function fold(u,push){
    const delay=.21*(1-u*u)+.055*(1+u);
    return ease((push-delay)/.72);
  }
  function drape(t,roll,push){
    if(push===1 && quilt.folded)return;
    quilt.folded=push===1;
    const pos=quilt.geometry.attributes.position;
    const breath=.038*Math.sin(t*2.72)*(1-push);
    for(let i=0;i<=64;i++){
      const u=i/32-1;
      const f=fold(u,push), angle=Math.PI*f;
      const lift=Math.sin(angle), turn=Math.cos(angle);
      const arch=1-u*u;
      const grip=Math.exp(-24*(Math.abs(u)-.41)**2);
      const crease=-2.16+.06*arch+.047*u;
      for(let j=0;j<=36;j++){
        const v=j/36;
        const atRest=.43-4.39*v;
        const free=Math.max(0,atRest-crease);
        const edge=free/2.60;
        const x=u*(2.75+v+.7*f*edge)-.37*u*lift*edge+.19*roll*arch*edge;
        const dome=Math.exp(-x*x*.54)*ease((atRest+2.22)/1.13);
        const y=atRest+free*(turn-1+.28*f)
          +edge*(.18*roll*u+.09*arch+breath+.11*grip*lift);
        const z=.22+.08*arch+.12*f*Math.exp(-((atRest-crease)**2)/.034)
          +(1.12*dome+.22*arch+.10*roll*u+breath)*(1-f)*ease(edge*4)
          +free*.58*lift+.21*f*ease(edge*10)+.19*lift*grip*edge
          +.055*edge*Math.cos(12*u+v*3);
        pos.setXYZ(j*65+i,x,y,z);
      }
    }
    pos.needsUpdate=true;
    quilt.geometry.computeVertexNormals();
    quilt.frustumCulled=false;
  }

  function recline(t,roll,push,stretch){
    const {body,head,arms,legs,feet}=actor;
    body.rotation.set(-.07,.24*roll,.084*roll);
    head.rotation.z=-.15*roll+.065*stretch;
    head.rotation.x=-.18*stretch;
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      const local=t-.18*i;
      const reach=beat(local,1.79,2.51,3.24,3.84);
      const tucked=1-ease((local-2.93)/.65);
      const press=beat(local,2.97,3.57,3.71,4.28);
      const extend=beat(local,3.24,3.94,4.12,4.78);
      const knee=beat(local,1.16+i*.51,1.7+i*.51,2+i*.51,2.65+i*.51);
      const yawn=beat(local,4,4.94,5.2,6.24);
      const a=arms[i];
      a.position.set(s*(.80+.09*reach),-.21+.12*tucked+.19*yawn,.37+.30*tucked);
      a.rotation.set(-.38-1.22*tucked+.52*press,0,s*(.54+.48*tucked+1.68*yawn-.35*press));
      a.scale.y=1+.17*yawn+.15*press;
      const hip=legs[i];
      // Until the fold clears the knees, the far side of the fabric
      // occludes the hind paws even when a knee is raised.
      hip.visible=feet[i].visible=fold(.23*s,push)>.25;
      hip.rotation.z=s*(.19+.21*knee-.13*extend+.09*stretch);
      hip.rotation.x=-.32-.57*knee+.19*extend;
      hip.scale.y=.83+.17*push+.18*extend+.07*stretch;
      const foot=feet[i];
      foot.position.copy(hip.position).add(ankle.set(0,-.85*hip.scale.y,.04).applyEuler(hip.rotation));
      foot.rotation.set(.33+.58*extend-.32*knee,0,s*(.24+.16*stretch-.29*extend));
      foot.scale.y=.86;
    }
  }

  function bedroom(stage,play,complete){
    if (!ready || reduce.matches) {
      if(play)complete();
      return;
    }
    const asleep=stage.querySelector('[data-piece="sleeping"]');
    const awake=stage.querySelector('[data-piece="capy"]');
    const blanket=stage.querySelector('[data-piece="blanket"]');
    const mask=stage.querySelector('[data-piece="mask"]');
    if(!asleep && !awake)return;
    const piece=asleep||awake;
    const onBed=asleep || (parseFloat(piece.style.left)>30 && parseFloat(piece.style.left)<40 && parseFloat(piece.style.top)<35);
    const folded=blanket && Math.abs(parseFloat(blanket.style.top)-63.54)<1;
    const showQuilt=!!(asleep||folded);
    piece.classList.add('actor-target');
    if(mask)mask.classList.add('actor-target');
    if(showQuilt)blanket.classList.add('actor-target');
    quilt.visible=showQuilt;
    const intro=play && !!asleep;
    let ended=false, sighed=false;
    const position=(el,axis,dim)=>parseFloat(el.style[axis])*.01*dim;
    attach(stage,t=>{
      const {roll,push,stretch}=motion(intro?t:asleep?0:7);
      pose(t,!!asleep||!!mask,asleep?roll*.54:Math.sin(t*.93)*.52);
      const {root}=actor;
      actor.mask.position.y=.09;
      actor.mask.visible=!!(asleep||mask) && !mask?.classList.contains('held');
      const w=position(piece,'width',11.45),h=position(piece,'height',13.74);
      root.position.set(position(piece,'left',11.45)+w/2-5.725+.105*roll,
        6.87-position(piece,'top',13.74)-h/2+.025,0);
      root.scale.setScalar(w*.333);
      if(onBed)recline(intro?t:asleep?0:7,roll,push,stretch);
      if(!onBed && showQuilt)root.position.z=2;
      if(showQuilt){
        quilt.position.set(position(blanket,'left',11.45)-1.99+(folded?-.06:0),
          (folded?8.73:6.45)-position(blanket,'top',13.74),0);
        drape(t,roll,push);
      }
      if(intro && !sighed && t>4.52){sighed=true;window.CapySound.play('wake');}
      if(intro && !ended && t>6.48){
        ended=true;
        queueMicrotask(complete);
      }
    },intro);
  }

  function movable(stage) {
    if(!ready || reduce.matches)return;
    const piece=stage.querySelector('[data-piece="capy"],[data-piece="companion"]');
    if(!piece)return;
    const image=piece.querySelector('img');
    if(image)image.hidden=true;
    quilt.visible=actor.mask.visible=false;
    attach(piece,t=>{
      pose(t,false,reduce.matches?0:.68*Math.sin(t*1.2));
      actor.root.scale.setScalar(3.59);
      actor.root.position.set(0,-.04,0);
      actor.head.rotation.z=reduce.matches?0:.046*Math.sin(t*1.5);
      if(piece.classList.contains('munch'))actor.head.rotation.x=.15*Math.sin(t*20);
    });
    piece.prepend(canvas);
  }

  try {ready=init();} catch(e) {console.warn('Using the accessible artwork fallback.',e);}
  window.CapyCinema={
    cover,bedroom,movable,
    stop(){cancel();cancel=()=>{};}
  };
})();
