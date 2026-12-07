import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';import vm from 'node:vm';import assert from 'node:assert/strict';
const html=fs.readFileSync('index.html','utf8');const elements=new Map();
class E{
 constructor(tag='div'){this.tag=tag;this.children=[];this.listeners={};this.dataset={};this.attributes={};this.value='';this.hidden=false;this.open=false;this.files=[];this.textContent='';}
 set innerHTML(s){for(const m of s.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const e=new E(m[1]);e.hidden=/\bhidden\b/.test(m[2]);elements.set(m[3],e);}}
 append(...x){this.children.push(...x);}replaceChildren(...x){this.children=x;}get firstChild(){return {remove:()=>this.children.shift()};}setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k];}addEventListener(k,f){this.listeners[k]=f;}click(){return this.listeners.click?.({preventDefault(){}});}focus(){this.focused=true;}showModal(){this.open=true;}close(){this.open=false;}
}
const body=new E(),host=new E();elements.set('premium-build-host',host);let subject='student-a';const saved=new Map(),downloads=[];
const c=vm.createContext({window:{LinformAccount:{identity:()=>subject}},document:{body,getElementById:id=>elements.get(id),createElement:tag=>new E(tag)},URL:{...URL,createObjectURL:b=>{downloads.push(b);return 'blob:test';},revokeObjectURL(){}},Blob,TextEncoder,setTimeout,confirm:()=>true,localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}});
// Git model needs URL as a constructor; this fixture only uses a local repo.
c.URL=Object.assign(URL,{createObjectURL:blob=>{downloads.push(blob);return "blob:test";},revokeObjectURL(){}});
for(const id of ['linform-terraform-engine','linform-git-model','linform-build-engine','linform-build-ui'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],c);
const $=id=>elements.get(id),access=c.window.LinformBuildLab;
assert.equal($('premium-build-lab').hidden,true);const enter=async command=>{$('build-input').value=command;await $('build-form').listeners.submit({preventDefault(){}});};
await enter('echo blocked > private.txt');assert.equal(saved.size,0);
access.setAccess(true,subject);assert.equal($('premium-build-lab').hidden,false);await enter('echo "student A" > own.txt');assert.match(saved.get('linform-build-v1:student-a'),/student A/);
await enter('code own.txt');assert.equal($('build-editor').open,true);$('build-editor-text').value='updated from the editor';await $('build-editor-save').click();assert.equal($('build-editor').open,false);await enter('cat own.txt');assert.match($('build-output').children.at(-1).textContent,/updated from the editor/);
for(const cmd of ['terraform init','terraform apply','yes'])await enter(cmd);assert.equal($('build-state').children.length,1);assert.match($('build-state').children[0].textContent,/EC2 instance/);
await $('build-tab-results').click();assert.equal($('premium-build-lab').dataset.panel,'results');assert.equal($('build-tab-results').attributes['aria-selected'],'true');await $('build-tab-results').listeners.keydown({key:'ArrowRight',preventDefault(){}});assert.equal($('premium-build-lab').dataset.panel,'terminal');
access.setAccess(false,null);assert.equal($('premium-build-lab').hidden,true);assert.equal($('build-output').children.length,0);await enter('echo revoked > nope.txt');assert.ok(!saved.get('linform-build-v1:student-a').includes('revoked'));
subject='student-b';access.setAccess(true,subject);await enter('ls');assert.ok(!$('build-output').children.at(-1).textContent.includes('own.txt'));await enter('echo "student B" > second.txt');access.setAccess(false,null);subject='student-a';access.setAccess(true,subject);await enter('cat own.txt');assert.match($('build-output').children.at(-1).textContent,/updated from the editor/);await enter('ls');assert.ok(!$('build-output').children.at(-1).textContent.includes('second.txt'));
$('build-track').value='terraform';await $('build-track').listeners.change();assert.equal($('build-suggested').textContent,'cat main.tf');await enter('cat main.tf');assert.match($('build-task').textContent,/Initialize/);
// A failing command cannot advance a guided step.
await enter('terraform init bad');assert.match($('build-task').textContent,/Initialize/);
console.log('PASS: locked until verified access, file editor changes actual working files, Terraform results render, mobile panel controls work, accounts keep separate saved workspaces, and revoked access disables commands.');

$('build-template').value='network';await $('build-load-template').click();assert.equal($('build-state').children.length,3);assert.equal($('premium-build-lab').dataset.panel,'results');assert.ok($('build-state').children.some(e=>e.dataset.status==='create'));for(const id of ['init','validate','plan','apply'])await $('build-tf-'+id).click();assert.equal($('build-tf-confirm').hidden,false);await $('build-tf-confirm').click();assert.ok($('build-state').children.every(e=>e.dataset.status==='active'));await $('build-edit-main').click();$('build-editor-text').value=$('build-editor-text').value.replace('t3.micro','t3.small');await $('build-editor-save').click();assert.ok($('build-state').children.some(e=>e.dataset.status==='change'));
console.log('PASS: starter templates, resource previews, init/validate/plan/apply controls, explicit confirmation and edited Terraform change previews.');

await enter('code main.tf');await $('build-editor-text').listeners.input();assert.ok($('build-code-highlight').children.some(e=>e.className==='build-token-keyword'));$('build-editor-text').value='resource "bad';await $('build-editor-text').listeners.input();assert.equal($('build-editor-status').dataset.level,'error');await $('build-editor-cancel').click();
for(const name of ['azure_network','azure_security','azure_compute']){$('build-template').value=name;await $('build-load-template').click();for(const cmd of ['terraform init','terraform validate','terraform apply','yes'])await enter(cmd);assert.ok($('build-state').children.every(e=>e.dataset.status==='active'));}
assert.doesNotMatch(html,/<button[^>]+id="build-next"|id="build-shortcuts"/);assert.match(html,/Get Premium · \$\{premiumPrice\}/);console.log('PASS: code file editing, safe syntax highlights, live error diagnostics, expanded Azure examples and collapsed optional controls.');

assert.match(html,/<div class="build-terminal-screen"[^>]*>[\s\S]*?<div class="build-output"[\s\S]*?<form class="build-command-form"/);assert.doesNotMatch(html,/<button type="submit">Run<\/button>/);assert.match(html,/enterkeyhint="go"/);await $('build-editor-cancel').click();await $('build-terminal-screen').listeners.click();assert.equal($('build-input').focused,true);await enter('pwd');assert.match($('build-inline-prompt').textContent,/student:~\/linform/);console.log('PASS: command entry lives inside terminal scrollback; clicking the black terminal focuses its inline prompt.');

$('build-project').value='azure-network';
await $('build-launch').click();
assert.match($('build-project-title').textContent,/Azure/);
assert.match($('build-project-steps').children[1].textContent,/monthly cost/);
await enter('echo "portfolio script" > deploy.sh');
await enter('echo "private inputs" > terraform.tfvars');
await enter('rm terraform.tfvars');
for(const cmd of ['terraform init','terraform plan','terraform apply','yes'])await enter(cmd);
assert.match($('build-output').children.at(-1).textContent,/Actual Linform cloud charges: \$0/);
await enter('echo "private inputs" > terraform.tfvars');
await $('build-portfolio').click();
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linform-portfolio-'));
try {
 const file=path.join(dir,'portfolio.zip');
 fs.writeFileSync(file,Buffer.from(await downloads.at(-1).arrayBuffer()));
 execFileSync('unzip',['-t',file]);
 const entries=execFileSync('unzip',['-Z1',file],{encoding:'utf8'});
 assert.match(entries,/deploy\.sh\n/);
 assert.match(entries,/main\.tf\n/);
 assert.doesNotMatch(entries,/terraform\.tfstate|terraform\.tfvars|credentials/);
 const summary=execFileSync('unzip',['-p',file,'LINFORM-ARCHITECTURE.md'],{encoding:'utf8'});
 assert.match(summary,/azurerm_subnet\.apps.*azurerm_virtual_network\.main/);
} finally {
 fs.rmSync(dir,{recursive:true,force:true});
}
access.setAccess(false,null);
access.setAccess(true,'student-a');
assert.equal($('build-project').value,'azure-network');
await enter('cat deploy.sh');
assert.match($('build-output').children.at(-1).textContent,/portfolio script/);
$('build-project').value='custom';
await $('build-launch').click();
await enter('cat own.txt');
assert.match($('build-output').children.at(-1).textContent,/updated from the editor/);
access.setAccess(false,null);
access.setAccess(true,'student-b');
assert.equal($('build-project').value,'custom');
assert.doesNotMatch(saved.get('linform-build-v1:student-b'),/portfolio script/);
console.log('PASS: project launch and restoration, account-scoped project isolation, published monthly estimates, and a readable ZIP without state, variable values or mock credentials.');

assert.equal($('build-project-instructions').hidden,true);
assert.equal($('build-save-status').hidden,true);
assert.equal($('build-save-status').textContent,'');
const persist=c.localStorage.setItem;
c.localStorage.setItem=()=>{throw new Error('Storage disabled');};
await enter('echo "recover this" > draft.sh');
assert.equal($('build-save-status').hidden,false);
assert.match($('build-save-status').textContent,/Download a backup/);
c.localStorage.setItem=persist;
await enter('cat draft.sh');
assert.equal($('build-save-status').hidden,true);
$('build-project').value='gcp-network';
await $('build-launch').click();
assert.equal($('build-project-instructions').hidden,false);
assert.equal($('build-project-instructions').open,false);
assert.match($('build-project-title').textContent,/Google Cloud/);
