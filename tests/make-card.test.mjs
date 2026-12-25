// 「做成圖卡」按鈕的測試。跑法(在 repo 根目錄):node --test tests/make-card.test.mjs
// 直接抽 index.html 裡正式的那一段(MAKE-CARD)來跑,不另外抄一份邏輯。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { verseCardLink, CARD_SITE } from '../vendor/verse-card-link.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const html = read('index.html');
const pick = (re, what) => { const m = re.exec(html); assert.ok(m, 'index.html 找不到:' + what); return m[1]; };

const BOOKS = new Function('return ' + pick(/const BOOKS = (\[[\s\S]*?\n\]);/, 'BOOKS'))();
const VERSE_COUNTS = new Function('return ' + pick(/const VERSE_COUNTS = (\{.*?\});/, 'VERSE_COUNTS'))();
const code = pick(/\/\/ ====== MAKE-CARD BEGIN ======\n([\s\S]*?)\/\/ ====== MAKE-CARD END ======/, 'MAKE-CARD 區塊');

/** 用假的頁面跑正式程式:回傳按鈕目前的狀態 */
function page(win) {
  const a = { hidden: true, href: undefined, removeAttribute(k) { delete this[k]; } };
  const document = { getElementById: (id) => (id === 'btn-note-card' ? a : null) };
  const api = new Function('BOOKS', 'document', 'window', code + '\nreturn { verseCardRef, renderNoteCardLink };')(BOOKS, document, win);
  return { a, ...api };
}

// 使用者 2026-12-26 選的「淡金格子」= 圖卡站「五餅二魚」那一套;故意在這裡另寫一份,index.html 被改到才會紅
const LOOK = [['p', 'butter'], ['g', 'gingham'], ['k', 'auto'], ['e', 'none'], ['s', 'loaves'], ['l', 'corner'], ['w', 'on'], ['f', 'round']];

test('連結組得對:出處用書卷簡稱,帶 pick、r 與淡金格子的樣子,不帶經文字', () => {
  const { a, renderNoteCardLink } = page({ verseCardLink });
  for (const [bid, chap, sec, want] of [
    [43, 3, 16, '約3:16'],        // 約翰福音
    [52, 5, 14, '帖前5:14'],      // 書名簡稱兩個字
    [9, 17, 45, '撒上17:45'],
    [19, 23, 1, '詩23:1'],        // 詩篇
    [19, 119, 105, '詩119:105'],  // 三位數的章與節
    [62, 4, 8, '約一4:8'],        // 簡稱裡有數字的「一」
    [65, 1, 24, '猶1:24'],        // 只有一章的書
  ]) {
    renderNoteCardLink(bid, chap, sec);
    assert.equal(a.hidden, false, want);
    const u = new URL(a.href);
    assert.equal(u.origin + u.pathname, CARD_SITE + '/card');
    assert.deepEqual([...u.searchParams.entries()], [['pick', '1'], ['r', want], ...LOOK]);
    assert.equal(a.href.split('?').length, 2, '網址裡只能有一個問號');
  }
});

test('換一節,連結跟著換;沒有出處可帶時按鈕藏起來、舊連結也拿掉', () => {
  const { a, renderNoteCardLink } = page({ verseCardLink });
  renderNoteCardLink(43, 3, 16);
  const first = a.href;
  renderNoteCardLink(43, 3, 17);
  assert.notEqual(a.href, first);
  renderNoteCardLink(43, 7, 53); // 和合本沒有約 7:53(併在 8:1)
  assert.equal(a.hidden, true);
  assert.equal(a.href, undefined);
  renderNoteCardLink(99, 1, 1);
  assert.equal(a.hidden, true);
});

test('連結工具沒載到(舊瀏覽器):不長按鈕,也不丟錯', () => {
  const { a, renderNoteCardLink } = page({});
  renderNoteCardLink(43, 3, 16);
  assert.equal(a.hidden, true);
});

test('66 卷每一節:有按鈕 ⇔ 和合本那一節有自己的經文', () => {
  const { verseCardRef } = page({ verseCardLink });
  const unv = JSON.parse(read('data/unv.json'));
  let on = 0, off = 0;
  for (const b of BOOKS) VERSE_COUNTS[b.bid].forEach((cnt, i) => {
    for (let s = 1; s <= cnt; s++) {
      const t = unv[b.bid]?.[i + 1]?.[s];
      const has = typeof t === 'string' && /[一-鿿]/.test(t); // 判準同 index.html 的 normalizeMergedMarkers
      assert.equal(verseCardRef(b.bid, i + 1, s) !== '', has, `${b.chineses}${i + 1}:${s}`);
      if (has) on++; else off++;
    }
  });
  assert.ok(on > 31000 && off > 0, `有 ${on} 節、沒有 ${off} 節`);
});

test('頁面上只有一顆,另開分頁,預設藏著;筆記視窗每次打開都會更新它', () => {
  const tags = html.match(/<a [^>]*id="btn-note-card"[^>]*>/g) || [];
  assert.equal(tags.length, 1);
  assert.match(tags[0], /target="_blank"/);
  assert.match(tags[0], /rel="noopener"/);
  assert.match(tags[0], / hidden>/);
  assert.match(html, /function openNoteModal\([^)]*\) \{\n[^}]*\};\n[^\n]*\n  renderNoteCardLink\(bid, chap, sec\);/);
  assert.match(html, /<script type="module">\nimport \{ verseCardLink \} from '\.\/vendor\/verse-card-link\.mjs';\nwindow\.verseCardLink = verseCardLink;\n<\/script>/);
});

test('斷網也開得到:連結工具在預先快取清單裡', () => {
  assert.match(read('sw.js'), /SHELL\s*=\s*\[[^\]]*'\/vendor\/verse-card-link\.mjs'/);
});

test('照抄的檔跟正本一樣(這台機沒有正本就跳過)', (t) => {
  const up = ['/.claude/skills/verse-card-link-kit/assets/verse-card-link.mjs']
    .map((p) => homedir() + p).find((p) => existsSync(p));
  if (!up) return t.skip('🟡 這台機找不到正本,這一輪沒有檢查');
  assert.equal(read('vendor/verse-card-link.mjs'), readFileSync(up, 'utf8').replace(/\r\n/g, '\n'));
});
