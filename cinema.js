// One articulated plush actor, shared across the cover, bed and movable pieces.
(() => {
  'use strict';
  const T = window.THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => { const t = clamp(x); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  let renderer, scene, camera, actor, quilt, drink;
  let cancel = () => {};
  let ready = false, finished = false;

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
  let sphere;
  function oval(parent,material,x,y,z,w,h,d) {
    const m = mesh(parent,sphere,material,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function line(parent,points,radius,material) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(parent,new T.TubeGeometry(path,24,radius,10,false),material,0,0,0);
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
    fuzz(torso,18000,fur);
    const face=oval(head,fur,0,0,0,1.13,.93,.85);
    fuzz(face,26000,fur);
    const muzzle=oval(head,0xb36643,0,-.084,.768,.47,.335,.185);
    fuzz(muzzle,3000,0xb36643);
    const eyes=[],arms=[],feet=[],lids=[];
    const glass=new T.MeshStandardMaterial({color:0x271319,roughness:.17});
    const highlight=new T.MeshBasicMaterial({color:0xfffaff});
    const mask=group(head,0,.09,.87);
    for (const side of [-1,1]) {
      const ear=oval(head,cocoa,.69*side,.695,-.046,.245,.242,.16);
      fuzz(ear,1400,cocoa);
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
      const foot=group(body,side*.57,-1.205,.512);
      oval(foot,cocoa,0,0,0,.316,.326,.29);
      for (let j=-1;j<=1;j+=2) line(foot,[[j*.057,.233,.194],[j*.07,.165,.245],[j*.07,.081,.277]],.01,0x70381f);
      feet.push(foot);
      oval(mask,0x9a65c6,side*.34,0,0,.491,.244,.157);
      line(mask,[[side*.39-.159,.021,.157],[side*.39,-.055,.165],[side*.39+.159,.021,.157]],.016,0x512c66);
      for(const k of [-1,0,1]) line(mask,[[side*.39+k*.092,-.032,.167],[side*.39+k*.119,-.098,.168]],.011,0x512c66);
    }
    return {root,body,head,arms,feet,eyes,lids,mask,torso};
  }

  function makeCup(){
    const root=group(scene), pearls=[];
    const plastic=new T.MeshPhongMaterial({color:0xfff9e7,transparent:true,opacity:.2,shininess:90,depthWrite:false});
    mesh(root,new T.CylinderGeometry(.53,.416,1.04,56,1,true),plastic,0,.52,0);
    const tea=mesh(root,new T.CylinderGeometry(.511,.408,1,56),0xe6a162,0,.505,0);
    for(const y of [.016,1.015]) mesh(root,new T.TorusGeometry(y>.5?.522:.412,.012,8,56),0xffddb3,0,y,0).rotation.x=Math.PI/2;
    mesh(root,new T.CylinderGeometry(.515,.57,.119,56),0x8fddb5,0,1.077,0);
    oval(root,0xb2efd2,0,1.134,0,.492,.026,.492);
    const straw=group(root,0,1.135,.025);
    for(let j=0;j<10;j++)mesh(straw,new T.CylinderGeometry(.077,.077,.103,24),j%2?0xfff6df:0xff7292,0,(j+.5)/10,0);
    mesh(root,new T.CylinderGeometry(.054,.054,1,24),0xfa7c96,0,.56,0);
    for(let i=0;i<15;i++){
      const y=.099+Math.floor(i/5)*.142+.021*Math.cos(i*1.2);
      const angle=((i%5)-2)*.393+(Math.floor(i/5)%2)*.151+Math.sin(i*3.8)*.036;
      const pearl=oval(root,0x55211a,Math.sin(angle)*(.4+y*.103),y,Math.cos(angle)*(.4+y*.103),.081,.081,.081);
      pearls.push(pearl);
    }
    for(let i=0;i<5;i++)oval(root,0xfff6ea,.122*Math.sin(i*1.257),.712+.122*Math.cos(i*1.257),.501,.074,.074,.042);
    oval(root,0xffb536,0,.712,.54,.065,.065,.04);
    return {root,tea,straw,pearls};
  }

  function makeQuilt() {
    const geometry=new T.PlaneGeometry(1,1,64,36);
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#fff8e0';ctx.fillRect(0,0,128,128);
    ctx.fillStyle='#ffcc49';ctx.fillRect(0,0,64,64);ctx.fillRect(64,64,64,64);
    const fabric=new T.CanvasTexture(tile);
    fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
    fabric.repeat.set(5,3);fabric.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshStandardMaterial({map:fabric,side:T.DoubleSide,roughness:1});
    return mesh(scene,geometry,material,0,0,0);
  }
  function init(){
    if(!T || !canvas.getContext('webgl2',{alpha:true,antialias:true}))return false;
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-5.725,5.725,6.87,-6.87,.1,55);
    camera.position.z=24;
    sphere=new T.SphereGeometry(1,44,32);
    scene.add(new T.HemisphereLight(0xfffaff,0xffcdc3,1.58));
    for(const [x,y,z,power] of [[-4,6,7,1.94],[1,4,-3,3.4],[6,2,4,.69]]){
      const light=new T.DirectionalLight(0xfff3e6,power);
      light.position.set(x,y,z);scene.add(light);
    }
    actor=makeActor();drink=makeCup();quilt=makeQuilt();
    return true;
  }

  function attach(parent,frame){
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
      if(last>=0)time+=Math.min(100,now-last)/1000;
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
      arms[i].position.set(s*.801,-.25,.37);
      arms[i].rotation.set(-.35,0,-s*.32);
      feet[i].position.set(s*.57,-1.205,.512);feet[i].scale.y=1;feet[i].rotation.x=0;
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
  function sip(time,away){
    const {root,head,arms}=actor;
    const {tea,pearls,straw}=drink;
    const {left,suck}=drinkAt(time);
    const look=reduce.matches?0:Math.sin(time*1.82)*.86;
    pose(time,false,look);
    root.position.set(-.24,-1.69,0);root.scale.setScalar(3.03);
    head.rotation.z=.126+.057*look;
    head.rotation.x=.055*suck;
    head.position.y-=.033*suck;
    drink.root.position.set(.18+away*3.25,-1.45+.07*suck+.34*Math.sin(away*Math.PI),1.055);
    drink.root.scale.setScalar(1.27);
    drink.tea.visible=left>.002;
    tea.scale.y=Math.max(left,.001);
    tea.position.y=left/2+.012;
    tea.scale.x=tea.scale.z=.816+left*.184;
    pearls.forEach((p,i)=>{
      const size=clamp((left*15-i)*1.65)*.081;
      p.scale.setScalar(size*.91);
      p.visible=size>0;
    });
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      arms[i].rotation.set(-1.33+.07*suck,0,-s*.28+.19);
      arms[i].position.z=.57;
      arms[i].position.x=s*.69+.12;
      arms[i].rotation.x+=.72*away;
    }
    actor.head.updateWorldMatrix(true,false);
    const mouth=head.localToWorld(new T.Vector3(0,-.192,.97));
    const target=drink.root.worldToLocal(mouth).sub(straw.position);
    target.lerp(new T.Vector3(-.14,.57,0),ease(away*4));
    const length=target.length();
    straw.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),target.normalize());
    straw.scale.y=length;
  }

  function cover(stage,button,unlock){
    const original=stage.querySelector('img');
    let lastSip=-1;
    const done=()=>{
      finished=true;
      button.disabled=false;
      button.textContent='Open your book';
      button.setAttribute('aria-label',button.textContent);
      stage.removeAttribute('aria-disabled');
      unlock();
    };
    if(!ready || reduce.matches){
      // Keep the complete introduction playable without WebGL or camera motion.
      const end=new Image();
      end.src='assets/play/empty-cup.png';
      end.alt='';
      end.className='scene-background';
      stage.append(end);
      end.style.clipPath='inset(0 0 100% 0)';
      const start=performance.now();
      let id;
      const progress=()=>{
        const t=(performance.now()-start)/1000;
        const {left}=drinkAt(t);
        end.style.clipPath='inset(0 0 '+(left*41)+'% 0)';
        if(t>=7){end.style.clipPath='none';done();}else id=requestAnimationFrame(progress);
      };
      id=requestAnimationFrame(progress);
      cancel=()=>cancelAnimationFrame(id);
      return;
    }
    stage.classList.add('sipping');
    original.classList.add('movie-title');
    actor.root.add(drink.root);
    drink.root.visible=true;
    quilt.visible=false;
    const bed=new Image();
    bed.src='assets/play/bedroom-wide.png';
    bed.className='scene-background bedtime-set';
    bed.alt='';
    const still=original.cloneNode();
    still.className='still-cover';
    stage.append(bed,still);
    attach(stage,elapsed=>{
      const t=Math.max(0,elapsed-1.35);
      const away=ease((t-7)/1.1);
      const walk=ease((t-7.74)/1.62);
      const tuck=ease((t-9.08)/.86);
      if(t<8.1) sip(t,away);
      else {
        drink.root.visible=false;
        pose(t,true,0);
        actor.head.rotation.z=.08;
      }
      if(t>6.85 && !finished) {
        const label=t<8?'All done!':'Tucking in…';
        if(button.textContent!==label){
          button.textContent=label;
          button.setAttribute('aria-label',label);
        }
      }
      if(t>7){
        const {root,body,feet,head}=actor;
        const step=(t-7.74)*11;
        root.scale.setScalar(mix(3.03,1.15,walk));
        root.position.x=-.24*(1-walk)-1.87*Math.sin(walk*Math.PI);
        root.position.y=mix(-1.69,.54,walk)+.24*Math.abs(Math.sin(step))*Math.sin(walk*Math.PI);
        body.rotation.y=-.82*Math.sin(2*walk*Math.PI);
        feet.forEach((f,i)=>f.rotation.x=(i?1:-1)*.63*Math.sin(step)*Math.sin(walk*Math.PI));
        head.rotation.z*=1-walk;
        head.rotation.y*=1-walk;
        if(t>=8.1) actor.arms.forEach(arm=>arm.rotation.x=-.35-1.48*walk);
        actor.mask.visible=tuck>.01;
        actor.mask.position.y=.09+.77*(1-tuck);
        original.style.opacity=1-ease((t-7.6)/.78);
        bed.style.opacity=walk;
        quilt.visible=walk>.45;
        quilt.position.set(0,-4.1*(1-ease((walk-.45)/.55)),0);
        if(quilt.visible) drape(t,0,1-tuck);
        if(tuck===1) {
          const sway=.28*Math.sin(5.8*(t-9.94));
          body.rotation.z=.22*sway;
          root.position.x=.43*sway;
          drape(t,sway,0);
        }
      }
      const n=sips.findIndex(([start,end])=>t>=start && t<end);
      if(n>=0 && lastSip!==n){
        lastSip=n;
        if(window.AudioContext || window.webkitAudioContext)window.CapySound.play('sip');
      }
      if(!finished && t>=10.05)done();
    });
  }

  // The upper edge follows the paws. The lower corners stay anchored on the bed.
  function drape(t,twist,push){
    const pos=quilt.geometry.attributes.position;
    for(let j=0;j<=36;j++){
      const v=j/36, weight=(1-v)**2;
      for(let i=0;i<=64;i++){
        const u=i/32-1;
        const x=u*(2.75+v+.86*push*(1-v))+.48*twist*weight*(1-u*u);
        const center=Math.exp(-x*x*.45);
        const y=mix(.48-2.57*push,-3.955,v)+weight*(.27*twist*u+.09*Math.cos(5*u)+.11*center*Math.sin(t*3.4));
        const z=.29+center*(1-push)*(1.34+.15*twist*u)+.19*(1-u*u)
          +.68*(1-push)*Math.sin(v*Math.PI)*(1-u*u)
          +.095*Math.sin(14*u-2*v+twist)*weight
          +push*(.125*Math.sin(v*17+u)+.13)
          +.52*Math.sin(push*Math.PI)*weight;
        pos.setXYZ(j*65+i,x,y,z);
      }
    }
    pos.needsUpdate=true;
    quilt.geometry.computeVertexNormals();
    quilt.frustumCulled=false;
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
    drink.root.visible=false;
    quilt.visible=showQuilt;
    const intro=play && !!asleep;
    let ended=false, sighed=false;
    const position=(el,axis,dim)=>parseFloat(el.style[axis])*.01*dim;
    attach(stage,t=>{
      const push=asleep?(intro?ease((t-2.45)/1.38):0):1;
      const sway=asleep?(intro?1:.25)*(1-push)*(Math.sin(5.8*t)*.83+.13*Math.sin(11.6*t)):0;
      pose(t,!!asleep||!!mask,Math.sin(t*.93)*.61);
      const {root,head,body,arms,feet}=actor;
      actor.mask.position.y=.09;
      actor.mask.visible=!!(asleep||mask) && !mask?.classList.contains('held');
      const w=position(piece,'width',11.45),h=position(piece,'height',13.74);
      root.position.set(position(piece,'left',11.45)+w/2-5.725+.43*sway,
        6.87-position(piece,'top',13.74)-h/2+.025,0);
      root.scale.setScalar(w*.333);
      body.rotation.z=.21*sway;
      body.rotation.y=.47*sway;
      head.rotation.z=.12*sway;
      if(onBed) {
        body.rotation.x=-.07;
        // Relax onto the pillow with the arms out to the sides and toes down.
        feet[0].position.x=-.48;feet[1].position.x=.48;
        feet[0].scale.y=feet[1].scale.y=.77;
        // Reaching hind paws finish sliding the folded edge down from the belly.
        feet[0].position.y=feet[1].position.y=-1.205-.33*Math.sin(push*Math.PI);
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1;
        const lift=Math.sin(Math.PI*push);
        arms[i].rotation.x=-.35-(1-push)*1.48-.52*lift;
        arms[i].rotation.z=s*((onBed ? .55 : -.24)*push-.17*(1-push)-.26*lift);
        feet[i].rotation.x=.33*sway*s+(onBed ? push*.41 : 0);
      }
      if(!onBed && showQuilt)root.position.z=2;
      if(showQuilt){
        quilt.position.set(position(blanket,'left',11.45)-1.99+(folded?-.06:0),
          (folded?8.73:6.45)-position(blanket,'top',13.74),0);
        drape(t,sway,push);
      }
      if(intro && !sighed && t>2.55){sighed=true;window.CapySound.play('wake');}
      if(intro && !ended && t>4.04){
        ended=true;
        queueMicrotask(complete);
      }
    });
  }

  function movable(stage) {
    if(!ready || reduce.matches)return;
    const piece=stage.querySelector('[data-piece="capy"],[data-piece="companion"]');
    if(!piece)return;
    const image=piece.querySelector('img');
    if(image)image.hidden=true;
    drink.root.visible=quilt.visible=actor.mask.visible=false;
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
    stop(){cancel();cancel=()=>{};},

    replay(){finished=false;}
  };
})();
