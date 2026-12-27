const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module');
const original=path.resolve(__dirname,'..');
const src=process.env.PS_READER_SOURCE||path.resolve(__dirname,'../assets/psstudy/index.html');
const {JSDOM,VirtualConsole}=createRequire(path.join(original,'tools/study.test.cjs'))('jsdom');
const key='ps.2026.v1';
const pageHtml=fs.readFileSync(src,'utf8').replace(/<script src="(\.\.\/(?:appearance\.js|emstudy\/(?:open-video|lab)\.js))"([^>]*)><\/script>/g,(_,name,attrs)=>{
 const local=path.resolve(original,'assets/psstudy',name);
 return '<script'+attrs+'>'+fs.readFileSync(local,'utf8')+'</script>';
});
function open(t,raw=null,opts={}){
 const faults={get:opts.get||0,put:opts.put||0,backupPut:opts.backupPut||0,backupReadMismatch:opts.backupReadMismatch||false};
 const errors=[],writes=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 let nativeGet,nativeSet;
 const w=new JSDOM(pageHtml,{url:'https://example.org/assets/psstudy/index.html',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.scrollTo=()=>{};w.scrollBy=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){};
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
  nativeGet=w.Storage.prototype.getItem;nativeSet=w.Storage.prototype.setItem;
  if(raw!==null)nativeSet.call(w.localStorage,key,raw);
  w.Storage.prototype.getItem=function(k){
   if(k===key&&faults.get>0){faults.get--;throw new Error('read unavailable')}
   if(k.startsWith(key+'.recovery.')&&faults.backupReadMismatch&&nativeGet.call(this,k)!==null)return 'mismatch';
   return nativeGet.call(this,k)
  };
  w.Storage.prototype.setItem=function(k,v){
   if(k===key&&faults.put>0){faults.put--;throw new Error('quota')}
   if(k.startsWith(key+'.recovery.')&&faults.backupPut>0){faults.backupPut--;throw new Error('backup unavailable')}
   writes.push([k,String(v)]);return nativeSet.call(this,k,v)
  };
 }}).window;
 t.after(()=>{assert.deepEqual(errors,[]);w.close()});
 const q=s=>w.document.querySelector(s),current=()=>nativeGet.call(w.localStorage,key),json=()=>JSON.parse(current()),footer=()=>q('footer').textContent;
 const button=()=>[...q('footer').querySelectorAll('button')].find(b=>b.textContent.includes('保留原始备份'));
 const backups=()=>Object.keys(w.localStorage).filter(k=>k.startsWith(key+'.recovery.')).map(k=>nativeGet.call(w.localStorage,k));
 return {w,q,current,json,footer,button,backups,faults,writes,external:v=>nativeSet.call(w.localStorage,key,v)};
}
test('fresh storage persists focus and supports reload',t=>{
 const x=open(t);x.w.goto('focus');x.w.rateFocus(0,1);
 assert.equal(x.json().syllabusMarks[0],1);assert.match(x.footer(),/本机保存进度/);
 const y=open(t,x.current());y.w.goto('focus');assert.match(y.q('#focus0 small').textContent,/✓ 已掌握/);
});
test('valid progress, unknown fields, legacy true markers and safe prototype key survive normalization',t=>{
 const raw='{"speed":1.25,"done":{"E01":true},"seen":{"0-0":1},"syllabusMarks":{"1":2},"future":{"keep":"yes"},"__proto__":{"polluted":true}}';
 const x=open(t,raw);x.w.goto('focus');
 const persisted=x.json();assert.equal(persisted.speed,1.25);assert.equal(persisted.done.E01,1);
 assert.equal(persisted.seen['0-0'],1);assert.equal(persisted.syllabusMarks[1],2);assert.deepEqual(persisted.future,{keep:'yes'});
 assert.equal(x.w.eval('Object.getPrototypeOf(state).polluted'),undefined);
 assert.deepEqual(persisted['__proto__'],{polluted:true});
});
for(const raw of ['{broken','','null','[]','[1,2]','"abc"','7']){
 test('invalid raw preserved exactly until explicit backup/recovery '+JSON.stringify(raw),t=>{
  const x=open(t,raw);x.w.goto('focus');x.w.rateFocus(0,1);
  assert.equal(x.current(),raw);assert.match(x.footer(),/原数据/);assert.ok(x.button());assert.deepEqual(x.backups(),[]);
  x.button().click();assert.equal(x.json().syllabusMarks[0],1);assert.deepEqual(x.backups(),[raw]);assert.match(x.footer(),/本机保存进度/);
  x.w.goto('home');x.w.goto('focus');x.w.rateFocus(1,2);assert.equal(x.json().syllabusMarks[1],2);
 });
}
test('temporary failure on focus write warns, next action saves both accumulated markers',t=>{
 const x=open(t,'{}');x.w.goto('focus'); const before=x.current();
 x.faults.put=1;x.w.rateFocus(0,1);assert.equal(x.current(),before);assert.match(x.footer(),/关闭页面后标记会丢失/);
 x.w.rateFocus(1,2);assert.equal(x.json().syllabusMarks[0],1);assert.equal(x.json().syllabusMarks[1],2);assert.match(x.footer(),/本机保存进度/);
});
test('explicit retry button saves current unsaved marks without a new action',t=>{
 const x=open(t,'{}');x.w.goto('focus');x.faults.put=1;x.w.rateFocus(0,2);
 const b=[...x.q('footer').querySelectorAll('button')].find(b=>b.textContent==='立即重试保存');assert.ok(b);b.click();
 assert.equal(x.json().syllabusMarks[0],2);assert.match(x.footer(),/本机保存进度/);assert.equal(x.q('footer').querySelectorAll('button').length,0);
});
test('navigation footer still warns after rerender and later retry works',t=>{
 const x=open(t,'{}');x.faults.put=1;x.w.goto('v-0-0');assert.match(x.footer(),/关闭页面后标记会丢失/);
 x.w.goto('v-0-1');assert.equal(x.json().last,'v-0-1');assert.match(x.footer(),/本机保存进度/);
});
test('initial read failure cannot write unseen previous raw progress',t=>{
 const raw='{"speed":2,"done":{"E01":1}}',x=open(t,raw,{get:1});
 x.w.goto('focus');x.w.rateFocus(0,1);assert.equal(x.current(),raw);assert.match(x.footer(),/无法读取原进度/);
 assert.equal(x.writes.filter(([k])=>k===key).length,0);
});
test('temporary read failure during safe save retries without replacing changed source',t=>{
 const x=open(t,'{}');x.w.goto('focus');x.faults.get=1;x.w.rateFocus(0,1);assert.match(x.footer(),/无法保存进度/);
 x.w.rateFocus(1,2);assert.equal(x.json().syllabusMarks[0],1);assert.equal(x.json().syllabusMarks[1],2);
});
test('backup write or read-back failure does not overwrite malformed raw',t=>{
 const x=open(t,'{x');x.w.goto('focus');x.faults.backupPut=1;x.button().click();assert.equal(x.current(),'{x');
 assert.match(x.footer(),/恢复失败/);assert.deepEqual(x.backups(),[]);
 x.faults.backupReadMismatch=true;x.button().click();assert.equal(x.current(),'{x');assert.match(x.footer(),/恢复失败/);
 assert.equal(x.writes.filter(([k])=>k===key).length,0);
});
test('recovery main write failure preserves raw, retries with existing verified backup',t=>{
 const x=open(t,'{x');x.w.goto('focus');x.w.rateFocus(0,1);x.faults.put=1;x.button().click();
 assert.equal(x.current(),'{x');assert.deepEqual(x.backups(),['{x']);assert.match(x.footer(),/恢复失败/);
 x.button().click();assert.equal(x.json().syllabusMarks[0],1);assert.deepEqual(x.backups(),['{x']);
});
test('another window changing valid or malformed raw protects latest stored value',t=>{
 const x=open(t,'{}');x.w.goto('focus');x.external('{"speed":2}');x.w.rateFocus(0,1);
 assert.equal(x.current(),'{"speed":2}');assert.match(x.footer(),/其他页面变更/);
 const y=open(t,'{bad');y.external('{"speed":2}');y.button().click();assert.equal(y.current(),'{"speed":2}');assert.deepEqual(y.backups(),[]);
});
test('dirty marks sanitized, reconciled and focus totals updated in place',t=>{
 const raw=JSON.stringify({syllabusMarks:{0:3,1:1,2:2,99:1,bad:2},rushAt:99,rushSeen:['bad'],done:{E01:1,E02:'false',fake:1},practiceAgain:{E01:1,E03:'false'},seen:{'0-0':true,bad:1}});
 const x=open(t,raw);x.w.goto('focus');assert.match(x.q('#focus0 small').textContent,/未测/);
 assert.match(x.q('#focusTotals').textContent,/已独立完成 1 项　待重练 1 项/);
 x.w.chooseFocus(3);assert.equal(x.w.document.querySelectorAll('article:not([hidden])').length,1);
 x.w.rateFocus(2,1);assert.equal(x.w.document.querySelectorAll('article:not([hidden])').length,0);
 assert.match(x.q('#focusTotals').textContent,/已独立完成 2 项　待重练 0 项/);
 assert.match(x.q('#focus2 small').textContent,/3 \/ 10　✓ 已掌握/);
 assert.match(x.q('#countFocus').textContent,/还没标记错题/);
 const p=x.json();assert.deepEqual(p.syllabusMarks,{1:1,2:1,99:1,bad:2});assert.equal(p.rushAt,undefined);assert.deepEqual(p.rushSeen,{});
 assert.deepEqual(p.done,{fake:1});assert.deepEqual(p.practiceAgain,{E01:1});assert.deepEqual(p.seen,{'0-0':1,bad:1});
 x.w.goto('home');assert.match(x.q('#page').textContent,/从第一段开始/);assert.match(x.q('#page').textContent,/已看 1 集　已掌握 0 项/);
});
test('valid rush and current course progress retained across explicit navigation',t=>{
 const x=open(t,'{}');x.w.goto('rush-0');x.w.rushMark(0,false);const p=x.json();
 assert.equal(p.rushAt,0);assert.equal(Object.values(p.rushSeen)[0],1);
 const y=open(t,x.current());assert.equal(y.w.eval('rushTotals().n'),1);assert.match(y.q('#page').textContent,/继续第 1 段/);
});
test('continuous answer mode rerender preserves warning and recovery affordance',t=>{
 const x=open(t,'{bad');x.w.goto('all');
 assert.equal(x.w.document.querySelectorAll('footer').length,1);assert.ok(x.button());
 x.w.readAll(true);assert.equal(x.w.document.querySelectorAll('footer').length,1);assert.ok(x.button());assert.equal(x.current(),'{bad');
 x.w.readAll(false);assert.match(x.footer(),/原数据/);assert.equal(x.w.document.querySelectorAll('footer').length,1);
});
test('readability and original 6-chapter flow, all 30 video links, 23 example group links, focus and labs',t=>{
 const x=open(t); const w=x.w,d=w.document; let n=0,q=0,f=0;
 for(let i=0;i<6;i++){
  const u=w.eval('units['+i+']');
  for(let j=0;j<u[7].length+u[8].length;j++){w.goto('v-'+i+'-'+j);assert.ok(d.querySelector('#padBili').href.includes('?p='+[...u[7],...u[8]][j][1]+'&t=0'));n++}
  for(let j=0;j<u[6].length;j++){w.goto('q-'+i+'-'+j);assert.ok(d.querySelector('#done'));assert.doesNotMatch(d.querySelector('#page').textContent,/undefined|\[object Object\]|NaN|\[\[ANCHOR/);q++}
  w.goto('f-'+i);assert.ok(d.querySelector('math'));f++;
 }
 w.goto('exam'); assert.equal(d.querySelectorAll('article').length,6);
 w.goto('focus');assert.equal(d.querySelectorAll('article').length,10);assert.deepEqual([n,q,f],[30,23,6]);
});
