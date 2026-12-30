// In-memory DOM tests only. Load the packaged local scripts, never a video or remote script.
const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const folder = path.resolve(__dirname, '../assets/emstudy');
const read = name => fs.readFileSync(path.join(folder, name), 'utf8');
const source = read('index.html').replace(/<script src="(open-video|reader|zoom)\.js"><\/script>/g,
  (_, name) => '<script>' + read(name + '.js') + '</script>');
const errors=[],stats={};
function open(hash='',isFile=true,mem={}){
 const v=new VirtualConsole();
 v.on('jsdomError',e=>errors.push(e.message.slice(0,157)));
 v.on('error',e=>errors.push(String(e).slice(0,150)));
 // 不启用外部资源。DOM 测试只构造链接，绝不发起播放。
 const setup={url:'https://example.org/HIT-StudyHub/assets/emstudy/index.html'+hash,runScripts:'dangerously',virtualConsole:v,beforeParse(w){
  w.scrollTo=()=>{};w.scrollBy=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){this.dataset.scrolled='1'};
  w.matchMedia=q=>({media:q,matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.CSS={escape:s=>s.replace(/[^a-z0-9_-]/gi,x=>'\\'+x)};
  for(const [k,m]of Object.entries(mem))w.localStorage.setItem(k,m);
 }};
 const w=new JSDOM(source,setup).window, d=w.document, s=q=>d.querySelector(q), all=q=>[...d.querySelectorAll(q)], el=id=>d.getElementById(id),hub=el('padHub'),data=JSON.parse(el('padData').textContent);
 const testClick=q=>{const b=typeof q==='string'?s(q):q;assert.ok(b,'missing '+q);b.click();if(errors.length)throw Error(JSON.stringify(errors.slice(0,4)))};
 if(errors.length)throw Error(JSON.stringify(errors.slice(0,4)));
 return {w,d,s,el,hub,all,data,testClick};
}
const sig=q=>Object.fromEntries([...q.entries()]);
const settle=()=>new Promise(r=>setImmediate(r));
async function testRun(){
 const {w,d,s,el,hub,all,data,testClick:click}=open();
 assert.ok(!hub.hidden);assert.equal(all('iframe').length,0);
 assert.equal(all('.s-grid[data-subject]').length,7);assert.ok(el('layout').hasAttribute('inert'));
 const known={F:['0','较易','b02'],T:['25','中等','t06'],D:['25','中等','d03'],W:['10','较易','a01'],I:['25','偏难','i01'],S:['15','偏难','s05'],K:['0','较易','x02']};
 const check=(key,i,skip=false)=>{
  const u=data.items[key],o=u.clips[i];assert.ok(!hub.hidden);
  assert.equal(el('padClipName').textContent,o.name);
  assert.equal(el('padPick').value,key);
  assert.equal(el('padStop').textContent,o.end===o.len?'看到完':'看到 '+[Math.floor(o.end/60),o.end%60].map(i=>String(i).padStart(2,'0')).join(':')+' 停');
  assert.equal(!!el('padCue'),o.end!==o.len);
  assert.equal(all('iframe').length,0);
  const url=new URL(el('padBili').href);
  assert.equal(url.hostname,'www.bilibili.com');assert.equal(url.protocol,'https:');
  assert.ok(url.pathname.includes(o.bvid));assert.equal(+url.searchParams.get('p'),o.p);
  assert.equal(+url.searchParams.get('t'),skip?2183:o.start);
  assert.equal(el('padBili').href,skip?data.skip:o.link);
  assert.equal(el('padBili').target,'_blank');
  assert.ok(s('#bbExport').getAttribute('href').includes('em-161.pdf'));
  assert.ok(s('#bbSimple').href.endsWith('emstudy/plain.html'));
  assert.equal(s('#padHub [aria-current="step"]').dataset.ix,String(i));
  assert.ok(s('.s-meta').textContent.includes(u.level));
  assert.ok(s('.s-meta').textContent.includes(u.estimate)||u.share===0);
  assert.equal(all('#padMainList button').length,u.mainLen);
  assert.equal(all('#padExtra button').length,u.clips.length-u.mainLen);
 };
 const homeVideo=(k)=>'.s-grid[data-subject="'+k+'"] .s-watch';
 const go=(i)=>'#padHub [data-do="video"][data-ix="'+i+'"]';
 let total=0,entries=0,main=0,over=0;
 for(const key of data.order){
  const o=data.items[key],row=s('[data-subject="'+key+'"]'),[percentage,level,id]=known[key];
  assert.ok(row.textContent.includes(level)&&row.textContent.includes(o.name));
  assert.equal(o.first,id);assert.equal(String(o.share),percentage);
  if(o.share)assert.ok(row.textContent.includes(percentage+'%'));
  else assert.ok(row.textContent.includes('暂不单列'));
  click(homeVideo(key));check(key,0);
  for(let j=0;j<o.mainLen-1;j++){click('#padHub [data-do="next"]');check(key,j+1)}
  for(let j=0;j<o.clips.length;j++){
   click(go(j));check(key,j);total++;if(o.share&&j<o.mainLen)main++;if(o.clips[j].end===o.clips[j].len)over++;
  }
  click('#padHub [data-do="backmain"]');check(key,0);
  for(let t=0;t<o.syllabus.length;t++){
   const node=all('#padUnits button')[t];assert.ok(node.textContent.includes(o.syllabus[t].title));click(node);check(key,o.syllabus[t].entry-1);entries++;
  }
  click('[data-do="home"]');assert.equal(all('iframe').length,0);
  click('.s-grid[data-subject="'+key+'"] .s-target');
  assert.ok(hub.hidden);assert.equal(el('position').value,id);
  assert.ok(!el('layout').hasAttribute('inert'));
  assert.equal(el('exam').getAttribute('aria-pressed'),'true');
  assert.equal(all('details.solution[open],details.hint[open],details.explain[open]').length,0);
  const q=el(id);assert.ok(!q.closest('.bookgroup').hidden);
  const help=q.querySelector('details.explain');if(help){click(help.querySelector('summary'));assert.ok(help.open)}
  const ans=q.querySelector('details.solution');
  if(ans){click(ans.querySelector('summary'));assert.ok(ans.open);click(ans.querySelector('summary'));assert.ok(!ans.open)}
  click('#printfile');click('.s-grid[data-subject="'+key+'"] .s-ch');
  assert.equal(el('position').value,o.firstId);assert.equal(el('exam').getAttribute('aria-pressed'),'false');
  assert.ok(all('#'+o.firstId+' details.explain[open]').length>0);
  click('#printfile');
 }
 stats.sections=data.order.length;stats.clips=total;stats.full=over;stats.core=main;stats.syllabus=entries;
 assert.equal(total,65);assert.equal(over,48);assert.equal(main,15);assert.equal(entries,26);
 click(homeVideo('T'));click('[data-do="next"]');check('T',1);
 click('[data-do="skip"]');check('T',1,true);
 click('[data-do="home"]');click('.s-hero [data-do="video"]');check('T',1,true);
 click('[data-do="noskip"]');check('T',1);click('[data-do="prev"]');check('T',0);
 el('padPick').value='S';el('padPick').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.equal(el('padPick').value,'S');
 click('[data-do="home"]');click('[data-subject="D"] .s-target');
 let c=0;
 for(const [key,[k,i]]of Object.entries(data.byTopic)){
  click('#'+key+' .padWatch');check(k,i);
  click('.s-bar [data-do="keep"]');
  assert.equal(el('position').value,key);
  assert.equal(all('iframe').length,0);assert.ok(hub.hidden);
  c++;
 }
 stats.topicReturns=c;assert.equal(c,62);
 click('#h24 .padWatch');assert.ok(el('padBasis').open);
 assert.equal(el('padBasis').dataset.scrolled,'1');await settle();w.close();
}
async function testDeep(){
 let x=open('#i03');assert.ok(x.hub.hidden&&x.el('position').value==='i03');await settle();x.w.close();
 x=open('#S-4');assert.equal(x.el('padPick').value,'S');assert.equal(+new URL(x.el('padBili').href).searchParams.get('t'),1350);await settle();x.w.close();
 x=open('#T-2-2183');assert.equal(+new URL(x.el('padBili').href).searchParams.get('t'),2183);await settle();x.w.close();
 x=open('',false,{'em-tablet.video.22EE31002.v1':JSON.stringify({active:'D',chapters:{D:2}}),'em-tablet.reader.22EE31002.v1':JSON.stringify({last:'w99',returnTo:{},testing:false})});
 assert.ok(x.s('.s-hero h1').textContent.includes('直流机计算题'));
 x.testClick('.s-hero [data-do="video"]');assert.equal(x.el('padPick').value,'D');await settle();x.w.close();
 x=open('#quiz-t06');assert.ok(x.hub.hidden&&x.el('position').value==='t06');assert.equal(x.el('exam').getAttribute('aria-pressed'),'true');assert.ok(x.w.babylonReaderBack());assert.equal(x.w.babylonReaderBack(),false);await settle();x.w.close();
 stats.deepLinks=true;stats.resume=true;
}

test('seven chapters, every video link, score estimates, all exercises and resume', async () => {
  await testRun();
  await testDeep();
  await settle();
  assert.deepEqual(errors, []);
  assert.equal(stats.topicReturns, 62);
  assert.equal(stats.clips, 65);
});

test('device routing preserves all 128 static video links and the P5 timestamp', async () => {
  const variants = [
    ['Windows NT 10.0', 'Win32', 10, 'desktop'],
    ['Macintosh', 'MacIntel', 0, 'desktop'],
    ['iPhone', 'iPhone', 5, 'apple'],
    ['Macintosh', 'MacIntel', 5, 'apple'],
    ['Android 16; iQOO', 'Linux armv8l', 5, 'intent'],
    ['Android 15; SM-X820', 'Linux armv8l', 10, 'intent'],
    ['X11; Linux x86_64', 'Linux armv8l', 10, 'intent'],
    ['Android 15; SM-X820 BabylonAndroid/1.9', 'Linux armv8l', 10, 'native']
  ];
  const plain = read('plain.html');
  const videos = plain.match(/<a [^>]*href="https:\/\/www\.bilibili\.com\/video\/[^"]+"[^>]*>/g);
  assert.equal(videos.length,128);
  assert.ok(plain.includes('<script src="open-video.js"></script>'));
  function setDevice(w,ua,platform,touch){
    for(const [key,value] of Object.entries({userAgent:ua,platform,maxTouchPoints:touch}))
      Object.defineProperty(w.navigator,key,{value,configurable:true});
  }
  function verify(a,web,mode){
    if(mode==='intent'){
      const url=new URL(web);
      const bvid=url.pathname.match(/^\/video\/(BV[a-zA-Z0-9]{10})\/?$/)[1];
      const page=Math.max(1,Number.parseInt(url.searchParams.get('p')||'1',10)||1);
      const start=Math.max(0,Number.parseInt(url.searchParams.get('t')||'0',10)||0);
      const deep='bilibili://video/'+bvid+'?page='+(page-1)+'&start_progress='+(start*1000);
      assert.equal(a.href,'intent:'+deep.slice('bilibili:'.length)+
        '#Intent;scheme=bilibili;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url='+encodeURIComponent(web)+';end');
    }else assert.equal(a.href,web);
    assert.equal(a.target,mode==='native'?'':mode==='desktop'?'_blank':'_top');
  }
  for(const [ua,platform,touch,mode] of variants){
    const w=new JSDOM(videos.join('</a>')+'</a>',{runScripts:'outside-only'}).window;
    const links=[...w.document.links], original=links.map(a=>a.href);
    setDevice(w,ua,platform,touch);
    w.eval(read('open-video.js'));
    links.forEach((a,i)=>verify(a,original[i],mode));
    assert.equal(w.location.href,'about:blank');
    w.close();
  }
  const x=open('#T-2-2183');
  const web=x.el('padBili').href;
  setDevice(x.w,...variants[5].slice(0,3));
  x.w.eval(read('open-video.js'));
  verify(x.el('padBili'),web,'intent');
  assert.ok(x.el('padBili').href.includes('page=4&start_progress=2183000'));
  assert.equal(x.el('padWeb').href,web);
  assert.equal(x.el('padWeb').hidden,false);
  x.testClick('[data-do="noskip"]');
  verify(x.el('padBili'),x.el('padWeb').href,'intent');
  assert.notEqual(x.el('padWeb').href,web);
  assert.equal(x.d.querySelectorAll('iframe').length,0);
  await settle();x.w.close();
});

test('power study: all videos, example gates, formula cards and closed exam', () => {
let html=read('../psstudy/index.html').replace('<script src="../emstudy/open-video.js"></script>',()=>'<script>'+read('open-video.js')+'</script>')
const errors=[],v=new VirtualConsole();v.on('jsdomError',e=>errors.push(e.message))
const w=new JSDOM(html,{url:'https://example.org/assets/psstudy/index.html',runScripts:'dangerously',virtualConsole:v,beforeParse(w){w.scrollTo=()=>{}}}).window
const d=w.document
assert.equal(errors.length,0,errors.join())
let q=0,t=0,n=0
for(let i=0;i<6;i++){
let u=w.eval('units['+i+']')
for(let j=0;j<u[7].length+u[8].length;j++){w.goto('v-'+i+'-'+j);let a=d.querySelector('#padBili');assert.equal(a.target,'_blank');assert.ok(a.href.includes('?p='+[...u[7],...u[8]][j][1]+'&t=0'));n++}
for(let j=0;j<u[6].length;j++){w.goto('q-'+i+'-'+j);d.querySelector('.row').click();assert.ok(d.querySelector('#why').textContent);for(const item of d.querySelectorAll('article'))assert.ok(item.querySelector('.note').textContent.trim());q+=d.querySelectorAll('article').length;assert.doesNotMatch(d.querySelector('#page').textContent,/undefined|\[object Object\]|NaN|\[\[ANCHOR/)}
w.goto('f-'+i);t+=d.querySelectorAll('math').length;assert.ok(d.querySelector('math'))}
w.goto('exam');assert.equal(d.querySelectorAll('article').length,6);w.start();w.goto('all');assert.equal(d.querySelectorAll('article').length,23);assert.equal(d.querySelectorAll('img').length,5);assert.equal(errors.length,0,errors.join())
w.goto('focus');
assert.match(d.querySelector('#page').textContent,/22EE31004/);
assert.match(d.querySelector('#page').textContent,/深圳校区/);
assert.match(d.querySelector('article').textContent,/PQ 分解/);
assert.equal(d.querySelectorAll('article').length,10);
for (const a of d.querySelectorAll('article')) assert.equal(a.querySelectorAll('details:not([open])').length,2);
w.rateFocus(0,2);w.chooseFocus(3);
assert.equal(d.querySelectorAll('article:not([hidden])').length,1);
w.rateFocus(0,1);
assert.equal(d.querySelectorAll('article:not([hidden])').length,0);
w.chooseFocus(0);
assert.deepEqual([q,t,n],[65,71,30]);w.close()
});

const loadIndependentCourse = dir => read('../'+dir+'/index.html')
  .replace(/<script src="([^"]+\.js)"([^>]*)><\/script>/g, (_,name,attrs) =>
    '<script'+attrs+'>'+read('../'+dir+'/'+name)+'</script>')

for(const [course,chapters,count,figs,answers,math] of [['tmstudy',5,22,6,62,91],['phstudy',4,31,2,89,175]])
test(course + ' study: all videos, example gates, formula cards and closed exam', () => {
let html=loadIndependentCourse(course)
const errors=[],v=new VirtualConsole();v.on('jsdomError',e=>errors.push(e.message))
const w=new JSDOM(html,{url:'https://example.org/assets/'+course+'/index.html',runScripts:'dangerously',virtualConsole:v,beforeParse(w){w.scrollTo=()=>{}}}).window
const d=w.document
assert.equal(errors.length,0,errors.join())
assert.equal(d.querySelectorAll('#quick button').length,9);
for(const button of d.querySelectorAll('#quick button')){
  button.click();assert.ok(d.querySelector('#why'));w.goto('home');
}
if(course==='phstudy'){
  w.goto('bonus');
  [...d.querySelectorAll('button')].find(a=>a.textContent==='薄透镜视频').click();
  assert.match(d.querySelector('#padBili').href,/BV1334y1d769/);
}
let q=0,t=0,n=0
for(let i=0;i<chapters;i++){
let u=w.eval('units['+i+']')
const videos=[...u[7],...u[8]], slots=w.eval('guide.videoSlots?.['+i+']')||videos.map((_,j)=>j)
assert.deepEqual(Array.from(slots).sort((a,b)=>a-b),Array.from({length:videos.length},(_,j)=>j))
const windows=w.eval('guide.windows||{}')
for(const [pos,[bv,p,duration]] of videos.entries()){
  const j=slots[pos],code=i+'-'+j
  w.goto('v-'+code)
  const a=d.querySelector('#padBili'), [start,end]=windows[code]||[0,duration]
  assert.ok(0<=start && start<end && end<=duration)
  assert.equal(a.target,'_blank')
  assert.equal(a.href,'https://www.bilibili.com/video/'+bv+'/?p='+p+'&t='+start)
  const label=d.querySelector('.watch strong').textContent
  const stop=end===duration?'看到完':'看到 '+[Math.floor(end/60),end%60].map(q=>String(q).padStart(2,'0')).join(':')+' 停'
  assert.ok(label.includes(stop),label)
  n++
}
for(let j=0;j<u[6].length;j++){w.goto('q-'+i+'-'+j);d.querySelector('.row').click();assert.ok(d.querySelector('#why').textContent);for(const item of d.querySelectorAll('article'))assert.ok(item.querySelector('.note').textContent.trim());q+=d.querySelectorAll('article').length;assert.doesNotMatch(d.querySelector('#page').textContent,/undefined|\[object Object\]|NaN|\[\[ANCHOR/)}
w.goto('f-'+i);t+=d.querySelectorAll('math').length;assert.ok(d.querySelector('math'))}
w.goto('exam');assert.equal(d.querySelectorAll('article').length,6);w.start();w.goto('all');assert.equal(d.querySelectorAll('article').length,count);assert.equal(d.querySelectorAll('figure img').length,figs);assert.equal(errors.length,0,errors.join())
w.goto('focus');
assert.equal(d.querySelectorAll('article').length,10);
for(const a of d.querySelectorAll('article'))assert.equal(a.querySelectorAll('details:not([open])').length,2);
w.assess(0,2);w.filterDrills();
assert.equal(d.querySelectorAll('article:not([hidden])').length,1);
assert.deepEqual([q,t],[answers,math]);assert.ok(n>0);
assert.equal(errors.length,0,errors.join());w.close()
});

for(const [course,number] of [['ps',9],['tm',5],['ph',5],['em',7]]){
  test(course+' interactive labs and study loop',()=>{
    const errors=[],v=new VirtualConsole();v.on('jsdomError',e=>errors.push(e.message));
    let html=course==='tm'||course==='ph' ? loadIndependentCourse(course+'study') : read('../'+course+'study/index.html').replace(/<script src="(?:\.\.\/emstudy\/)?([^"]+\.js)"([^>]*)><\/script>/g,(_,name,attrs)=>'<script'+attrs+'>'+read(name)+'</script>');
    const w=new JSDOM(html,{url:'https://example.org/assets/'+course+'study/index.html',runScripts:'dangerously',virtualConsole:v,beforeParse(w){
      w.scrollTo=()=>{};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
      w.HTMLDialogElement.prototype.close=function(){this.open=false};
    }}).window;
    const q=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s));
    assert.equal(errors.length,0,errors.join());
    q('[data-lab]').click();
    assert.equal(all('#studyLab [data-mode]').length,number);
    for(const m of all('#studyLab [data-mode]')){
      m.click();
      const x=q('#studyLab input');
      for(const value of [x.min,x.max]){
        x.value=value;x.dispatchEvent(new w.Event('input',{bubbles:true}));
        assert.doesNotMatch(q('#studyLab').innerHTML,/NaN|Infinity|undefined/);
        assert.ok(q('#studyLab svg circle'));
      }
    }
    q('#studyLab [data-close]').click();
    if(course!=='em'){
      w.goto('f-0');q('#page button[onclick*="quiz-target"]').click();
      const formula=q('.quiz-target');formula.click();assert.ok(formula.classList.contains('on'));
      w.goto('q-0-0');
      const first=q('article details:last-child');first.open=true;first.querySelector('nav button').click();
      assert.ok(!first.querySelector('[data-part]').hidden);assert.ok(first.querySelector('.note').hidden);
      all('#page button').find(t=>t.textContent==='本题视频').click();
      q('#fromVid').click();assert.ok(q('article details:last-child').open);
      q('#again').click();w.goto('home');assert.match(q('#page').textContent,/例题重练/);
      w.goto('exam');assert.equal(all('article').length,6);
      q('article nav button:last-child').click();assert.match(q('#summaryScore').textContent,/待重练 1/);
    }
    assert.equal(errors.length,0,errors.join());w.close();
  });
}


test('power tablet: group video sequence, intervals, progress and old course links', () => {
  const errors = [];
  const html = read('../psstudy/index.html').replace('<script src="../emstudy/open-video.js"></script>',
    () => '<script>' + read('open-video.js') + '</script>');
  const v = new VirtualConsole();
  v.on('jsdomError', e => errors.push(e.message));
  const w = new JSDOM(html, {
    url: 'https://example.org/assets/psstudy/index.html#rush',
    runScripts: 'dangerously', virtualConsole: v, beforeParse(w) { w.scrollTo = () => {}; }
  }).window;
  try {
    const d = w.document;
    const tracks = w.eval('rushData');
    assert.equal(tracks.length, 18);
    assert.equal(w.eval('rushTotals().total'), 10682);
    assert.equal(new Set(tracks.map(x => x.g)).size, 6);
    tracks.forEach((t, i) => {
      w.goto('rush-' + i);
      const url = new URL(d.querySelector('#padBili').href);
      assert.equal(url.hostname, 'www.bilibili.com');
      assert.equal(url.pathname, '/video/' + t.bv + '/');
      assert.equal(+url.searchParams.get('p'), t.p);
      assert.equal(+url.searchParams.get('t'), t.fromSec);
      assert.ok(t.toSec > t.fromSec);
      assert.equal(d.querySelector('#rushRange').textContent.includes('看到完'), t.full);
      assert.ok(d.querySelector('#rushPractice [data-ex]'));
    });
    w.goto('rush-1');
    d.querySelector('#rushNext').click();
    assert.ok(d.querySelector('[data-ex="c3"]'));
    assert.equal(w.eval('rushTotals().n'), 1);
    assert.equal(w.eval('Object.keys(state.seen).length'), 0);
    w.goto('home');
    d.querySelector('#psFast').click();
    assert.equal(w.eval('here'), 'rush-2');
    assert.equal(errors.length, 0, errors.join());
  } finally { w.close(); }
});

test('appearance follows Android, honors overrides, and updates embedded exercises in place', async () => {
  const assets = path.resolve(folder, '..');
  const source = fs.readFileSync(path.join(assets, 'appearance.js'), 'utf8');
  const html = fs.readFileSync(path.join(assets, 'psstudy/index.html'), 'utf8');
  const child = JSON.parse(html.split('f.srcdoc=')[1].split(';if(!d.open)')[0]);
  for (const doc of [html,child,read('index.html'),read('plain.html'),
    ...['ph','tm'].map(id=>fs.readFileSync(path.join(assets,id+'study','index.html'),'utf8'))]) {
    assert.ok(doc.includes('id="bbNight"') && doc.includes('src="../appearance.js"'));
  }
  const dom = new JSDOM(html, { url:'https://example.org/assets/psstudy/index.html', runScripts:'outside-only' });
  const w = dom.window;
  try {
    w.eval(source);
    const frame = w.document.querySelector('#psMockDialog iframe').contentWindow;
    frame.document.open();
    frame.document.write(child);
    frame.document.close();
    frame.eval(source);
    await settle();
    const picker = w.document.querySelector('header [data-bb-appearance] select');
    const article = frame.document.querySelector('article');
    const check = dark => {
      for (const page of [w,frame]) {
        assert.equal(page.document.documentElement.dataset.bbTheme, dark?'dark':'light');
        assert.equal(page.document.getElementById('bbNight').media, dark?'screen':'not all');
      }
      assert.ok(article && article === frame.document.querySelector('article'));
    };
    const select = value => {
      picker.value = value;
      picker.dispatchEvent(new w.Event('change'));
    };
    w.BabylonAppearance.systemNight(true);
    check(true);
    select('light');
    check(false);
    w.BabylonAppearance.systemNight(false);
    select('dark');
    check(true);
    w.BabylonAppearance.systemNight(false);
    check(true);
    select('system');
    check(false);
    w.BabylonAppearance.systemNight(true);
    check(true);
  } finally { w.close(); }
});

test('power systems beginner route covers seven stages, preserves existing study history and links all mock items', () => {
  const html = fs.readFileSync(path.resolve(folder,'../psstudy/index.html'),'utf8');
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError',e=>errors.push(e.message));
  const dom = new JSDOM(html, { url:'https://example.org/assets/psstudy/index.html#learn',
    runScripts:'dangerously', virtualConsole:console, beforeParse(w){
      w.scrollTo=()=>{};
      w.localStorage.setItem('ps.2026.v1',JSON.stringify({rushAt:4,last:'q-2-0',seen:{old:1},done:{E01:1},speed:1.5}));
    }});
  const w=dom.window,d=w.document,q=s=>d.querySelector(s);
  try {
    const entries=Array.from(w.eval('pathLessons')),linked=new Set();
    const nested=JSON.parse(html.split('f.srcdoc=')[1].split(';if(!d.open)')[0]);
    const expected=new Set(Array.from(nested.matchAll(/"id":\s*"([csp]\d+)"/g),m=>m[1]));
    assert.equal(expected.size,49);
    assert.equal(entries.length,30);
    assert.equal(w.eval('pathStats().total'),19970);
    assert.equal(new Set(entries.map(t=>t.g)).size,7);
    assert.equal(new Set(entries.map(t=>t.code)).size,30);
    assert.deepEqual(Array.from(w.eval('pathDays.flatMap(d=>d.slots).filter(a=>a[3]).flatMap(a=>Array.from({length:a[4]-a[3]+1},(_,j)=>a[3]+j))')),entries.map(t=>t.n));
    for(const t of entries){
      assert.equal(q('h1').textContent,t.title);
      const url=new URL(q('#padBili').href);
      assert.equal(url.hostname,'www.bilibili.com');
      assert.equal(url.pathname,'/video/'+t.bv+'/');
      assert.equal(+url.searchParams.get('p'),t.p);
      assert.equal(+url.searchParams.get('t'),t.fromSec);
      assert.equal(t.sec,t.toSec-t.fromSec);
      assert.equal(q('#pathRange').textContent.includes('看到完'),t.full);
      assert.equal(q('#pathAnswer').open,false);
      assert.ok(q('#pathAnswer p').textContent.length>10);
      if(t.more)assert.ok(q('.pathMore article'));
      d.querySelectorAll('[data-path-ex]').forEach(el=>linked.add(el.dataset.pathEx));
      if(t.n===1) q('[data-grade="redo"]').click();
      q('#pathNext').click();
    }
    assert.deepEqual(linked,expected);
    assert.equal(w.eval('pathStats().n'),30);
    assert.equal(w.eval('pathStats().ok'),0);
    assert.equal(w.eval('pathStats().redo.length'),1);
    assert.equal(w.eval('here'),'finish');
    w.goto('plan');assert.equal(d.querySelectorAll('.pathSlot').length,12);q('#slotgrid').click();
    w.goto('learn');assert.equal(w.eval('here'),'learn-30');
    w.goto('learn-1');q('[data-grade="ok"]').click();
    assert.equal(w.eval('pathStats().ok'),1);
    assert.equal(w.eval('pathStats().redo.length'),0);
    const state=JSON.parse(w.localStorage.getItem('ps.2026.v1'));
    assert.equal(state.rushAt,4);assert.equal(state.last,'q-2-0');assert.equal(state.speed,1.5);
    assert.deepEqual(state.done,{E01:1});assert.deepEqual(state.seen,{old:1});assert.equal(state.pathBlocks.grid,true);
    w.goto('rush');assert.equal(w.eval('here'),'rush-4');
    w.goto('learn-31');assert.equal(w.eval('here'),'home');
    assert.deepEqual(errors,[]);
  }finally{w.close()}
});
