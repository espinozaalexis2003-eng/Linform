const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class Fake {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.hidden=true;this.value='';this.listeners={};this.classList={add(){},toggle(){}};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 setAttribute(){}
 addEventListener(n,f){this.listeners[n]=f;}
 querySelectorAll(){return [];}
 querySelector(){return null;}
 getBoundingClientRect(){return {width:0};}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Fake());return els.get(id);};
get('account-logout').hidden=true;
const data=new Map();
const ctx={console,document:{getElementById:get,createElement:t=>new Fake(t),createElementNS:(_,t)=>new Fake(t)},window:{LinformAccount:{identity:()=>null},addEventListener(){}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},courses:{linux:{lessons:[{id:'linux-location'},{id:'linux-permissions'}]},aws:{lessons:[{id:'aws-network'},{id:'aws-compute'}]},azure:{lessons:[{id:'azure-network'}]},gcp:{lessons:[{id:'gcp-network'}]},terraform:{lessons:[{id:'terraform-foundations'}]}},progress:{},saveProgress(){return true},isComplete(id){return !!ctx.progress[id]},TextEncoder,TextDecoder,URL,btoa,atob,requestAnimationFrame(){},location:{hash:'#workspace',origin:'https://linformcloud.com',href:'https://linformcloud.com/#workspace'}};
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const script=html.split('<script id="linform-engineering-workspace">')[1].split('</script>')[0].replace("load();switchTab('dashboard');renderArchitecture();renderShared();","load(); globalThis.api={paths,missions,graph,newNode,errors,hcl,ipv4,answer,encodeProfile,decodeProfile,profileData,groupSteps,stepDone,mark,load,save,state:()=>state,renderDashboard,renderPaths,renderMissions,renderArchitecture,renderProfile};");
vm.createContext(ctx);vm.runInContext(script,ctx);
const a=ctx.api;
assert.equal(Object.keys(a.paths).length,4);assert.equal(a.missions.length,5);
for(const p of ['aws','azure','gcp']){
 a.state().provider=p;const g=a.graph();g.nodes=['network','subnet','security','compute','storage'].map(a.newNode);
 g.edges=[['subnet','network'],['security','network'],['compute','subnet'],['compute','security']];
 assert.equal(a.errors().length,0,p);
 const hcl=a.hcl();assert(hcl.includes('terraform {\n'));assert(hcl.includes('resource "'));assert(!hcl.includes('\\n'));

 g.edges.pop();assert(a.errors().some(s=>s.includes('Connect')));g.edges.push(['compute','security']);
 g.nodes[2].source='0.0.0.0/0';assert(a.errors().some(s=>s.includes('restricted')));g.nodes[2].source='10.0.0.0/16';
 g.nodes[1].cidr='10.0.1.1/24';assert(a.errors().some(s=>s.includes('aligned')));g.nodes[1].cidr='10.0.1.0/24';
}
assert.equal(a.ipv4('10.0.1.1/24'),null);assert(a.ipv4('10.0.1.0/24'));
assert(a.answer('terraform plan').includes('does not apply'));assert(a.answer('Error: permission denied').includes('permissions'));assert(a.answer('What is the capital of France?').includes('do not have'));
a.state().profile.name='Alexis 🎓';a.state().profile.url='javascript:alert(1)';assert.equal(a.profileData().url,'');a.mark('ws-mission-azure');const share=a.decodeProfile(a.encodeProfile(a.profileData()));assert.equal(share.name,'Alexis 🎓');assert.equal(share.missions.length,1);
a.save();a.load();assert.equal(a.state().profile.name,'Alexis 🎓');
for(const fn of ['renderDashboard','renderPaths','renderMissions','renderArchitecture','renderProfile'])a[fn]();
console.log('PASS: six feature model, three Terraform generators, dependency and CIDR rejection, restricted inbound access, tutor, share serialization, state persistence and initial render functions.');
