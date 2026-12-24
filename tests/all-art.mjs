import {chromium} from "@playwright/test";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try{
 const p=await b.newPage({viewport:{width:1360,height:840}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.setDefaultTimeout(20000);
 const click=k=>p.locator('[data-act="'+k+'"]').first().click();
 await p.addInitScript(()=>{window.tracks=[];addEventListener("score-ready",e=>window.tracks.push(e.detail));window.seen={};addEventListener('atlas-ready',e=>window.seen[e.detail.key]=e.detail.frames)});
 await p.goto(pathToFileURL(process.argv[2]||'dist/index.html').href);
 await click("settings");await p.locator(".dev-tools > summary").click();await click("dev");await click("close");
 const ids=["obsidian_arcane","neon_core","ancient_ink","ember","winter","grove","cosmos","brass","moon"];
 for(let i=1;i<=8;i++){
  await p.evaluate(()=>window.seen={});
  await click("themes");await click("theme"+i);
  await p.waitForFunction(()=>Object.keys(window.seen).length>=24);
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),ids[i]);

  await p.waitForTimeout(680);
  await p.screenshot({path:"../home-"+i+".png"});
  await click("bestiary");
  assert.equal(await p.locator('[data-creature]').count(),17);
  assert(await p.locator('[data-creature]').evaluateAll(nodes=>nodes.every(n=>n.style.backgroundImage.startsWith('url('))));
  await p.waitForTimeout(300);
  if(i===1||i===8)await p.screenshot({path:'../guide-'+i+'.png'});
  await click("close");console.log(ids[i],await p.evaluate(()=>Object.keys(window.seen).length));
 }
 assert.equal(await p.evaluate(()=>window.tracks.map(t=>t.piece).join(",")),"menu");
 await click("start");
 for(let i of [1,2,3,4,5,6,7,8,0]){
  await click("themes");await click("theme"+i);await p.waitForTimeout(730);
  if(i===1||i===2||i===4)await p.screenshot({path:"../field-"+i+".png"});
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
