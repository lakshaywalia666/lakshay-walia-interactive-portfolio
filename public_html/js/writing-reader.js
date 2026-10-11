function fileDownload(content,name,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function enhanceDiagrams(root){
  root.querySelectorAll('pre>code.language-mermaid').forEach((code,index)=>{
    const pre=code.parentElement,source=code.textContent;const figure=document.createElement('figure');figure.className='writing-diagram';
    const caption=document.createElement('figcaption');caption.textContent=`Diagram ${index+1}`;const frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.title=`Mermaid diagram ${index+1}`;frame.loading='lazy';frame.src='/writing/diagram.html';
    const channel=crypto.randomUUID(),tools=document.createElement('div');tools.className='diagram-tools';
    const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='View Mermaid source';details.append(summary,pre.cloneNode(true));
    const sourceButton=document.createElement('button');sourceButton.type='button';sourceButton.textContent='Download .mmd';sourceButton.addEventListener('click',()=>fileDownload(source,`diagram-${index+1}.mmd`));
    const svgButton=document.createElement('button');svgButton.type='button';svgButton.textContent='Download SVG';svgButton.disabled=true;svgButton.addEventListener('click',()=>frame.contentWindow?.postMessage({type:'lw-diagram',channel,download:true},'*'));
    tools.append(sourceButton,svgButton);figure.append(caption,frame,tools,details);pre.replaceWith(figure);
    const listener=event=>{
      if(!figure.isConnected){window.removeEventListener('message',listener);return;}
      if(event.source!==frame.contentWindow||event.origin!=='null'||!event.data)return;
      if(event.data.type==='lw-diagram-frame-ready'){frame.contentWindow.postMessage({type:'lw-diagram',channel,source,theme:document.documentElement.dataset.theme||'dark'},'*');return;}
      if(event.data.type!=='lw-diagram-result'||event.data.channel!==channel)return;
      if(typeof event.data.height==='number')frame.style.height=Math.min(1800,Math.max(160,event.data.height+8))+'px';
      if(typeof event.data.ready==='boolean')svgButton.disabled=!event.data.ready;
      if(typeof event.data.svg==='string'&&event.data.svg.length<3000000)fileDownload(event.data.svg,`diagram-${index+1}.svg`,'image/svg+xml');
    };
    window.addEventListener('message',listener);
  });
}
const body=document.querySelector('[data-writing-body]');if(body)enhanceDiagrams(body);
document.querySelector('[data-print-writing]')?.addEventListener('click',()=>window.print());
document.querySelector('[data-copy-writing]')?.addEventListener('click',async()=>{const status=document.querySelector('[data-writing-share-status]');try{await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]').href);status.textContent='Article link copied.';}catch{status.textContent='Copy the address from your browser to share this writing.';}});
