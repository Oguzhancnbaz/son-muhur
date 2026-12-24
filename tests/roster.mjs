import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try{
const p=await b.newPage({viewport:{width:1440,height:940}});
const errors=[];
p.on("pageerror",e=>errors.push(e.message));
p.setDefaultTimeout(15000);
await p.addInitScript(()=>{window.clips={};addEventListener("atlas-ready",e=>window.clips[e.detail.key]=e.detail.frames)});
await p.goto(pathToFileURL(process.argv[2]||'dist/index.html').href);
const click=k=>p.locator('[data-act="'+k+'"]').first().click();
await click('bestiary');
await p.waitForTimeout(750);
assert.equal(await p.locator('[data-creature]').count(),17);
await p.screenshot({path:'../roster.png'});
await click('close');
await click('start');await click('pause');await click('suspend');
const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('son-muhur:1')));
for (const i of [3,0,1,2,4,5,6,7,8,9]){
 const cp=data.checkpoints?.standard??data.checkpoint;
 Object.assign(cp.fields,{wave:5*(i+1),index:0,order:['boss','tank','ranged',...Array(30).fill('swarm')],spawn:0,phase:'battle'});
 cp.mobs=[];cp.shots=[];data.checkpoint=cp;
 await p.evaluate(d=>localStorage.setItem("son-muhur:1",JSON.stringify(d)),data);
 await p.reload();
 await p.waitForFunction(()=>['swarm','tank','ranged',...Array.from({length:10},(_,j)=>'boss'+j)].every(k=>window.clips[k]===8));
 await click('resume');
 await p.locator('#bname').waitFor({state:'visible'});
 console.log(i,await p.locator('#bname').innerText());
 if(i===3){await p.waitForTimeout(2800);await p.screenshot({path:'../dragon.png'})}
 await click('pause');await click('suspend');
}
assert.deepEqual(errors,[]);
}finally{await b.close()}
