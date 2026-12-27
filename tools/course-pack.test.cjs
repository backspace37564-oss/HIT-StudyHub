const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const path = require('node:path')
const {runInNewContext} = require('node:vm')
const {webcrypto} = require('node:crypto')
const {JSDOM, VirtualConsole} = require('jsdom')
const root = path.resolve(__dirname,'..')
const bytes = name=>readFileSync(path.join(root,name))
const read = name=>bytes(name).toString('utf8')
const pack = JSON.parse(read('data/course-pack-manifest.json'))
const scope = 'https://example.org/HIT-StudyHub/'
const settle = () => new Promise(resolve=>setImmediate(resolve))

function storage(onPut){
  const stores=new Map()
  return {
    async keys(){return [...stores.keys()]},
    async delete(key){return stores.delete(key)},
    async open(key){
      if(!stores.has(key))stores.set(key,new Map())
      const map=stores.get(key)
      return {
        match:async url=>map.get(url)?.clone(),
        put:async (url,response)=>onPut?onPut(map,url,response):map.set(url,response),
        delete:async url=>map.delete(url),
        keys:async()=>[...map.keys()],
      }
    },
  }
}

async function page(t,{android=false,source='index.html',online=true,initial=false,pageScope=scope}={}){
  const errors=[], followed=[]
  const dom=new JSDOM(read(source),{url:pageScope+source,runScripts:'outside-only',pretendToBeVisual:true,
    virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e.message))})
  const w=dom.window,d=w.document,q=selector=>d.querySelector(selector)
  t.after(()=>{w.close();assert.deepEqual(errors,[])})
  Object.defineProperty(w.navigator,'onLine',{value:online,configurable:true})
  if(android)Object.defineProperty(w.navigator,'userAgent',{value:'BabylonAndroid/'+pack.version})
  if(initial)w.localStorage.setItem('babylon.course-library.online','1')
  assert.ok(Array.from(d.scripts).some(s=>s.src.includes('course-packs.js')))
  w.eval(read('assets/emstudy/course-packs.js'))
  if(source==='index.html'){
    const {renderCourseLibrary}=await import('../web/library-view.mjs')
    w.eval(read('data/course_library.js'))
    renderCourseLibrary(q('#courseLibrary'),w.COURSE_LIBRARY.electric_machines,android)
  }
  const file=source==='index.html'?q('#courseLibrary a[href*="em-014.pdf"]'):q('#bbExport')
  d.addEventListener('click',event=>{
    const a=event.target.closest('a[href]')
    if(a && !event.defaultPrevented){
      event.preventDefault();followed.push({href:a.href,target:a.target,rel:a.rel,download:a.download})
    }
  })
  const offline=value=>{
    Object.defineProperty(w.navigator,'onLine',{value:!value,configurable:true})
    w.dispatchEvent(new w.Event(value?'offline':'online'))
  }
  return {w,d,q,followed,file,offline}
}

test('missing PDF or HTML fallback never navigates, preserves the bank, and shows an offline retry',async t=>{
  const {w,q,followed,file,offline}=await page(t,{online:false})
  const target=file.href
  w.localStorage.setItem('hit_studyhub_state_v2','unchanged')
  w.fetch=async()=>{throw new TypeError('offline')}
  file.click();await settle()
  const dialog=q('#coursePackCard')
  assert.ok(dialog.open)
  assert.match(dialog.textContent,/当前离线/)
  assert.ok(q('[data-install]').disabled)
  assert.equal(q('[data-online]').getAttribute('href'),null)
  assert.deepEqual(followed,[])
  offline(false)
  assert.equal(q('[data-online]').href,pack.files.find(row=>row.path.endsWith('em-014.pdf')).url)
  assert.equal(q('[data-archive]').href,pack.archive.url)
  w.fetch=async()=>new Response('<html>Not a PDF</html>',{headers:{'Content-Type':'text/html'}})
  q('[data-retry]').click();await settle()
  assert.ok(dialog.open)
  for(const response of [new Response(null,{status:404}),new Response(null,{status:206,headers:{'Content-Type':'application/pdf'}}),
    new Response(null,{headers:{'Content-Type':'application/pdf','Content-Length':'1'}})]){
    w.fetch=async()=>response
    q('[data-retry]').click();await settle()
    assert.ok(dialog.open)
  }
  assert.equal(followed.length,0)
  offline(true)
  w.fetch=async(url,options)=>{
    assert.equal(url,target)
    assert.equal(options.method,'HEAD')
    return new Response(null,{headers:{'Content-Type':'application/pdf'}})
  }
  q('[data-retry]').click();await settle()
  assert.equal(dialog.open,false)
  assert.equal(followed[0].href,target)
  assert.equal(w.localStorage.getItem('hit_studyhub_state_v2'),'unchanged')
})

test('local Range fallback verifies PDF bytes and keeps the Android title parameter',async t=>{
  const {w,q,file,followed}=await page(t,{android:true})
  const visits=[]
  w.fetch=async(url,options)=>{
    visits.push([url,options.method,options.headers?.Range])
    if(options.method==='HEAD')return new Response(null,{status:405})
    return new Response(bytes('assets/course-library/em-014.pdf').subarray(0,5),
      {status:206,headers:{'Content-Range':'bytes 0-4/130089'}})
  }
  file.click();await settle()
  assert.equal(visits.length,2)
  assert.equal(visits[1][2],'bytes=0-4')
  assert.ok(!visits[0][0].includes('?'))
  assert.equal(followed[0].href,file.href)
  assert.ok(decodeURIComponent(followed[0].href).includes('title=电机学作业1.pdf'))
  assert.equal(q('#coursePackCard'),null)
})

test('scheme C explicitly opens only the registered HTTPS target; offline mode still probes local PDFs',async t=>{
  const {w,q,file,followed,offline}=await page(t)
  let probes=0
  w.fetch=async()=>{probes++;return new Response(null,{status:404})}
  q('[data-course-online]').click()
  assert.equal(w.localStorage.getItem('babylon.course-library.online'),'1')
  file.click();await settle()
  assert.equal(followed[0].href,pack.files.find(row=>row.path.endsWith('em-014.pdf')).url)
  assert.equal(followed[0].target,'_blank')
  assert.ok(followed[0].rel.includes('noopener'))
  assert.equal(probes,0)
  offline(true)
  file.click();await settle()
  assert.equal(probes,1)
  assert.match(q('#coursePackCard').textContent,/离线/)
  assert.equal(followed.length,1)
})

test('other tabs change online-first immediately without echoing writes or changing study progress',async t=>{
  const {w,d,q,file,followed}=await page(t)
  const setting='babylon.course-library.online'
  w.localStorage.setItem('hit_studyhub_state_v2','keep')
  const change=(newValue,key=setting,storageArea=w.localStorage)=>{
    w.dispatchEvent(new w.StorageEvent('storage',{key,newValue,storageArea}))
  }
  const expectMode=enabled=>{
    assert.equal(q('[data-course-online]').checked,enabled)
    assert.equal(d.documentElement.dataset.courseOnlineFirst,enabled?'1':'0')
    assert.equal(w.localStorage.getItem(setting),null)
    assert.equal(w.localStorage.getItem('hit_studyhub_state_v2'),'keep')
  }
  change('1');expectMode(true)
  change('0','unrelated');change('0',setting,w.sessionStorage);change('bad');expectMode(true)
  file.click();await settle()
  assert.equal(followed[0].href,pack.files.find(r=>r.path.endsWith('em-014.pdf')).url)
  change('0');expectMode(false)
  w.fetch=async()=>new Response(null,{headers:{'Content-Type':'application/pdf'}})
  file.click();await settle()
  assert.equal(followed[1].href,file.href)
  change('1');change(null);expectMode(pack.onlineFirst)
  change('1');change(null,null);expectMode(pack.onlineFirst)
})

for(const source of ['assets/emstudy/index.html','assets/emstudy/plain.html']){
  test(source+' keeps the 161-page export, protects broken links and preserves its download name',async t=>{
    const {w,q,file,followed}=await page(t,{source})
    w.fetch=async()=>new Response(null,{status:404})
    file.click();await settle()
    assert.ok(q('#coursePackCard').open)
    assert.equal(q('[data-install]').hidden,pack.mode!=='slim')
    w.fetch=async()=>new Response(null,{headers:{'Content-Type':'application/pdf'}})
    q('[data-retry]').click();await settle()
    assert.equal(followed.length,1)
    assert.equal(followed[0].href,file.href)
    assert.equal(followed[0].download,file.download)
  })
}

test('Android bridge receives only the registered pack ID and performs a fresh local probe after install',async t=>{
  const {w,q,file,followed}=await page(t,{android:true})
  let ready=false,request
  w.BabylonCourseStore={install:id=>{request=id;return true},status:()=>{ready=true;return 'ready'}}
  w.fetch=async()=>ready?new Response(null,{headers:{'Content-Type':'application/pdf'}}):new Response(null,{status:409})
  file.click();await settle()
  await q('[data-install]').onclick()
  assert.equal(request,pack.id)
  assert.equal(followed[0].href,file.href)
})

test('Android distinguishes invalid inventory, a competing download and failed installation',async t=>{
  const {w,q,file,followed}=await page(t,{android:true})
  w.fetch=async()=>new Response(null,{status:409})
  file.click();await settle()
  for(const [state,expected] of [['invalid',/清单无效/],['loading',/正在下载中/],['error',/安装失败/]]){
    w.BabylonCourseStore={install:()=>false,status:()=>state}
    await q('[data-install]').onclick()
    assert.match(q('#coursePackStatus').textContent,expected)
    assert.equal(q('[data-install]').disabled,false)
  }
  assert.deepEqual(followed,[])
})

function serviceWorker(caches,fetch,handlers={}) {
  runInNewContext(read('sw.js'),{URL,Request,Response,Headers,caches,fetch,
    self:{registration:{scope},clients:{claim(){}},addEventListener:(name,fn)=>{handlers[name]=fn}}})
  return (url,method='GET',range)=>{
    let result
    const request=new Request(url,{method,headers:range?{Range:range}:{}})
    handlers.fetch({request,respondWith(value){result=value}})
    return result
  }
}

for(const visible of [false,true]){
  test('failed final cache pointer write keeps the downloaded pack across core activation (visible='+visible+')',async t=>{
    const {w,q,file,followed}=await page(t)
    const pointer=scope+'data/course-pack-manifest.json?active='+pack.archive.sha256
    const previous='babylon-course-pack-'+pack.archive.sha256+'-previous'
    let fail=false,commits=0
    const caches=storage((map,url,response)=>{
      if(fail && url===pointer && ++commits===1){
        if(visible)map.set(url,response)
        throw Error('index write failed')
      }
      map.set(url,response)
    })
    Object.defineProperties(w,{crypto:{value:webcrypto},isSecureContext:{value:true},Response:{value:Response},caches:{value:caches}})
    let fetched=0
    w.fetch=async(url,options)=>{
      if(options.method==='HEAD')return new Response(null,{status:404})
      const item=pack.files.find(row=>row.url===url)
      fetched++
      return new Response(bytes(item.path))
    }
    file.click();await settle()
    // Another tab has just made this PDF available while the dialog was open.
    const index=await caches.open('babylon-course-index-v1')
    await index.put(pointer,new Response(previous))
    const pdf=bytes('assets/course-library/em-014.pdf')
    await (await caches.open(previous)).put(file.href,new Response(pdf,{headers:{'Content-Type':'application/pdf'}}))
    fail=true
    await q('[data-install]').onclick()
    assert.equal(fetched,pack.files.length)
    assert.equal(commits,visible?2:1)
    assert.match(q('#coursePackStatus').textContent,/原有离线资料已保留/)
    assert.deepEqual(followed,[])
    const stale='babylon-archive-v1.9.18-core-old'
    const current='babylon-archive-v'+JSON.parse(read('data/web-release.json')).cacheKey
    await caches.open(stale);await caches.open(current)
    const handlers={}
    let attempts=0
    const offline=serviceWorker(caches,async()=>{attempts++;throw Error('offline')},handlers)
    let activation
    handlers.activate({waitUntil(task){activation=task}})
    await activation
    assert.deepEqual((await caches.keys()).sort(),['babylon-course-index-v1',previous,current].sort())
    assert.equal(await (await index.match(pointer)).text(),previous)
    assert.deepEqual(Buffer.from(await (await offline(file.href)).arrayBuffer()),pdf)
    assert.equal(attempts,0)
  })
}

test('actual PDF bytes: PWA verifies every file, activates atomically and serves offline ranges after a cache refresh',async t=>{
  const {w,q,file,followed}=await page(t)
  const caches=storage()
  Object.defineProperties(w,{crypto:{value:webcrypto},isSecureContext:{value:true},Response:{value:Response},caches:{value:caches}})
  Object.defineProperty(w.navigator,'serviceWorker',{value:{controller:{}}})
  let calls=0,fault='partial'
  w.fetch=async(url,options)=>{
    if(options.method==='HEAD')return new Response(null,{status:404})
    const item=pack.files.find(row=>row.url===url)
    assert.ok(item)
    calls++
    const data=bytes(item.path)
    if(fault==='tamper')data[100]^=1
    if(fault==='partial')return new Response(data.subarray(0,5),{status:206})
    return new Response(data,{headers:{'Content-Length':String(data.length)}})
  }
  const offline=serviceWorker(caches,async()=>{throw Error('offline')})
  const first=file.href
  const unavailable=await offline(first)
  assert.equal(unavailable.status,503)
  assert.match(await unavailable.text(),/尚未安装/)
  file.click();await settle()
  for(const kind of ['partial','tamper']){
    fault=kind
    await q('[data-install]').onclick()
    assert.ok(q('#coursePackCard').open)
    assert.equal(followed.length,0)
    assert.equal((await offline(first)).status,503)
    assert.equal((await caches.keys()).filter(k=>k.startsWith('babylon-course-pack-')).length,0)
  }
  fault=''
  calls=0
  await q('[data-install]').onclick()
  assert.equal(calls,pack.files.length,q('#coursePackStatus').textContent)
  assert.equal(followed[0].href,first)
  const pdf=bytes('assets/course-library/em-014.pdf')
  for(const item of pack.files){
    const head=await offline(scope+item.path+'?title=x','HEAD')
    assert.equal(head.status,200)
    assert.equal(Number(head.headers.get('Content-Length')),item.size)
    assert.equal((await head.arrayBuffer()).byteLength,0)
  }
  const resp=await offline(first+'?title=example.pdf','GET','bytes=3-27')
  assert.equal(resp.status,206)
  assert.deepEqual(Buffer.from(await resp.arrayBuffer()),pdf.subarray(3,28))
  const suffix=await offline(first,'GET','bytes=-20')
  assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),pdf.subarray(-20))
  for(const bad of ['bytes=0-2,5-6','bytes=20-1','bytes=-0','bytes=-','bytes='+pdf.length+'-']){
    const range=await offline(first,'GET',bad)
    assert.equal(range.status,416)
    assert.equal(range.headers.get('Content-Range'),'bytes */'+pdf.length)
  }
  const second=await offline(scope+'assets/course-library/ps-001.pdf')
  assert.deepEqual(Buffer.from(await second.arrayBuffer()),bytes('assets/course-library/ps-001.pdf'))
})

test('Windows native download and path confirmation require two separate user gestures',async t=>{
  const {w,d,q}=await page(t)
  const source=read('web/native-update.mjs').replace('export function','function')
  const calls=[]
  w.fetch=async(url,options)=>{
    const body=options.body&&JSON.parse(options.body)
    calls.push([url,body])
    assert.equal(options.headers['X-Babylon-Update'],'1')
    const result=url.endsWith('/download')?{version:'2.0.0',verified:true,token:'verified'}:
      url.endsWith('/confirm')?(body.confirmed?{path:'temporary/Setup.exe'}:{cancelled:true}):
        {available:true,version:'2.0.0',size:1048576}
    return Response.json({ok:true,...result})
  }
  w.eval(source+'\nbindNativeUpdate({nativeVersion:"1.9.18",nativeUpdateProtocol:1})')
  const action=q('[data-native-action]'),status=q('#nativeUpdate [role=status]')
  assert.equal(q('#nativeUpdate').hidden,false)
  assert.equal(calls.length,0)
  await action.onclick()
  assert.match(action.textContent,/下载并校验/)
  await action.onclick()
  assert.equal(calls.length,2)
  assert.match(action.textContent,/确认/)
  assert.doesNotMatch(status.textContent,/Setup\.exe/)
  await d.querySelector('[data-native-cancel]').onclick()
  assert.equal(calls[2][1].confirmed,false)
  assert.doesNotMatch(status.textContent,/Setup\.exe/)
  await action.onclick()
  await action.onclick()
  await action.onclick()
  assert.deepEqual(calls[5],['/api/native-update/confirm',{token:'verified',confirmed:true}])
  assert.match(status.textContent,/temporary\/Setup\.exe/)
})

test('public Pages hides unpublished archive link but preserves verified PDF source and install action',async t=>{
  const {w,q,file}=await page(t,{pageScope:'https://backspace37564-oss.github.io/HIT-StudyHub/'})
  w.fetch=async()=>new Response(null,{status:404})
  file.click();await settle()
  assert.ok(q('#coursePackCard').open)
  assert.equal(q('[data-archive]').hidden,true)
  assert.equal(q('[data-archive]').getAttribute('href'),null)
  assert.equal(q('[data-install]').disabled,false)
  assert.match(q('[data-online]').href,/\/v1\.9\.16\/assets\/course-library\/em-014\.pdf$/)
})
