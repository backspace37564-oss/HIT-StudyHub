// Python serves the extracted Web ZIP through the production Windows handler.
// Let jsdom load all resources in parallel, including the real reader iframe.
const assert = require('node:assert/strict');
const {JSDOM, VirtualConsole, ResourceLoader} = require('jsdom');
const base = process.argv[2];
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);

class Local extends ResourceLoader {
  fetch(url, options) {
    assert.equal(new URL(url).origin, base);
    return super.fetch(url, options);
  }
}

async function wait(check, errors) {
  const end = Date.now() + 15000;
  while (!check()) {
    assert.deepEqual(errors, []);
    if (Date.now() > end) throw Error('Timeout: ' + check);
    await new Promise(resolve => setTimeout(resolve, 30));
  }
}

async function main() {
  const errors = [];
  const dom = await JSDOM.fromURL(base + '/index.html', {
    runScripts: 'dangerously', pretendToBeVisual: true, resources: new Local(),
    virtualConsole: new VirtualConsole().on('jsdomError', e => errors.push([e.message, e.detail?.code])),
    beforeParse(w) {
      w.AbortController = AbortController;
      w.CSS = {escape: id => id};
      w.matchMedia = () => ({matches: false, addEventListener() {}});
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.fetch = async (path, options) => {
        const url = new URL(path, base);
        assert.equal(url.origin, base);
        assert.ok(['/api/info', '/api/ping', '/api/course-packs'].includes(url.pathname));
        return fetch(url, options);
      };
    }
  });
  const w = dom.window, d = w.document;
  const get = selector => d.querySelector(selector);
  try {
    await wait(() => get('#chapterQuestionList .q-card'), errors);
    const first = get('#chapterQuestionList .q-card');
    const progress = w.localStorage.getItem('hit_studyhub_state_v2');
    for (let i = 0; i < 2; i++) {
      get('#finalsEntry').focus();
      get('#finalsEntry').click();
      await wait(() => get('.em-reader iframe')?.contentDocument?.querySelector('[data-task]') &&
        get('.em-load').hidden, errors);
      const child = get('.em-reader iframe').contentDocument;
      assert.equal(child.querySelector('#bbReturn').textContent, '返回题库');
      for (const mode of ['dark', 'light']) {
        w.BabylonAppearance.choose(mode);
        assert.equal(child.documentElement.dataset.bbTheme, mode);
      }
      const task = child.querySelector('[data-task]');
      assert.equal(task.checked, i === 1);
      if (!i) task.click();
      child.querySelector('[data-tab="lookup"]').click();
      assert.equal(child.querySelectorAll('#results article').length, 107);
      child.querySelector('#bbReturn').click();
      await wait(() => !get('.em-reader') && !w.history.state?.babylonStudy, errors);
      assert.equal(d.activeElement, get('#finalsEntry'));
      assert.equal(get('#chapterQuestionList .q-card'), first);
      assert.equal(w.localStorage.getItem('hit_studyhub_state_v2'), progress);
    }
    assert.deepEqual(errors, []);
    console.log('Loopback ZIP: parallel boot, themes, 107 formulas, return and persisted task passed');
  } finally { w.close(); }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
