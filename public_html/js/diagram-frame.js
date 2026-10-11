(() => {
  'use strict';let channel='',svg='',busy=false;
  const root=document.getElementById('diagram');
  const report=(extra={})=>parent.postMessage({type:'lw-diagram-result',channel,height:Math.ceil(document.body.scrollHeight),...extra},location.origin);
  window.addEventListener('message',async event=>{
    if(event.source!==parent||event.origin!==location.origin||!event.data||event.data.type!=='lw-diagram')return;
    const data=event.data;if(typeof data.channel!=='string'||data.channel.length>80)return;
    if(data.download){if(data.channel===channel&&svg)report({svg});return;}
    if(busy||typeof data.source!=='string'||data.source.length>20000)return;channel=data.channel;busy=true;
    document.body.classList.toggle('light',data.theme==='light');
    try{
      if(/%%\s*\{|^\s*---/.test(data.source))throw Error('Configuration directives are not allowed.');
      mermaid.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,maxTextSize:20000,maxEdges:300,htmlLabels:false,flowchart:{htmlLabels:false},theme:data.theme==='light'?'default':'dark',fontFamily:'system-ui, sans-serif',secure:['securityLevel','startOnLoad','maxTextSize','maxEdges','htmlLabels','flowchart','theme','fontFamily']});
      const rendered=await mermaid.render('lw-graph',data.source,root);svg=rendered.svg;root.innerHTML=svg;report({ready:true});
    }catch(e){svg='';root.replaceChildren();const text=document.createElement('p');text.textContent='This diagram could not be rendered. Its source is available in the article.';root.append(text);report({ready:false});}
    finally{busy=false;}
  });
  new ResizeObserver(()=>{if(channel)report();}).observe(document.body);
  parent.postMessage({type:'lw-diagram-frame-ready'},location.origin);
})();
