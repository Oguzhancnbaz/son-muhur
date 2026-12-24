import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({channel:"chrome",headless:true,args:["--enable-unsafe-swiftshader"]});
try {
 const p=await browser.newPage({viewport:{width:1360,height:800}});
 const errors=[];p.on("pageerror", e=>errors.push(e.message));
 await p.addInitScript(()=>{window.loaded=[];addEventListener("atlas-ready",e=>window.loaded.push(e.detail))});
 await p.goto(pathToFileURL(process.argv[2]||"dist/index.html").href);
 const click=k=>p.locator('[data-act="'+k+'"]').first().click({timeout:10000});
 await click('start');
 await p.waitForFunction(()=>window.loaded.some(x=>x.key==='swarm'&&x.frames===8),null,{timeout:10000});
 await p.waitForFunction(()=>window.loaded.some(x=>x.key==='ring'&&x.frames===32),null,{timeout:10000});
 const face=p.locator('#sentinel');
 assert(await face.isVisible());
 const pos=()=>face.evaluate(n=>n.style.backgroundPosition);
 const first=await pos();
 await p.waitForFunction(x=>document.querySelector('#sentinel').style.backgroundPosition!==x,first,{timeout:5000});
 await p.waitForTimeout(3600);
 await p.screenshot({path:'../goblin-game.png'});
 await click('pulse');
 await p.waitForTimeout(220);
 await p.screenshot({path:'../flowgame.png'});
 await click('themes');await click('theme1');await p.waitForTimeout(1200);
 assert(!await face.isVisible());
 assert.deepEqual(errors,[]);console.log("OK: file, ring, portrait, neon");
}finally{await browser.close()}
