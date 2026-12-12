(() => {
  const stage=document.querySelector('.salon-stage');
  const track=stage.querySelector('.salon-track');
  const play=document.querySelector('.salon-play');
  const list=[...activeRecords].sort((a,b)=>Number(b.featured)-Number(a.featured));
  if (!list.length) {stage.closest('.salon').hidden=true;return;}
  stage.classList.add('orbita');
  const count=list.length, slots=Math.min(count,7);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const cards=Array.from({length:slots},()=>{
    const button=document.createElement('button');
    button.type='button';button.className='orbit-card';
    button.append(new Image());
    track.append(button);return button;
  });
  let phase=0, paused=motion.matches, last=0, frame, visible=false, nearby=false;
  let firstFrame=true, ready=false;
  const reveal=()=>{
    if(ready)return;
    ready=true;
    stage.querySelector('.avance-salon')?.remove();
    draw();
  };
  // La primera fila llega antes de las tarjetas que giran por detrás.
  const timeout=setTimeout(reveal,4200);
  let radius=stage.clientWidth*.35;
  const focus=Math.floor((slots-1)/2);
  const order=Array.from({length:slots},(_,i)=>i).sort((a,b)=>Math.abs(a-focus)-Math.abs(b-focus));
  function draw(){
    if(!nearby&&!firstFrame)return;
    const first=Math.floor(phase)-Math.floor((slots-1)/2);
    for(const i of order){
      const position=first+i;
      const card=cards[(position%slots+slots)%slots];
      const item=list[(position%count+count)%count];
      const angle=(position-phase)*2*Math.PI/slots;
      const depth=(1+Math.cos(angle))/2;
      if(!ready && Math.abs(position-phase)>1.5)continue;
      if(card.dataset.item!==String(item.id)){
        const img=card.firstChild;
        img.decoding='async';
        img.fetchPriority=ready?'low':(position===0?'auto':'low');
        img.onload=()=>{card.classList.add('loaded');clearTimeout(timeout);reveal();};
        img.onerror=()=>card.classList.remove('loaded');
        card.dataset.item=item.id;img.src=catalogPhoto(item.id);
        card.firstChild.alt='Ver '+item.name;
      }
      card.style.transform='translate(-50%,-50%) translate('+Math.sin(angle)*radius+'px,'+(depth-.5)*44+'px) rotate('+Math.sin(angle)*5+'deg) scale('+(.58+.42*depth)+')';
      card.style.opacity=String(.22+.78*depth);
      card.style.zIndex=String(Math.round(depth*1000));
      card.tabIndex=depth>.85?0:-1;
    }
    firstFrame=false;
  }
  function tick(now){
    if(last && ready)phase=(phase+Math.min(now-last,80)/6500)%count;
    last=now;draw();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;draw();
    play.textContent=paused?'Reproducir':'Pausar';
    play.setAttribute('aria-pressed',String(paused));
    if(count>1&&!paused&&nearby&&visible&&!document.hidden&&!document.querySelector('dialog').open)frame=requestAnimationFrame(tick);
  }
  play.hidden=count===1;
  play.onclick=()=>{paused=!paused;sync();};
  track.onfocusin=()=>{paused=true;sync();};
  stage.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();paused=true;
    phase=(Math.round(phase)+(e.key==='ArrowRight'?1:-1)+count)%count;
    sync();cards.find(c=>c.tabIndex===0)?.focus();
  };
  new ResizeObserver(()=>{radius=stage.clientWidth*.35;draw();}).observe(stage);
  new IntersectionObserver(([entry])=>{nearby=entry.isIntersecting;sync();},{rootMargin:'380px 0px'}).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(stage);
  new MutationObserver(sync).observe(document.querySelector('dialog'),{attributes:true,attributeFilter:['open']});
  motion.onchange=()=>{paused=motion.matches;sync();};
  document.addEventListener('visibilitychange',sync);sync();
})();
