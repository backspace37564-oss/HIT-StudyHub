/* Optional, isolated Babylon reader entry. Does not modify reader state. */
(()=>{'use strict';
 const titles={tmstudy:'理论力学 F',phstudy:'大学物理 B2'};
 const route=location.pathname.match(/\/(tmstudy|phstudy)\/index\.html$/);
 if(!route||!document.querySelector('header')||document.getElementById('bbOriginalPractice'))return;
 const title=titles[route[1]],anchor=document.getElementById('bbReturn');
 if(!anchor)return;
 const button=document.createElement('button');
 button.type='button';button.id='bbOriginalPractice';button.textContent='原创变式训练';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','bbPracticeDialog');
 const style=document.createElement('style');style.textContent='#bbPracticeDialog{padding:0;position:fixed;inset:0;width:min(100%,940px);max-width:100%;height:min(94vh,900px);max-height:100%;box-sizing:border-box;border-radius:12px;border:1px solid #a8b6bc;background:#f2f5f8;color:#172d3d;overflow:hidden}#bbPracticeDialog[open]{display:flex;flex-direction:column}#bbPracticeDialog::backdrop{background:#14232cbc}#bbPracticeDialog .bb-practice-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#203e53;color:white;flex:0 0 auto;flex-wrap:wrap}#bbPracticeDialog .bb-practice-bar h2{margin:0;font:600 17px/1.45 system-ui,sans-serif;color:white}#bbPracticeDialog .bb-practice-bar button{min-height:44px;padding:8px 14px;border:1px solid #eaf2f6;border-radius:7px;background:#fff;color:#203e53;font:600 15px/1.3 system-ui,sans-serif}#bbPracticeDialog p.bb-practice-note{margin:0;padding:8px 14px;font:14px/1.5 system-ui,sans-serif;color:#263b48;background:#edf3f6;flex:0 0 auto}#bbPracticeDialog iframe{display:block;flex:1 1 auto;width:100%;min-height:0;border:0;background:#f2f5f8}@media(max-width:620px){#bbPracticeDialog{height:100vh;height:100dvh;border-radius:0;margin:0}}';
 document.head.append(style);
 const dlg=document.createElement('dialog');dlg.id='bbPracticeDialog';dlg.setAttribute('aria-labelledby','bbPracticeTitle');dlg.innerHTML='<div class="bb-practice-bar"><h2 id="bbPracticeTitle"></h2><button id="bbPracticeClose" type="button">返回课程</button></div><p class="bb-practice-note">独立原创练习，非真题、非考纲预测。不保存或上传答案；关闭会清空本次作答。</p>';
 dlg.querySelector('h2').textContent=title+' · 原创变式训练';
 let frame=null;
 const close=()=>{if(dlg.open)dlg.close()};
 const clear=()=>{frame?.remove();frame=null;button.focus({preventScroll:true})};
 function open(){
  if(dlg.open)return;
  frame=document.createElement('iframe');frame.title=title+'原创练习';frame.setAttribute('sandbox','allow-scripts allow-forms');frame.referrerPolicy='no-referrer';
  frame.src='./original-practice.html';dlg.append(frame);
  if(typeof dlg.showModal==='function'){dlg.showModal();dlg.querySelector('#bbPracticeClose').focus()}
  else{clear();return}
 }
 dlg.querySelector('#bbPracticeClose').addEventListener('click',close);dlg.addEventListener('close',clear);
 document.body.append(dlg);anchor.before(button);button.addEventListener('click',open);
 if(location.hash==='#original-practice'){button.classList.add('go');button.focus({preventScroll:true})}
})();
