(() => {
  'use strict';
  const root=document.documentElement;
  const fine=matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const contrast=matchMedia('(forced-colors: active)');
  let preferred=true;try{preferred=localStorage.getItem('lw-cursor-effects')!=='off';}catch{}
  const tracker=document.createElement('div');tracker.className='cursor-tracker';tracker.setAttribute('aria-hidden','true');
  const ring=document.createElement('div');ring.className='cursor-ring';tracker.append(ring);document.body.append(tracker);
  const footer=document.querySelector('.site-footer .shell,.site-footer');
  const toggle=document.createElement('button');toggle.type='button';toggle.className='cursor-preference';toggle.title='Toggle custom cursor and tracking effect';
  if(footer)footer.append(toggle);
  let enabled=false,frame=0,x=0,y=0,drawX=0,drawY=0,started=false,locateTimer=0,priorX=0,priorDirection=0,reversals=0,priorTime=0;
  const hide=()=>{tracker.classList.remove('is-visible');if(frame)cancelAnimationFrame(frame);frame=0;started=false;};
  const configure=()=>{
    enabled=preferred&&fine.matches&&!contrast.matches;
    root.dataset.customCursor=enabled?'on':'off';
    toggle.textContent=preferred?'Cursor effect: on':'Cursor effect: off';toggle.setAttribute('aria-pressed',String(preferred));
    toggle.hidden=!fine.matches||contrast.matches;
    if(!enabled||reduced.matches)hide();
    root.classList.remove('cursor-locating');tracker.classList.remove('is-locating');
  };
  const paint=()=>{
    frame=0;drawX+=(x-drawX)*.22;drawY+=(y-drawY)*.22;
    tracker.style.transform=`translate3d(${drawX}px,${drawY}px,0)`;
    if(Math.abs(drawX-x)+Math.abs(drawY-y)>.15)frame=requestAnimationFrame(paint);
  };
  toggle.addEventListener('click',()=>{preferred=!preferred;try{localStorage.setItem('lw-cursor-effects',preferred?'on':'off');}catch{}configure();});
  document.addEventListener('pointermove',event=>{
    if(!enabled||reduced.matches||event.pointerType!=='mouse')return;
    const target=event.target instanceof Element?event.target:null;
    if(target?.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable="true"],iframe,dialog')) {hide();return;}
    x=event.clientX;y=event.clientY;
    if(!started){drawX=x;drawY=y;started=true;}
    tracker.classList.add('is-visible');tracker.classList.toggle('is-hovering',!!target?.closest('a,button,summary,select,[role=button]'));
    if(!frame)frame=requestAnimationFrame(paint);
    const now=performance.now(),delta=x-priorX;
    if(Math.abs(delta)>12) {
      const direction=Math.sign(delta);
      if(now-priorTime>220)reversals=0;
      else if(priorDirection && direction!==priorDirection)reversals++;
      if(reversals>=4) {
        reversals=0;root.classList.add('cursor-locating');tracker.classList.add('is-locating');clearTimeout(locateTimer);
        locateTimer=setTimeout(()=>{root.classList.remove('cursor-locating');tracker.classList.remove('is-locating');},700);
      }
      priorDirection=direction;priorTime=now;priorX=x;
    }
  },{passive:true});
  document.addEventListener('pointerdown',event=>{if(enabled&&!reduced.matches&&event.pointerType==='mouse')ring.animate([{transform:'scale(1)'},{transform:'scale(.75)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});});
  document.addEventListener('keydown',event=>{if(event.key==='Tab'||event.key==='Escape')hide();});
  document.documentElement.addEventListener('pointerleave',hide);window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  [fine,reduced,contrast].forEach(query=>query.addEventListener('change',configure));configure();
})();
