import test from 'node:test';
import assert from 'node:assert/strict';
import { newPractice, restorePractice, validPaper } from '../web/practice.mjs';
import { applyUpdate } from '../web/update-platform.mjs';

test('legacy untimed papers, half-points and non-100 totals survive; invalid weights do not', () => {
  const ids = ['x', 'y'], bank = { questions: ids.map(id => ({ id })) };
  const restore = paper => restorePractice(newPractice(ids, '旧卷', paper), bank).paper;
  const timed = { minutes: 35, points: { x: .5, y: 42 } };
  assert.deepEqual(restore(timed), timed);
  assert.ok(restore({ points: { x: null, y: null } }));
  for (const x of [Infinity, -1, 0, 0.25, '2', null, Number.MAX_VALUE]) {
    assert.equal(restore({ minutes: 35, points: { x, y: 1 } }), null);
  }
  assert.equal(validPaper({ minutes: 1, points: { x: 2**51, y: 2**51 } }, ids), false);
  for (const minutes of [0, .5, Infinity, Number.MAX_VALUE]) {
    assert.equal(validPaper({ ...timed, minutes }, ids), false);
  }
});

test('Android stuck installer has a finite poll budget; desktop errors never display raw paths', async () => {
  let polls = 0;
  const previous = { window: globalThis.window, setTimeout: globalThis.setTimeout, fetch: globalThis.fetch };
  try {
    globalThis.window = { BabylonUpdater: {
      applyUpdate() {},
      snapshot() { polls++; return '{"status":"downloading"}'; },
    } };
    globalThis.setTimeout = callback => queueMicrotask(callback);
    await assert.rejects(() => applyUpdate({ isAndroid: true }, () => {}), /超时/);
    assert.equal(polls, 600);
    globalThis.setTimeout = previous.setTimeout;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: 'private file path' }), { status: 500 });
    await assert.rejects(() => applyUpdate({ isDesktop: true }, () => {}), /^Error: Windows 更新失败，请检查网络和可用空间。$/);
  } finally {
    Object.assign(globalThis, previous);
    if (!previous.window) delete globalThis.window;
  }
});
