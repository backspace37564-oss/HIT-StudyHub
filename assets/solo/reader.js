// Shared by two standalone courses. Course data is defined in each course HTML.

// ---- core ----
// Classic script so the exact same reader works in a downloaded, self-contained HTML.
'use strict';
const $ = id => document.getElementById(id);
const page = $('page'), course = guide.id, key = course + 'study.2026.v1';
const has = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k);
const record = v => v && typeof v === 'object' && !Array.isArray(v);
const speeds = [1,1.25,1.5,1.75,2], seq = guide.lessons, days = guide.days;
const questionIndex = new Map(), lessonNum = new Map(), tools = window.studyLabs?.[course] || [];
// A course can grow without repointing previously shared v-i-j links.
// Unit order is for display. Slot IDs are persistent for routes and progress.
const slotFor = (i,pos) => guide.videoSlots?.[i]?.[pos] ?? pos;
const clipBySlot = units.map((unit,i) => new Map(
  unit[7].concat(unit[8]).map((v,pos)=>[slotFor(i,pos),v])
));
const mainCode = l => l.i+'-'+slotFor(l.i,l.j);
const lessonVideo = l => units[l.i][7][l.j];
const lessonRoute = (i,j) => 'v-'+i+'-'+slotFor(i,j);
const questionRoute = id => 'q-'+questionIndex.get(id).join('-');
const labelFor = id => id+' '+cards[id].name;
const lessonSeconds = (a=1,b=seq.length) => seq.slice(a-1,b).reduce((s,l)=>s+lessonVideo(l)[2],0);
const seconds = u => u[7].reduce((s,v)=>s+v[2],0);
const home = () => goto('home');
const homeLabel = document.querySelector('header b').textContent;
const displayKey = 'babylon.course.'+course;
units.forEach((u,i)=>u[6].forEach((id,j)=>questionIndex.set(id,[i,j])));
seq.forEach((l,n)=>lessonNum.set(mainCode(l),n+1));
const shelf = $('saveNotice'), trail=[];
let raw=null, backup=false, warning='', here='', onlyRetry=false, state, timer, shortEnd=0;
let localExtras={};
function esc(x) {return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function clockText(s) {
  s=Math.max(0,Math.ceil(s));
  const m=Math.floor(s/60),sec=s%60;
  return (m>=60?Math.floor(m/60)+' 小时 ':'')+(m%60||m>=60?(m%60)+' 分':'')+(sec?' '+sec+' 秒':s?'':'0 秒');
}
function mins(t){return Math.ceil(t/60/state.speed)+' 分钟'}
function btn(t,r,g=false,question='') {
  return '<button type="button" '+(question?'data-question="'+esc(question)+'" ':'')+'class="'+(g?'go':'')+'" onclick="goto(\''+r+'\')">'+esc(t)+'</button>';
}
function pairs(ids){return ids.map(id=>btn(labelFor(id),questionRoute(id))).join('')}
function fold(title,s){return '<details><summary>'+title+'</summary>'+s+'</details>'}
function validRoute(route) {
  if(typeof route!=='string')return false;
  if(['home','learn','catalog','check','plan','focus','all','exam','mock','short','retry','backup','bonus','tools','formula','practice'].includes(route))return true;
  const m=/^(v|q|f|learn|lab)-(\d+)(?:-(\d+))?$/.exec(route);
  if(!m)return false;
  const [,kind,a,b]=m,i=Number(a);
  if(kind==='learn')return !b && i>0 && i<=seq.length;
  if(kind==='lab')return i<tools.length && (b===undefined || Number(b)<tools[i].ids.length);
  const u=units[i];
  return !!u && (kind==='f'?b===undefined:b!==undefined&&(kind==='q'?Number(b)<u[6].length:clipBySlot[i].has(Number(b))));
}
function resolve(r) {
  if(!validRoute(r))return 'home';
  if(r==='learn'||r.startsWith('learn-')) {
    const l=seq[(r==='learn'?resumeLesson():Number(r.slice(6)))-1];
    return 'v-'+mainCode(l);
  }
  return r;
}
function resumeLesson(){
  if(lessonNum.has(state.lesson))return lessonNum.get(state.lesson);
  if(state.last?.startsWith('v-') && lessonNum.has(state.last.slice(2)))return lessonNum.get(state.last.slice(2));
  return seq.findIndex(l=>!state.seen[mainCode(l)])+1 || 1;
}
function marks(o,keys,choices=[1,true]){
  const v={};
  if(record(o))for(const k of keys)if(has(o,k)){
    if(choices.includes(o[k]))v[k]=o[k];
    else if(![false,0].includes(o[k]))throw Error('invalid');
  }
  return v;
}
// Keep unknown local history out of counters and exports. A pasted backup must
// be representable in full, or its preview must not offer to replace the record.
function extraFields(input,clean,importing=false){
  const extra=Object.create(null);
  for(const [k,v] of Object.entries(input)){
    if(!has(clean,k)){
      if(importing)throw Error('unsupported record');
      extra[k]=v;
    }else if(record(v)&&record(clean[k])){
      const nested=extraFields(v,clean[k],importing);
      if(Object.keys(nested).length)extra[k]=nested;
    }else if(importing&&v!==clean[k])throw Error('invalid value');
  }
  return extra;
}
function withExtras(current,extra){
  const data={...extra,...current};
  for(const k of Object.keys(extra)){
    if(has(current,k)&&record(current[k])&&record(extra[k]))data[k]=withExtras(current[k],extra[k]);
  }
  return data;
}
function normalize(obj) {
  if(!record(obj))throw Error('invalid');
  for(const k of ['done','seen','practiceAgain','drills','micro','days','quick','paper']){
    if(has(obj,k)&& !record(obj[k]))throw Error('invalid');
  }
  const ids=[...questionIndex.keys()], ls=[...lessonNum.keys()];
  const out={
    done:marks(obj.done,ids),seen:marks(obj.seen,ls),practiceAgain:marks(obj.practiceAgain,ids),
    speed:speeds.includes(obj.speed)?obj.speed:1.25,
    last:validRoute(obj.last)&&!['home','backup','learn'].includes(obj.last)?obj.last:'',
    lesson:lessonNum.has(obj.lesson)?obj.lesson:'',
    drills:marks(obj.drills,drills.map((_,i)=>i),[1,2]),
    micro:marks(obj.micro,ls,['ok','hint','redo']),
    days:marks(obj.days,days.map(slotId)),quick:marks(obj.quick,testIds,['ok','redo']),
    quickDeadline:Number.isSafeInteger(obj.quickDeadline)&&obj.quickDeadline>0
      ?Math.min(obj.quickDeadline,Date.now()+2100000):0,
    paper:cleanPapers(obj.paper)
  };
  for(const id of Object.keys(out.practiceAgain))if(out.done[id])throw Error('conflicting marks');
  return out;
}
function showWarning(type) {
  warning=type;backup=true;
  shelf.hidden=false;
  shelf.textContent=({
    invalid:'本课旧记录无法识别，已原样保留。新标记只保留在本页，可在「进度」里复制。',
    read:'当前浏览器不允许读取本课进度，标记只保留在本页。',
    write:'本机暂时无法保存本课进度，可在「进度」里复制后再退出。',
    conflict:'本课在另一个窗口更新过，已停止写入。请先复制本页进度，再重新打开。'
  })[type];
}
function initState(){
  state=normalize({});
  try {raw=localStorage.getItem(key)}catch{showWarning('read');return}
  if(raw!==null){
    try{
      const obj=JSON.parse(raw);
      if(!record(obj)||Object.keys(obj).length&&!['done','seen','last','speed','practiceAgain','paper','micro','drills','quick','quickDeadline','days','lesson'].some(k=>has(obj,k)))throw Error('invalid');
      state=normalize(obj);
      localExtras=extraFields(obj,state);
    }catch{showWarning('invalid')}
  }
}
function save(importing=false){
  if(backup)return false;
  try{if(localStorage.getItem(key)!==raw){showWarning('conflict');return false}}
  catch{showWarning('read');return false}
  try{
    const data=JSON.stringify(withExtras(state,localExtras));
    if(data!==raw){
      if(importing===true&&raw!==null){
        const previous=key+'.before-import';
        localStorage.setItem(previous,raw);
        if(localStorage.getItem(previous)!==raw)throw Error('backup');
        if(localStorage.getItem(key)!==raw){showWarning('conflict');return false}
      }
      localStorage.setItem(key,data);
      if(localStorage.getItem(key)!==data){showWarning('conflict');return false}
      raw=data;
    }
    return true;
  }catch{showWarning('write');return false}
}
window.addEventListener('storage',event=>{
  if((event.key===key&&event.newValue!==raw)||event.key===null)showWarning('conflict');
});
function slotId(d){return d[0]+'-'+d[1].slice(0,5).replace(':','')}
function changeSpeed(speed){
  if(!speeds.includes(+speed))return;
  state.speed=+speed;save();
  const y=window.scrollY,open=[...page.querySelectorAll('details')].map(t=>t.open);
  goto(here,{replace:true});
  page.querySelectorAll('details').forEach((e,i)=>e.open=!!open[i]);
  window.scrollTo(0,y);
}
function speedPick(){
 return '<label class="speed">估算倍速 <select aria-label="估算倍速" onchange="changeSpeed(this.value)">'+speeds.map(v=>'<option '+(state.speed===v?'selected':'')+' value="'+v+'">'+v+'×</option>').join('')+'</select></label>';
}
function backupPage(){
  page.innerHTML='<small>'+guide.title+' · 本机存储</small><h1>带走本课进度</h1><p>网页版、已安装的巴比伦和独立 HTML 各自保存记录。换设备或换入口时，可复制下面这段文字到目标设备的同一门课。内容含本课标记、整卷草稿与自评，请自行保管。</p>'+
  '<section><h2>本机记录</h2><textarea id="carryCode" readonly spellcheck="false" aria-label="本机记录" rows="3"></textarea><nav><button id="selectCarry">选中全部</button><small>选中后复制或长按复制</small></nav></section>'+
  '<section><h2>接着学</h2><p>粘贴同一门课的记录，先核对数量。只有确认后才会替换本课进度，其他科目保持原样。需要留存的旧记录请先复制。</p>'+
  '<textarea id="takeCode" placeholder="粘贴本课的记录" rows="3" spellcheck="false" aria-label="粘贴进度"></textarea><nav><button id="peekCarry">核对记录</button><button class="go" id="applyCarry" hidden>确认替换本课记录</button></nav><p id="carryCheck" role="status"></p></section>';
  $('carryCode').value=JSON.stringify({subject:key,format:1,progress:state});
  if(warning==='invalid'&&raw!==null){
    $('carryCode').parentElement.insertAdjacentHTML('afterend','<section><h2>异常记录原文</h2><p>请先复制留存，原记录未被覆盖。</p><textarea id="rawCarry" readonly aria-label="异常记录原文" rows="4"></textarea></section>');
    $('rawCarry').value=raw;
  }
  $('selectCarry').onclick=()=>{$('carryCode').focus();$('carryCode').select()};
  let candidate=null;
  $('takeCode').oninput=()=>{candidate=null;$('applyCarry').hidden=true;$('carryCheck').textContent=''};
  $('peekCarry').onclick=()=>{
    candidate=null;$('applyCarry').hidden=true;
    try{
      const input=$('takeCode').value.trim();
      if(input.length>240000)throw Error();
      const v=JSON.parse(input);
      if(v.subject!==key||v.format!==1||!record(v.progress)||!record(v.progress.done)||!record(v.progress.seen))throw Error();
      const next=normalize(v.progress);
      extraFields(v.progress,next,true);
      $('carryCheck').textContent=guide.title+'，已看 '+Object.keys(next.seen).length+' 段，独立做出 '+Object.keys(next.done).length+' 组例题，含 '+Object.keys(next.paper).length+' 份试卷记录。';
      if(backup){$('carryCheck').textContent+=' 当前写入暂停，先保留本课记录并检查存储。';return}
      candidate=next;$('applyCarry').hidden=false;
    }catch{$('carryCheck').textContent='记录不完整或不属于这门课。本机数据没有改变。'}
  };
  $('applyCarry').onclick=()=>{
    if(!candidate||backup)return;
    const old=state;state=candidate;
    if(!save(true)){state=old;return}
    goto('home',{keepQuick:true});
  };
}

// ---- route ----
const labels={ok:'独立完成',hint:'提示后完成',redo:'需要重练'};
function stats(){
  const watched=Object.keys(state.seen).length, done=Object.keys(state.done).length;
  const micro=Object.values(state.micro).filter(x=>x==='ok').length,again=reviewCount();
  const left=seq.filter(l=>!state.seen[mainCode(l)]).reduce((s,l)=>s+lessonVideo(l)[2],0);
  return '<div class="progress-panel"><div class="counts"><div><b>'+watched+' / '+seq.length+'</b>视频看完</div><div><b>'+micro+' / '+seq.length+'</b>小题独立完成</div><div><b>'+done+' / '+questionIndex.size+'</b>例题组掌握</div></div>'+
    '<progress aria-label="看完的视频数" max="'+seq.length+'" value="'+watched+'"></progress>'+
    '<div class="spread"><small>原速共 '+clockText(lessonSeconds())+' · 当前倍速还需 '+clockText(left/state.speed)+'</small>'+speedPick()+'</div>'+
    '<small>只算主线视频。动笔和补看另留时间，倍速在 B 站里设置。</small>'+
    (again?'<nav>'+btn('待重练 '+again+' 项','retry')+'</nav>':'')+'</div>';
}
function courseOrder(){return [...new Set(seq.map(l=>l.i))]}
function missingBefore(n) {
  const i=seq.findIndex((l,i)=>i<n-1&&!state.seen[mainCode(l)]);
  return i+1;
}
function gapLinks(n,all=false){
  const gap=missingBefore(n);
  const first=n>1||all?btn(gap===1?'从第 1 段补起':'从头看','learn-1'):'';
  const jump=gap>1?btn('补第 '+gap+' 段','learn-'+gap):'';
  return first+jump;
}
function clockPoint(t) {
  return [Math.floor(t/60),t%60].map(s=>String(s).padStart(2,'0')).join(':');
}
function watchInfo(i,j) {
  const key=i+'-'+j, video=clipBySlot[i].get(j), [bv,p,total,raw]=video;
  const [start,end]=guide.windows?.[key] || [0,total];
  const begin=start?clockPoint(start)+' 开始':'从头开始';
  const stop=end===total?'看到完':'看到 '+clockPoint(end)+' 停';
  return {raw,p,begin,stop,part:start>0||end<total,span:end-start,
    flag:guide.flags?.[key]||'',url:'https://www.bilibili.com/video/'+bv+'/?p='+p+'&t='+start};
}
function checkLinks(row,n=0) {
  return row.links.filter(([,route])=>route!=='learn-'+n).map(([text,route])=>btn(text,route)).join('');
}
function crossCheck(c,n=0) {
  return '<article class="checkCard"><h3>'+esc(c.topic)+'</h3><p>'+esc(c.ask)+'</p>'+
   fold('先想一步，再看判断','<p>'+esc(c.answer)+'</p>')+
   '<nav>'+checkLinks(c,n)+'</nav><small>'+esc(c.source)+'</small></article>';
}
function checkPage(){
  page.innerHTML='<small>'+esc(guide.title)+' · 按题找课</small><h1>'+esc(guide.checkTitle)+'</h1>'+
   '<p>'+esc(guide.checkLead)+'</p><nav>'+btn('接着看主线','learn',true)+btn('完整选集','catalog')+
   btn('课件补练','bonus')+btn('每日安排','plan')+'</nav><div class="grid checkGrid">'+
   guide.checks.map(c=>crossCheck(c)).join('')+'</div>';
}
function fastPath(){
  return '<nav class="scopeLinks">'+btn(guide.checkTitle,'check')+
    guide.pick.map(([label,dest])=>btn(label,dest)).join('')+'</nav>';
}

function overview(){
  const n=resumeLesson(),l=seq[n-1],last=state.last,seen=Object.keys(state.seen).length;
  const allSeen=seen===seq.length;
  const headline=allSeen?'复习与闭卷练习':state.lesson||seen?'接着看第 '+n+' 段':'从第 1 段开始';
  const other=last&&last!==lessonRoute(l.i,l.j)&&validRoute(last)&&last!=='plan'&&last!=='catalog'&&last!=='retry'&&last!=='practice';
  page.innerHTML='<div class="intro"><div><small>'+guide.date+' · 期末速通</small><h1>'+guide.title+'</h1><p>'+guide.lead+'</p>'+
    '<div class="hero-route"><b>'+(allSeen?'主线视频已看完':String(n).padStart(2,'0')+'　'+l.title)+'</b><nav>'+
    btn(headline,allSeen?'practice':'learn',true)+gapLinks(n,allSeen)+btn('每日安排','plan')+btn('选集与补看','catalog')+
    (other?btn('回到上次的'+routeName(last),last):'')+'</nav></div></div>'+stats()+'</div>'+
    fastPath()+'<nav class="hubActions">'+btn('逐题练习','practice')+btn('公式自测','formula')+btn('连续详解','all')+btn('课件补练','bonus')+btn('互动演示','tools')+btn('35 分钟小测','exam')+btn('105 分钟整卷','mock')+'</nav>'+
    '<div class="secHead"><h2>按章学习</h2><small>点章节选集可从指定位置开始</small></div><div class="grid">'+courseOrder().map((i,p)=>{
      const u=units[i],first=lessonNum.get(i+'-0');
      return '<article><small>0'+(p+1)+'　'+u[1]+'</small><h2>'+u[0]+'</h2><p>'+u[2]+'</p><small>第 '+first+'–'+(first+u[7].length-1)+' 段 · '+mins(seconds(u))+' · 例题 '+u[6].filter(k=>state.done[k]).length+' / '+u[6].length+'</small>'+
      '<nav>'+btn('看课','v-'+i+'-0',true)+btn('例题','q-'+i+'-0')+btn('公式','f-'+i)+'</nav></article>';
    }).join('')+'</div>'+
    '<section id="quick"><h2>时间紧，先练这九题</h2><p>先试着写第一步。卡住就回到题目对应的视频片段。</p><nav>'+pairs(guide.core)+'</nav></section>'+
    '<section><h2>范围与取舍</h2><p>'+scope+'</p><p>'+guide.source+'</p>'+guide.notes.map(s=>fold(s[0],'<p>'+s[1]+'</p>')).join('')+
    '<nav>'+btn('综合加练','bonus')+btn('50 分钟精简卷','short')+btn('带走本课进度','backup')+'</nav></section>';
  retryLinks();
}
function routeName(r) {
  const base=r.split('-')[0];
  return ({check:'查漏',v:'视频',q:'例题',f:'公式',exam:'小测',short:'精简卷',mock:'整卷',all:'连续详解',focus:'考前十练',bonus:'加练',tools:'互动演示',lab:'互动演示',formula:'公式'})[base]||'页面';
}
function videoRow(i,j,selected=false) {
  const v=watchInfo(i,j), code=i+'-'+j, n=lessonNum.get(code);
  const watched=!!state.seen[code],mark=state.micro[code];
  const kind=n?'第 '+n+' 段':v.part?'补看片段':'补看';
  const detail=kind+' · P'+v.p+' · '+mins(v.span)+(watched?' · 已看':'')+(mark?' · '+labels[mark]:'');
  const title=n?seq[n-1].title:v.flag||v.raw;
  return '<button class="row courseRow '+(selected?'go':'')+'" data-slot-id="'+code+'" onclick="goto(\'v-'+code+'\')"><span>'+esc(title)+'</span><small>'+esc(detail)+'</small></button>';
}
function selectPage(r){
 const h={catalog:'选集与补看',practice:'逐题练习',formula:'公式自测'}[r];
 page.innerHTML='<small>'+guide.title+'</small><h1>'+h+'</h1><nav>'+btn('接着看课','learn',true)+btn('重练清单','retry')+btn('综合加练','bonus')+
   (r==='practice'?btn('考前十练','focus')+btn('闭卷小测','exam')+btn('做整卷','mock'):'')+'</nav>'+
   (r==='catalog'?fastPath()+stats():'')+
   (r!=='formula'?'<input type="search" class="find" id="findCourse" placeholder="输入题号、章节或关键词" aria-label="搜索题号、章节或关键词"><small id="matches" role="status"></small>':'')+
   courseOrder().map(i=>{
     const u=units[i];
     const rows=r==='catalog'?u[7].concat(u[8]).map((v,pos)=>{
       const j=slotFor(i,pos), n=lessonNum.get(i+'-'+j);
       const l=n?seq[n-1]:null;
       return '<div data-find="'+esc([v[3],u[0],guide.flags?.[i+'-'+j],l?.title||'',l?.why||'',guide.extra[i+'-'+j]?.[0],...(l?.ids||[]).map(labelFor)].join(' '))+'">'+videoRow(i,j)+'</div>';
     }):r==='practice'?u[6].map((id,j)=>{
       const v=segments[id],note=state.practiceAgain[id]?'重练':state.done[id]?'已掌握':'未标记';
       return '<div data-find="'+esc(u[0]+' '+labelFor(id)+' '+v[3])+'"><button type="button" class="row courseRow" onclick="goto(\'q-'+i+'-'+j+'\')"><span>'+esc(labelFor(id))+'</span><small>'+note+' · '+v[1]+'</small></button></div>';
     }):[btn('默写并核对','f-'+i,true)+btn('例题带学','q-'+i+'-0')];
     return '<section data-chapter="'+i+'"><h2>'+u[0]+'</h2><small>'+u[1]+'</small><p>'+u[3]+'</p>'+rows.join('')+'</section>';
   }).join('')+'<nav>'+btn('考前十练','focus')+btn('做整卷','mock')+'</nav>';
 if($('findCourse'))$('findCourse').oninput=e=>{
   const s=e.target.value.toLowerCase().trim();let n=0;
   for(const row of page.querySelectorAll('[data-find]')){
     row.hidden=![row.dataset.find,row.textContent].join(' ').toLowerCase().includes(s);
     if(!row.hidden)n++;
   }
   for(const section of page.querySelectorAll('[data-chapter]'))section.hidden=!section.querySelector('[data-find]:not([hidden])');
   $('matches').textContent=n?'找到 '+n+' 项':'未找到，试试其他题号或关键词。';
 };
}
function demoText(s) {
  return s.split(/\n+/).filter(Boolean).map(t=>'<p>'+t+'</p>').join('');
}
function actionVideo(url) {
  return '<nav><a class="go" id="padBili" target="_blank" rel="noopener" href="'+esc(url)+'">打开 B 站</a><a id="padWeb" hidden target="_blank" rel="noopener">打不开？用网页版</a></nav>';
}
function lesson(i,j){
 const u=units[i], v=watchInfo(i,j), code=i+'-'+j;
 const n=lessonNum.get(code), l=n?seq[n-1]:null, seen=!!state.seen[code];
 const related=n?guide.checks.filter(c=>c.go.includes(n)):[];
 const rest=n&&n<seq.length?seq[n]:null, gap=n?missingBefore(n):0;
 const banner='<small>'+guide.title+'　/　'+u[0]+'　·　'+(n?'第 '+n+' / '+seq.length+' 段':'按需补看')+'</small>'+
  '<h1>'+esc(l?l.title:v.flag||v.raw)+'</h1><p class="why">'+(l?l.why:guide.extra[code]?.[0]||u[3])+'</p>';
 const flag=n&&v.flag?'<b class="scopeLabel">'+esc(v.flag)+'</b>':'';
 const clip='<section class="watch"><div>'+flag+'<strong>P'+v.p+'　'+v.begin+'，'+v.stop+'</strong>'+
   '<p>'+(v.flag?'原片 · ':'')+esc(v.raw)+'</p><small>'+(v.part?'片段':'原速')+' '+clockText(v.span)+
   ' · '+state.speed+' 倍约 '+clockText(v.span/state.speed)+'</small></div>'+actionVideo(v.url)+'</section>';
 let content='';
 if(l) {
   const ids=l.ids, labs=toolsFor(ids);
   const sketch=(course==='tm'?window.mechanicSketch:window.physicsSketch)?.(n)||'';
   content='<div class="twin"><section class="demo"><small>跟着算　·　配套例题</small>'+sketch+demoText(l.demo)+'</section>'+
     '<section class="try"><small>换条件　·　先在纸上试一次</small>'+demoText(l.task)+
     '<details id="microSolution"><summary>核对解法</summary>'+demoText(l.answer)+'<div class="note">'+l.trap+'</div></details>'+
     '<nav class="rate" aria-label="自评这道变式">'+Object.entries(labels).map(([m,label])=>'<button data-grade="'+m+'" aria-pressed="'+(state.micro[code]===m)+'">'+label+'</button>').join('')+'</nav>'+
     '<small id="microStatus" role="status"></small></section></div>';
   if(ids.length || labs)content+='<section class="practiceLinks"><b>接着练</b><nav>'+pairs(ids)+labs+'</nav></section>';
    if(related.length)content+='<aside class="lessonChecks">'+related.map(c=>
      '<div><b>'+esc(c.topic)+'</b>'+fold('先自测，再决定是否补看','<p>'+esc(c.ask)+'</p>'+
      fold('核对判断','<p>'+esc(c.answer)+'</p>')+'<small>'+esc(c.source)+'</small>')+
      '<nav>'+checkLinks(c,n)+'</nav></div>').join('')+'</aside>';
    const end=n===seq.length;
   const next=end?(gap?'看完，补第 '+gap+' 段':'看完，去闭卷练习'):'看完，下一段 →';
   content+='<div class="nextBox">'+(rest?'<small>下一段　'+rest.title+'</small>':gap?'<small>到了最后一段，前面还有没标已看的课。可以补看，也可以直接练习。</small>':'<small>到这里是主线最后一段。先把标记过的变式做一遍，再计时。</small>')+
     '<nav><button id="nextLesson" class="go">'+next+'</button><button id="seenLesson" aria-pressed="'+seen+'">'+(seen?'已看 · 撤销标记':'只标已看')+'</button>'+
     (n>1?btn('上一段','learn-'+(n-1)):'')+(rest?btn('先跳过','learn-'+(n+1)):gap?btn('直接练习','practice'):'')+btn('每日安排','plan')+'</nav></div>';
 }else{
   const info=guide.extra[code];
   content=(info?'<section><h2>看完动笔</h2><p>'+info[1]+'</p>'+fold('核对方法','<p>'+info[2]+'</p>')+'</section>':'')+'<nav>'+btn('回到主线','learn',true)+btn(guide.checkTitle,'check')+btn('本章首题','q-'+i+'-0')+btn('综合加练','bonus')+'</nav>';
 }
 page.innerHTML=banner+(gap?'<nav class="gaps"><small>第 '+gap+' 段还没有标记已看</small>'+gapLinks(n)+'</nav>':'')+clip+content+
  '<details id="courseList"><summary>本章选集和补看</summary>'+[...clipBySlot[i].keys()].map(m=>videoRow(i,m,m===j)).join('')+'</details>'+
  '<nav>'+btn(guide.checkTitle,'check')+btn('全部选集','catalog')+btn('本章例题','q-'+i+'-0')+btn('公式自测','f-'+i)+speedPick()+'</nav>';
 if(!l)return;
 const paint=()=>{
  page.querySelectorAll('[data-grade]').forEach(b=>b.setAttribute('aria-pressed',String(state.micro[code]===b.dataset.grade)));
  $('microStatus').textContent=state.micro[code]==='ok'?'本题已独立完成。':state.micro[code]?'已放入重练清单。':'小题和视频进度分别记录。';
 };
 page.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{
   if(state.micro[code]===b.dataset.grade)delete state.micro[code];else state.micro[code]=b.dataset.grade;
   save();paint();
 });
 paint();
 $('seenLesson').onclick=e=>{
   if(state.seen[code])delete state.seen[code];else state.seen[code]=1;
   save();const b=e.currentTarget;b.setAttribute('aria-pressed',String(!!state.seen[code]));
   b.textContent=state.seen[code]?'已看 · 撤销标记':'只标已看';
   const row=page.querySelector('#courseList [data-slot-id="'+code+'"]');if(row)row.outerHTML=videoRow(i,j,true);
 };
 $('nextLesson').onclick=()=>{
   state.seen[code]=1;
   const target=rest?n+1:gap;
   if(target)state.lesson=mainCode(seq[target-1]);
   save();goto(target?'learn-'+target:'practice',{replace:true});
 };
}

// ---- dayreader ----
function dateText(d) {return +d.slice(0,2)+' 月 '+ +d.slice(2)+' 日'}
function dayDuration(slot){
 const [a,b]=slot[1].split('–').map(v=>{const [h,m]=v.split(':');return +h*60+(+m)});
 return b-a;
}
function slotRoute(d) {
 if(d[3])return 'learn-'+d[3];
 return d[6].startsWith('q:')?questionRoute(d[6].slice(2)):d[6];
}
function planPage() {
 const allDays=[...new Set(days.map(d=>d[0]))], now=new Date(), today=String(now.getMonth()+1).padStart(2,'0')+String(now.getDate()).padStart(2,'0');
 const selected=allDays.includes(today)&&now.getFullYear()===(today.startsWith('12')?2026:2027)?today:days.find(d=>!state.days[slotId(d)])?.[0]||allDays[0];
 function refreshNext(){
   const next=days.find(d=>d[0]===selected&&!state.days[slotId(d)])||days.find(d=>!state.days[slotId(d)]);
   $('planNext').innerHTML=next?btn(dateText(next[0])+' · 继续学习',slotRoute(next),true):btn('全部完成，进入重练','retry',true);
 }
 const left=days.filter(d=>!state.days[slotId(d)]);
 const total=days.reduce((s,d)=>s+dayDuration(d),0);
 page.innerHTML='<small>'+guide.title+'　/　每日安排</small><h1>'+dateText(days[0][0])+'至'+dateText(days[days.length-1][0])+'</h1>'+
  '<p>'+guide.planIntro+'</p><div class="note">时段按 1.25 倍安排，可整体顺延。时段包含动笔时间，分集看到完再试小题。有余力才看补充视频。'+
  (course==='ph'?'个人课表为 105 分钟，期初课件写 120 分钟，考前以正式通知为准。':'')+'</div>'+
  '<div class="spread"><small>'+allDays.length+' 个学习日 · 共 '+clockText(total*60)+'，主线原速 '+clockText(lessonSeconds())+'</small>'+speedPick()+'</div>'+
  fastPath()+'<nav class="calendarNav">'+allDays.map(d=>'<button type="button" data-to-day="'+d+'" class="'+(d===selected?'go':'')+'">'+ +d.slice(0,2)+'.'+d.slice(2)+'</button>').join('')+'</nav>'+
  '<div class="spread"><b id="dayCount">已完成 '+(days.length-left.length)+' / '+days.length+' 个时段</b><span id="planNext"></span></div>'+
  allDays.map(d=>{
    const list=days.filter(x=>x[0]===d),duration=list.reduce((s,z)=>s+dayDuration(z),0);
    return '<h2 class="dayTitle" tabindex="-1" id="day'+d+'">'+dateText(d)+'<small>共 '+duration+' 分钟</small></h2>'+
    list.map(z=>{
      const [_,t,title,a,b,ids,extra,task,min]=z,m=dayDuration(z),film=a?Math.ceil(lessonSeconds(a,b)/60/state.speed):0;
      const ready=a&&seq.slice(a-1,b).find(l=>!state.seen[mainCode(l)]),num=ready?lessonNum.get(mainCode(ready)):a;
      const actions=a?btn((num===a?'看第 ':'续看第 ')+num+' 段','learn-'+num,true):btn(({mock:'打开整卷',exam:'进入小测',retry:'查看重练',focus:'考前十练'}[extra]||extra.startsWith('learn-')&&'回看这段'||'从这题开始'),slotRoute(z),true);
      const ex=ids?ids.split(' ').filter(id=>extra!=='q:'+id):[];
      return '<section class="slot" data-slot="'+slotId(z)+'"><div class="spread"><small>'+t+(a?' · 第 '+a+(a===b?'':'–'+b)+' 段':'')+'</small><button class="slotDone" aria-pressed="'+!!state.days[slotId(z)]+'">'+(state.days[slotId(z)]?'已完成':'标记完成')+'</button></div>'+
       '<h3>'+title+'</h3><p>'+task+'</p>'+(film?'<small>当前倍速约 '+film+' 分钟视频'+(film>=m?'，请把练习顺延，留出独立动笔时间。':'，约 '+(m-film)+' 分钟动笔。')+'</small>':'')+
       '<nav>'+actions+(a&&extra?btn('打开加练',extra):'')+pairs(ex)+(extra==='mock'?btn('精简卷','short'):'')+'</nav><small class="tinyTask">时间紧　'+min+'</small></section>';
    }).join('');
  }).join('');
 page.querySelectorAll('[data-to-day]').forEach(b=>b.onclick=()=>{
   const h=$('day'+b.dataset.toDay);h.focus({preventScroll:true});h.scrollIntoView?.({block:'start'});
 });
 refreshNext();
 page.querySelectorAll('.slotDone').forEach(b=>b.onclick=()=>{
  const id=b.closest('[data-slot]').dataset.slot;
  if(state.days[id])delete state.days[id];else state.days[id]=1;
  b.setAttribute('aria-pressed',String(!!state.days[id]));b.textContent=state.days[id]?'已完成':'标记完成';
  $('dayCount').textContent='已完成 '+Object.keys(state.days).length+' / '+days.length+' 个时段';save();refreshNext();
 });
}
function toolsFor(ids){
 const hits=tools.map((t,i)=>{
   const matches=t.ids.filter(id=>ids.includes(id));
   if(!matches.length)return '';
   const suffix=matches.length===1?'-'+t.ids.indexOf(matches[0]):'';
   return btn('动手试 · '+t.title,'lab-'+i+suffix);
 });
 return hits.join('');
}
function toolsPage() {
 page.innerHTML='<small>'+guide.title+'　/　互动演示</small><h1>先猜结果，再改数字</h1><p>每次只改一个条件。算完后把方向、单位和极限情况再检查一遍。</p>'+
   '<div class="grid">'+tools.map((t,i)=>'<article><small>'+t.ids.join(' / ')+'</small><h2>'+t.title+'</h2><nav>'+btn('打开演示','lab-'+i,true)+pairs(t.ids)+'</nav></article>').join('')+'</div>'+
   '<h2>公式实验室</h2><nav>'+guide.oldTools.map((s,i)=>'<button type="button" data-lab="'+i+'">'+s+'</button>').join('')+'</nav>';
}
function openLabPage(i,preset) {
 const tool=tools[i];
 page.innerHTML='<small>'+guide.title+'　/　互动演示</small><h1>'+tool.title+'</h1><section class="studyLab" id="labSpace"></section><nav>'+pairs(tool.ids)+btn('更多演示','tools')+'</nav>';
 const space=$('labSpace');
 if(preset!==undefined)space.dataset.studyQuestion=tool.ids[Number(preset)];
 tool.mount(space);
}
function bonusPage(){
 const groups=courseOrder().filter(i=>guide.supplements.some(s=>s.i===i));
 page.innerHTML='<small>'+guide.title+'　/　课件补练</small><h1>课件补练与综合加练</h1><p>这 '+guide.supplements.length+' 道题按课件方法自编。先列第一行，做完再打开解法和验算。卡住时回到对应主课。</p>'+
  '<nav>'+groups.map(i=>'<button data-jump="supp'+i+'">'+units[i][0]+'</button>').join('')+'<button data-jump="integrated">原有综合加练</button></nav>'+
  groups.map(i=>'<h2 id="supp'+i+'">'+units[i][0]+'</h2>'+guide.supplements.filter(s=>s.i===i).map(s=>
   '<article class="ext"><small>'+esc(s.source)+'</small><h3>'+esc(s.title)+'</h3><p>'+esc(s.task)+'</p>'+
    fold('第一步','<p>'+esc(s.hint)+'</p>')+fold('完整解法与验算','<p>'+esc(s.solution)+'</p><div class="note">'+esc(s.check)+'</div>')+
    '<nav>'+(s.video?btn('回到第 '+s.video.slice(6)+' 段',s.video,true):'')+btn('回看 '+labelFor(s.hook),questionRoute(s.hook))+btn('本章公式','f-'+i)+'</nav></article>').join('')).join('')+
   '<h2 id="integrated">综合加练</h2>'+('PX1' in cards?btn('推导与证明 · 可逆绝热方程',questionRoute('PX1')):'')+
  bonus.map(([t,q,h,a,k])=>'<article><h2>'+esc(t)+'</h2><p>'+esc(q)+'</p>'+fold('第一步',esc(h))+fold('完整解法',esc(a))+(t.includes('薄透镜')?btn('薄透镜视频',guide.lens):back(k))+'</article>').join('');
 page.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>$(b.dataset.jump)?.scrollIntoView?.());
}
function reviewCount(){
 return Object.keys(state.practiceAgain).length+Object.values(state.micro).filter(v=>v!=='ok').length+Object.values(state.drills).filter(x=>x===2).length+Object.values(state.paper).filter(p=>p.submitted).reduce((s,p)=>s+paperErrors(p).length,0);
}
function retryPage(){
 const l=seq.map((z,i)=>state.micro[mainCode(z)]&&state.micro[mainCode(z)]!=='ok'?btn('第 '+(i+1)+' 段 · '+z.title,'learn-'+(i+1)):'').join('');
 const cardsAgain=pairs([...questionIndex.keys()].filter(k=>state.practiceAgain[k]));
 const n=Object.values(state.drills).filter(x=>x===2).length;
 let papers='';
 for(const mode of ['mock','short']){
  const data=state.paper[mode];
  if(!data?.submitted)continue;
  const ids=paperErrors(data);
  if(ids.length)papers+=btn((mode==='mock'?'整卷':'精简卷')+' · '+ids.join('、'),mode);
 }
 const block=(h,s)=>s?'<section><h2>'+h+'</h2><nav>'+s+'</nav></section>':'';
 page.innerHTML='<small>'+guide.title+'</small><h1>重练清单</h1>'+
   (reviewCount()?'<p>先试变式，只在卡住时看提示。重做后，在原题页面更新标记。整卷中的失分题保留原分，可另标已订正。</p>':'<p>暂时没有标记。可以先做一组变式，确认离开提示也会写。</p>')+
   block('视频小题',l)+block('例题和小测',cardsAgain)+block('考前十练',n?'<button id="redoDrill">重练 '+n+' 题</button>':'')+block('交卷后订正',papers)+
   '<nav>'+btn('逐题练习','practice')+btn('闭卷小测','exam')+btn('返回课程','home')+'</nav>';
 if($('redoDrill'))$('redoDrill').onclick=()=>{goto('focus');filterDrills()};
}

// ---- exam ----
// The full paper, short subset and 35-minute self check have different records.
// The paper data contains worked solutions, but no solution DOM is mounted until submitted.
const paperRows = mode => guide.paper.filter(q=>mode==='mock'||q[3]);
const paperMinutes = mode => mode==='short'?50:105;
function safeScore(v,max){
 return Number.isFinite(v)&&Number.isFinite(max)&&max>0&&v>=0&&v<=max&&Number.isSafeInteger(v*2);
}
function cleanPapers(saved){
 const out={};
 if(!record(saved))return out;
 for(const mode of ['mock','short']){
  if(!has(saved,mode))continue;
  const source=saved[mode];
  if(!record(source))throw Error('invalid');
  const rows=paperRows(mode), ks=rows.map(q=>q[0]),max=paperMinutes(mode)*60;
  for(const field of ['notes','flag','scores','corrected']){
    if(has(source,field)&&!record(source[field]))throw Error('invalid');
  }
  for(const field of ['remaining','deadline','round']){
    if(has(source,field)&&(!Number.isSafeInteger(source[field])||source[field]<(field==='round'?1:0)))throw Error('invalid');
  }
  if(source.remaining>max||has(source,'submitted')&&typeof source.submitted!=='boolean')throw Error('invalid');
  const p={notes:{},scores:{},flag:marks(source.flag,ks),corrected:marks(source.corrected,ks),
    remaining:Number.isInteger(source.remaining)&&source.remaining>=0&&source.remaining<=max?source.remaining:max,
    submitted:source.submitted===true,deadline:0,round:Math.min(999,Math.max(1,Math.floor(Number(source.round)||1)))};
  if(!p.submitted&&Number.isSafeInteger(source.deadline)&&source.deadline>0)p.deadline=Math.min(Date.now()+max*1000,source.deadline);
  for(const [id,,pts] of rows){
   for(const field of ['flag','corrected']){
     if(source[field]&&has(source[field],id)&&![true,false,1,0].includes(source[field][id]))throw Error('invalid');
   }
   if(source.notes&&has(source.notes,id)){
     const text=source.notes[id];
     if(typeof text!=='string'||text.length>1600)throw Error('invalid');
     p.notes[id]=text;
   }
   if(source.scores&&has(source.scores,id)){
     if(!safeScore(source.scores[id],pts)||!p.submitted)throw Error('invalid');
     p.scores[id]=source.scores[id];
   }
  }
  out[mode]=p;
 }
 return out;
}
function paperErrors(p){
 return guide.paper.filter(([id,,pts])=>p.submitted&&((has(p.scores,id)&&p.scores[id]<pts)||p.flag[id])&&!p.corrected[id]).map(q=>q[0]);
}
function paperTime(p){
 return p.deadline?Math.max(0,Math.ceil((p.deadline-Date.now())/1000)):p.remaining;
}
function displayTime(t){return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function renderPaper(mode){
 const full=mode==='mock',rows=paperRows(mode),total=rows.reduce((s,q)=>s+q[2],0);
 const p=state.paper[mode] ||= {notes:{},scores:{},flag:{},corrected:{},deadline:0,remaining:paperMinutes(mode)*60,submitted:false,round:1};
 const result=p.submitted;
 const current=()=>state.paper[mode]===p&&p.submitted===result&&page.refreshPaper===paint;
 page.innerHTML='<small>'+guide.title+'　/　自编训练 · 第 '+p.round+' 次</small><h1>'+(full?'整卷训练':'精简训练')+'</h1>'+
  '<p>'+rows.length+' 题 · '+total+' 分 · '+paperMinutes(mode)+' 分钟。'+(full?guide.paperIntro:'从整卷抽取题目，沿用原编号，两份记录分开。想测整卷时建议先做整卷。')+'</p>'+
  '<nav>'+btn(full?'切换到精简卷':'切换到整卷',full?'short':'mock')+btn('35 分钟小测','exam')+'</nav>'+
  '<small>'+(result?'按自己的卷面逐项评分，漏做请填 0。手动给分只供复习。':'在纸上写过程，草稿可只记最后一步。点开始才计时。已启动的整卷在离开时继续计时，可手动暂停。到点可核对或继续补做。')+'</small>'+
  '<section class="paperHead" id="paperHead"><div class="spread">'+(result?'<b id="paperScore" role="status"></b><button id="resetPaper">重新做这份卷</button>':
   '<b id="paperClock"></b><nav><button id="timeToggle">开始计时</button><button id="submitPaper" class="go">交卷核对</button></nav>')+
   '</div><nav id="pnav">'+rows.map(([id])=>'<button data-paper-jump="'+id+'" aria-label="跳到第 '+ +id.slice(2)+' 题">'+ +id.slice(2)+'</button>').join('')+'</nav>'+
   '<div id="paperConfirm" class="note" hidden><p>'+(result?'确认重做后，这份训练的笔记和评分会清空，另一份保留。':'确认交卷后会停表、锁定草稿，再显示解法与评分要点。')+'</p><nav><button id="cancelCheck">返回</button><button id="agreeCheck" class="go">'+(result?'确认重做':'确认交卷')+'</button></nav></div>'+
   '<small id="paperStatus" role="status"></small></section>'+
   rows.map(([id,kind,max,short,q,solution,ids])=>'<article class="examRow" id="'+id+'"><div class="spread"><h2>第 '+ +id.slice(2)+' 题</h2><span>'+esc(kind)+'　'+max+' 分</span></div>'+
   '<p class="stem">'+q+'</p>'+
   (result?'<div class="myNotes" id="note'+id+'"></div><details class="grading"><summary>对照步骤与评分点</summary>'+solution+'</details>'+
    '<div class="spread"><label>自评 <input class="score" aria-label="'+id+' 自评" type="number" id="score'+id+'" min="0" max="'+max+'" step="0.5" placeholder="未评"> / '+max+' 分</label><button id="correct'+id+'" aria-pressed="'+!!p.corrected[id]+'">'+(p.corrected[id]?'已订正':'标记已订正')+'</button></div>'+
    '<small class="badScore" role="alert" id="error'+id+'"></small><nav>'+pairs(ids)+'</nav>':
    '<textarea maxlength="1600" rows="2" id="note'+id+'" spellcheck="false" aria-label="'+id+' 草稿" placeholder="可选，记录第一行或卡住的位置"></textarea><nav><button id="flag'+id+'" aria-pressed="'+!!p.flag[id]+'">'+(p.flag[id]?'已标记':'标记难题')+'</button></nav>')+
    '<button class="backTop" data-paper-jump="paperHead">回到题号 ↑</button></article>').join('')+
   '<nav>'+btn('重练清单','retry')+'<button class="go" id="paperEnd">'+(result?'查看自评':'回到交卷处')+'</button></nav>';
 const jump=id=>$(id)?.scrollIntoView?.({block:'start'});
 $('paperEnd').onclick=()=>jump('paperHead');
 page.querySelectorAll('[data-paper-jump]').forEach(b=>b.onclick=()=>jump(b.dataset.paperJump));
 const paint=()=>{
  const scored=Object.keys(p.scores),sum=scored.reduce((s,id)=>s+p.scores[id],0), errors=paperErrors(p);
  page.querySelectorAll('#pnav button').forEach(b=>{
   const id=b.dataset.paperJump;
   const marked=result?errors.includes(id):p.flag[id];
   b.classList.toggle('flagged',!!marked);
   b.classList.toggle('filled',result?has(p.scores,id):!!p.notes[id]);
   b.textContent=(+id.slice(2))+(marked?' *':'');
  });
  if(result){
    $('paperScore').textContent=scored.length===rows.length?'自评 '+sum+' / '+total+' 分':'已评 '+scored.length+' / '+rows.length+' 题 · 已得 '+sum+' 分';
    $('paperStatus').textContent=(errors.length?'* 待订正 '+errors.join('、'):'还没有标记待订正项。')+' 训练分数不等于期末成绩。';
  }else{
    const t=paperTime(p);
    $('paperClock').textContent=t?displayTime(t):'时间到';
    $('timeToggle').textContent=p.deadline?'暂停':p.remaining===paperMinutes(mode)*60?'开始计时':'继续计时';
    $('timeToggle').disabled=t===0;
    $('paperStatus').textContent=(t?'':'时间到，可交卷核对。')+'带星号的题已标记，有底色的题已记草稿。';
  }
 };
 page.refreshPaper=paint;
 for(const [id,,max] of rows){
   const field=$('note'+id);
   if(!result){
     field.value=p.notes[id]||'';
     field.oninput=()=>{if(!current())return;p.notes[id]=field.value.slice(0,1600);save();paint()};
     $('flag'+id).onclick=e=>{
       if(!current())return;
       if(p.flag[id])delete p.flag[id];else p.flag[id]=1;
       e.currentTarget.textContent=p.flag[id]?'已标记':'标记难题';
       e.currentTarget.setAttribute('aria-pressed',String(!!p.flag[id]));save();paint();
     };
   }else{
     field.hidden=!p.notes[id];field.textContent=p.notes[id]?'你的记录　'+p.notes[id]:'';
     const sc=$('score'+id);sc.value=p.scores[id]??'';
     sc.oninput=()=>{
       if(!current())return;
       const v=sc.valueAsNumber;
       if(sc.validity.badInput||sc.value!==''&&!safeScore(v,max)){
         $('error'+id).textContent='请填 0 至 '+max+'，最小半分。当前值未计分。';sc.setAttribute('aria-invalid','true');
         delete p.scores[id];
       }else{
         $('error'+id).textContent='';sc.removeAttribute('aria-invalid');
         if(sc.value==='')delete p.scores[id];else p.scores[id]=v;
       }
       delete p.corrected[id];$('correct'+id).setAttribute('aria-pressed','false');$('correct'+id).textContent='标记已订正';save();paint();
     };
     $('correct'+id).onclick=e=>{
       if(!current())return;
       if(p.corrected[id])delete p.corrected[id];else p.corrected[id]=1;
       e.currentTarget.textContent=p.corrected[id]?'已订正':'标记已订正';
       e.currentTarget.setAttribute('aria-pressed',String(!!p.corrected[id]));save();paint();
     };
   }
 }
 $(result?'resetPaper':'submitPaper').onclick=()=>{if(!current())return;$('paperConfirm').hidden=false;$('cancelCheck').focus()};
 $('cancelCheck').onclick=()=>{$('paperConfirm').hidden=true;$(result?'resetPaper':'submitPaper').focus()};
 $('agreeCheck').onclick=()=>{
   if(!current()||$('paperConfirm').hidden)return;
   clearInterval(timer);
   if(result){state.paper[mode]={remaining:paperMinutes(mode)*60,deadline:0,submitted:false,notes:{},flag:{},scores:{},corrected:{},round:p.round+1}}
   else{p.remaining=paperTime(p);p.deadline=0;p.submitted=true}
   save();goto(mode,{replace:true});
 };
 if(!result)$('timeToggle').onclick=()=>{
   if(!current())return;
   if(p.deadline){p.remaining=paperTime(p);p.deadline=0}
   else if(p.remaining)p.deadline=Date.now()+p.remaining*1000;
   save();paint();restoreTimer();
 };
 paint();
}
function restoreTimer(){
 clearInterval(timer);
 if(here==='exam'&&shortEnd&&$('clock')){
   $('clock').disabled=true;
   const t=()=>{const left=Math.max(0,Math.ceil((shortEnd-Date.now())/1000));$('clock').textContent=left?displayTime(left):'时间到，请核对';if(!left)clearInterval(timer)};
   timer=setInterval(t,500);t();
 }else if((here==='mock'||here==='short')&&state.paper[here]?.deadline){
   const p=state.paper[here];
   const tick=()=>{
    if(!paperTime(p)){p.deadline=0;p.remaining=0;clearInterval(timer);save()}
    page.refreshPaper();
   };
   timer=setInterval(tick,1000);tick();
 }
}
function start(){
 if(here!=='exam'||shortEnd||Object.keys(state.quick).length===testIds.length)return;
 state.quickDeadline=shortEnd=Date.now()+2100000;
 save();restoreTimer();
}
function clearQuick(){
 state.quick={};state.quickDeadline=shortEnd=0;save();
}

// ---- existing ----
function toggleRetry(k){
 if(state.practiceAgain[k])delete state.practiceAgain[k];
 else{state.practiceAgain[k]=1;delete state.done[k]}
 save();retryLabel(k)
}
function retryLabel(k){
 const button=$('again');
 if(button)button.textContent=state.practiceAgain[k]?'移出重练清单':'加入重练清单';
 if($('done'))$('done').textContent=state.done[k]?'已掌握 · 改为重练':'能独立做出，标为掌握';
 for(const b of page.querySelectorAll('button[data-question]')){
   const id=b.dataset.question;
   b.textContent=(state.done[id]?'✓ ':'')+id;
 }
}
function retryLinks(){
 const ids=Object.keys(state.practiceAgain).filter(k=>has(cards,k)&&state.practiceAgain[k]);
 if(!ids.length)return;
 const items=ids.map(id=>{const i=units.findIndex(u=>u[6].includes(id));return btn(id+' '+cards[id].name,'q-'+i+'-'+units[i][6].indexOf(id))});
 page.querySelector('section')?.insertAdjacentHTML('afterend','<section class="retryLinks"><b>例题重练 · '+ids.length+' 组</b><p>先做变式，不展开讲解。能独立完成后点“标为掌握”。</p><nav>'+items.join('')+'</nav></section>')
}
function back(k){let i=units.findIndex(u=>u[6].includes(k)),j=units[i][6].indexOf(k);return '<nav>'+btn('回看 '+k,'q-'+i+'-'+j)+btn('相关视频','v-'+i+'-'+units[i][10][j])+'</nav>'}
function priorityPage(){
let done=state.drills||{}
page.innerHTML='<small>'+guide.title+'　·　原创迁移题</small><h1>考前十练</h1><p>先在纸上写出第一步。不会时只看提示，独立算完再展开答案。题目用于查漏，不代表命题概率。</p><nav>'+btn('回到全部','focus')+'<button onclick="filterDrills()">仅看待重练</button><strong id="summaryD"></strong></nav>'+drills.map(([t,q,h,a,k],i)=>'<article id="drill'+i+'"><small>第 '+(i+1)+' 题 · '+k+'</small><h2>'+esc(t)+'</h2><p>'+esc(q)+'</p>'+fold('第一步',esc(h))+fold('核对答案',esc(a))+'<nav><button onclick="assess('+i+',1)">独立完成</button><button onclick="assess('+i+',2)">需要重练</button><strong id="status'+i+'">'+(['未做','已掌握','待重练'][done[i]||0])+'</strong></nav><hr>'+back(k)+'</article>').join('')}
function assess(i,v){state.drills ||= {};state.drills[i]=v;save();$('status'+i).textContent=v===1?'已掌握':'待重练';if(onlyRetry)filterDrills()}
function filterDrills(){onlyRetry=true;let n=0;drills.forEach((_,i)=>{let ok=state.drills?.[i]===2;if(ok)n++;$('drill'+i).hidden=!ok});$('summaryD').textContent=n?'待重练 '+n+' 题':'暂无重练标记'}
page.addEventListener('click',e=>{if(e.target.matches('figure img')){let z=$('zoom');z.querySelector('img').src=e.target.src;z.showModal()}})
function question(q,hide=false){return '<article><strong>'+q.name+'</strong><p>'+q.task+'</p>'+(q.figure||'')+fold('只给第一步',q.hint)+fold('展开逐步讲解',q.steps.map((s,n)=>'<h3>'+(n+1)+'　'+s.name+'</h3><p>'+s.content+'</p>'+equation(s)).join('')+'<div class="note">'+(q.answer||q.expected)+'</div>'+(q.trap?'<p>易错点　'+q.trap+'</p>':''))+'</article>'}
function viva(u){return '<div class="note">'+u[3]+'</div>'+fold('口述自测　'+u[4],u[5])}
function practice(i,j){let u=units[i],id=u[6][j],c=cards[id];if(!c)return home();let g=c.gate
page.innerHTML=tabs(i)+'<h1>'+id+'　'+c.name+'</h1><nav>'+u[6].map((k,m)=>btn((state.done[k]?'✓ ':'')+k,'q-'+i+'-'+m,m===j,k)).join('')+'</nav>'+viva(u)+'<section id="gateBox"><strong>落笔前先判断</strong><p>'+g.stem+'</p>'+g.options.map((v,m)=>'<button class="row" onclick="answer('+m+',\''+id+'\')">'+v+'</button>').join('')+'<div id="why" role="status"></div></section>'+c.pics+c.q.map(q=>coachedQuestion(q)).join('')+'<nav><button class="go" id="done" onclick="mark(\''+id+'\')">'+(state.done[id]?'已掌握 · 改为重练':'能独立做出，标为掌握')+'</button>'+ (j+1<u[6].length?btn('下一题 →','q-'+i+'-'+(j+1)):chapterNext(i))+'</nav><h3>按题找视频</h3>'+u[6].map((x,m)=>'<div class="subclip">'+btn(x+'　'+cards[x].name,'q-'+i+'-'+m)+' '+btn('看相关课','v-'+i+'-'+u[10][m])+'</div>').join('')}
function answer(m,k){
 const g=cards[k].gate;
 page.querySelectorAll('#gateBox .row').forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===m));b.classList.toggle('go',j===m)});
 $('why').innerHTML=(m===g.v?'答对了。':'再想一下。')+g.why
}
function formula(i){let u=units[i];page.innerHTML=tabs(i)+'<h1>'+u[0]+' · 公式卡</h1><button onclick="document.querySelectorAll(\'.quiz-target\').forEach(x=>x.classList.remove(\'on\'));$(\'sheet\').classList.toggle(\'mask\')">遮住或显示全部公式</button><p>遮住后点击空白处核对单条。窄屏可左右滑动。</p><section id="sheet" class="scroll">'+u[9]+'</section>'+viva(u);document.querySelectorAll('.quiz-target').forEach(x=>{x.setAttribute('role','button');x.setAttribute('tabindex','0');x.onclick=()=>x.classList.toggle('on');x.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();x.click()}}})}
function exam(){page.innerHTML='<h1>35 分钟 · 闭卷小测</h1><p>选取六道变式。先在纸上列条件、代数计算并检查单位，最后展开答案核对。回看例题或视频时继续计时，回到首页结束本轮。</p><button id="clock" onclick="start()">开始计时</button>'+testIds.map((k,n)=>'<h3>'+(n+1)+'　'+k+'</h3>'+question(cards[k].q[2])+back(k)).join('')}
function equation(step){return step.eq?'<div class="stepEq">'+step.eq+'</div>':''}
function coachedQuestion(q){
 const parts=q.steps.map((s,i)=>'<div data-part hidden><h3>'+(i+1)+'　'+s.name+'</h3><p>'+s.content+'</p>'+equation(s)+'</div>').join('');
 return '<article><strong>'+q.name+'</strong><p>'+q.task+'</p>'+(q.figure||'')+fold('只给第一步',q.hint)+fold('展开逐步讲解','<nav><button type="button" onclick="reveal(this,false)">看第 1 步</button><button type="button" onclick="reveal(this,true)">一次看完</button></nav>'+parts+'<div class="note" data-part hidden>'+(q.answer||q.expected)+(q.trap?'<p>易错点　'+q.trap+'</p>':'')+'</div>')+'</article>'
}
function reveal(btn,all){
 const panel=btn.closest('details'),steps=Array.from(panel.querySelectorAll('[data-part]'));
 if(all)steps.forEach(x=>x.hidden=false);else{const next=steps.find(x=>x.hidden);if(next)next.hidden=false}
 const shown=steps.filter(x=>!x.hidden).length;
 const nav=panel.querySelector('nav');nav.hidden=shown===steps.length;
 nav.firstElementChild.textContent=shown===steps.length-1?'核对结果':'看第 '+(shown+1)+' 步';
 if(!all&&!nav.hidden)panel.appendChild(nav)
}
function examReview(ids){
 shortEnd=state.quickDeadline;
 $('clock').insertAdjacentHTML('afterend',' <button id="restartQuick">重新开始本轮</button>');
 $('restartQuick').onclick=()=>{
   if((shortEnd||Object.keys(state.quick).length)&&!confirm('清空本轮核对记录并重新开始？重练清单会保留。'))return;
   clearQuick();goto('exam',{replace:true});
 };
 page.insertAdjacentHTML('beforeend','<section id="results"><h2>交卷核对</h2><p>每题都标记一次。看过提示、漏条件、算错单位的题都留到下一轮。</p><strong id="summaryScore" aria-live="polite"></strong><nav id="mistakes"></nav></section>');
 const rows=[...page.querySelectorAll('article')];
 function update(){
 const ok=rows.filter(el=>el.dataset.score==='ok').length;
 const missed=ids.filter((id,i)=>rows[i].dataset.score==='redo');
 $('summaryScore').textContent='独立完成 '+ok+' / '+ids.length+'　待重练 '+missed.length+'　未核对 '+(ids.length-ok-missed.length);
 $('mistakes').innerHTML=missed.map(id=>{let i=units.findIndex(u=>u[6].includes(id));return btn('重练 '+id,'q-'+i+'-'+units[i][6].indexOf(id))}).join('');
 if(ok+missed.length===ids.length){clearInterval(timer);state.quickDeadline=shortEnd=0;$('clock').disabled=true;$('clock').textContent='已核对'}
 }
 rows.forEach((el,n)=>{
 const id=ids[n],field=document.createElement('nav');
 if(state.quick[id])el.dataset.score=state.quick[id];
 el.append(field);
 for(const [k,label] of [['ok','独立完成'],['redo','需要重练']]){
 const b=document.createElement('button');b.textContent=label;
 b.classList.toggle('go',state.quick[id]===k);b.setAttribute('aria-pressed',String(state.quick[id]===k));
 b.onclick=()=>{
 if(!page.contains(b))return;
 state.quick[id]=el.dataset.score=k;field.querySelectorAll('button').forEach(t=>{t.classList.toggle('go',t===b);t.setAttribute('aria-pressed',String(t===b))});
 if(k==='redo'){state.practiceAgain[id]=1;delete state.done[id]}else delete state.practiceAgain[id];update();save()
 };field.append(b)
 }
 });update();restoreTimer()
}

// ---- exercises ----
function chapterNext(i){
 const order=courseOrder(),next=order[order.indexOf(i)+1];
 return next===undefined?btn('闭卷小测','exam'):btn('下一章 →','v-'+next+'-0');
}
function tabs(i){
 return '<nav class="unitTabs">'+btn('本章视频','v-'+i+'-0')+btn('本章例题','q-'+i+'-0')+btn('公式自测','f-'+i)+chapterNext(i)+'</nav>';
}
function mark(id){
 if(state.done[id]){delete state.done[id];state.practiceAgain[id]=1}
 else{state.done[id]=1;delete state.practiceAgain[id]}
 save();retryLabel(id);
}
function showTools(i,id) {
 const nav=page.querySelector('nav');
 const relevant=toolsFor(id?[id]:units[i][6]);
 if(relevant)nav.insertAdjacentHTML('beforeend',relevant);
 const old=id?guide.oldIds.findIndex(ids=>ids.includes(id)):guide.oldChapters[i];
 if(old>=0)nav.insertAdjacentHTML('beforeend','<button data-lab="'+old+'">同类演示 · '+guide.oldTools[old]+'</button>');
}
function addQuickVideo(i,j){
 const u=units[i],id=u[6][j],m=u[10][j];
 page.querySelector('nav').insertAdjacentHTML('beforeend',btn('本题视频','v-'+i+'-'+m));
 const [url,period,note,chapter]=segments[id];
 const clip=document.createElement('section');clip.className='clipLink';
 clip.innerHTML='<div><b>逐题片段　'+esc(period)+'</b><small>'+esc(chapter)+'</small><p>'+esc(note)+'</p></div>'+actionVideo(url);
 $('gateBox').before(clip);
 $('done').insertAdjacentHTML('afterend','<button id="again"></button>');
 $('again').onclick=()=>toggleRetry(id);retryLabel(id);showTools(i,id);
}
function readAll(expanded=false,open=false){
 const pos=window.scrollY;
 page.innerHTML='<small>'+guide.title+'　/　例题与变式</small><h1>连续详解</h1><nav><button id="oneEach" aria-pressed="'+!expanded+'">每组一道</button><button id="withVariants" aria-pressed="'+expanded+'">连同全部变式</button><button id="showAll">展开全部讲解</button><button id="hideAll">收起答案</button></nav>'+
 '<p>每组默认显示首题。点「连同全部变式」可读 '+Object.values(cards).reduce((n,c)=>n+c.q.length,0)+' 道题。先想，再展开一步或完整解法。</p>'+
 '<nav>'+courseOrder().map(i=>'<button data-quick-unit="'+i+'">'+units[i][0]+'</button>').join('')+'</nav>'+
 courseOrder().map(i=>{
  const u=units[i];
  return '<h2 id="unit'+i+'">'+u[0]+'</h2>'+viva(u)+u[6].map((k,j)=>'<h3>'+k+'　'+cards[k].name+'</h3>'+cards[k].pics+
   (expanded?cards[k].q:[cards[k].q[0]]).map(q=>question(q)).join('')+btn('分步练习','q-'+i+'-'+j)).join('');
 }).join('')+'<nav><button id="allTop">回到目录</button>'+btn('回到课程','home')+'</nav>';
 $('oneEach').onclick=()=>{readAll(false);pageFooter()};
 $('withVariants').onclick=()=>{readAll(true);pageFooter()};
 $('showAll').onclick=()=>page.querySelectorAll('article details:last-child').forEach(d=>d.open=true);
 $('hideAll').onclick=()=>page.querySelectorAll('details').forEach(d=>d.open=false);
 $('allTop').onclick=()=>window.scrollTo(0,0);
 page.querySelectorAll('[data-quick-unit]').forEach(b=>b.onclick=()=>$('unit'+b.dataset.quickUnit).scrollIntoView?.());
 if(open)$('showAll').click();
 window.scrollTo(0,0);
}
function all(){readAll(false)}

// ---- nav ----
// Keep the live exercise DOM when following a cross-reference. No text is
// serialized from the student. A wrong answer, open step, film cue and draft
// all survive a detour; the old reading route IDs remain valid bookmarks.
function updateLocation(r){
  if(r!=='home'&&r!=='backup'){
    if(r.startsWith('v-')&&lessonNum.has(r.slice(2)))state.lesson=r.slice(2);
    if(state.last!==r){state.last=r;save()}
  }
  const hash=r.startsWith('v-')&&lessonNum.has(r.slice(2))?'learn-'+lessonNum.get(r.slice(2)):r;
  if(location.hash!=='#'+hash&&!(r==='home'&&location.hash==='#original-practice')){
    try{history.replaceState(history.state,'','#'+hash)}catch{}
  }
  document.querySelectorAll('header [data-nav]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.nav===r||r.startsWith('v-')&&b.dataset.nav==='catalog'));
  });
  const h=page.querySelector('h1')?.textContent;
  document.title=(!h||h===guide.title?guide.title+' · 期末速通':h+' · '+guide.title);
}
function stash(){
 const fragment=document.createDocumentFragment(),y=window.scrollY;
 const anchor=page.contains(document.activeElement)?document.activeElement:null;
 const scrolls=[...page.querySelectorAll('.scroll,.stepEq,.math,.table-wrap')].filter(e=>e.scrollLeft).map(e=>[e,e.scrollLeft]);
 const record=here==='exam'?state.quick:state.paper[here];
 const snap={route:here,fragment,y,scrolls,anchor,onlyRetry,shortEnd,refresh:page.refreshPaper,
   record,revision:record&&JSON.stringify(record)};
 fragment.append(...page.childNodes);
 if(trail.length>=5)trail.shift();
 trail.push(snap);
}
function comeBack(){
 if(!trail.length){home();return}
 clearInterval(timer);
 const snap=trail.pop();
 const current=snap.route==='exam'?state.quick:state.paper[snap.route];
 if(snap.record&&(snap.record!==current||snap.revision!==JSON.stringify(current)||
    (snap.route==='exam'&&snap.shortEnd!==state.quickDeadline))){
   goto(snap.route,{replace:true});window.scrollTo(0,snap.y);return;
 }
 here=snap.route;onlyRetry=snap.onlyRetry;shortEnd=snap.shortEnd;page.refreshPaper=snap.refresh;
 page.replaceChildren(snap.fragment);
 if(!trail.length)$('fromVid')?.remove();
 if(here.startsWith('q-')){
   const [k,i,j]=here.split('-');retryLabel(units[+i][6][+j]);
 }
 if(here==='retry'){goto('retry',{replace:true});return}
 if(here==='plan' || ['catalog','practice','formula'].includes(here)){
   const find=$('findCourse')?.value;
   if(here==='plan')planPage();else selectPage(here);
   if(find&&$('findCourse')){$('findCourse').value=find;$('findCourse').dispatchEvent(new Event('input'))}
   pageFooter();
 }
 if(here==='mock'||here==='short')page.refreshPaper();
 restoreTimer();updateLocation(here);
 snap.anchor?.focus({preventScroll:true});
 for(const [node,x]of snap.scrolls)node.scrollLeft=x;
 window.scrollTo(0,snap.y);
}
function pageFooter(){
 if(trail.length){
   const prior=trail[trail.length-1].route;
   const label=({exam:'小测',focus:'考前十练',f:'公式卡',q:'原题',v:'刚才的课',mock:'整卷',short:'精简卷',plan:'每日安排',catalog:'选集',all:'连续详解',lab:'互动演示',tools:'互动演示',retry:'重练清单',practice:'逐题练习',bonus:'综合加练'})[prior.split('-')[0]]||'上一页';
   page.insertAdjacentHTML('afterbegin','<button id="fromVid" type="button" onclick="comeBack()">← 回到'+label+'</button>');
 }
 page.insertAdjacentHTML('beforeend','<footer><small>'+(backup?'本课当前没有写入本机，请及时保留记录。':'进度只保存在当前应用或浏览器。视频需联网，讲义与练习可离线使用。')+'</small><nav>'+btn('课程首页','home')+btn('重练清单','retry')+btn('进度','backup')+'</nav></footer>');
}
function goto(input,opts={}){
 const r=resolve(input);
 if(here&&input==='home'&&!opts.keepQuick&&(state.quickDeadline||Object.keys(state.quick).length))clearQuick();
 const [key,x,y]=r.split('-'),i=+x||0,j=+y||0,old=here.split('-')[0];
 if(!opts.top&&!opts.replace&&r!=='home'&&trail.length&&trail[trail.length-1].route===r&&r!==here){comeBack();return}
 clearInterval(timer);
 if(r==='home'||opts.top){trail.length=0}
 else if(!opts.replace&&here&&r!==here&&here!=='home'&&(
    (key!==old && ['q','f','v','focus','exam','mock','short','bonus','all','catalog','plan','tools','retry','practice','formula'].includes(old))||
    (key==='lab'&&old!=='lab')
  ))stash();
 if(old==='v'&&key==='v'&&here!==r&&trail.length&&trail[trail.length-1].route.startsWith('v-'))trail.pop();
 page.replaceChildren();page.refreshPaper=null;shortEnd=0;onlyRetry=false;here=r;
 if(key==='v')lesson(i,j);
 else if(key==='plan')planPage();
 else if(key==='check')checkPage();
 else if(['catalog','practice','formula'].includes(key))selectPage(key);
 else if(key==='tools')toolsPage();
 else if(key==='lab')openLabPage(i,y);
 else if(key==='q'){practice(i,j);addQuickVideo(i,j)}
 else if(key==='f'){formula(i);showTools(i)}
 else if(key==='all')all();
 else if(key==='focus')priorityPage();
 else if(key==='bonus')bonusPage();
 else if(key==='exam'){exam();examReview(testIds)}
 else if(key==='retry')retryPage();
 else if(key==='mock'||key==='short')renderPaper(key);
 else if(key==='backup')backupPage();
 else overview();
 if($('padBili'))window.prepareStudyVideo?.($('padBili'));
 pageFooter();updateLocation(r);window.scrollTo(0,0);
}
window.babylonReaderBack=()=>{
 const dialog=document.querySelector('dialog[open]');
 if(dialog){dialog.close();return true}
 if($('paperConfirm')&&!$('paperConfirm').hidden){$('paperConfirm').hidden=true;return true}
 if(trail.length){comeBack();return true}
 if(here==='home')return false;
 home();return true;
};
window.addEventListener('hashchange',()=>{const dest=resolve(location.hash.slice(1));if(dest!==here)goto(dest,{top:true})});
document.querySelectorAll('header [data-nav]').forEach(b=>b.onclick=()=>goto(b.dataset.nav,{top:true}));
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!event.defaultPrevented&&window.babylonReaderBack()){event.preventDefault();event.stopImmediatePropagation()}
});
initState();goto(location.hash.slice(1)||'home');
