(() => {
  const dialog = document.querySelector('#capture-dialog');
  const links = [...document.querySelectorAll('[data-gallery-image]')];
  if (!dialog || !links.length || !dialog.showModal) return;
  const img = dialog.querySelector('#capture-image');
  let selected = 0, opener;
  function display(index) {
    selected = (index + links.length) % links.length;
    const link = links[selected];
    img.src = link.href;
    img.alt = link.querySelector('img').alt;
    dialog.querySelector('#capture-title').textContent = link.dataset.title;
    dialog.querySelector('#capture-caption').textContent = link.dataset.caption;
    dialog.querySelector('#capture-counter').textContent = `ORIGINAL UI / ${selected + 1} OF ${links.length}`;
    dialog.querySelector('#capture-file').href = link.href;
    dialog.querySelector('[data-prev-capture]').disabled = links.length < 2;
    dialog.querySelector('[data-next-capture]').disabled = links.length < 2;
  }
  links.forEach((link,index) => link.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();opener=link;display(index);dialog.showModal();
    document.documentElement.classList.add('gallery-viewer-open');
  }));
  dialog.querySelector('[data-close-capture]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-prev-capture]').addEventListener('click',()=>display(selected-1));
  dialog.querySelector('[data-next-capture]').addEventListener('click',()=>display(selected+1));
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'||event.key==='ArrowLeft') {event.preventDefault();display(selected+(event.key==='ArrowRight'?1:-1));}
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{document.documentElement.classList.remove('gallery-viewer-open');opener?.focus();});
})();
