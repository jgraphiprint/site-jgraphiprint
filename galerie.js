// Galerie de créations (cas « Création ») : flèches, vignettes et clavier. Le balayage au doigt est natif.
document.querySelectorAll('.gal').forEach(g=>{
  const l=g.querySelector('.gal-l'), n=l.children.length, thumbs=[...g.querySelectorAll('.gal-t button')];
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur=0, timer;
  const mark=i=>{cur=i;thumbs.forEach((b,k)=>b.setAttribute('aria-current',k===i))};
  const go=i=>{const from=cur;mark((i+n)%n);
    l.scrollTo({left:cur*l.clientWidth,behavior:calm||Math.abs(cur-from)>1?'instant':'smooth'})};
  g.querySelector('.gal-p').addEventListener('click',()=>go(cur-1));
  g.querySelector('.gal-n').addEventListener('click',()=>go(cur+1));
  thumbs.forEach((b,i)=>b.addEventListener('click',()=>go(i)));
  l.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();go(cur+d)}});
  l.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(l.clientWidth)mark(Math.round(l.scrollLeft/l.clientWidth))},120)},{passive:true});
  addEventListener('resize',()=>l.scrollTo({left:cur*l.clientWidth,behavior:'instant'}));
  mark(0);
});
