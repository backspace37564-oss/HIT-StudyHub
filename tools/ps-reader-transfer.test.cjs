const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module');
const base=process.env.PS_READER_BASE||path.resolve(__dirname,'..');
const source=process.env.PS_READER_SOURCE||path.resolve(__dirname,'../assets/psstudy/index.html');
const {JSDOM,VirtualConsole}=createRequire(path.join(base,'tools/study.test.cjs'))('jsdom');
const html=fs.readFileSync(source,'utf8').replace(/<script src="(\.\.\/(?:appearance\.js|emstudy\/(?:open-video|lab)\.js))"([^>]*)><\/script>/g,(_,name,attrs)=>'<script'+attrs+'>'+fs.readFileSync(path.resolve(base,'assets/psstudy',name),'utf8')+'</script>');
const key='ps.2026.v1',prefix=key+'.import-backup.';
function open(t,raw=null,opts={}){
 let rawGet,rawSet;const faults={read:opts.read||0,write:0,backup:0,verify:false,mutateOnBackup:null,afterWriteReadFail:false,afterWriteExternal:null};
 let downloaded=[],writes=[],errors=[];const v=new VirtualConsole();v.on('jsdomError',e=>errors.push(e.message));
 const w=new JSDOM(html,{url:'https://example.org/assets/psstudy/index.html',runScripts:'dangerously',virtualConsole:v,beforeParse(w){
  w.scrollTo=()=>{};w.scrollBy=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){};
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  rawGet=w.Storage.prototype.getItem;rawSet=w.Storage.prototype.setItem;
  if(raw!==null)rawSet.call(w.localStorage,key,raw);
  // Guard main backup from any transfer write; use synthetic records only.
  rawSet.call(w.localStorage,'main-backup-synthetic','keep-main');
  w.Storage.prototype.getItem=function(k){
   if(k===key&&faults.read>0){faults.read--;throw new Error('read unavailable')}
   const value=rawGet.call(this,k);
   if(k.startsWith(prefix)&&faults.verify&&value!==null)return 'read-back mismatch';
   return value;
  };
  w.Storage.prototype.setItem=function(k,v){
   if(k===key&&faults.write>0){faults.write--;throw new Error('quota')}
   if(k.startsWith(prefix)&&faults.backup>0){faults.backup--;throw new Error('backup unavailable')}
   writes.push([k,String(v)]);rawSet.call(this,k,v);
   if(k.startsWith(prefix)&&faults.mutateOnBackup!==null){rawSet.call(this,key,faults.mutateOnBackup);faults.mutateOnBackup=null}
   if(k===key&&faults.afterWriteReadFail){faults.read++;faults.afterWriteReadFail=false}
   if(k===key&&faults.afterWriteExternal!==null){rawSet.call(this,key,faults.afterWriteExternal);faults.afterWriteExternal=null}
  };
  w.Blob=class {constructor(parts,options){this.parts=parts;this.type=options?.type}};
  let activeBlob=null;w.URL.createObjectURL=b=>{activeBlob=b;return 'blob:https://example.org/synthetic'};w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=function(){if(this.download)downloaded.push({name:this.download,data:activeBlob.parts.join(''),type:activeBlob.type});};
 }}).window;
 t.after(()=>{assert.deepEqual(errors,[]);assert.equal(rawGet.call(w.localStorage,'main-backup-synthetic'),'keep-main');w.close()});
 const q=id=>w.document.getElementById(id),current=()=>rawGet.call(w.localStorage,key),json=()=>JSON.parse(current());
 const msg=()=>q('psTransferMessage').textContent,visible=()=>!q('psTransferPreview').hidden,backup=()=>Object.keys(w.localStorage).filter(k=>k.startsWith(prefix)).map(k=>rawGet.call(w.localStorage,k));
 const openDialog=()=>q('psTransferOpen').click(),consent=()=>{q('psTransferAgree').click();assert.equal(q('psTransferCommit').disabled,false);q('psTransferCommit').click();};
 const file=text=>({size:Buffer.byteLength(text),text:async()=>text}),read=async text=>w.readerTransferRead(file(text));
 return {w,q,current,json,msg,visible,backup,openDialog,consent,read,faults,writes,downloaded,external:v=>rawSet.call(w.localStorage,key,v)};
}
function envelope(x,mutate){
 const e=JSON.parse(x.w.readerTransferText());mutate(e.progress,e);return JSON.stringify(e)
}
test('opening/canceling dialog and explicit export never write; valid local JSON file only encompasses reader',t=>{
 const source=JSON.stringify({done:{E01:1,legacy:9},seen:{'0-0':1},speed:2,unknownSecret:'synthetic-private'});
 const x=open(t,source);x.openDialog();assert.equal(x.writes.length,0);
 x.q('psTransferExport').click();assert.equal(x.downloaded.length,1);assert.match(x.downloaded[0].name,/电分阅读进度.*\.json/);
 const file=JSON.parse(x.downloaded[0].data);assert.equal(file.format,'babylon.ps-reader-progress');assert.equal(file.version,1);assert.equal(file.source,'persisted');assert.equal(file.progress.done.E01,1);
 assert.deepEqual(file.progress.seen,{'0-0':1});assert.equal(file.progress.speed,2);assert.equal(file.progress.done.legacy,undefined);assert.doesNotMatch(x.downloaded[0].data,/unknownSecret|synthetic-private/);
 assert.equal(x.current(),source);assert.equal(x.writes.length,0);x.q('psTransferClose').click();assert.equal(x.q('psTransfer').open,false);
});
test('portable roundtrip requires preview+checkbox, preserves unknown local history, keeps resume positions and exact original backup',async t=>{
 const src=open(t);src.w.goto('q-0-0');src.w.mark('E01');src.w.goto('focus');src.w.rateFocus(0,2);src.w.goto('rush-1');src.w.rushMark(1,false);
 src.w.goto('learn-3');src.w.pathRateQuestion(3,'ok');src.w.pathWatch(3,false);src.w.goto('plan');src.w.pathBlock('grid');
 src.openDialog();src.q('psTransferExport').click();const portable=src.downloaded[0].data;
 const old='{"done":{"E02":1,"legacy":7},"seen":{"old":1},"unknown":{"keep":true},"speed":1.5}';
 const x=open(t,old);x.openDialog();await x.read(portable);assert.ok(x.visible());assert.match(x.q('psTransferDiff').textContent,/清除/);
 assert.equal(x.current(),old);assert.deepEqual(x.backup(),[]);assert.equal(x.q('psTransferCommit').disabled,true);
 x.w.readerTransferCommit();assert.equal(x.current(),old);
 x.consent();const p=x.json(),remote=JSON.parse(portable).progress;
 assert.equal(p.done.E01,remote.done.E01);assert.equal(p.done.E02,undefined);assert.equal(p.done.legacy,7);assert.equal(p.seen.old,1);assert.deepEqual(p.unknown,{keep:true});
 assert.deepEqual(JSON.parse(x.w.readerTransferText()).progress,remote);assert.deepEqual(x.backup(),[old]);assert.match(x.msg(),/已导入/);assert.equal(x.visible(),false);
 const reopened=open(t,x.current());assert.deepEqual(JSON.parse(reopened.w.readerTransferText()).progress,remote)
});
test('known identical snapshot is no-op (no write or backup)',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(x.w.readerTransferText());assert.match(x.msg(),/一致/);assert.equal(x.visible(),false);assert.equal(x.writes.length,0)
});
for(const [label,mutate] of [
 ['wrong version',(p,e)=>e.version=99],['main root state',(p,e)=>{delete e.format;e.rootState={}}],
 ['unknown envelope field',(p,e)=>e.extra=true],['invalid source',(p,e)=>e.source='unknown'],['payload missing field',(p,e)=>delete p.rushAt],['unknown payload field',(p,e)=>p.secret='x'],
 ['nonobject map',(p,e)=>p.done=[]],['unknown map key',(p,e)=>p.done.fake=1],['wrong value',(p,e)=>p.done.E01='1'],
 ['prototype key',(p,e)=>Object.defineProperty(p.done,'__proto__',{value:1,enumerable:true})],
 ['conflicting marks',(p,e)=>{p.done.E01=1;p.practiceAgain.E01=1}],
 ['bad position',(p,e)=>p.rushAt=999],['bad route',(p,e)=>p.last='javascript:alert(1)'],
 ['bad speed',(p,e)=>p.speed=50],['bad path status',(p,e)=>p.pathCheck[Object.keys(p.pathCheck)[0]||'fake']='script']
]){
 test('reject '+label+' before writes',async t=>{
  const x=open(t,'{}');x.openDialog();await x.read(envelope(x,mutate));assert.equal(x.visible(),false);assert.equal(x.current(),'{}');assert.equal(x.writes.length,0);assert.ok(x.msg().length>4)
 });
}
test('invalid JSON, primitive, oversized file, unreadable file fail closed',async t=>{
 const x=open(t,'{}');x.openDialog();for(const s of ['{bad','null','[]','true']){await x.read(s);assert.equal(x.visible(),false);assert.equal(x.current(),'{}')}
 await x.w.readerTransferRead({size:262145,text:async()=>{throw Error('should not read')}});assert.match(x.msg(),/超过/);
 await x.w.readerTransferRead({size:1,text:async()=>{throw Error('read failed')}});assert.equal(x.visible(),false);assert.equal(x.writes.length,0);
});
test('cancel selection while asynchronous file read is pending does not show late preview',async t=>{
 const x=open(t,'{}');x.openDialog();const text=envelope(x,p=>p.done.E01=1);let resolve;
 const task=x.w.readerTransferRead({size:text.length,text:()=>new Promise(r=>resolve=r)});
 x.q('psTransferClose').click();resolve(text);await task;assert.equal(x.visible(),false);assert.equal(x.current(),'{}');assert.equal(x.writes.length,0)
});
test('canceling a visible preview never writes',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));assert.ok(x.visible());
 x.w.readerTransferReset();assert.equal(x.visible(),false);assert.equal(x.current(),'{}');assert.equal(x.writes.length,0)
});
test('corrupt/initial read failure blocks import; export warns about memory and original data preserved',async t=>{
 for(const opt of [{raw:'{bad',opts:{}},{raw:'{"speed":2}',opts:{read:1}}]){
  const x=open(t,opt.raw,opt.opts);x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));assert.equal(x.visible(),false);
  x.q('psTransferExport').click();assert.match(x.msg(),/内存进度/);assert.equal(x.current(),opt.raw);assert.equal(x.writes.length,0);
 }
});
test('unsaved current page blocked from import and exported on explicit request',async t=>{
 const x=open(t,'{}');x.w.goto('focus');x.faults.write=1;x.w.rateFocus(0,1);x.openDialog();
 await x.read(envelope(x,p=>p.done.E01=1));assert.equal(x.visible(),false);assert.match(x.msg(),/安全保存状态/);
 x.q('psTransferExport').click();assert.equal(JSON.parse(x.downloaded[0].data).progress.syllabusMarks[0],1);assert.equal(JSON.parse(x.downloaded[0].data).source,'memory-unsaved');assert.match(x.msg(),/内存进度/)
});
test('stale preview from concurrent storage change rejected, no original overwrite',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.external('{"speed":2}');x.consent();
 assert.equal(x.current(),'{"speed":2}');assert.deepEqual(x.backup(),[]);assert.match(x.msg(),/变更/)
});
test('state changed after preview rejected even if current local raw updated by own UI',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.w.goto('focus');x.w.rateFocus(0,2);
 const current=x.current();x.consent();assert.equal(x.current(),current);assert.equal(x.json().done.E01,undefined);assert.equal(x.visible(),false);
 assert.match(x.msg(),/重新选择文件/)
});
test('stale external change during backup prevents replacement; original prior raw backup retained',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.faults.mutateOnBackup='{"speed":2}';x.consent();
 assert.equal(x.current(),'{"speed":2}');assert.deepEqual(x.backup(),['{}']);assert.match(x.msg(),/变更/)
});
test('backup write/verification failure leaves original state and raw untouched',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.faults.backup=1;x.consent();
 assert.equal(x.current(),'{}');assert.equal(x.w.eval('state.done.E01'),undefined);
 x.faults.verify=true;x.consent();assert.equal(x.current(),'{}');assert.equal(x.w.eval('state.done.E01'),undefined);assert.match(x.msg(),/验证/)
});
test('main write fails after verified backup: original unchanged, same preview explicitly re-confirmed reuses backup',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.faults.write=1;x.consent();
 assert.equal(x.current(),'{}');assert.equal(x.w.eval('state.done.E01'),undefined);assert.deepEqual(x.backup(),['{}']);
 x.consent();assert.equal(x.json().done.E01,1);assert.deepEqual(x.backup(),['{}']);assert.match(x.msg(),/已导入/)
});
test('restore latest pre-import backup itself requires preview and explicit confirmation, never deletes backups',async t=>{
 const raw='{"done":{"E02":1},"speed":2}',x=open(t,raw);x.openDialog();await x.read(envelope(x,p=>{p.done={E01:1};p.speed=1.5}));x.consent();
 const imported=x.current();assert.equal(x.json().done.E01,1);x.q('psTransferRestore').click();assert.ok(x.visible());assert.equal(x.current(),imported);assert.match(x.msg(),/预览最近/);
 x.consent();assert.deepEqual(x.json().done,{E02:1});assert.equal(x.json().speed,2);assert.equal(x.backup().length,2);assert.ok(x.backup().includes(raw));assert.ok(x.backup().includes(imported))
});
test('no initial stored value import creates no meaningless backup and restores resume',async t=>{
 const x=open(t);x.openDialog();await x.read(envelope(x,p=>{p.done.E01=1;p.last='q-2-0';p.rushAt=1}));x.consent();
 assert.equal(x.json().last,'q-2-0');assert.equal(x.json().rushAt,1);assert.deepEqual(x.backup(),[]);assert.match(x.msg(),/没有先前原档/)
});
test('temporary read error in preview never writes; retry selection when storage accessible',async t=>{
 const x=open(t,'{}');x.openDialog();const s=envelope(x,p=>p.done.E01=1);x.faults.read=1;await x.read(s);assert.equal(x.visible(),false);assert.equal(x.current(),'{}');
 await x.read(s);assert.ok(x.visible());x.consent();assert.equal(x.json().done.E01,1)
});

test('existing main-app import rejects distinct reader file and leaves main state untouched',async t=>{
 const {pathToFileURL}=require('node:url'),{importBackup}=await import(pathToFileURL(path.join(base,'web/state.mjs')).href);
 const x=open(t,'{}'),old={activeSubjectId:'auto_control',bySubject:{auto_control:{drafts:{Q001:'synthetic'}}}};
 const before=JSON.stringify(old);assert.throws(()=>importBackup(x.w.readerTransferText(),old,{id:'auto_control'},{questions:[],chapters:[]}));
 assert.equal(JSON.stringify(old),before);assert.equal(x.writes.length,0);
});

test('large local original over portable limit remains recoverable; portable file still bounded',async t=>{
 const raw=JSON.stringify({done:{E02:1},future:'x'.repeat(270000)}),x=open(t,raw);x.openDialog();
 await x.read(envelope(x,p=>{p.done={E01:1}}));assert.ok(x.visible());x.consent();assert.equal(x.current().length>262144,true);
 x.q('psTransferRestore').click();assert.ok(x.visible());x.consent();assert.deepEqual(x.json().done,{E02:1});assert.equal(x.json().future.length,270000);assert.ok(x.backup().includes(raw));
});

test('memory snapshot provenance visible and unchecked until explicitly imported',async t=>{
 const x=open(t,'{}');x.openDialog();const json=envelope(x,(p,e)=>{p.done.E01=1;e.source='memory-unsaved'});
 await x.read(json);assert.match(x.q('psTransferDiff').textContent,/内存快照/);assert.equal(x.current(),'{}');assert.equal(x.q('psTransferAgree').checked,false)
});
test('uncommitted in-memory change not recognized as saved prevents import',async t=>{
 const x=open(t,'{}');x.w.eval('state.done.E01=1');x.openDialog();await x.read(envelope(x,p=>p.done.E02=1));
 assert.equal(x.visible(),false);assert.equal(x.current(),'{}');assert.equal(x.writes.length,0);assert.match(x.msg(),/安全保存/);
 x.q('psTransferExport').click();assert.equal(JSON.parse(x.downloaded[0].data).source,'memory-unsaved')
});

test('post-write check unavailable states unverified, does not roll back or allow further saves',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.faults.afterWriteReadFail=true;x.consent();
 assert.equal(x.json().done.E01,1);assert.deepEqual(x.backup(),['{}']);assert.match(x.msg(),/无法核实/);assert.doesNotMatch(x.msg(),/已导入/);
 x.w.goto('focus');x.w.rateFocus(0,1);assert.equal(x.json().syllabusMarks[0],undefined);assert.match(x.w.document.querySelector('footer').textContent,/无法核实/);
});
test('post-write competing external change never rolled back by this page',async t=>{
 const x=open(t,'{}');x.openDialog();await x.read(envelope(x,p=>p.done.E01=1));x.faults.afterWriteExternal='{"speed":2}';x.consent();
 assert.equal(x.current(),'{"speed":2}');assert.deepEqual(x.backup(),['{}']);assert.match(x.msg(),/再次变更/);
 x.w.goto('focus');x.w.rateFocus(0,1);assert.equal(x.current(),'{"speed":2}')
});
