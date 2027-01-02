const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class Fake {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.hidden=true;this.value='';this.listeners={};this.classList={add(){},toggle(){}};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 setAttribute(){}
 addEventListener(n,f){this.listeners[n]=f;}
 querySelectorAll(){return [];}
 querySelector(tag){return this.children.flatMap(x=>x instanceof Fake?[x,...x.descendants()]:[]).find(x=>x.tagName===tag)||null;}
 descendants(){return this.children.flatMap(x=>x instanceof Fake?[x,...x.descendants()]:[]);}
 getBoundingClientRect(){return {width:0};}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Fake());return els.get(id);};
get('account-logout').hidden=true;
const data=new Map();let paid=false;let identity=null;let opened;get('ws-mission-filter').value='all';get('ws-level').value='all';
const ctx={console,document:{body:{getAttribute:()=>paid?'true':'false'},getElementById:get,createElement:t=>new Fake(t),createElementNS:(_,t)=>new Fake(t)},dialog:{addEventListener(){}},openCourse:(key,index)=>{opened=[key,index]},window:{LinformAccount:{identity:()=>identity},addEventListener(){}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},courses:{linux:{lessons:[{id:'linux-location'},{id:'linux-permissions'}]},aws:{lessons:[{id:'aws-network'},{id:'aws-compute'}]},azure:{lessons:[{id:'azure-network'}]},gcp:{lessons:[{id:'gcp-network'}]},terraform:{lessons:[{id:'terraform-foundations'}]}},progress:{},saveProgress(){return true},isComplete(id){return !!ctx.progress[id]},TextEncoder,TextDecoder,URL,btoa,atob,requestAnimationFrame(){},location:{hash:'#workspace',origin:'https://linformcloud.com',href:'https://linformcloud.com/#workspace'}};
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const script=html.split('<script id="linform-engineering-workspace">')[1].split('</script>')[0].replace("load();switchTab('workstation');renderArchitecture();renderShared();","load(); globalThis.api={paths,missions,graph,newNode,errors,hcl,ipv4,answer,encodeProfile,decodeProfile,profileData,groupSteps,stepDone,mark,load,save,state:()=>state,renderDashboard,renderPaths,renderMissions,renderArchitecture,renderProfile,stepLink,simulatorHcl,architectureCommand,contextualAnswer,member,changeProvider,renderResources,chooseTicket,mountPanel,restoreStation};");
vm.createContext(ctx);vm.runInContext(script,ctx);
const a=ctx.api;
const model=vm.createContext({window:{},URL});for(const id of ['linform-terraform-engine','linform-git-model','linform-build-engine'])vm.runInContext(html.split('<script id="'+id+'">')[1].split('</script>')[0],model);const build=model.window.LinformBuild;
assert.equal(Object.keys(a.paths).length,4);assert.equal(a.missions.length,30);assert.equal(a.missions.filter(m=>!m.premium).length,6);const linux=a.groupSteps('cloud')[0];a.stepLink(linux).children[0].listeners.click();assert.deepEqual(opened,['linux',0]);
for(const p of ['aws','azure','gcp']){
 a.state().provider=p;const g=a.graph();g.nodes=['network','subnet','security','compute','storage'].map(a.newNode);
 g.edges=[['subnet','network'],['security','network'],['compute','subnet'],['compute','security']];
 assert.equal(a.errors().length,0,p);
 const hcl=a.hcl();assert(hcl.includes('terraform {\n'));assert(hcl.includes('resource "'));assert(!hcl.includes('\\n'));

 for(const full of [false,true]){const engine=new build.CodeLabTerraform(p);if(full)engine.memberTypes=Object.keys(build.SCHEMAS).filter(t=>t.startsWith({aws:'aws_',azure:'azurerm_',gcp:'google_'}[p]));engine.config=a.simulatorHcl(full);let q=engine.run('terraform init');assert.equal(q.exitCode,0,q.text);q=engine.run('terraform validate');assert.equal(q.exitCode,0,p+' '+full+' '+q.text);}
 g.edges.pop();assert(a.errors().some(s=>s.includes('Connect')));g.edges.push(['compute','security']);
 g.nodes[2].source='0.0.0.0/0';assert(a.errors().some(s=>s.includes('restricted')));g.nodes[2].source='10.0.0.0/16';
 g.nodes[1].cidr='10.0.1.1/24';assert(a.errors().some(s=>s.includes('aligned')));g.nodes[1].cidr='10.0.1.0/24';
}
assert.equal(a.ipv4('10.0.1.1/24'),null);assert(a.ipv4('10.0.1.0/24'));
assert(a.answer('terraform plan').includes('does not apply'));assert(a.answer('Error: permission denied').includes('permissions'));assert(a.answer('What is the capital of France?').includes('do not have'));
a.state().profile.name='Alexis 🎓';a.state().profile.url='javascript:alert(1)';assert.equal(a.profileData().url,'');a.mark('ws-mission-azure');const share=a.decodeProfile(a.encodeProfile(a.profileData()));assert.equal(share.name,'Alexis 🎓');assert.equal(share.missions.length,1);
a.save();a.load();assert.equal(a.state().profile.name,'Alexis 🎓');a.renderMissions();let panel=get('ws-mission-panel');const ctrl=(text)=>panel.descendants().find(x=>x.tagName==='button'&&x.textContent===text);const file=panel.descendants().find(x=>x.tagName==='textarea');assert(file);ctrl('Inspect').listeners.click();file.value='database_rule=deny_web_1433';file.listeners.input();ctrl('Verify').listeners.click();assert(panel.descendants().some(x=>x.textContent==='Verification failed.'));file.value='database_rule=allow_web_1433';file.listeners.input();ctrl('Verify').listeners.click();assert(panel.descendants().some(x=>x.textContent==='Mission complete.'));
assert.equal(a.member(),false);assert(a.architectureCommand('terraform init').includes('Premium'));paid=true;identity='test-sub';assert.equal(a.member(),true);for(const p of ['aws','azure','gcp']){a.state().provider=p;const g=a.graph();for(const [t,ds] of Object.entries({routes:['network','subnet'],gateway:['network'],loadbalancer:['subnet','compute'],database:['subnet','security'],iam:['compute']})){g.nodes.push(a.newNode(t));g.edges.push(...ds.map(d=>[t,d]));}assert.equal(a.errors().length,0);const engine=new build.CodeLabTerraform(p);engine.memberTypes=Object.keys(build.SCHEMAS).filter(t=>t.startsWith({aws:'aws_',azure:'azurerm_',gcp:'google_'}[p]));engine.config=a.simulatorHcl(true);engine.run('terraform init');const q=engine.run('terraform validate');assert.equal(q.exitCode,0,p+' advanced '+q.text);assert(a.hcl().includes('DESIGN-ONLY'));}a.state().provider='gcp';assert(a.architectureCommand('terraform init').includes('initialized'));assert(a.architectureCommand('terraform plan').includes('Plan ready'));assert(a.architectureCommand('terraform apply').includes('Type yes'));assert(a.architectureCommand('yes').includes('Apply complete'));assert(a.architectureCommand('test connectivity').includes('PASS'));paid=false;identity=null;
for(const fn of ['renderDashboard','renderPaths','renderMissions','renderArchitecture','renderProfile'])a[fn]();
console.log('PASS: Linux routing, 30 missions, free/Premium gating, terminal verification, three cloud Terraform imports (free and advanced), applied topology, tutor, portfolio and persistence.');


 // Workstation V3: ticket search, provider-aware resource inspector, and original-panel preservation.
 get('ws-mission-search').value='load balancer';a.renderMissions();assert.equal(get('ws-mission-list').children.length,2);
 get('ws-mission-search').value='';get('ws-ticket-status').value='open';a.renderMissions();assert(get('ws-mission-list').children.length>0);
 get('ws-ticket-status').value='all';
 for(const p of ['azure','gcp','aws']){a.changeProvider(p);assert.equal(get('lf-workspace').dataset.cloud,p);a.renderResources(get('ws-resource-preview'));assert(get('ws-resource-preview').children.length>0);}
 const original={children:[],insertBefore(node,before){if(node.parentNode){const old=node.parentNode.children;old.splice(old.indexOf(node),1);}const at=this.children.indexOf(before);this.children.splice(at<0?this.children.length:at,0,node);node.parentNode=this;}};
 const moved={parentNode:original},host={children:[],append(node){const old=node.parentNode.children;old.splice(old.indexOf(node),1);this.children.push(node);node.parentNode=this;}};original.children.push(moved);
 ctx.document.createComment=()=>({parentNode:null,nextSibling:null});a.mountPanel(moved,host);assert.equal(moved.parentNode,host);a.restoreStation();assert.equal(moved.parentNode,original);
 assert.match(html,/data-cloud=aws.*#ffb45f/);assert.match(html,/data-cloud=azure.*#75baff/);assert.match(html,/data-cloud=gcp.*#ff929b/);
 console.log('PASS: workstation provider accents, ticket search, resource inspector, and panel restoration.');
