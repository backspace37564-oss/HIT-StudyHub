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

for (const [k,count,extra,paper,supp] of [['tm',12,6,8,8],['ph',45,11,19,11]]) {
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
    w.goto('learn-45')
    assert.match(q('#nextLesson').textContent,/补第 1 段/)
    q('#nextLesson').click()
    assert.equal(w.location.hash,'#learn-1')
    assert.equal(state().done.P01,1)
    assert.equal(Object.keys(state().seen).length,3)
  }finally{close()}
})
