const start=document.querySelector('#start'),run=document.querySelector('#run'),term=document.querySelector('#term'),statusLine=document.querySelector('#status'),form=document.querySelector('#command'),input=document.querySelector('#cmd');
let guest,ready=false,line='',buffer='',scheduled=false,script='';
function redraw(){scheduled=false;term.textContent=buffer.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'');term.scrollTop=term.scrollHeight;}
start.onclick=async()=>{
 start.disabled=true;statusLine.textContent='Booting Linux…';
 try{
  const r=await fetch('./project.sh');if(!r.ok)throw Error('Script download failed');script=await r.text();
  guest=new V86({wasm_path:'../vm/v86.wasm',bios:{url:'../vm/seabios.bin'},vga_bios:{url:'../vm/vgabios.bin'},bzimage:{url:'../vm/linux.bin',async:false},memory_size:64*1024*1024,filesystem:{},cmdline:'tsc=reliable mitigations=off random.trust_cpu=on',disable_speaker:true,disable_keyboard:true,autostart:true});
  guest.add_listener('serial0-output-byte',byte=>{
   if(byte===13)return;const ch=String.fromCharCode(byte);buffer=(buffer+ch).slice(-22000);line=ch==='\n'?'':(line+ch).slice(-150);
   if(!ready&&/(?:~% |[~/#]# |~ # )$/.test(line)){ready=true;run.disabled=false;input.disabled=false;form.querySelector('button').disabled=false;statusLine.textContent='Linux shell ready';guest.serial0_send('stty -echo\n');}
   if(buffer.includes('PROJECT_EXIT=') && ch==='\n'){const matches=[...buffer.matchAll(/PROJECT_EXIT=(\d+)/g)];if(matches.length)statusLine.textContent='Script finished · exit '+matches.at(-1)[1];}
   if(!scheduled){scheduled=true;requestAnimationFrame(redraw);}
  });
 }catch(err){statusLine.textContent=err.message;start.disabled=false;}
};
run.onclick=()=>{
 const bytes=new TextEncoder().encode(script),encoded=btoa(Array.from(bytes,c=>String.fromCharCode(c)).join(''));
 guest.serial0_send("printf '%s' '"+encoded+"' | base64 -d > /tmp/project.sh; sh /tmp/project.sh; echo PROJECT_EXIT=$?\n");
 statusLine.textContent='Running project script in Linux';
};
form.onsubmit=e=>{e.preventDefault();if(!ready||!input.value.trim())return;guest.serial0_send(input.value+'\n');input.value='';};