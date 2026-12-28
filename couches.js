// Animation « L'étiquette, couche par couche » (cas type).
// Les plaques viennent des séparations réelles du PDF d'impression (C, M, J, N, tons directs, tracé de découpe).
// Elles sont en niveaux de gris, teintées ici puis superposées en mode produit.
// Un cas par bloc .layers : data-couches="biere" (métallisé, blanc de soutien, vernis) ou "vin" (papier, dorure).
const CAS={
  biere:{dir:'assets/',ph:728,support:'Papier métallisé',steps:[['white',.5],['c',1.3],['m',2],['j',2.7],['n',3.4],['varnish',4.3]],die:5.2},
  vin:{dir:'assets/pinot/',ph:652,support:'Papier',steps:[['c',.5],['m',1.2],['j',1.9],['n',2.6],['foil',3.4]],die:4.3,hit:8.6,motif:[.29,.798]}
};
document.querySelectorAll('.layers').forEach(box=>{
  const cas=CAS[box.dataset.couches], foil=cas.steps.some(s=>s[0]==='foil');
  const cv=box.querySelector('canvas'), g=cv.getContext('2d');
  const keys=[...box.querySelectorAll('.layers-k li')], replay=box.querySelector('.layers-r');
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // la dorure est montrée de plus près : plaques plus fines sur grand écran
  const HD=foil&&innerWidth>700?1.5:1, PW=1400*HD, PH=cas.ph*HD, TOP=cas.steps.length+1, SPEED=2; // T et END en secondes, avant accélération
  // hit : instant où la dorure frappe l'étiquette assemblée, entre l'impression et la découpe
  const cutAt=foil?cas.hit+2.6:cas.die+3.9;
  const T={die:cas.die, merge:cas.die+1.6, hit:cas.hit, cut:cutAt, sheen:cutAt+1.1}, END=cutAt+2.9;
  const NAMES={white:'Blanc de soutien',c:'Cyan',m:'Magenta',j:'Jaune',n:'Noir',varnish:'Vernis',foil:'Dorure (Foil)'};
  const clamp=v=>Math.min(1,Math.max(0,v)), mix=(a,b,k)=>a+(b-a)*k;
  const out=k=>1-(1-k)**3, inOut=k=>k<.5?4*k**3:1-(-2*k+2)**3/2;
  const at=(t,start,dur,ease=out)=>ease(clamp((t-start)/dur));

  const sheet=(paint,w=PW,h=PH)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));return c};
  const load=n=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=`${cas.dir}couche-${n}.webp`});
  let L=null, W=0, H=0, time=0, raf=0, pointer=null;

  const metal=(c,w,h)=>{const m=c.createLinearGradient(0,0,w,h*.6);
    [[0,'#aeb4c2'],[.18,'#eef0f5'],[.34,'#b9bfcc'],[.52,'#f7f8fb'],[.7,'#a9afbe'],[.86,'#e6e9f0'],[1,'#b3b9c7']].forEach(s=>m.addColorStop(...s));return m};

  const gold=c=>{const m=c.createLinearGradient(0,0,PW,PH*.5);
    for(let i=0;i<=10;i++)m.addColorStop(i/10,i%2?'#d3ab52':'#94691f');return m};
  const paper=c=>{const m=c.createLinearGradient(0,0,PW,PH);
    [[0,'#fefefd'],[.5,'#f9f7f3'],[1,'#fefdfb']].forEach(s=>m.addColorStop(...s));return m};

  const prepare=async()=>{
    // spot : le ton direct du cas (blanc de soutien ou dorure)
    const [shape,die,lines,spot,final,...inks]=await Promise.all(['forme','decoupe','filets',foil?'dorure':'blanc',foil?'forme':'finale','c','m','j','n'].map(load));
    const cut=(c,op,img)=>{c.globalCompositeOperation=op;c.drawImage(img,0,0,PW,PH);c.globalCompositeOperation='source-over'};
    const tint=(img,ink)=>sheet(c=>{c.drawImage(img,0,0,PW,PH);c.globalCompositeOperation='screen';c.fillStyle=ink;c.fillRect(0,0,PW,PH);cut(c,'destination-in',shape)});
    const flat=(img,color)=>sheet(c=>{c.fillStyle=color;c.fillRect(0,0,PW,PH);cut(c,'destination-in',img)});
    const support=sheet(c=>{c.fillStyle=foil?paper(c):metal(c,PW,PH);c.fillRect(0,0,PW,PH);if(foil)cut(c,'destination-in',shape)});
    const plates=inks.map((p,i)=>tint(p,['#009fe3','#e6007e','#ffed00','#1d1d1b'][i]));
    const leaf=foil&&sheet(c=>{c.fillStyle=gold(c);c.fillRect(0,0,PW,PH);cut(c,'destination-in',spot)});
    // feuille imprimée complète, avec fond perdu et support autour
    const printed=sheet(c=>{c.drawImage(support,0,0);
      if(foil){c.globalCompositeOperation='multiply';plates.forEach(p=>c.drawImage(p,0,0));return}
      const f=sheet(d=>{d.drawImage(final,0,0,PW,PH);d.globalCompositeOperation='destination-in';d.drawImage(shape,0,0,PW,PH)});c.drawImage(f,0,0)});
    // dorure posée : un liseré sombre et un liseré clair donnent le creux de la frappe
    const gilt=foil&&sheet(c=>{c.globalAlpha=.55;c.drawImage(flat(spot,'#5d4212'),0,-1.4*HD);c.globalAlpha=1;c.drawImage(flat(spot,'#fff'),0,1.2*HD);c.drawImage(leaf,0,0)});
    const done=foil?sheet(c=>{c.drawImage(printed,0,0);c.drawImage(gilt,0,0)}):printed;
    // contour : la forme pleine moins la même forme légèrement réduite
    const edge=color=>sheet(c=>{
      if(foil){for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]])c.drawImage(shape,x,y,PW,PH);c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,PW,PH);cut(c,'destination-out',shape);return}
      c.fillStyle=color;c.fillRect(0,0,PW,PH);cut(c,'destination-in',shape);
      c.globalCompositeOperation='destination-out';c.drawImage(shape,3,3,PW-6,PH-6)});
    L={
      die, support, printed, done, gilt,
      label:sheet(c=>{c.drawImage(done,0,0);cut(c,'destination-in',die)}),
      waste:sheet(c=>{c.drawImage(done,0,0);cut(c,'destination-out',die)}),
      lines:flat(lines,'#009fe3'),
      film:flat(shape,'#fff'), white:flat(spot,'#fff'), pink:flat(spot,'#e5afd1'), edge:edge('#5e63a6'),
      edge2:foil&&sheet(c=>{for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]])c.drawImage(die,x,y,PW,PH);c.globalCompositeOperation='source-in';c.fillStyle='#5e63a6';c.fillRect(0,0,PW,PH);cut(c,'destination-out',die)}),
      leaf, plates:{c:plates[0],m:plates[1],j:plates[2],n:plates[3]},
      varnish:sheet(c=>{c.fillStyle='rgba(176,190,232,.30)';c.fillRect(0,0,PW,PH);
        for(const [x,w,o] of [[180,150,.55],[380,40,.45],[860,230,.5],[1140,50,.4]]){c.fillStyle=`rgba(255,255,255,${o})`;c.beginPath();c.moveTo(x+260,0);c.lineTo(x+260+w,0);c.lineTo(x+w-100,PH);c.lineTo(x-100,PH);c.fill()}
        cut(c,'destination-in',shape)}),
      // zones brillantes : le métal en réserve, ou la dorure
      reserve:foil?flat(spot,'#fff'):sheet(c=>{c.drawImage(die,0,0,PW,PH);cut(c,'destination-out',spot)}),
      shine:sheet(c=>{const b=c.createLinearGradient(480,120,900,330);
        [[0,0],[.12,.6],[.26,0],[.44,.1],[.56,.7],[.7,.05],[.86,.55],[1,0]].forEach(([p,o])=>b.addColorStop(p,`rgba(255,255,255,${o})`));
        c.fillStyle=b;c.fillRect(0,0,PW,PH);cut(c,'destination-in',die);cut(c,foil?'destination-in':'destination-out',spot)}),
      glint:sheet(()=>{},PW/2,PH/2)
    };
  };

  // reflet qui balaie l'étiquette : doux sur le vernis, franc sur le métal en réserve
  const glint=(x,mask,power)=>{
    const c=L.glint.getContext('2d'), w=PW/2, h=PH/2;
    c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);
    const b=c.createLinearGradient(x*w-90,0,x*w+90,60);
    b.addColorStop(0,'rgba(255,255,255,0)');b.addColorStop(.5,`rgba(255,255,255,${power})`);b.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=b;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0,w,h);
    return L.glint;
  };

  const draw=t=>{
    if(!L||!W)return;
    const dpr=cv.width/W, k=at(t,T.merge,1.5,inOut), small=W<620;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
    // vue éclatée (k=0) vers vue de face (k=1)
    const wide=small?W*.6:Math.min(W*.6,H*.98), front=Math.min(W*.9,(H-40)/(PH/PW));
    const lw=mix(wide,front,k), rot=mix(-.27,0,k), squash=mix(.42,1,k), s=lw/PW;
    const ph=.42*(wide*Math.sin(.27)+wide*PH/PW*Math.cos(.27));
    const gap=(H-ph-24)/TOP*(1-k);
    const cx=mix(small?W*.345:W*.43,W/2,k), base=mix(H-ph/2-12,H/2,k);
    // dorure : la vue s'approche du motif, puis l'étiquette s'enfonce sous la frappe et revient
    const near=foil?at(t,T.hit-1.5,1.1,inOut)*(1-at(t,T.cut-1,.9,inOut)):0, since=t-T.hit;
    const press=foil&&since>0?Math.exp(-3.6*since)*Math.cos(8*since):0;
    const zoom=(1+(small?1.3:.65)*near)*(1-.022*press), [mx,my]=(cas.motif||[.5,.5]).map((v,i)=>(v-.5)*(i?PH:PW));
    const fx=-mx*s*zoom*near*.85, fy=-my*s*zoom*near*.4+7*press;
    const place=(z,dx,dy)=>{const c=Math.cos(rot)*s*zoom*dpr, n=Math.sin(rot)*s*zoom*dpr;
      g.setTransform(c,n*squash,-n,c*squash,(cx+dx+fx)*dpr,(base-z*gap+dy+fy)*dpr)};
    const put=(img,mode='source-over',a=1)=>{if(a<=0)return;g.globalCompositeOperation=mode;g.globalAlpha=a;g.drawImage(img,-PW/2,-PH/2,PW,PH)};
    // le motif doré, suspendu au-dessus de l'étiquette (q=0), s'abat d'un coup sec (q=1)
    const strike=(a,q)=>{if(a<=0)return;
      const up=1-q, z=1+.3*up;
      place(0,0,-(small?5:9)*up);
      g.save();g.translate(mx,my);g.scale(z,z);g.translate(-mx,-my);
      g.shadowColor=`rgba(40,30,20,${.45*a})`;g.shadowBlur=(6+22*up)*dpr;g.shadowOffsetY=(2+(small?16:30)*up)*dpr;
      put(L.leaf,'source-over',a);g.restore();place(0,0,0)};
    const names=[], label=(txt,z,a)=>names.push([txt,z,a]);
    const loose=1-k, f=at(t,T.merge+1,.5,x=>x), u=at(t,T.cut,1,inOut);
    // une couche qui descend à sa place dans la pile ; renvoie son opacité
    const drop=(z,start,name)=>{const a=at(t,start,.8);if(a>0){place(z,0,-(1-a)*70);label(name,z,a)}return a};

    if(f<1){
      const s0=at(t,0,.5);
      place(0,0,0);put(L.support,'source-over',s0);if(foil)put(L.edge,'source-over',s0*.5);label(cas.support,0,s0);
      cas.steps.forEach(([kind,start],i)=>{
        const a=drop(i+1,start,NAMES[kind]);
        // blanc de soutien, montré en rose tant que les couches sont séparées
        if(kind==='white'){put(L.white,'source-over',a);put(L.pink,'source-over',a*loose);put(L.edge,'source-over',a*.35*loose)}
        else if(kind==='varnish'){put(L.varnish,'source-over',a*loose);put(L.edge,'source-over',a*.5*loose)}
        else{put(L.film,'source-over',a*.62*loose);
          // la dorure ne se fond pas avec les encres : elle attend la frappe
          if(kind==='foil')put(L.gilt,'source-over',a*clamp(1-k*2));else put(L.plates[kind],'multiply',a);
          put(L.edge,'source-over',a*.35*loose)}
      });
    }
    if(f>0){
      // feuille imprimée, puis découpe : le fond perdu se détache et il reste l'étiquette
      place(0,0,0);
      if(u<1){
        if(u===0)put(foil&&since>=0?L.done:L.printed,'source-over',f);
        else{g.save();g.scale(1+.07*u,1+.07*u);put(L.waste,'source-over',1-u);g.restore();put(L.label)}
      }else put(L.label);
      if(foil&&u===1)put(L.edge2,'source-over',.5);
      if(foil&&since<0)strike(clamp((t-T.hit+.95)/.45),at(t,T.hit-.3,.3,v=>v**3));
      if(!foil||since>=0)put(L.shine,'source-over',f*.8);
      // éclat doré bref au moment de la frappe
      if(foil&&since>=0&&since<1.4){const e=Math.exp(-3*since);g.save();g.shadowColor=`rgba(226,170,60,${e})`;g.shadowBlur=(14+40*(1-e))*dpr;put(L.leaf,'source-over',e);g.restore();g.globalAlpha=1}
      const gilding=foil&&t<T.cut;
      const sweep=pointer??(gilding?mix(.02,.62,at(t,T.hit+.35,1.5,inOut)):mix(-.25,1.25,at(t,T.sheen,1.6,inOut)));
      if(!gilding)put(glint(sweep,L.die,.22));
      if(!foil||since>=0)put(glint(sweep,L.reserve,foil?.62:.95));
    }
    // découpe (filet continu) et marge de sécurité (filet discontinu)
    const d=drop(TOP,T.die,small?'Découpe':'Découpe et marge');
    if(d>0){put(L.lines,'source-over',d*(1-u))}
    // noms des couches
    g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';
    g.font=`600 ${small?12.5:17}px Barlow, sans-serif`;g.textBaseline='middle';
    const half=(wide*Math.cos(.27)+wide*PH/PW*Math.sin(.27))/2, lx=cx+half+(small?6:44);
    for(const [n,z,a] of names){const y=base-z*gap-ph*.12;g.globalAlpha=a*clamp(1-k*4);if(!g.globalAlpha)continue;
      if(!small){g.strokeStyle='#5e63a6';g.lineWidth=1;g.beginPath();g.moveTo(cx+half-6,y);g.lineTo(lx-8,y);g.stroke()}
      g.fillStyle='#2a2b61';g.fillText(n,lx,y)}
    g.globalAlpha=1;
    [...cas.steps.map(s=>s[1]),T.die].forEach((s,i)=>keys[i].classList.toggle('on',t>s+.2));
  };

  const play=()=>{cancelAnimationFrame(raf);pointer=null;let last=0;time=0;
    const step=n=>{if(last)time+=SPEED*Math.min(.05,(n-last)/1000);last=n;draw(time);if(time<END)raf=requestAnimationFrame(step)};
    raf=requestAnimationFrame(step)};
  const size=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;
    const d=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*d);cv.height=Math.round(H*d);draw(time)};

  // une fois l'étiquette assemblée, le reflet suit la souris
  cv.addEventListener('pointermove',e=>{if(time<END||e.pointerType==='touch')return;const r=cv.getBoundingClientRect();pointer=(e.clientX-r.left)/r.width;draw(time)});
  cv.addEventListener('pointerleave',()=>{if(pointer===null)return;pointer=null;draw(time)});
  replay.addEventListener('click',()=>{if(L)play()});

  let ready=false, seen=false;
  const start=()=>{if(ready&&seen&&!calm)play()};
  const near=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;near.disconnect();
    prepare().then(()=>{ready=true;new ResizeObserver(size).observe(cv);size();if(calm){time=T.merge-.01;draw(time)}start()})
      .catch(()=>{box.hidden=true})},{rootMargin:'800px'});
  near.observe(box);
  const view=new IntersectionObserver(es=>{if(seen||!es.some(e=>e.isIntersecting))return;seen=true;view.disconnect();start()},{threshold:.45});
  view.observe(cv);
});
