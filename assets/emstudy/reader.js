(()=>{
'use strict';
const $=key=>document.getElementById(key), data=JSON.parse($('indexdata').textContent);
const path=['01','02','03','04','05','06','07','00'];
const map={}, pages=[...document.querySelectorAll('.sheet')],groups=path.map(c=>$('book-'+c));
for(const n of path)for(const t of data[n].list)map[t.id]={...t,book:n};
function warnStorage(text='浏览器无法保存阅读位置，离开前请记下题号或分集。'){
 const note=$('bbStoreNotice')||document.createElement('div');
 note.id='bbStoreNotice';
 note.setAttribute('role','status');
 note.textContent=text;
 note.onclick=()=>note.remove();
 if(!note.isConnected)document.body.append(note);
}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
// Reader and video history can fail independently. Never turn a failed read into a reset.
function progress(key,valid){
 let raw, value={}, paused=false;
 function stop(message){paused=true;warnStorage(message)}
 try{
  raw=localStorage.getItem(key);
  const parsed=raw===null?{}:JSON.parse(raw);
  if(!record(parsed)||!valid(parsed))throw Error();
  value=parsed;
 }catch{stop('部分旧记录无法读取，已暂停覆盖。请记下本次阅读位置或分集。')}
 return {value,save(changes){
  if(paused)return;
  try{
   if(localStorage.getItem(key)!==raw){
    stop('另一窗口已更新记录。本页已暂停写入，请重新打开阅读器。');return;
   }
   const next=JSON.stringify({...value,...changes});
   if(next===raw)return;
   localStorage.setItem(key,next);
   raw=next;
   if(localStorage.getItem(key)!==next)stop('保存结果未能确认，已暂停写入。请记下阅读位置或分集。');
  }catch{paused=true;warnStorage()}
 }};
}
const pref='em-tablet.reader.22EE31002.v1';
const readerStore=progress(pref,s=>
 (!('last' in s)||typeof s.last==='string')&&(!('testing' in s)||typeof s.testing==='boolean')&&
 (!('returnTo' in s)||(record(s.returnTo)&&Object.values(s.returnTo).every(id=>typeof id==='string'))));
const store=readerStore.value;
let volume='',cur='',testing=store.testing===true,returnTo=store.returnTo||{},frozen=false,requested=0,queued=false;
const good=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(map,id);
const target=n=>good(returnTo[n])&&map[returnTo[n]].book===n?returnTo[n]:n==='02'?'t03':data[n].list[0].id;
const space=()=>Math.round($('controls').getBoundingClientRect().height||58)+60;
function save(){
 if(cur)readerStore.save({last:cur,testing,returnTo});
}
function anchors(){
 if(!volume)return;
 const open=$('book-'+volume).querySelectorAll('details.solution[open]').length;
 $('closeall').disabled=!open;
 $('closeall').textContent=open?'收起答案 ('+open+')':'答案已收起';
 $('closeall').setAttribute('aria-label','收起本章已展开的练习答案');
}
function closeAnswers(){for(const x of document.querySelectorAll('details.solution[open]'))x.open=false;anchors()}
function appearance(){
 document.body.classList.toggle('readingExam',testing);
 $('exam').textContent=testing?'恢复讲解':'只看题目';
 $('exam').setAttribute('aria-pressed',String(testing));
 $('exam').title=testing?'恢复例题讲解，练习答案仍收起':'先收起例题讲解和所有答案，自己做一次';
 for(const d of document.querySelectorAll('details.explain'))d.open=!testing&&d.closest('.sheet').dataset.key!=='d05';
 for(const d of document.querySelectorAll('details.hint'))d.open=false;
 closeAnswers();
 if($('guide'))$('guide').textContent=testing?'讲解和答案已收起。卡住时可以只展开当前题的讲解，其余题保持隐藏。':'绿线旁是补写的中间推导。答案默认收起。点题目上方的「相关视频」补看对应知识点。';
}
function updateIndex(n){
 const names=data[n].list,nav=$('toc'),sel=$('position');
 $('topic').textContent=data[n].name;$('volume').value=n;
 nav.textContent='';sel.textContent='';
 for(const item of names){
   const a=document.createElement('a'),k=document.createElement('span'),t=document.createElement('div');
   a.href='#'+item.id;a.dataset.id=item.id;k.textContent=String(item.at).padStart(2,'0');t.textContent=item.title;
   a.append(k,t);nav.append(a);
   const opt=document.createElement('option');opt.textContent=k.textContent+'　'+item.title;opt.value=item.id;sel.append(opt)
 }
 $('backtop').href='#'+names[0].id;
 const next=path[(path.indexOf(n)+1)%path.length];
 $('nextbook').textContent=(next==='01'?'回到':'下一章　')+data[next].name+' →';
 $('nextbook').href='#'+data[next].list[0].id;
}
function setCurrent(id){
 const t=map[id];if(!t)return;
 cur=id;returnTo[volume]=id;
 $('position').value=id;$('progress').textContent='第 '+t.at+' 题，共 '+data[volume].list.length+' 题';
 $('line').style.width=100*t.at/data[volume].list.length+'%';
 $('printfile').title='七章占比、拿分难度和分章视频';
 document.title=data[volume].name+' · '+t.title+' | 电机学连续详解';
 for(let a of $('toc').children){
  if(a.dataset.id===id){
   a.setAttribute('aria-current','true');
   const outer=$('toc').getBoundingClientRect(),inner=a.getBoundingClientRect();
   if(inner.bottom>outer.bottom)$('toc').scrollTop+=inner.bottom-outer.bottom+16;
   else if(inner.top<outer.top)$('toc').scrollTop+=inner.top-outer.top-16
  }else a.removeAttribute('aria-current')
 }
 save();anchors();
}
function jump(id,historyMode='push'){
 if(!good(id))return;
 const n=map[id].book;
 if(volume!==n){
    volume=n;for(const g of groups)g.hidden=g.dataset.book!==n;
    updateIndex(n);
    closeAnswers();
 }
 setCurrent(id);
 if(historyMode!=='none'&&location.hash!=='#'+id){
  try{history.replaceState(null,'','#'+id)}catch{}
 }
 frozen=true;const request=++requested;
 const place=()=>{
   const y=Math.max(0,window.scrollY+$(id).getBoundingClientRect().top-space());
   window.scrollTo(0,y);
 };
 place();
 if(typeof requestAnimationFrame==='function'){
   requestAnimationFrame(()=>{if(request!==requested)return;place();frozen=false})
 }else frozen=false;
}
function updateScroll(){
 queued=false;if(frozen||!volume||document.body.classList.contains('padShowing'))return;
 const list=data[volume].list;
 let id=list[0].id;
 for(const item of list){
    const box=$(item.id).getBoundingClientRect();
    if(box.top<=space()+54)id=item.id;else break;
 }
 if(window.scrollY>0&&window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-3)id=list[list.length-1].id;
 if(id!==cur){setCurrent(id);try{history.replaceState(null,'','#'+id)}catch{}}
}
function track(){
 if(queued||frozen||document.body.classList.contains('padShowing'))return;queued=true;
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(updateScroll);else updateScroll()
}
$('volume').addEventListener('change',()=>jump(target($('volume').value)));
$('position').addEventListener('change',()=>jump($('position').value));
$('exam').onclick=()=>{const id=cur;testing=!testing;appearance();jump(id,'none')};
$('closeall').onclick=()=>{
 const el=$(cur),b=el.getBoundingClientRect();closeAnswers();
 const next=el.getBoundingClientRect();
 if(next.bottom<space())jump(cur,'none');
 else if(Math.abs(next.top-b.top)>1)window.scrollBy(0,next.top-b.top)
};
document.addEventListener('toggle',e=>{if(e.target.matches?.('details.solution'))anchors()},true);
document.addEventListener('click',e=>{
 if(e.target.closest?.('details.solution>summary'))Promise.resolve().then(anchors);
 const el=e.target.closest?.('a[href^="#"]');
 if(!el||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const id=el.hash.slice(1);if(good(id)){e.preventDefault();jump(id)}
});
window.addEventListener('hashchange',()=>{const k=location.hash.slice(1);if(good(k))jump(k,'none')});
window.addEventListener('popstate',()=>{const k=location.hash.slice(1);if(good(k))jump(k,'none')});
window.addEventListener('scroll',track,{passive:true});
window.addEventListener('pagehide',save);
if('scrollRestoration' in history)history.scrollRestoration='manual';
for(const t of document.querySelectorAll('.content table')){
 let scroll=document.createElement('div');scroll.className='smalltable';t.before(scroll);scroll.append(t)
}
for(const img of document.querySelectorAll('img[data-graphic]'))img.addEventListener('load',()=>{if(img.closest('.sheet')?.id===cur)anchors()});
const arg=location.hash.slice(1);
appearance();
jump(good(arg)?arg:good(store.last)?store.last:'t03',good(arg)?'replace':'none');

/* 内置的分章视频目录，讲解正文与逐题索引共用一个阅读位置。 */
const padInfo=JSON.parse($('padData').textContent), units=padInfo.items, cKeys=padInfo.order.split(''), pad=$('padHub');
const padKE='em-tablet.video.22EE31002.v1';
const videoStore=progress(padKE,s=>
 (!('active' in s)||typeof s.active==='string')&&(!('skip' in s)||typeof s.skip==='boolean')&&
 (!('chapters' in s)||(record(s.chapters)&&Object.values(s.chapters).every(n=>Number.isSafeInteger(n)&&n>=0))));
const state=videoStore.value;
if(!state.chapters)state.chapters={};
let padLesson=null,showing='reader',fromQuestion='';
const escapePad=v=>String(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const en=escapePad;
const bookCode=()=>cKeys[Number(volume)-1]||'';
const savedIndex=k=>{
 const i=state.chapters[k];
 return Number.isInteger(i)&&i>=0&&i<units[k].clips.length?i:0;
};
function button(text,action,cls='',extra=''){
 return '<button type="button" class="'+cls+'" data-do="'+action+'" '+extra+'>'+text+'</button>';
}
function pill(text,k,cls='s-lt',i=null){
 return button(text,'video',cls,'data-key="'+k+'"'+(i===null?'':' data-ix="'+i+'"'))
}
function readBtn(text,id,cls='s-lt',task='study'){
 return button(text,task,cls,'data-q="'+en(id)+'"');
}
function memorize(){
 videoStore.save(state);
}
function blockBook(mode){
 for(const id of ['controls','layout','end']){
  const section=$(id);if(!section)continue;
  if(mode){section.setAttribute('inert','');section.setAttribute('aria-hidden','true')}
  else{section.removeAttribute('inert');section.removeAttribute('aria-hidden')}
 }
 document.body.classList.toggle('padShowing',mode);
}
function surface(name,content){
 showing=name;pad.hidden=false;pad.innerHTML=content;blockBook(true);
 pad.scrollTop=0;
 const title=pad.querySelector('h1');
 if(title){title.tabIndex=-1;try{title.focus({preventScroll:true})}catch{}}
}
function backToBook(id,which){
 const dest=good(id)?id:cur;
 showing='reader';pad.hidden=true;pad.textContent='';blockBook(false);
 if(which==='quiz'||which==='study'){
  testing=which==='quiz';
  appearance();
 }
 jump(dest);
 document.title='电机学 · '+dest.toUpperCase()+' · 连续详解';
}
window.emLabReturn=id=>backToBook(id,"quiz");
function selectHome(methods=false){
 padLesson=null;fromQuestion='';
 const k=cKeys.includes(state.active)?state.active:'T';
 const d=units[k],idx=savedIndex(k),o=d.clips[idx];
 let last=cKeys.includes(state.active);
 const header='<div class="s-bar"><div class="s-wrap s-flex"><b class="s-logo">电机学 · 七章速通</b><div class="s-pair">'+readBtn('接着读 '+cur.toUpperCase(),cur,'s-lt','keep')+readBtn('速通索引','h01','s-text','study')+'</div></div></div>';
 const banner='<div class="s-hero"><div><div class="s-where">'+(last?'上次打开的原课':'建议从变压器开始')+'</div><h1>'+en(last?d.name+' · '+o.name:'看完一章，动手做一题')+'</h1><p>'+(last?en(o.by)+' · P'+o.p+'　'+en(o.time):'主线原速 7 小时 53 分，基础按需补，特种选看。')+'</p></div><div class="s-pair">'+pill(last?'继续这段':'从变压器开始',k,'',idx)+readBtn('先练 '+d.first.toUpperCase(),d.first,'','quiz')+'</div></div>';
 const rows=cKeys.map(k=>{
  const d=units[k],n=d.mainLen,kind=d.share?'看课':'选看';
  return '<div class="s-grid" data-subject="'+k+'">'+readBtn('<em>'+d.no+'</em>'+en(d.name),d.firstId,'s-text s-ch')+
   '<span class="s-wt">'+d.estimate+'</span><span class="s-level" data-rate="'+d.level+'">'+d.level+'</span>'+
   pill('<span>'+kind+' · '+n+' 段</span><small>'+d.duration+'</small>',k,'s-jump s-watch '+(d.share?'s-main':'s-lt'),0)+
   readBtn('<span>'+(d.share?'先练 ':'选练 ')+d.first.toUpperCase()+'</span><small>'+en(d.focus)+'</small>',d.first,'s-jump s-target s-lt','quiz')+'</div>';
 }).join('');
 const panel='<div class="s-flex s-area"><h2>七章速查</h2><span class="s-sub">点章名读详解，点题号先做题。</span></div><div class="s-card s-rows s-area"><div class="s-grid s-grid-head"><span>章节与详解</span><span>卷面预估</span><span>得分难度</span><span>原课</span><span>闭卷练习</span></div>'+rows+'</div>';
 const note='<p class="s-note">按 100 分卷估计，老师未公布各章固定分值。基础和特种暂不单列分数，仍可能涉及概念。难度按初学者闭卷做常规题判断。</p>';
 const explain='<details class="s-card s-help s-area" id="padBasis"><summary>估分依据和本学期范围</summary>'+
 '<p>期末卷占总评 75%。本学期课件第 9 页列变压器、直流、感应和同步为重点。第 10 页写明 8 项不考内容，已分别列在各章。</p>'+
 '<p>按本部 2006 至 2009 年四套试卷的 88 道小题统计，变压器平均占 27.8%，直流 29.8%，交流绕组 11.3%，感应 31.1%。未注明单题分值时按同组均分，起动对比题按两章各半。</p>'+
 '<p>四套旧卷均未单独考同步。本学期五章主线共 48 学时，同步占 8 学时，先留约 16.7%，其余按旧卷占比分配。估计值取到最接近的 5 个百分点。</p></details>';
 const support='<details class="s-card s-help s-area"><summary>离线学习和看视频</summary><p>讲解、例题和答案可离线阅读。窄屏下，长公式可以左右滑动。视频需要联网，点「打开 B 站」跳转到应用或浏览器。请按页面标出的分集、起点和停点观看。</p><p>卷面题目可点「只看题目」收起讲解，页底变式答案默认隐藏。阅读位置保存在本机。也可以点顶部「通读版」，按章节连续阅读。</p></details>';
 surface('home',header+'<div class="s-wrap s-pad">'+banner+panel+note+explain+support+'</div>');
 try{history.replaceState(null,'','#home')}catch{} document.title='电机学 · 七章原课与练习';
 if(methods){const b=$('padBasis');b.open=true;b.scrollIntoView?.({block:'start'})}
}
function showLesson(k,n,skip=false){
 if(!cKeys.includes(k))k='T';
 const d=units[k],clips=d.clips;
 if(!Number.isInteger(n)||!clips[n])n=savedIndex(k);
 let o=clips[n];
 if(k==='T'&&n===1&&skip){

  o={...o,link:padInfo.skip,start:2183,time:'36:23 起  ·  看到完'};
 }else skip=false;
 padLesson={k,n,skip};
 state.chapters[k]=n;state.active=k;state.skip=skip;memorize();
 const inMain=n<d.mainLen;
 const opt=cKeys.map(c=>'<option value="'+c+'" '+(k===c?' selected':'')+'>'+units[c].no+'　'+units[c].name+'</option>').join('');
 const backAction=good(fromQuestion)?readBtn('回 '+fromQuestion.toUpperCase(),fromQuestion,'s-text','keep'):readBtn('读详解',d.firstId,'s-text');
 const nav='<div class="s-bar"><div class="s-wrap s-flex">'+button('‹ 七章总览','home','s-lt')+
 '<select id="padPick" aria-label="切换电机学章节">'+opt+'</select>'+backAction+'</div></div>';
 const badge=(d.share?'卷面预估 '+d.estimate:'独立分暂不单列')+'　·　得分'+d.level;
 const info='<div class="s-mobileInfo">'+d.name+'　·　'+badge+'</div>';
 const cue=o.start?'从 '+String(Math.floor(o.start/60)).padStart(2,'0')+':'+String(o.start%60).padStart(2,'0')+' 开始':'从头开始';
 const head='<div class="s-title"><div><strong id="padSource">'+en(o.by)+' · P'+o.p+'　'+(inMain?(d.share?'主线':'选看')+'第 '+(n+1)+' 段':'按需补看')+'</strong><h1 id="padClipName">'+en(o.name)+'</h1><div class="s-sub" id="padBegin">'+cue+'</div></div><div id="padStop" class="s-stop">'+en(o.stopHint)+'</div></div>';
 const cinema='<div class="bbAction"><div><b>'+en(o.by)+' · P'+o.p+'</b><span class="bbBud">'+en(o.time)+'</span></div>'+
  '<a id="padBili" class="bbWatch" '+(navigator.userAgent.includes('BabylonAndroid/')?'':'target="_blank" rel="noreferrer noopener"')+' href="'+en(o.link)+'">打开 B 站</a></div>';
 const hint=o.end===o.len?'':'<p class="s-cue" id="padCue">'+en(o.stop)+'</p>';
 const prev=inMain?button('上一段','prev','',n===0?'disabled':''):button('回本章主线','backmain');
 const next=inMain&&n+1<d.mainLen?button('下一段 →','next','s-main'):readBtn('去练 '+d.first.toUpperCase(),d.first,'s-main','quiz');
 const out=readBtn('去读本章',d.firstId,'s-lt');
 const actions='<div class="s-flex s-act"><div class="s-pair">'+prev+next+'</div>'+out+'</div>';
 const more='<div class="s-go"><span>点击上方按钮才会跳转。<a id="padWeb" hidden target="_blank" rel="noopener noreferrer">打不开？用网页版</a> 若没有定位，请按上面的分集和起点拖动。返回后可继续下一段或做题。</span>' + '</div>'+
 (k==='T'&&n===1?'<div class="s-area">'+button(skip?'从 P5 开头看':'略过三相波形，跳到 P5 36:23',skip?'noskip':'skip','s-lt')+'</div>':'');
 const test='<div class="s-focus"><div class="s-card"><h3>'+(d.share?'先拿':'按需')+' · '+en(d.focus)+'</h3><p>'+en(d.easy)+'</p>'+readBtn('闭卷练 '+d.first.toUpperCase(),d.first,'s-lt','quiz')+'</div>'+
 '<div class="s-card"><h3>易错 · '+en(d.trap)+'</h3><p>'+en(d.care)+'</p>'+readBtn('看例题 '+d.second.toUpperCase(),d.second,'s-lt')+'</div></div>';
 const scope='<div class="s-warning s-area"><b>本学期范围　</b>'+en(d.scope)+'</div>';
 function row(o,idx){
  return button('<span class="s-id">'+String(o.isMain?idx+1:idx+1-d.mainLen).padStart(2,'0')+'</span><span>'+en(o.name)+'<small>'+en(o.time)+'</small></span>','video','', 'data-key="'+k+'" data-ix="'+idx+'" '+(idx===n?'aria-current="step"':''))
 }
 const navlist='<div class="s-list" id="padMainList">'+clips.slice(0,d.mainLen).map(row).join('')+'</div>';
 const backup='<details class="s-unitlist" id="padExtra" '+(!inMain?'open':'')+'><summary>按需补看 · '+(clips.length-d.mainLen)+' 段</summary><div class="s-list">'+clips.slice(d.mainLen).map((q,i)=>row(q,i+d.mainLen)).join('')+'</div></details>';
 const syllabus='<details class="s-unitlist" id="padUnits"><summary>按大纲找视频</summary><div class="s-list">'+d.syllabus.map(s=>pill(en(s.title),k,'',s.entry-1)).join('')+'</div></details>';
 const nx=({F:'T',T:'D',D:'W',W:'I',I:'S',S:'K',K:'T'})[k];
 const jumpNext=pill((nx==='K'?'选看 · ':k==='K'?'回到主线 · ':'下一章 · ')+units[nx].name+' →',nx,'s-lt s-read',0);
 const sidebar='<div class="s-card s-playlist"><h2>'+en(d.name)+'</h2><div class="s-meta"><b>'+badge+'</b><span>原速约 '+en(d.duration)+'</span></div>'+navlist+
 readBtn('本章连续详解',d.firstId,'s-read')+backup+syllabus+jumpNext+'</div>';
 surface('video',nav+'<div class="s-wrap s-pad s-stem"><div>'+info+head+cinema+hint+actions+more+test+scope+'</div>'+sidebar+'</div>');
 window.prepareStudyVideo?.($('padBili'));
 try{history.replaceState(null,'','#'+k+'-'+(n+1)+(skip?'-2183':''))}catch{}
 document.title=o.stopHint+' · '+o.name+' · 电机学';
 $('padPick').onchange=e=>{ fromQuestion='';showLesson(e.target.value) };
}


pad.addEventListener('click',e=>{
 const b=e.target.closest?.('button[data-do]');if(!b||b.disabled)return;
 const act=b.dataset.do,v=padLesson;
 if(['study','keep','quiz'].includes(act)){backToBook(b.dataset.q,act);return}
 if(act==='home'){selectHome();return}
 if(act==='video'){
  const k=b.dataset.key||'T';
  const idx=b.hasAttribute('data-ix')?Number(b.dataset.ix):savedIndex(k);
  const resume=showing==='home'&&b.parentElement?.closest('.s-hero')&&state.active===k&&state.skip;
  showLesson(k,idx,!!resume);return;
 }
 if(!v)return;
 if(act==='prev')showLesson(v.k,v.n-1);
 if(act==='next')showLesson(v.k,v.n+1);
 if(act==='backmain')showLesson(v.k,0);
 if(act==='skip')showLesson('T',1,true);
 if(act==='noskip')showLesson('T',1,false);
 if(act==='reset')showLesson(v.k,v.n,v.skip);
});
$('printfile').addEventListener('click',()=>selectHome());
document.addEventListener('click',ev=>{
 const node=ev.target.closest?.('button[data-pad-topic],button[data-pad-info]');if(!node)return;
 ev.preventDefault();
 if(node.hasAttribute('data-pad-info')){selectHome(true);return}
 const id=node.dataset.padTopic;
 const ref=padInfo.byTopic[id];
 if(!ref){selectHome();return}
 fromQuestion=id;showLesson(ref[0],ref[1]);
});
document.addEventListener('keydown',ev=>{
 if(showing==='reader'||ev.key!=='Escape'||ev.defaultPrevented)return;
 ev.preventDefault();
 if(showing==='video'&&good(fromQuestion))backToBook(fromQuestion,'keep');
 else if(showing==='video')selectHome();
 else backToBook(cur,'keep');
});
window.addEventListener('hashchange',()=>{
 const id=location.hash.slice(1);
 if(showing!=='reader'&&good(id))backToBook(id,'keep');
});
window.babylonReaderBack=()=>{
  const lens=document.querySelector('dialog[open]');
  if(lens){const close=lens.querySelector('[data-close]');if(close)close.click();else if(lens.close)lens.close();return true}
  if(showing==='video'&&good(fromQuestion)){const old=fromQuestion;fromQuestion='';backToBook(old,'keep');return true}
  if(showing!=='home'){selectHome();return true}
  return false;
};
if(arg.startsWith('quiz-')&&good(arg.slice(5))){
 backToBook(arg.slice(5),'quiz');
}else if(!good(arg)){
 const tm=arg.match(/^([FTDWISK])-(\d+)(-2183)?$/);
 if(tm)showLesson(tm[1],Number(tm[2])-1,Boolean(tm[3]));
 else selectHome(arg==='basis');
}
$('bbFail').hidden=true;
if(!navigator.userAgent.includes('BabylonAndroid/')){
 $('bbExport').setAttribute('download','电机学_平板版_分值与视频详解.pdf');
}

})();
