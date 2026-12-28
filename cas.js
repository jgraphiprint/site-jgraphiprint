// Sélecteur de cas types. Chaque bloc .case de la section devient une carte cliquable.
// Avec un seul cas, rien ne s'affiche. Lien direct vers un cas : https://www.jgraphiprint.fr/#cas-brasserie
{
  const section=document.getElementById('exemple'), box=section.querySelector('.cases');
  const cases=[...section.querySelectorAll('.case')];
  if(cases.length>1){
    const list=document.createElement('div');
    list.className='cases-l';list.setAttribute('role','tablist');list.setAttribute('aria-label','Choisissez un cas type');
    list.style.setProperty('--n',cases.length);

    const tabs=cases.map(c=>{
      const b=document.createElement('button'), v=document.createElement('span'), n=document.createElement('b'), s=document.createElement('small');
      b.type='button';b.id='onglet-'+c.id;b.setAttribute('role','tab');b.setAttribute('aria-controls',c.id);
      v.className='cases-v';n.textContent=c.dataset.nom;s.textContent=c.dataset.sujet;
      if(c.dataset.img){const i=new Image();i.alt='';i.loading='lazy';i.src=c.dataset.img;v.append(i)}
      b.append(v,n,s);list.append(b);
      c.setAttribute('role','tabpanel');c.setAttribute('aria-labelledby',b.id);
      return b;
    });

    const show=(k,enter)=>cases.forEach((c,i)=>{
      const on=i===k;c.hidden=!on;c.classList.toggle('enter',on&&enter);
      tabs[i].setAttribute('aria-selected',on);tabs[i].tabIndex=on?0:-1});
    const choose=k=>{show(k,true);history.replaceState(null,'','#'+cases[k].id)};

    tabs.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
    list.addEventListener('keydown',e=>{
      const step={ArrowRight:1,ArrowLeft:-1}[e.key];if(!step)return;
      e.preventDefault();const k=(tabs.indexOf(document.activeElement)+step+tabs.length)%tabs.length;choose(k);tabs[k].focus()});

    // sommaire des étapes dans l'en-tête de chaque cas
    cases.forEach(c=>{
      const steps=[...c.querySelectorAll('.step')], nav=document.createElement('ol');
      nav.className='case-n';
      steps.forEach((s,i)=>{
        const li=document.createElement('li'), b=document.createElement('button'), n=document.createElement('span');
        b.type='button';n.textContent=i+1;b.append(n,s.querySelector('h3').textContent);
        b.addEventListener('click',()=>s.scrollIntoView());li.append(b);nav.append(li)});
      c.querySelector('.case-h').append(nav)});

    // en bas de chaque cas : passer au suivant sans remonter toute la section
    cases.forEach((c,i)=>{
      const k=(i+1)%cases.length, b=document.createElement('button');
      b.type='button';b.className='case-next';b.textContent='Cas suivant : '+cases[k].dataset.nom+' →';
      b.addEventListener('click',()=>{choose(k);box.scrollIntoView({behavior:'instant'});tabs[k].focus({preventScroll:true})});
      c.append(b)});

    const fromHash=()=>{const k=cases.findIndex(c=>'#'+c.id===location.hash);if(k<0)return false;show(k,false);box.scrollIntoView({behavior:'instant'});return true};
    box.append(list);box.hidden=false;
    if(!fromHash())show(0,false);
    addEventListener('hashchange',fromHash);
  }
}
