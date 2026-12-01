const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href);
 await page.locator('[data-e4=hub]').click();await page.locator('[data-e4=book]').click();
 for(let i=0;i<10;i++){await page.selectOption('#e4chapter',String(i));assert(await page.locator('.card').count()>0);}
 const audio=await page.evaluate(()=>{const log=[];speechSynthesis.speak=u=>{log.push({text:u.text,lang:u.lang});u.onend?.();};e4book(0);e4narrate();return log;});assert(audio.some(x=>x.lang==='en-US'));assert(audio.some(x=>x.lang==='es-CL'));
 await page.locator('[data-e4=hub]').click();await page.locator('[data-e4=dev]').click();await page.fill('#e4answer','Draft to preserve');await page.reload();await page.locator('[data-e4=hub]').click();await page.locator('[data-e4=resume]').click();assert.equal(await page.inputValue('#e4answer'),'Draft to preserve');
 await page.evaluate(()=>{e4.run=null;e4save();e4hub();});await page.locator('[data-e4=exam]').click();
 const count=await page.evaluate(()=>e4.run.qs.length);assert.equal(count,29);
 for(let i=0;i<count;i++){
  const q=await page.evaluate(()=>e4.run.qs[e4.run.i]);
  if(q.kind==='mcq')await page.check(`input[name=e4answer][value="${q.answer}"]`);
  else await page.fill('#e4answer',q.kind==='writing'?q.model:q.answers[0]);
  await page.locator('[data-e4=submit]').click();
 }
 const result=await page.evaluate(()=>({done:e4.run.finished,ok:e4.run.res.filter(x=>x.ok).length,manual:e4.run.res.filter(x=>x.ok===null).length,history:e4.history.length}));assert.deepEqual(result,{done:true,ok:28,manual:1,history:1});
 assert(await page.getByText('Transcripción del audio').count()>=4);
 await page.evaluate(()=>e4hub());await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'docs/es4-mobile.png',fullPage:true});
 await page.setViewportSize({width:1100,height:850});await page.screenshot({path:'docs/es4-desktop.png',fullPage:true});

 await page.evaluate(()=>{e4start('Test error',[E4DEV[0]]);});
 await page.locator('[data-e4=submit]').click();assert.equal(await page.evaluate(()=>e4.run.res.length),0);
 await page.fill('#e4answer','She visit yesterday');await page.locator('[data-e4=submit]').click();assert.equal(await page.evaluate(()=>e4.run.res[0].ok),false);
 await page.locator('[data-e4=next]').click();await page.locator('[data-e4=errors]').click();assert.equal(await page.evaluate(()=>e4.run.qs.length),1);
 await page.fill('#e4answer','She visited her aunt yesterday.');await page.locator('[data-e4=submit]').click();assert.equal(await page.evaluate(()=>e4.run.res[0].ok),true);
 assert(await page.evaluate(()=>e4correct(E4DEV[2],"He didn't buy a book.")));
 assert.deepEqual(errors,[]);console.log(JSON.stringify({exam:result,bilingualAudioSegments:audio.length,mobile:'no horizontal overflow',pageErrors:errors}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
