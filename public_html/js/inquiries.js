(() => {
  const form=document.querySelector('[data-contact-form]');
  if(!form)return;
  const scope=form.querySelector('[name="scope"]');
  const project=form.querySelector('[name="project_id"]');
  const message=form.querySelector('[name="message"]');
  const context=document.querySelector('#inquiry-context');
  const intents={'buy-project':'Buy an existing project','buy-software':'Buy software','custom-software':'Custom software development','infrastructure':'Infrastructure & cloud setup','source-access':'Source access enquiry'};
  const params=new URLSearchParams(location.search);
  if(intents[params.get('intent')])scope.value=intents[params.get('intent')];
  if([...project.options].some(option=>option.value===params.get('project')))project.value=params.get('project');
  function update(){
    const name=project.value?project.selectedOptions[0].textContent:'';
    const infrastructure=scope.value==='Infrastructure & cloud setup';
    const custom=scope.value==='Custom software development';
    const buying=['Buy an existing project','Buy software'].includes(scope.value);
    context.textContent=infrastructure?'Infrastructure enquiry for on-premises, AWS, Azure or GCP. Describe your environment, workloads and desired outcome.':custom?(name?`Custom software enquiry inspired by ${name}. Tell me what should change for your use case.`:'Describe your workflow, users and the outcome you want from a custom build.'):buying?(name?`Purchase enquiry for ${name}. We’ll discuss fit, scope, licensing and delivery before an agreement.`:'Choose a project if you have one in mind, or describe the software you need. We’ll discuss scope and delivery.'):(name?`Your enquiry will include ${name} as the project context.`:'You can choose an existing project or describe a new idea below.');
    message.placeholder=infrastructure?'Which environment and workloads do you need? Tell me about deployment, monitoring, security, migration or reliability requirements.':custom?'What should the software do? Who will use it? Which integrations, timeline or budget should we discuss?':buying?'How will you use this software? What setup, customization, support or delivery details would you like to discuss?':'Tell me about the current situation and the outcome you want.';
  }
  scope.addEventListener('change',update);project.addEventListener('change',update);form.addEventListener('reset',()=>setTimeout(update,0));update();
})();
