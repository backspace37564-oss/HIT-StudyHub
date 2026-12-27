const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const {JSDOM,VirtualConsole,ResourceLoader}=require('jsdom');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'practice-assets.json'),'utf8'));
const realRead=fs.readFileSync;const hash=p=>crypto.createHash('sha256').update(realRead(p,'utf8').replace(/\r\n/g,'\n')).digest('hex');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mem=w=>Object.fromEntries(Object.keys(w.localStorage).map(k=>[k,w.localStorage.getItem(k)]));
function fixture(entry,fragment=''){
 const html=read(entry.reader).replace(/<script src="([^"]+\.js)"([^>]*)><\/script>/g,
   (_,src,attrs)=>'<script'+attrs+'>'+fs.readFileSync(path.resolve(root,path.dirname(entry.reader),src),'utf8')+'</script>');
 const v=new VirtualConsole(),errors=[];v.on('jsdomError',e=>errors.push(e.message));
 let writes=[];
 const dom=new JSDOM(html,{url:'https://offline.example/'+entry.reader+fragment,runScripts:'dangerously',virtualConsole:v,beforeParse(w){
  w.scrollTo=()=>{};w.scrollBy=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){};
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  w.localStorage.setItem('synthetic-unrelated','must-remain');
  const set=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(k,v){writes.push(k);return set.call(this,k,v)};
 }});
 return {w:dom.window,d:dom.window.document,errors,writes};
}
test('standalone hub links both original assets, no external resources or persistence',()=>{
 const dom=new JSDOM(read('tools/practice-hub.html'));const links=[...dom.window.document.querySelectorAll('a')];
 assert.equal(links.length,2);for(const a of links){const href=a.getAttribute('href');assert.ok(href.startsWith('../assets/'));assert.ok(fs.existsSync(path.join(__dirname,href)));}
 assert.match(dom.window.document.body.textContent,/不是考试预测/);assert.equal(dom.window.document.querySelectorAll('script,iframe,form').length,0);dom.window.close();
});
for(const entry of manifest.entries){
 const course=path.basename(path.dirname(entry.reader));
 test(course+' exact trainer and original reader hashes, local route format',()=>{
  assert.equal(hash(path.join(root,entry.asset)),entry.sha256);
  const withoutEntry=read(entry.reader).replace(/\r\n/g,'\n').replace('<script src="../practice-entry.js"></script>\n','');
  assert.equal(crypto.createHash('sha256').update(withoutEntry).digest('hex'),entry.readerBeforeEntry);
  assert.equal(hash(path.join(root,entry.reader)),entry.candidateReaderSha256);
  assert.equal(entry.deepLink,entry.reader+'#original-practice');assert.match(entry.deepLink,/#[-a-z0-9_]{1,48}$/);
  const trainer=read(entry.asset);assert.match(trainer,/Content-Security-Policy/);assert.match(trainer,/connect-src 'none'/);
  assert.doesNotMatch(trainer,/<(?:script|link|iframe)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:|\/\/)/i);
  assert.doesNotMatch(trainer,/\b(?:localStorage|sessionStorage|indexedDB|XMLHttpRequest|fetch)\b/);
 });
 test(course+' lazy entry, sandbox and close via existing reader back, no writes after open',()=>{
  const x=fixture(entry);try{
   const {w,d}=x,button=d.querySelector('#bbOriginalPractice'),dialog=d.querySelector('#bbPracticeDialog');
   assert.equal(x.errors.length,0,x.errors.join());assert.ok(button);assert.ok(d.querySelector('#bbReturn'));assert.equal(d.querySelectorAll('#bbPracticeDialog iframe').length,0);
   w.goto('q-0-0');const before=mem(w),writeCount=x.writes.length,content=d.querySelector('#page').textContent;
   button.click();assert.ok(dialog.open);assert.equal(d.querySelectorAll('#bbPracticeDialog iframe').length,1);
   const frame=d.querySelector('#bbPracticeDialog iframe');assert.equal(frame.getAttribute('sandbox'),'allow-scripts allow-forms');assert.doesNotMatch(frame.getAttribute('sandbox'),/allow-same-origin|allow-top-navigation|allow-popups/);
   assert.equal(new URL(frame.src).pathname,'/'+entry.asset);
   button.click();assert.equal(d.querySelectorAll('#bbPracticeDialog iframe').length,1);
   assert.equal(w.babylonReaderBack(),true);assert.ok(!dialog.open);assert.equal(d.querySelectorAll('#bbPracticeDialog iframe').length,0);
   assert.deepEqual(mem(w),before);assert.equal(x.writes.length,writeCount);assert.equal(d.querySelector('#page').textContent,content);
   button.click();assert.notEqual(d.querySelector('#bbPracticeDialog iframe'),frame);d.querySelector('#bbPracticeClose').click();assert.ok(!dialog.open);assert.deepEqual(mem(w),before);
  }finally{x.w.close()}
 });
 test(course+' exact native-compatible deep link highlights entry without mounting and old fragments still work',()=>{
  const x=fixture(entry,'#original-practice');try{assert.ok(!x.d.querySelector('#bbPracticeDialog').open);assert.ok(x.d.querySelector('#bbOriginalPractice').classList.contains('go'));assert.equal(x.writes.length,0);x.d.querySelector('#bbOriginalPractice').click();assert.ok(x.w.babylonReaderBack());assert.equal(x.d.querySelectorAll('#bbPracticeDialog iframe').length,0)}finally{x.w.close()}
  const y=fixture(entry,'#focus');try{assert.ok(!y.d.querySelector('#bbPracticeDialog').open);assert.equal(y.d.querySelectorAll('article').length,10)}finally{y.w.close()}
 });
 test(course+' actual standalone trainer runs offline and next interaction changes problem',()=>{
  const v=new VirtualConsole(),errors=[];v.on('jsdomError',e=>errors.push(e.message));
  class NoNetwork extends ResourceLoader{fetch(url){throw Error('network resource requested: '+url)}}
  const dom=new JSDOM(read(entry.asset),{url:'https://offline.example/'+entry.asset,runScripts:'dangerously',resources:new NoNetwork(),virtualConsole:v});
  try{const d=dom.window.document;const select=d.querySelector('select');assert.ok(select);assert.equal(select.options.length,9);
    const initial=d.body.textContent;select.selectedIndex=1;select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    assert.notEqual(d.body.textContent,initial);assert.equal(errors.length,0,errors.join());assert.equal(dom.window.localStorage.length,0);
  }finally{dom.window.close()}
 });
}
test('actual subject homes, native route, inventory and service worker include both trainers',async()=>{
 const {courseHomes}=await import('../web/subject-courses.mjs');
 const a=read('android/app/src/main/java/com/hit/babylon/MainActivity.java');
 const inventory=JSON.parse(read('data/web-release.json'));
 const sw=read('sw.js');
 for(const e of manifest.entries){
  assert.ok(courseHomes.some(([path])=>path===e.reader));assert.ok(a.includes('/assets/public/'+e.reader));
  for(const f of [e.reader,e.asset,'assets/practice-entry.js']){
   assert.ok(inventory.files.includes(f));assert.ok(sw.includes('./'+f));
  }
 }
 assert.ok(a.includes('request.isForMainFrame() && !isReaderRoute(uri)'));
 assert.ok(a.includes('anchor.matches("[a-zA-Z0-9_-]{1,48}")'));
});

for(const e of manifest.entries){
 test(e.asset+' answer predicate rejects non-finite operands, including eligible(123, Infinity)',()=>{
  const dom=new JSDOM(read(e.asset),{runScripts:'dangerously'});
  try{
   const w=dom.window;
   const eligible=e.reader.includes('tmstudy')?w.Trainer.eligible:w.PhysicsTrainer.match;
   assert.equal(eligible(123,Infinity),false);
   for(const bad of [NaN,Infinity,-Infinity,null,'2']){
    assert.equal(eligible(2,bad),false);assert.equal(eligible(bad,2),false);
   }
   assert.equal(eligible(0,0),true);assert.equal(eligible(100.5,100),true);assert.equal(eligible(101,100),false);
   const select=w.document.querySelector('select');
   for(let i=0;i<9;i++){
    select.selectedIndex=i;select.dispatchEvent(new w.Event('change'));
    assert.ok(w.document.querySelector('input'));
    assert.doesNotMatch(w.document.body.innerHTML.split('<script>')[0],/NaN|Infinity|undefined/);
   }
  }finally{dom.window.close()}
 });
 test(e.asset+' Escape closes the dialog and returns focus to its button',()=>{
  const {w,d,errors}=fixture(e);
  try{
   const trigger=d.querySelector('#bbOriginalPractice');
   trigger.click();
   assert.equal(d.activeElement.id,'bbPracticeClose');
   d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
   assert.equal(d.activeElement,trigger);assert.equal(d.querySelector('iframe'),null);
   assert.deepEqual(errors,[]);
  }finally{w.close()}
 });
}
