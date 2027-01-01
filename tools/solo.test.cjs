const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const { JSDOM, VirtualConsole } = require('jsdom')

function reader(k, hash, stored = {}) {
  const root = path.resolve(__dirname, '../assets/'+k+'study')
  const read = f => fs.readFileSync(path.resolve(root,f),'utf8')
  const code = read('index.html').replace(/<script src="([^"]+\.js)"([^>]*)><\/script>/g,
    (_,file,attrs) => '<script'+attrs+'>'+read(file)+'</script>')
  const key = k+'study.2026.v1', foreign = (k==='ph'?'tm':'ph')+'study.2026.v1'
  const errors = []
  const w = new JSDOM(code, {
    url:'https://example.org/assets/'+k+'study/index.html#'+hash, runScripts:'dangerously',
    virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e.message)),
    beforeParse(w){
      w.scrollTo=()=>{}
      w.localStorage.setItem('psstudy.2026.v1','previous')
      w.localStorage.setItem(foreign,'other')
      w.localStorage.setItem(key,typeof stored==='string'?stored:JSON.stringify(stored))
    }
  }).window
  const q = s=>w.document.querySelector(s)
  const all = s=>Array.from(w.document.querySelectorAll(s))
  function close(){
    try {
      assert.deepEqual(errors,[])
      assert.equal(w.localStorage.getItem(foreign),'other')
      assert.equal(w.localStorage.getItem('psstudy.2026.v1'),'previous')
    } finally {w.close()}
  }
  function type(el,text) {
    el.value=text
    el.dispatchEvent(new w.Event('input',{bubbles:true}))
  }
  return {w,q,all,close,type,key,state:()=>JSON.parse(w.localStorage.getItem(key))}
}

for (const [k,count,extra,paper,supp] of [['tm',12,6,8,8],['ph',49,19,19,11]]) {
  test(k+' independent lessons, video targets, progress and every daily activity', () => {
    const id = k==='tm'?'L01':'P01'
    const {w,q,all,close,state} = reader(k,'learn',{done:{[id]:1},seen:{'0-0':1},speed:1.5,drills:{3:2}})
    try {
      assert.equal(state().done[id],1)
      assert.equal(state().drills[3],2)
      assert.equal(state().speed,1.5)
      assert.equal(w.eval('seq.length'),count)
      for(let n=1;n<=count;n++){
        w.goto('learn-'+n)
        assert.equal(w.location.hash,'#learn-'+n)
        assert.equal(q('video,iframe,audio'),null)
        assert.ok(q('.twin .demo') && q('.twin .try'))
        assert.ok(!q('#microSolution').open)
        const [bv,p] = w.eval('lessonVideo(seq['+(n-1)+'])')
        const url = new URL(q('#padBili').href)
        assert.ok(url.pathname.includes(bv))
        assert.equal(Number(url.searchParams.get('p')),p)
        assert.equal(url.searchParams.get('t'),'0')
        assert.match(q('.watch').textContent,/看到完/)
        q('[data-grade="redo"]').click()
        q('#nextLesson').click()
        assert.equal(w.location.hash,n===count?'#practice':'#learn-'+(n+1))
      }
      assert.equal(Object.keys(state().seen).length,count)
      assert.equal(Object.keys(state().micro).length,count)
      const extras=w.eval('Object.keys(guide.extra)')
      assert.equal(extras.length,extra)
      for(const code of extras){
        w.goto('v-'+code)
        assert.match(q('#page').textContent,/看完动笔/)
        assert.equal(q('#nextLesson'),null)
      }
      w.goto('plan')
      const routeButtons=all('.slot nav button')
      assert.ok(routeButtons.length>15)
      for(const b of routeButtons){
        const r=b.getAttribute('onclick').split("'")[1]
        assert.ok(w.validRoute(r),r)
      }
      const slots=w.eval('days')
      const covered=slots.flatMap(s=>s[3]?Array.from({length:s[4]-s[3]+1},(_,i)=>s[3]+i):[])
      assert.equal(new Set(covered).size,count)
      q('.slotDone').click()
      w.goto('bonus')
      assert.equal(all('.ext').length,supp)
      assert.equal(all('.ext details:not([open])').length,2*supp)
      q('.ext nav button').click()
      assert.ok(q('#gateBox'))
      q('#fromVid').click()
      assert.equal(w.location.hash,'#bonus')
      assert.equal(Object.keys(state().days).length,1)
      w.goto('all')
      q('#withVariants').click()
      assert.equal(all('article').length,k==='tm'?62:89)
      assert.equal(all('article details[open]').length,0)
      q('#showAll').click()
      assert.equal(all('article details[open]').length,all('article').length)
      q('#hideAll').click()
      assert.equal(all('article details[open]').length,0)
      w.goto('home')
      assert.doesNotMatch(q('#page').textContent,k==='tm'?/电力系统分析|大学物理/:/电力系统分析|理论力学/)
    }finally{close()}
  })

  test(k+' paper has no solution markup before submission, and preserves drafts and grades across reloads', () => {
    const start=reader(k,'mock')
    const {w,q,all,type,state}=start
    let snapshot
    try {
      assert.equal(all('.examRow').length,paper)
      assert.equal(q('.grading,.score'),null)
      assert.equal(q('#paperClock').textContent,'105:00')
      assert.equal(w.eval('paperRows("mock").reduce((s,p)=>s+p[2],0)'),100)
      const note='<img src=x onerror=alert(1)> & 草稿'
      type(q('.examRow textarea'),note)
      q('.examRow nav button').click()
      q('#timeToggle').click()
      const deadline=state().paper.mock.deadline
      assert.ok(deadline>Date.now())
      w.goto('short')
      assert.equal(q('#paperClock').textContent,'50:00')
      assert.equal(q('.examRow textarea').value,'')
      type(q('.examRow textarea'),'独立短卷')
      q('#fromVid').click()
      assert.equal(q('.examRow textarea').value,note)
      assert.equal(state().paper.mock.deadline,deadline)
      q('#submitPaper').click()
      q('#cancelCheck').click()
      assert.equal(q('.grading'),null)
      q('#submitPaper').click()
      q('#agreeCheck').click()
      assert.equal(all('details.grading:not([open])').length,paper)
      assert.equal(q('.myNotes img'),null)
      assert.ok(q('.myNotes').textContent.includes(note))
      type(q('input.score'),'0.25')
      assert.equal(q('input.score').getAttribute('aria-invalid'),'true')
      type(q('input.score'),'0.5')
      assert.match(q('#paperScore').textContent,/0.5 分/)
      assert.match(q('#paperStatus').textContent,/待订正/)
      q('details.grading').open=true
      q('.examRow nav button').click()
      assert.ok(q('#gateBox'));q('#fromVid').click()
      assert.ok(q('details.grading').open)
      assert.equal(q('input.score').value,'0.5')
      snapshot=state()
    }finally{start.close()}
    const again=reader(k,'mock',snapshot)
    try {
      assert.equal(again.q('input.score').value,'0.5')
      assert.match(again.q('#paperStatus').textContent,/待订正/)
      again.q('[id^="correct"]').click()
      assert.match(again.q('#paperStatus').textContent,/还没有/)
      again.q('#resetPaper').click()
      again.q('#agreeCheck').click()
      assert.equal(again.q('.grading'),null)
      assert.equal(again.q('.examRow textarea').value,'')
      again.w.goto('short')
      assert.equal(again.q('.examRow textarea').value,'独立短卷')
    }finally{again.close()}
  })

  test(k+' incompatible backups and concurrent saves cannot overwrite the current record', () => {
    for (const raw of ['{"done":"bad"}','{broken','{"other":1}']){
      const {w,q,close,key}=reader(k,'learn-1',raw)
      try{
        q('#seenLesson').click()
        assert.equal(w.localStorage.getItem(key),raw)
        assert.ok(!q('#saveNotice').hidden)
      }finally{close()}
    }
    const {w,q,close,key,type}=reader(k,'backup')
    try{
      const carry=JSON.parse(q('#carryCode').value)
      carry.subject='psstudy.2026.v1'
      type(q('#takeCode'),JSON.stringify(carry));q('#peekCarry').click()
      assert.ok(q('#applyCarry').hidden)
      w.goto('learn-1')
      w.localStorage.setItem(key,'{"speed":1.75}')
      q('#seenLesson').click()
      assert.match(q('#saveNotice').textContent,/另一个窗口/)
      assert.equal(w.localStorage.getItem(key),'{"speed":1.75}')
    }finally{close()}
  })
}
test('a returning physics student can resume quantum or fill earlier lessons, with no erased marks', () => {
  const {w,q,all,state,close}=reader('ph','home',{seen:{'0-0':1,'0-1':1},last:'v-0-2',done:{P01:1}})
  try {
    assert.ok(q('.hero-route .go').textContent.includes('35'))
    const start=all('.hero-route button').find(b=>b.textContent.includes('第 1 段补起'))
    assert.ok(start)
    q('.hero-route .go').click()
    assert.equal(w.location.hash,'#learn-35')
    assert.ok(q('.gaps'))
    w.goto('learn-49')
    assert.match(q('#nextLesson').textContent,/补第 1 段/)
    q('#nextLesson').click()
    assert.equal(w.location.hash,'#learn-1')
    assert.equal(state().done.P01,1)
    assert.equal(Object.keys(state().seen).length,3)
  }finally{close()}
})

// Walk the actual standalone HTML. Count button reveals including the final answer,
// and count only sketches mounted on the lesson pages, never formula or lab icons.
for (const [k,id,other,correct,defaultAnswer,totals] of [
  ['tm','L12','L20',/张力\s*18\s*N/,/张力\s*10\s*N/,[62,250,12]],
  ['ph','P06','P05',/n\s*=\s*3。.*发出 3 条谱线/,/n\s*=\s*4。.*发出 6 条谱线/,[89,358,11]],
]) {
  test(id+' and '+other+' open their own presets from the question and a saved route', () => {
    const {w,q,close,state}=reader(k,'home')
    try {
      for(const [question,expected] of [[id,correct],[other,defaultAnswer]]){
        w.goto(w.eval('questionRoute')(question))
        const origin=w.location.hash
        q('#page nav button[onclick*="lab-"]').click()
        assert.equal(q('#labSpace').dataset.studyQuestion,question)
        assert.match(q('.sl-answer').textContent,expected)
        const route=w.location.hash.slice(1)
        assert.equal(state().last,route)
        assert.equal(w.validRoute(route.replace(/-\d+$/,'-99')),false)
        w.babylonReaderBack()
        assert.equal(w.location.hash,origin)
        w.goto(route)
        assert.match(q('.sl-answer').textContent,expected)
        w.goto(route.replace(/-\d+$/,''))
        assert.match(q('.sl-answer').textContent,defaultAnswer)
      }
    }finally{close()}
  })

  test(k+' all question variants, step buttons and mounted lesson SVGs '+totals.join('/'),()=>{
    const {w,q,all,close}=reader(k,'home')
    let questions=0,steps=0,svg=0
    try{
      for(const code of w.eval('[...questionIndex.keys()]')){
        w.goto(w.eval('questionRoute')(code))
        assert.match(q('#page h1').textContent,new RegExp(code))
        for(const article of all('#page article')){
          const panel=article.querySelector('details:last-child')
          panel.open=true
          const parts=[...panel.querySelectorAll('[data-part]')]
          assert.ok(parts.length>=2 && parts.every(s=>s.hidden))
          const first=panel.querySelector('nav button')
          for(const part of parts){
            first.click()
            assert.equal(part.hidden,false)
            assert.ok(part.textContent.trim())
            steps++
          }
          assert.equal(panel.querySelector('nav').hidden,true)
          questions++
        }
      }
      for(let i=1;i<=w.eval('seq.length');i++){
        w.goto('learn-'+i)
        for(const graphic of all('#page svg')){
          assert.ok(graphic.hasAttribute('viewBox') && graphic.querySelector('path,line,rect,circle,polyline'))
          assert.ok(graphic.getAttribute('aria-label'))
          assert.doesNotMatch(graphic.outerHTML,/NaN|Infinity|undefined/)
          svg++
        }
      }
      assert.deepEqual([questions,steps,svg],totals)
      if(k==='tm'){
        w.goto('mock')
        assert.match(q('#LT08 .stem').textContent,/无重滚子 D/)
      }
    }finally{close()}
  })

  test(k+' locked paper survives repeated stack entries, replayed callbacks and new rounds',()=>{
    const {w,q,all,type,state,close}=reader(k,'mock')
    try{
      const first=q('.examRow textarea'),code=first.closest('article').id
      const flag=q('.examRow nav button'),timer=q('#timeToggle'),confirm=q('#agreeCheck')
      type(first,'first')
      for (const route of ['retry','practice','mock']) all('button').find(b=>b.getAttribute('onclick')==="goto('"+route+"')").click()
      type(q('.examRow textarea'),'second')
      q('#submitPaper').click()
      q('#agreeCheck').click()
      for(let i=0;i<3;i++)assert.ok(w.babylonReaderBack())
      assert.equal(w.location.hash,'#mock')
      assert.equal(q('.examRow textarea'),null)
      assert.ok(q('.grading'))
      assert.match(q('.myNotes').textContent,/second/)
      const expected=state().paper.mock
      type(first,'stale edit');flag.click();timer.click();confirm.click()
      assert.deepEqual(state().paper.mock,expected)
      const score=q('input.score'),corrected=q('[id^="correct"]')
      q('#resetPaper').click()
      q('#agreeCheck').click()
      type(q('.examRow textarea'),'third')
      const next=state().paper.mock
      assert.equal(next.round,2)
      assert.equal(next.notes[code],'third')
      type(score,'1');corrected.click();type(first,'ignored')
      assert.deepEqual(state().paper.mock,next)
    }finally{close()}
  })

  test(k+' nested corruption keeps the original bytes, historical optional marks remain valid',()=>{
    const code=k==='tm'?'LT01':'PT01'
    const valid={notes:{[code]:'keep'},flag:{[code]:true}}
    const old=reader(k,'mock',{paper:{mock:valid}})
    try{
      assert.ok(old.q('#saveNotice').hidden)
      assert.equal(old.q('.examRow textarea').value,'keep')
    }finally{old.close()}
    const bad=['bad',[],{...valid,scores:[]},{...valid,flag:'bad'},{...valid,corrected:3},
      {notes:{[code]:false}},{scores:{[code]:123},submitted:true},{deadline:-1},{remaining:'50'},{round:0}]
    for(const mock of bad){
      const raw=JSON.stringify({done:{[id]:1},paper:{mock,short:{notes:{}}}})
      const {w,q,key,close}=reader(k,'mock',raw)
      try{
        assert.equal(q('#saveNotice').hidden,false)
        w.goto('learn-1');q('#seenLesson').click();w.goto('backup')
        assert.equal(w.localStorage.getItem(key),raw)
        assert.equal(q('#rawCarry').value,raw)
        assert.equal(w.safeScore(123,Infinity),false)
        assert.equal(w.safeScore(.5,10),true)
        assert.equal(w.safeScore(.25,10),false)
        assert.equal(w.safeScore(0,0),false)
      }finally{close()}
    }
  })

  test(k+' six-item quiz survives reload, deadline, completion and explicit restart',()=>{
    let session=reader(k,'exam'),saved
    try{
      session.q('#clock').click()
      session.q('article nav button:last-child').click()
      saved=session.state()
      assert.ok(saved.quickDeadline>Date.now())
      assert.deepEqual(Object.values(saved.quick),['redo'])
    }finally{session.close()}
    session=reader(k,'exam',saved)
    try{
      assert.match(session.q('#summaryScore').textContent,/待重练 1/)
      assert.equal(session.q('#clock').disabled,true)
      assert.equal(session.state().quickDeadline,saved.quickDeadline)
      assert.equal(session.q('article nav button:last-child').getAttribute('aria-pressed'),'true')
      for(const b of session.all('article nav button:first-child').slice(1))b.click()
      assert.equal(session.q('#clock').textContent,'已核对')
      saved=session.state()
      assert.equal(saved.quickDeadline,0)
    }finally{session.close()}
    session=reader(k,'exam',saved)
    try{
      assert.match(session.q('#summaryScore').textContent,/独立完成 5 .*待重练 1.*未核对 0/)
      session.w.confirm=()=>false;session.q('#restartQuick').click()
      assert.equal(Object.keys(session.state().quick).length,6)
      session.w.confirm=()=>true;session.q('#restartQuick').click()
      assert.deepEqual(session.state().quick,{})
      assert.equal(Object.keys(session.state().practiceAgain).length,1)
      session.q('#clock').click()
      session.w.goto('home')
      assert.equal(session.state().quickDeadline,0)
    }finally{session.close()}
    session=reader(k,'exam',{quickDeadline:Date.now()-50})
    try{assert.match(session.q('#clock').textContent,/时间到/)}finally{session.close()}
  })

  test(k+' day plan refreshes the next route in place',()=>{
    const {w,q,all,close}=reader(k,'plan')
    try{
      const route=()=>q('#planNext button').getAttribute('onclick')
      // Today's paper and the grading slot can intentionally open the same paper.
      const selected=q('[data-to-day].go').dataset.toDay
      const slots=all('.slot'),today=el=>el.dataset.slot.startsWith(selected+'-')
      const order=[...slots.filter(today),...slots.filter(el=>!today(el))]
      const target=slot=>slot.querySelector('nav button').getAttribute('onclick')
      assert.equal(route(),target(order[0]))
      for(const [index,slot] of order.entries()){
        const done=slot.querySelector('.slotDone')
        done.focus();done.click()
        assert.equal(w.document.activeElement,done)
        assert.equal(done.getAttribute('aria-pressed'),'true')
        assert.ok(q('#dayCount').textContent.includes((index+1)+' / '+order.length))
        if(index+1<order.length)assert.equal(route(),target(order[index+1]))
      }
      assert.equal(route(),"goto('retry')")
    }finally{close()}
  })
}

test('hydrogen thresholds, coupled Carnot sliders, grating missing orders and small probabilities',()=>{
  const {w,q,all,close}=reader('ph','lab-0')
  const set=(i,value)=>{
    const input=all('#labSpace input')[i]
    input.value=String(value)
    input.dispatchEvent(new w.Event('input',{bubbles:true}))
    assert.doesNotMatch(q('#labSpace').innerHTML,/NaN|Infinity|undefined/)
  }
  try{
    for(const [ev,n] of [[9.8,1],[10.19,1],[10.2,2],[12.08,2],[12.09,3],[12.75,4],[13.15,5]]){
      set(0,ev)
      const answer=q('.sl-answer').textContent
      if(n===1)assert.match(answer,/基态/)
      else{
        assert.ok(answer.includes('n = '+n+'。'),answer)
        assert.ok(answer.includes('发出 '+n*(n-1)/2+' 条谱线'),answer)
      }
    }
    w.goto('lab-1')
    for(const [i,t] of [[0,300],[1,600],[0,900],[1,600],[0,300],[1,180],[0,300]]){
      set(i,t)
      const [hot,cold]=all('#labSpace input').map(el=>el.valueAsNumber)
      assert.ok(hot-cold>=10)
    }
    w.goto('lab-2')
    for(const [i,count] of [[0,11],[1,7],[2,9],[3,9]]){
      q('.sl-presets [data-case="'+i+'"]').click()
      const text=q('.sl-answer').textContent
      assert.ok(text.includes('共 '+count+' 条'),text)
    }
    assert.match(q('.sl-check').textContent,/掠射/)
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    w.goto('tools')
    all('button[data-lab]').find(b=>b.textContent.includes('概率')).click()
    const slider=q('#studyLab input')
    slider.value='1'
    slider.dispatchEvent(new w.Event('input',{bubbles:true}))
    assert.match(q('.labBig').textContent,/0\.0001\s*%/)
    assert.match(q('.labNote').textContent,/99\.9999\s*%/)
  }finally{close()}
})


test('F labels match the course guidance without replacing the original video titles', () => {
  const {w,q,all,close}=reader('tm','check')
  try{
    assert.equal(all('.checkCard').length,5)
    assert.ok(all('.checkCard details').every(x=>!x.open))
    for(const [n,p] of [[11,13],[12,14]]){
      w.goto('learn-'+n)
      assert.match(q('.scopeLabel').textContent,/F 主线/)
      assert.match(q('.watch p').textContent,/选学/)
      assert.equal(q('#padBili').href,'https://www.bilibili.com/video/BV1xSCPYMEqj/?p='+p+'&t=0')
    }
    const self=all('.lessonChecks details').find(el=>el.textContent.includes('4F_E'))
    assert.ok(self && !self.open && self.textContent.includes('29 400'))
    assert.equal(w.eval('lessonSeconds()'),18182)
    assert.equal(w.eval("watchInfo(0,3).span+watchInfo(0,4).span"),2413)
  }finally{close()}
})

test('physics appends four lessons, preserves supplement IDs and keeps historical check marks separate', () => {
  const seen={}
  for(const [unit,count] of [[0,13],[1,26],[2,2],[3,4]])for(let n=0;n<count;n++)seen[unit+'-'+n]=1
  const old={seen,lesson:'0-12',last:'v-0-14',micro:{'0-12':'hint'},days:{'0103-1430':1,'0105-1100':1},done:{P11:1},speed:1.5}
  const {w,q,all,close,state}=reader('ph','home',old)
  try{
    assert.match(q('.progress-panel').textContent,/45 \/ 49/)
    assert.equal(w.eval('lessonSeconds()'),23295)
    assert.equal(w.eval('lessonSeconds(46,49)'),2706)
    for(let j=13;j<=17;j++){
      w.goto('v-0-'+j)
      assert.equal(q('#padBili').href,'https://www.bilibili.com/video/BV1wW411y7h9/?p='+(j+5)+'&t=0')
      assert.equal(q('#nextLesson'),null)
    }
    w.goto('plan')
    assert.equal(q('[data-slot="0103-1430"] .slotDone').getAttribute('aria-pressed'),'true')
    assert.equal(q('[data-slot="0103-1545"] .slotDone').getAttribute('aria-pressed'),'false')
    assert.equal(q('[data-slot="0105-1100"] .slotDone').getAttribute('aria-pressed'),'true')
    w.goto('learn-45')
    const pages=[['BV1wW411y7h9',14],['BV1wW411y7h9',15],['BV1HG411H73N',71],['BV1wW411y7h9',16]]
    for (const [index,[bv,p]] of pages.entries()) {
      q('#nextLesson').click()
      assert.equal(w.location.hash,'#learn-'+(46+index))
      assert.equal(q('#padBili').href,'https://www.bilibili.com/video/'+bv+'/?p='+p+'&t=0')
      assert.equal(q('#microSolution').open,false)
      assert.equal(q('#courseList .row.go').dataset.slotId,'0-'+(18+index))
      q('#seenLesson').click()
      assert.match(q('#courseList .row.go').textContent,/已看/)
      assert.equal(state().seen['0-'+(18+index)],1)
      assert.equal(state().seen['0-'+(13+index)],undefined)
    }
    q('#nextLesson').click()
    assert.equal(w.location.hash,'#practice')
    assert.equal(state().micro['0-12'],'hint')
    assert.equal(state().done.P11,1)
    assert.equal(state().speed,1.5)
    assert.equal(Object.keys(state().seen).length,49)
    w.goto('check')
    assert.equal(all('.checkCard').length,7)
    for(const a of all('.checkCard button')){
      assert.ok(w.validRoute(a.getAttribute('onclick').split("'")[1]))
    }
  } finally {close()}
})
