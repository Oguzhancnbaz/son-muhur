import {chromium} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
 const p = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await p.goto(pathToFileURL('dist/index.html').href);
 await p.locator('[data-act=bestiary]').click();
 await p.waitForTimeout(450);
 await p.screenshot({path:'../mobile-roster.png'});
 assert(await p.locator('.panel.bestiary').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert.equal(await p.locator('[data-creature]').count(),17);
 console.log('Mobile OK');
}finally{await browser.close()}
