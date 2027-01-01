// The question bank splits transformers into two chapters. The course
// combines them and has a separate foundation chapter. Keep bank IDs stable.
import { courseHomes } from './subject-courses.mjs';
const powerHome = 'assets/psstudy/index.html';
const readerHome = 'assets/emstudy/index.html';
const filename = '电机学_平板版_分值与视频详解.pdf';
const pdfUrl = 'assets/course-library/em-161.pdf?title=' + encodeURIComponent(filename);
const chapters = {
  ch1: ['T-1', 't06', '变压器原理', '两章合计约 25%', '中等'],
  ch2: ['T-2', 't10', '变压器运行', '两章合计约 25%', '中等'],
  ch3: ['D-1', 'd03', '直流电机', '约 25%', '中等'],
  ch4: ['W-1', 'a01', '交流绕组', '约 10%', '较易'],
  ch5: ['I-1', 'i01', '感应电机', '约 25%', '偏难'],
  ch6: ['S-1', 's05', '同步电机', '约 15%', '偏难'],
  ch7: ['K-1', 'x02', '特种电机', '暂不单列', '较易']
};

export function renderElectricStudy(panel, android, subject, chapterId) {
  if (!panel) return;
  panel.setAttribute('aria-label', '期末速通课程');
  if (subject === 'power_system_analysis') {
    const i = /^ch[1-6]$/.test(chapterId) ? Number(chapterId.slice(2)) - 1 : 0;
    const name = ['元件与标幺制','潮流与导纳矩阵','调频与调压','三相短路与暂态','序网与不对称短路','稳定性'][i];
    panel.hidden = false;
    panel.classList.add('em-active');
    panel.innerHTML = `<div class="em-intro"><b>电分速通</b><span>${name} · 初学从第 1 段开始，复习用群卷视频</span></div>
      <div class="em-entry-actions">
        <a class="em-start" id="psLearn" href="${powerHome}#learn">从零学</a>
        <a id="psPlan" href="${powerHome}#plan">两天安排</a>
        <a id="psRush" href="${powerHome}#rush">群卷视频</a>
        <a id="emOpen" href="${powerHome}">六章总览</a>
        <a id="psVideo" href="${powerHome}#v-${i}-0">原章视频</a>
        <a id="psQuestion" href="${powerHome}#q-${i}-0">例题带学</a>
        <a id="psFormula" href="${powerHome}#f-${i}">公式自测</a>
        <a id="psExam" href="${powerHome}#exam">闭卷小测</a>
      </div>`;
    return;
  }
  const electric = subject === 'electric_machines';
  const [part, exercise, title, share, level] = chapters[chapterId] || chapters.ch1;
  panel.hidden = false;
  panel.classList.toggle('em-active', electric);
  const hint = electric ? title + ' · 卷面预估' + share + ' · 得分' + level : '七章视频、例题详解与闭卷练习';
  panel.innerHTML = `<div class="em-intro"><b>电机学速通</b><span>${hint}</span></div>
    <div class="em-entry-actions">
      <a class="em-start" id="emOpen" href="${readerHome}">七章总览</a>
      ${electric ? `<a id="emVideo" href="${readerHome}#${part}">本章视频</a>
        <a id="emQuestion" href="${readerHome}#quiz-${exercise}">先练 ${exercise.toUpperCase()}</a>
        <a id="emExport" href="${pdfUrl}" ${android ? '' : 'download="' + filename + '"'}>保存 PDF</a>` : ''}
    </div>`;
}

// Keep the host mounted. It owns drafts, desktop keepalive and the window
// controls. The lesson owns its own scroll and never writes bank state.
export function bindElectricStudy(panel, android, syncHost, closePicker) {
  if (!panel || android) return; // Android intercepts these same local links natively.
  let frame, layer, previousFocus, historyEntry = false;
  const readerPath = new URL(readerHome, location.href);
  const plainPath = new URL('plain.html', readerPath);
  const psPath = new URL(powerHome, location.href);
  const finalPaths = new Map(courseHomes.map(([u, title]) => [new URL(u, location.href).pathname, title]));
  const finalsEntry = document.getElementById('finalsEntry');
  if (finalsEntry) finalPaths.set(new URL(finalsEntry.href).pathname, '期末双科冲刺舱');
  const allowed = url => url.origin === readerPath.origin &&
    [readerPath.pathname, plainPath.pathname, psPath.pathname, ...finalPaths.keys()].includes(url.pathname);
  const body = document.body;
  const topbar = document.querySelector('.topbar');
  const size = typeof ResizeObserver === 'function' && new ResizeObserver(updateInset);
  function updateInset() {
    if (!layer) return;
    const height = body.classList.contains('native-window') ? topbar?.getBoundingClientRect().bottom : 0;
    layer.style.top = Math.max(0, height || 0) + 'px';
    layer.setAttribute('aria-modal', String(!body.classList.contains('native-window')));
  }
  function dismiss(back = true) {
    if (!layer) return;
    window.removeEventListener('resize', updateInset);
    window.removeEventListener('pywebviewready', updateInset);
    if (size) size.disconnect();
    layer.remove();
    layer = frame = null;
    body.classList.remove('em-reading');
    syncHost();
    previousFocus?.focus({ preventScroll: true });
    previousFocus = null;
    if (back && historyEntry && history.state?.babylonStudy) history.back();
    historyEntry = false;
  }
  function onKey(event) {
    if (!frame || layer.inert || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    if (!frame.contentWindow?.babylonReaderBack?.()) dismiss();
  }
  function frameReady() {
    const child = frame?.contentDocument;
    const exit = child?.getElementById('bbReturn');
    if (!exit || !allowed(new URL(child.URL))) return;
    if (finalPaths.has(new URL(child.URL).pathname)) {
      exit.textContent = previousFocus === finalsEntry ? '返回题库' : '返回选科';
    }
    layer.querySelector('.em-load').hidden = true;
    const save = child.getElementById('bbExport');
    if (save) save.download = filename;
    child.addEventListener('keydown', onKey);
    child.addEventListener('click', event => {
      const anchor = event.target.closest?.('a[href]');
      if (!anchor || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      if (anchor === exit) {
        event.preventDefault();
        dismiss();
        return;
      }
      const link = new URL(anchor.href);
      // External links keep the device-specific target chosen inside the reader.
      if (allowed(link)) {
        // A single host history entry covers all internal reading and anchor changes.
        event.preventDefault();
        frame.contentWindow.location.replace(link.href);
      }
    });
    frame.focus({ preventScroll: true });
  }
  function open(anchor) {
    if (layer) return;
    previousFocus = anchor;
    layer = document.createElement('div');
    layer.className = 'em-reader';
    layer.setAttribute('role', 'dialog');
    const path = new URL(anchor.href).pathname;
    const power = path === psPath.pathname;
    const finalTitle = finalPaths.get(path);
    layer.setAttribute('aria-label', finalTitle || (power ? '电分速通' : '电机学速通'));
    layer.innerHTML = `<div class="em-load"><button type="button">返回题库</button>
      <a target="_blank" rel="noopener" href="${anchor.href}">单独打开讲义</a>
      ${power || finalTitle ? '' : `<a href="${pdfUrl}" download="${filename}">保存 PDF</a>`}</div>`;
    layer.querySelector('button').addEventListener('click', () => dismiss());
    frame = document.createElement('iframe');
    frame.title = finalTitle || (power ? '电分速通 · 六章视频与练习' : '电机学速通 · 七章视频与练习');
    frame.referrerPolicy = 'no-referrer';
    frame.addEventListener('load', frameReady);
    frame.src = anchor.href;
    layer.append(frame);
    body.classList.add('em-reading');
    try {
      history.pushState({ babylonStudy: true }, '', location.href);
      historyEntry = true;
    } catch { historyEntry = false; }
    updateInset();
    body.append(layer);
    syncHost();
    if (size && topbar) size.observe(topbar);
    window.addEventListener('resize', updateInset);
    window.addEventListener('pywebviewready', updateInset);
    layer.querySelector('button').focus({ preventScroll: true });
  }
  const handleOpen = event => {
    const anchor = event.target.closest?.('a[href]');
    if (!anchor || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !allowed(new URL(anchor.href))) return;
    event.preventDefault();
    open(anchor);
  };
  // Switching the host view leaves the lesson. Utility dialogs, appearance
  // and window controls must keep the same iframe and scroll position.
  topbar.addEventListener('click', event => {
    if (!layer || layer.inert) return;
    if (event.target.closest('.nav-tab')) {
      const fromPicker = previousFocus.closest('#subjectModal');
      dismiss();
      if (fromPicker) closePicker();
    } else if (event.target.closest('#btnSubjectModal')) {
      dismiss();
    }
  }, true);
  panel.addEventListener('click', handleOpen);
  finalsEntry?.addEventListener('click', handleOpen);
  document.getElementById('subjectModalBody')?.addEventListener('click', handleOpen);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('popstate', () => dismiss(false));
}
