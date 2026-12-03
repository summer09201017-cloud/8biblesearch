#!/usr/bin/env node
// 部署閘門 v2(品質守門員)。Netlify build 時執行(netlify.toml [build].command,帶 --selftest)。
// 任何檢查失敗 → exit 1 → 部署失敗 → 線上維持上一版。本機 push 前由全域 hook deploy-gate-pre-push.mjs 跑同一支。
//
// 起因(2026-07-19 兩起事故):
//   ① 白屏:beacon snippet 插進 buildNotesPrintHtml() 模板字串,未跳脫的 </script> 提早關閉主腳本。
//   ② VERSE_COUNTS 常數與資料檔脫節(民數記漏第 9 章、箴言漏 10 章、林前16=10),節選單錯 43+ 格。
//
// --selftest:先拿 tests/fixtures/broken-20260719-whitescreen.html(①的真兇)驗「閘門抓得到」,
//            再驗正式檔。守門員先驗自己,才不會有人日後重構時悄悄弄丟關鍵檢查。
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const SELFTEST = process.argv.includes('--selftest');
const FIXTURE = 'tests/fixtures/broken-20260719-whitescreen.html';

// ---- 可重用檢查核心:回傳 failures 陣列(空=通過) ----
function checkHtml(html, label) {
  const fails = [];
  if (!/<\/html>\s*$/.test(html)) fails.push(`${label} 結尾不是 </html>(檔案可能被截斷)`);
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (blocks.length < 2) fails.push(`${label} 內嵌 <script> 區塊只有 ${blocks.length} 個(預期 ≥2:主腳本＋頁尾 beacon)`);
  blocks.forEach((m, i) => {
    try { new Function(m[1]); } catch (e) { fails.push(`${label} script 區塊 ${i + 1} JS 語法錯誤:${e.message}`); }
  });
  if (blocks[0] && blocks[0][1].length < 100000) {
    fails.push(`${label} 主腳本只有 ${blocks[0][1].length} 字元(正常 >150k)——可能被字串裡的 </script> 提早關閉`);
  }
  // 列印模板字串(buildNotesPrintHtml)不得含未跳脫的 </script>
  const tplEnd = html.indexOf('</body></html>`');
  const firstClose = html.replace(/<script src="[^"]*"><\/script>/g, (m) => ' '.repeat(m.length)).indexOf('</script>');   // 外部 <script src> 的收尾不算(season.js 在 <head>)
  if (tplEnd > -1 && firstClose > -1 && firstClose < tplEnd) {
    fails.push(`${label} 主腳本的 </script> 出現在列印模板字串結束之前——有 </script> 混進了模板字串`);
  }
  // git 衝突標記殘留
  if (/^(<{7}|={7}|>{7})( |$)/m.test(html)) fails.push(`${label} 殘留 git 衝突標記(<<<<<<< / ======= / >>>>>>>)`);
  return fails;
}

let failed = 0;
const fail = (m) => { console.error('❌ ' + m); failed = 1; };
const ok = (m) => console.log('✅ ' + m);

// ---- 0. selftest:閘門必須抓得到「真兇」fixture ----
if (SELFTEST) {
  if (!existsSync(FIXTURE)) fail(`selftest fixture 不見了:${FIXTURE}(守門員失憶——請從 git 歷史救回)`);
  else {
    const brokenFails = checkHtml(readFileSync(FIXTURE, 'utf8'), 'fixture');
    if (brokenFails.length === 0) fail('🚨 閘門對 07-19 白屏真兇 fixture 全部放行——關鍵檢查被弄丟了,禁止部署!');
    else ok(`selftest:真兇 fixture 被 ${brokenFails.length} 項檢查攔下(閘門健在)`);
  }
}

// ---- 1. index.html 結構完整性 ----
const htmlFails = checkHtml(readFileSync('index.html', 'utf8'), 'index.html');
htmlFails.forEach(fail);
if (htmlFails.length === 0) ok('index.html 結構完整(script 逐塊可解析/模板字串完整/無衝突標記)');

// ---- 2. sw.js ----
const sw = readFileSync('sw.js', 'utf8');
try { new Function(sw); ok('sw.js 可解析'); } catch (e) { fail('sw.js JS 語法錯誤:' + e.message); }
const ver = sw.match(/CACHE_NAME\s*=\s*'bible-multi-v(\d+)'/);
if (!ver) fail("sw.js 找不到 CACHE_NAME = 'bible-multi-vN'");
else ok('SW 版本 v' + ver[1]);

// ---- 3. 資料檔:data/*.json 都要能 JSON.parse(抓截斷/壞檔) ----
const html = readFileSync('index.html', 'utf8');
let dataFiles = [];
try { dataFiles = readdirSync('data').filter((f) => f.endsWith('.json') && !f.startsWith('_')); } catch (e) { fail('讀不到 data/ 目錄:' + e.message); }
const datasets = {};
for (const f of dataFiles) {
  try {
    const j = JSON.parse(readFileSync('data/' + f, 'utf8'));
    if (!j || Object.keys(j).length === 0) fail(`data/${f} 是空物件`);
    else datasets[f.replace('.json', '')] = j;
  } catch (e) { fail(`data/${f} JSON 解析失敗:${e.message}`); }
}
if (dataFiles.length && !failed) ok(`data/*.json ${dataFiles.length} 檔全部可解析`);

// ---- 4. VERSE_COUNTS 常數 ↔ 資料檔一致(07-19 事故②的迴歸防線) ----
// 規則:每章節數 = 所有譯本資料檔該章最大節號的最大值(涵蓋約7:53 這類版本差異)。
try {
  const vcSrc = /const VERSE_COUNTS = \{(.*?)\};/.exec(html);
  if (!vcSrc) fail('index.html 找不到 VERSE_COUNTS 常數');
  else {
    const vc = new Function('return {' + vcSrc[1] + '}')();
    let cellBad = 0;
    for (let bid = 1; bid <= 66; bid++) {
      const arr = vc[bid] || [];
      for (let c = 1; c <= arr.length; c++) {
        let mx = 0;
        for (const d of Object.values(datasets)) {
          const ch = d[String(bid)] && d[String(bid)][String(c)];
          if (ch) mx = Math.max(mx, ...Object.keys(ch).map(Number));
        }
        if (mx && arr[c - 1] !== mx) { cellBad++; if (cellBad <= 5) fail(`VERSE_COUNTS 書${bid} ${c}章=${arr[c - 1]},資料=${mx}`); }
      }
    }
    if (cellBad > 5) fail(`VERSE_COUNTS 共 ${cellBad} 格與資料不一致(僅列前 5)`);
    if (cellBad === 0) ok('VERSE_COUNTS 1189 章逐格與資料檔一致');
  }
} catch (e) { fail('VERSE_COUNTS 檢查失敗:' + e.message); }

// ---- 6. 聖誕季自動換裝(2026-11-28):日期邊界 + <head> 載入 season.js + SW 預先快取 + 版號一致 ----
try {
  const vm = await import('node:vm');
  const sbx = { location: { search: '' }, document: null }; sbx.window = sbx;
  vm.runInNewContext(readFileSync('season.js', 'utf8'), sbx);
  const on = (y, m, d) => sbx.isXmasSeason(new Date(y, m - 1, d, 12));
  const cases = [
    [2026, 11, 28, false], [2026, 11, 29, true],   // 2026 聖誕在週五 => 將臨期 11/29 開始
    [2026, 12, 25, true], [2026, 12, 31, true], [2027, 1, 6, true], [2027, 1, 7, false],
    [2022, 11, 26, false], [2022, 11, 27, true],   // 2022 聖誕在週日 => 11/27 開始
    [2027, 11, 27, false], [2027, 11, 28, true],   // 2027 聖誕在週六 => 11/28 開始
    [2026, 7, 1, false], [2026, 10, 31, false], [2027, 2, 1, false],
  ];
  let bad = 0;
  for (const [y, m, d, want] of cases) if (on(y, m, d) !== want) { bad++; fail(`season.js:${y}/${m}/${d} 應該${want ? '' : '不'}是聖誕季`); }
  const hi = html.indexOf('src="/season.js"');
  if (hi < 0 || hi > html.indexOf('</head>')) { bad++; fail('index.html 要在 <head> 載入 season.js(放後面會先閃一下平常的樣子)'); }
  if (!/SHELL\s*=\s*\[[^\]]*'\/season\.js'/.test(sw)) { bad++; fail("sw.js SHELL 預先快取清單缺 '/season.js'"); }
  const appV = /var APP_VERSIONS = \[\s*\{\s*"v": "v(\d+)"/.exec(html);
  if (!appV || !ver || appV[1] !== ver[1]) { bad++; fail(`版號不一致:index.html APP_VERSIONS 最新 v${appV && appV[1]} vs sw.js v${ver && ver[1]}`); }
  // v107(2026-12-03):換成全艦隊新版 season.js(正本在大廳 hfpc-bible-games/public/season.js)。下面逐條擋「換回舊版」:
  //   頁面開著跨過 1/6 要自己換回(回到前景時重判 + 每分鐘重判)、?xmas= 只認 0 與 1、聖誕樣式只在螢幕上套用(列印不帶裝飾)。
  //   假環境的視窗與文件各有一張事件表:pageshow 只會在視窗上來、visibilitychange 只會在文件上來,
  //   綁錯對象真瀏覽器不會動,兩者共用一張表的假環境卻會綠。
  const seasonSrc = readFileSync('season.js', 'utf8');
  const boot = (search, now) => {
    const cls = new Set(), W = {}, Dc = {}, ticks = [];
    let t = now;
    const reg = (L) => (e, f) => { (L[e] ||= []).push(f); };
    class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } }
    const doc = { hidden: false, addEventListener: reg(Dc),
      documentElement: { classList: { add(c) { cls.add(c); },
        toggle(c, v) { if (v === undefined) v = !cls.has(c); if (v) cls.add(c); else cls.delete(c); return v; } } } };
    const s = { location: { search }, document: doc, addEventListener: reg(W), Date: FakeDate, URLSearchParams,
      setInterval: (f, ms) => { ticks.push({ f, ms }); return ticks.length; } };
    s.window = s;
    vm.runInNewContext(seasonSrc, s);
    return { has: () => cls.has('xmas'), at: (v) => { t = v; }, doc, ticks,
      win: (e) => (W[e] || []).forEach((f) => f()), docFire: (e) => (Dc[e] || []).forEach((f) => f()),
      nW: (e) => (W[e] || []).length, nD: (e) => (Dc[e] || []).length };
  };
  const D = (y, m, d) => new Date(y, m - 1, d, 12).getTime();
  const sfail = (m) => { bad++; fail('season.js:' + m); };
  const b = boot('', D(2027, 1, 6));
  if (!b.has()) sfail('1/6 開頁應該有聖誕裝飾(不然後面「跨到 1/7 拿掉」是空測)');
  if (b.nW('pageshow') !== 1 || b.nD('pageshow') !== 0) sfail('pageshow 要綁在視窗上(綁在文件上瀏覽器不會通知)');
  if (b.nD('visibilitychange') !== 1 || b.nW('visibilitychange') !== 0) sfail('visibilitychange 要綁在文件上');
  b.at(D(2027, 1, 7)); b.doc.hidden = true; b.docFire('visibilitychange');
  if (!b.has()) sfail('頁面被切到背景(hidden)時不該重判,回到前景才判');
  b.doc.hidden = false; b.docFire('visibilitychange');
  if (b.has()) sfail('頁面開著跨到 1/7、叫回前景時沒拿掉聖誕裝飾');
  b.at(D(2027, 11, 28)); b.win('pageshow');
  if (!b.has()) sfail('pageshow 遇到將臨期沒換上聖誕裝飾');
  const n = boot('', D(2027, 1, 6));   // 整夜開在最前面沒動:pageshow 與 visibilitychange 都不會來
  if (n.ticks.length !== 1 || !(n.ticks[0].ms > 0 && n.ticks[0].ms <= 600000)) sfail('要有一個定時重判(十分鐘內一次),整夜開在最前面才換得回來');
  else { n.at(D(2027, 1, 7)); n.ticks[0].f(); if (n.has()) sfail('整夜開在最前面跨到 1/7,定時重判沒拿掉聖誕裝飾'); }
  const f1 = boot('?xmas=1', D(2026, 7, 1));
  if (!f1.has()) sfail('?xmas=1 沒強制打開');
  f1.win('pageshow'); f1.docFire('visibilitychange'); f1.ticks.forEach((k) => k.f());
  if (!f1.has()) sfail('?xmas=1 強制打開後,重判把裝飾拿掉了');
  if (boot('?a=b&xmas=0', D(2026, 12, 25)).has()) sfail('?xmas=0 沒強制關掉');
  for (const q of ['?xmas=1x', '?xmas=1.5', '?xmas=1-']) if (boot(q, D(2026, 7, 1)).has()) sfail(`${q} 不該算強制打開`);
  const f0 = boot('?xmas=0', D(2026, 12, 25));   // 季內強制關掉:之後回前景、定時重判都不能把裝飾加回來
  f0.win('pageshow'); f0.docFire('visibilitychange'); f0.ticks.forEach((k) => k.f());
  if (f0.has()) sfail('?xmas=0 強制關掉後,重判又把裝飾加回來了');
  for (const q of ['?xmas=0x', '?xmas=0-', '?xmas=00', '?xmas=']) if (!boot(q, D(2026, 12, 25)).has()) sfail(`${q} 不該算強制關掉(季內要照日期打開)`);
  // 列印:主樣式表裡每一條 html.xmas 規則都要住在「限螢幕」的 @media 裡(這站的聖誕裝飾全是標題列的背景圖與上方留白,
  //   不套用就等於印出平常的標題列)。逐條走大括號找它的外層,不是只找字串在不在。
  {
    const styleBlock = (/<style>([\s\S]*?)<\/style>/.exec(html) || [])[1] || '';
    const css = styleBlock.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    const stack = [];
    let last = 0, xmasRules = 0, loose = 0;
    for (let i = 0; i < css.length; i++) {
      const ch = css[i];
      if (ch === ';') last = i + 1;
      else if (ch === '{') {
        const prelude = css.slice(last, i).trim().replace(/\s+/g, ' ');
        if (/\.xmas\b/.test(prelude)) {   // 不只認 html.xmas:寫成 .xmas .app-brand 也是同一回事
          xmasRules++;
          // 外層 @media 的每一支(逗號分開)都要以 screen 或 only screen 開頭才算「限螢幕」:
          //   「screen, all」「screen, print」列印照樣套用;「not screen」反過來——螢幕沒有、列印才有。只找 screen 這個字會放行。
          const screenOnly = stack.some((p) => {
            const mq = /^@media\s+(.+)$/i.exec(p);
            return !!mq && mq[1].split(',').every((q) => /^(only\s+)?screen\b/i.test(q.trim()));
          });
          if (!screenOnly) { loose++; fail(`index.html 聖誕樣式「${prelude}」沒有包在 @media screen 裡(列印會把聖誕裝飾印出來)`); }
        }
        stack.push(prelude); last = i + 1;
      } else if (ch === '}') { stack.pop(); last = i + 1; }
    }
    if (xmasRules < 2) { bad++; fail(`index.html 主樣式表只找到 ${xmasRules} 條聖誕(.xmas)規則(預期 ≥2:標題列裝飾 + 手機留白)——列印檢查是空測`); }
    if (stack.length) { bad++; fail(`index.html 主樣式表大括號沒對齊(多開 ${stack.length} 層)`); }
    // 上面只走訪主樣式表(第一個不帶屬性的 <style>)。別的 <style>、<style media=…>、或程式裡若也寫了 .xmas,這裡看不到
    //   ⇒ 直接擋:聖誕樣式一律放主樣式表,別處出現就紅(2026-12-03 請別家審程式時指出的漏洞)。
    const stray = (html.replace(/<style>[\s\S]*?<\/style>/, '').match(/\.xmas\b/g) || []).length;
    if (stray) { bad++; fail(`index.html 主樣式表以外還有 ${stray} 處 .xmas(別的 <style> 或程式裡)——列印檢查只看主樣式表,聖誕樣式請都放在那裡`); }
    bad += loose;
  }
  if (!bad) ok('聖誕季:日期邊界、<head> 載入 season.js、SW 預先快取、版號一致、開著跨日會換回、預覽參數只認 0/1、列印不帶裝飾');
} catch (e) { fail('聖誕季檢查失敗:' + e.message); }

// ---- 7. 斷網重開(2026-12-03 v108):SHELL 預先快取的每一項,斷網時 Service Worker 都要交得出來 ----
//   v106 把 /season.js 加進 SHELL,但 fetch 那段沒有接它 ⇒ 存了不讀:沒網路時瀏覽器自己去抓、抓不到,聖誕裝飾出不來,
//   而第 6 段「SHELL 有沒有列 /season.js」那條照樣綠(2026-12-03 請別家審程式時抓到,真瀏覽器斷網重現)。
//   這裡真的把 sw.js 跑起來:假快取、假網路 → 安裝 → 斷網 → 逐項要,看拿到的是不是預先存的那一份。
try {
  const vm = await import('node:vm');
  const ORIGIN = 'https://gate.test';
  const store = new Map();   // 快取名 → Map(路徑 → 回應)
  let online = true;
  const keyOf = (r) => new URL(typeof r === 'string' ? r : r.url, ORIGIN).pathname;
  const mk = (p, src) => ({ ok: true, redirected: false, path: p, src, clone() { return this; } });
  const cacheOf = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    const m = store.get(name);
    return {
      add: async (u) => { if (!online) throw new TypeError('Failed to fetch'); m.set(keyOf(u), mk(keyOf(u), 'precache')); },
      put: async (r, resp) => { m.set(keyOf(r), resp); },
      match: async (r) => m.get(keyOf(r)),
    };
  };
  const handlers = {};
  const sbx = {
    self: { location: { origin: ORIGIN }, addEventListener: (e, f) => { handlers[e] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches: {
      open: async (n) => cacheOf(n), keys: async () => [...store.keys()], delete: async (n) => store.delete(n),
      match: async (r) => { for (const m of store.values()) { const hit = m.get(keyOf(r)); if (hit) return hit; } return undefined; },
    },
    fetch: async (r) => { if (!online) throw new TypeError('Failed to fetch'); return mk(keyOf(r), 'network'); },
    URL, Response: { error: () => ({ ok: false, type: 'error' }) },
  };
  vm.runInNewContext(sw, sbx);
  const shell = (((/SHELL\s*=\s*\[([^\]]*)\]/.exec(sw) || [])[1] || '').match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  let bad7 = 0;
  if (!handlers.install || !handlers.fetch) { bad7++; fail('sw.js 沒有 install 或 fetch 處理段(斷網檢查跑不起來)'); }
  else if (shell.length < 3) { bad7++; fail(`sw.js SHELL 只解析出 ${shell.length} 項(斷網檢查是空測)`); }
  else {
    let installed;
    handlers.install({ waitUntil: (p) => { installed = p; } });
    await installed;
    online = false;
    for (const u of shell) {
      let answer;
      handlers.fetch({ request: { method: 'GET', url: ORIGIN + u }, respondWith: (p) => { answer = p; } });
      const got = answer === undefined ? null : await Promise.resolve(answer).catch(() => null);
      if (!got || got.path !== u || got.src !== 'precache') {
        bad7++; fail(`sw.js:斷網時拿不到預先快取的 ${u}(有存進快取,但 fetch 那段沒有去讀它 ⇒ 沒網路時這個檔會載不到)`);
      }
    }
  }
  if (!bad7) ok(`斷網重開:SHELL 預先快取的 ${shell.length} 項,斷網時都交得出來`);
} catch (e) { fail('斷網重開檢查失敗:' + e.message); }

// ---- 5. manifest ----
try { JSON.parse(readFileSync('manifest.webmanifest', 'utf8')); ok('manifest.webmanifest 可解析'); }
catch (e) { fail('manifest.webmanifest 壞了:' + e.message); }

if (failed) { console.error('\n🛑 部署閘門未通過,中止部署(線上維持前一版)'); process.exit(1); }
console.log('\n🟢 部署閘門全數通過');
