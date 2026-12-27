// Called by the Python HTTP integration test. Only the ephemeral localhost server
// is reachable. All resources, pack bytes, and desktop responses are genuine.
const assert = require('node:assert/strict')
const {JSDOM, VirtualConsole} = require('jsdom')
const base = process.argv[2]
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/)
async function local(path, options) {
  const url = new URL(path, base)
  assert.equal(url.origin, base)
  return fetch(url, options)
}
async function waitUntil(check) {
  const limit = Date.now()+35000
  while (!check()) {
    if (Date.now() > limit) throw Error('Timed out waiting for reader or installation')
    await new Promise(r=>setTimeout(r,30))
  }
}
async function main() {
  const html=await (await local('/index.html')).text()
  const errors=[], followed=[], calls=[]
  const dom=new JSDOM(html, {url:base+'/index.html',runScripts:'outside-only',pretendToBeVisual:true,
    virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e.message))})
  const w=dom.window, d=w.document
  try {
    w.AbortController=AbortController // Node's real fetch expects its own AbortSignal implementation.
    w.matchMedia=()=>({matches:false,addEventListener(){}})
    w.CSS={escape:x=>x};w.scrollTo=()=>{}
    w.HTMLElement.prototype.scrollIntoView=function(){}
    w.fetch=(path, options={})=>{calls.push([new URL(path,base).pathname,options.method||'GET']);return local(path,options)}
    if(d.readyState==='loading')await new Promise(resolve=>d.addEventListener('DOMContentLoaded',resolve,{once:true}))
    for(const el of d.querySelectorAll('script[src]')){
      if(el.src.includes('/vendor/'))continue
      const response=await local(el.src)
      assert.equal(response.status,200,el.src)
      w.eval(await response.text())
    }
    const click=s=>{const el=d.querySelector(s);assert.ok(el,s);el.click()}
    d.addEventListener('click',e=>{
      const a=e.target.closest?.('a[href]')
      if(a&&!e.defaultPrevented){e.preventDefault();followed.push(a.href)}
    })
    await waitUntil(()=>!d.querySelector('#nativeUpdate').hidden)
    click('#btnSubjectModal')
    click('[data-sid="electric_machines"].btn-pick-subj')
    click('.nav-tab[data-view="papers"]')
    const pdf='#courseLibrary a[href$="/em-014.pdf"]'
    click(pdf)
    await waitUntil(()=>d.querySelector('#coursePackCard[open]'))
    assert.deepEqual(followed,[])
    assert.match(d.querySelector('#coursePackCard').textContent,/本机还没有/)
    click('#coursePackCard [data-install]')
    await waitUntil(()=>followed.length || d.querySelector('[data-install]').disabled===false)
    assert.equal(followed.length,1,d.querySelector('#coursePackStatus').textContent+JSON.stringify(calls))
    assert.equal(followed[0],d.querySelector(pdf).href)
    assert.equal(d.querySelector('#coursePackCard').open,false)
    assert.equal(calls.filter(([path,m])=>path==='/api/course-packs/install'&&m==='POST').length,1)
    const bytes=await (await local(followed[0],{headers:{Range:'bytes=0-4'}})).text()
    assert.equal(bytes,'%PDF-')
    click('#btnSubjectModal')
    click('[data-sid="power_system_analysis"].btn-pick-subj')
    click('.nav-tab[data-view="papers"]')
    click('#courseLibrary a[href$="/ps-001.pdf"]')
    await waitUntil(()=>followed.length===2)
    assert.ok(followed[1].endsWith('/ps-001.pdf'))
    assert.deepEqual(errors,[])
    console.log('jsdom + desktop HTTP: missing -> click install -> verified PDF -> second subject opened directly')
  }finally{w.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
