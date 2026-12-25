#!/usr/bin/env node
/* verse-card-link.mjs —— 產「做成圖卡」的連結(skill verse-card-link-kit 的資產,2026-12-25)
 *
 * 零相依;瀏覽器、Node、Cloudflare Worker 都能用(只用 URLSearchParams)。
 * 「經文圖卡」那個站(repo hfpc-verse-card)的卡片內容全部放在網址上、站上不存任何東西,
 * 所以別的站要「把這一節做成圖卡」只要給一個連結,不必接 API、不必存資料。
 *
 * 三種連結:
 *   ① 只給出處(建議)  /card?pick=1&r=約3:16        圖卡站自己取和合本那一節,一打開就畫好;人可以在那一頁換節、換樣子
 *   ② 給一段字          /card?t=<字>&r=<出處或作者>   照這段字畫(不是和合本的字:金句、禱告、公版詩歌的一句歌詞);最多 CARD_MAX 個字
 *   ③ 開賀卡            /card?holiday=<節日代號>      一打開就是賀卡那一塊(代號看圖卡 repo 的 public/holidays.js 的 k)
 * 從 LINE 訊息裡點開的連結,最前面要加 openExternalBrowser=1(LINE 裡面的瀏覽器存圖、分享是壞的)⇒ 傳 fromLine: true。
 *
 * ★ 這支是「複製過去用」的:貼進別的站時整支照抄,不要改參數名。圖卡站的網址規則以它 repo 的
 *   public/cardlib.js(CARD_MAX、normalizeCard)、public/card.js(pick / t / r / holiday)為準;那邊改了這裡跟著改,並重跑 --selftest。
 * ★ 自己站上的字要送去畫成圖 ⇒ 先確定那段字可以公開轉貼(有版權的歌詞、書摘不可以)。
 *
 * 給 AI 呼叫用(Tool Calling):TOOL 是工具定義(共用層 scripts/lib/llm-api.mjs 的 askTools 吃的 { name, description, parameters });
 *   runTool(args) 是它的執行函式;toolFor('claude' | 'openai' | 'gemini') 轉成各家自己的格式。
 *
 * 命令列:node verse-card-link.mjs --ref "約3:16"                   印連結
 *         node verse-card-link.mjs --text "…" --ref "…" [--line]   印連結
 *         node verse-card-link.mjs --selftest
 */

export const CARD_SITE = 'https://hfpc-verse-card.summer09201017.workers.dev';
/** 卡片上最多幾個字(= 圖卡 repo public/cardlib.js 的 CARD_MAX;那一頁超過會截掉) */
export const CARD_MAX = 140;
/** 出處最多幾個字(= normalizeCard 對 ref 的上限) */
export const REF_MAX = 40;
const EXTERNAL = 'openExternalBrowser';

/** 跟圖卡站 normalizeCard 同一套清法,只拿來「量長度」;送出去的字不照這個改(「　神」的全形空格要原樣送,那一頁會放回去) */
const cleaned = (v) => String(v ?? '').replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim();

/** 照「字」截短到最多 max 個 UTF-16 單位:不可以把一個表情符號從中間切開 */
function cut(s, max) {
  let out = '';
  for (const ch of Array.from(s)) {
    if (out.length + ch.length > max) break;
    out += ch;
  }
  return out.trimEnd();
}

/**
 * 產連結。什麼都沒給 ⇒ 回 null(呼叫端據此不要長那顆鈕,不要生出一個壞連結)。
 * @param {{ ref?: string, text?: string, holiday?: string, fromLine?: boolean, site?: string }} o
 * @returns {{ url: string, mode: 'pick'|'text'|'holiday', truncated: boolean } | null}
 */
export function verseCardLink({ ref = '', text = '', holiday = '', fromLine = false, site = CARD_SITE } = {}) {
  const base = String(site || CARD_SITE).replace(/\/+$/, '');
  const t = String(text ?? '').trim();
  const r = cut(cleaned(ref), REF_MAX);
  const h = String(holiday ?? '').trim();
  const q = new URLSearchParams();
  if (fromLine) q.set(EXTERNAL, '1'); // 一定要第一個:字很長時網址超過一千字,放前面最穩
  let mode;
  let truncated = false;
  if (cleaned(t)) {
    mode = 'text';
    truncated = cleaned(t).length > CARD_MAX;
    q.set('t', truncated ? cut(cleaned(t), CARD_MAX) : t);
    if (r) q.set('r', r);
  } else if (r) {
    mode = 'pick';
    q.set('pick', '1');
    q.set('r', r);
  } else if (/^[a-z0-9-]{1,40}$/i.test(h)) {
    mode = 'holiday';
    q.set('holiday', h);
  } else {
    return null;
  }
  return { url: `${base}/card?${q.toString()}`, mode, truncated };
}

/* ───────────── 給 AI 呼叫用(Tool Calling)───────────── */

export const TOOL = {
  name: 'make_verse_card',
  description:
    '把一節聖經經文(或一句話)做成可以存成圖片、傳到聊天群組的圖卡,回傳圖卡頁的網址。' +
    '使用者說「做成圖卡 / 做一張卡 / 經文卡」而且講得出是哪一節或哪一句話時呼叫。' +
    '只知道出處時只給 ref(例:「約翰福音 3:16」「詩 23:1-3」),圖卡頁會自己取和合本經文,不要自己背經文填進 text。' +
    '要用別的文字(金句、禱告、祝福的話)時給 text(最多 140 個字)與 ref(出處或作者)。' +
    '這個工具只產生網址:不傳送訊息、不儲存內容。使用者沒有要做圖卡時不要呼叫。',
  parameters: {
    type: 'object',
    properties: {
      ref: { type: 'string', description: '經文出處,例如「約翰福音 3:16」「腓 4:6-7」;或自訂文字的出處、作者。' },
      text: { type: 'string', description: '要畫在卡片上的字(不是和合本經文時才給)。最多 140 個字,超過會被截短。' },
    },
    required: [],
    additionalProperties: false,
  },
};

/** 工具的執行函式:回給模型看的結果(一律是可以 JSON 化的物件;出錯回 { error },不丟例外) */
export function runTool(args = {}, { fromLine = false, site = CARD_SITE } = {}) {
  const a = args && typeof args === 'object' ? args : {};
  const out = verseCardLink({ ref: typeof a.ref === 'string' ? a.ref : '', text: typeof a.text === 'string' ? a.text : '', fromLine, site });
  if (!out) return { error: '沒有出處也沒有文字,做不出圖卡。請先問使用者要哪一節經文或哪一句話。' };
  const note = out.mode === 'pick'
    ? '這個網址一打開就是那一節的圖卡(和合本),可以在那一頁換樣子、存成圖片。'
    : out.truncated ? `文字超過 ${CARD_MAX} 個字,卡片上只放得下前面那一段。` : '這個網址一打開就是這段字的圖卡,可以在那一頁換樣子、存成圖片。';
  return { url: out.url, note };
}

/** 把 TOOL 轉成各家自己的格式(共用層的 askTools 直接吃 TOOL,不用轉;自己打 API 時才用) */
export function toolFor(vendor) {
  const { name, description, parameters } = TOOL;
  if (vendor === 'claude') return { name, description, input_schema: parameters };
  if (vendor === 'openai') return { type: 'function', function: { name, description, parameters } };
  if (vendor === 'gemini') {
    const { additionalProperties, ...rest } = parameters; // Gemini 的參數格式不收這個鍵
    return { name, description, parameters: rest };
  }
  throw new Error(`不認得的廠商:${vendor}(claude / openai / gemini)`);
}

/* ───────────── 自測與命令列 ───────────── */

function selftest() {
  let pass = 0;
  let fail = 0;
  const t = (name, ok) => { if (ok) pass += 1; else { fail += 1; console.log(`  ✗ ${name}`); } };
  const P = (u) => new URL(u).searchParams;

  const a = verseCardLink({ ref: '約3:16' });
  t('只給出處 ⇒ pick=1 + r,沒有 t', a.mode === 'pick' && P(a.url).get('pick') === '1' && P(a.url).get('r') === '約3:16' && !P(a.url).has('t'));
  t('網址開頭是圖卡站的 /card', a.url.startsWith(`${CARD_SITE}/card?`));

  const b = verseCardLink({ text: '你們要先求他的國和他的義', ref: '馬太福音 6:33' });
  t('給字 ⇒ t + r,沒有 pick', b.mode === 'text' && P(b.url).get('t') === '你們要先求他的國和他的義' && P(b.url).get('r') === '馬太福音 6:33' && !P(b.url).has('pick'));
  t('給字又給出處時不走選單', !/pick=1/.test(b.url));

  const shen = '在至高之處榮耀歸與　神！';
  t('「　神」的全形空格原樣送', P(verseCardLink({ text: shen }).url).get('t') === shen);

  const line = verseCardLink({ text: '字', ref: '出處', fromLine: true });
  const bot = new URLSearchParams({ openExternalBrowser: '1', t: '字' });
  bot.set('r', '出處');
  t('從 LINE 開 ⇒ 跟機器人 cardUrl 組出來的一模一樣', line.url === `${CARD_SITE}/card?${bot.toString()}`);
  t('openExternalBrowser 在最前面', line.url.split('?')[1].startsWith('openExternalBrowser=1&'));
  t('沒有 fromLine 就不加', !/openExternalBrowser/.test(b.url));

  const long = verseCardLink({ text: '愛'.repeat(139) + '😀😀', ref: 'x' });
  const lt = P(long.url).get('t');
  t('太長 ⇒ truncated,而且不超過上限', long.truncated === true && lt.length <= CARD_MAX);
  t('太長 ⇒ 不把表情符號切成一半', lt === '愛'.repeat(139) && !/[\uD800-\uDFFF]$/.test(lt));
  t('剛好 140 個字不算太長', verseCardLink({ text: '愛'.repeat(140) }).truncated === false);
  t('空白很多但清完不到 140 ⇒ 不算太長、字原樣送', (() => { const s = `${'愛'.repeat(69)}${' '.repeat(30)}${'愛'.repeat(70)}`; const o = verseCardLink({ text: s }); return o.truncated === false && P(o.url).get('t') === s; })());
  t('空白很多、清完 141 個字 ⇒ 算太長', verseCardLink({ text: `${'愛'.repeat(70)}${' '.repeat(30)}${'愛'.repeat(70)}` }).truncated === true);

  t('出處太長 ⇒ 截到 40', P(verseCardLink({ ref: '書'.repeat(60) }).url).get('r').length === REF_MAX);
  t('出處裡的換行變空白', P(verseCardLink({ ref: '約\n3:16' }).url).get('r') === '約 3:16');
  t('什麼都沒給 ⇒ null', verseCardLink() === null && verseCardLink({ ref: '   ', text: '\n' }) === null);
  t('只給節日 ⇒ holiday', (() => { const o = verseCardLink({ holiday: 'xmasnewyear' }); return o.mode === 'holiday' && P(o.url).get('holiday') === 'xmasnewyear'; })());
  t('節日代號怪怪的 ⇒ null', verseCardLink({ holiday: '聖誕 節&x=1' }) === null);
  t('有出處時不理節日', verseCardLink({ ref: '約3:16', holiday: 'xmasnewyear' }).mode === 'pick');
  t('可以換站台網址,結尾的斜線會去掉', verseCardLink({ ref: '約3:16', site: 'https://card.example/' }).url.startsWith('https://card.example/card?'));
  t('& 與 # 會被編碼,不會變成另一個參數', (() => { const o = verseCardLink({ text: 'a&p=x#y', ref: 'r' }); return P(o.url).get('t') === 'a&p=x#y' && !P(o.url).has('p'); })());

  t('TOOL 的格式:名字、說明、參數', TOOL.name === 'make_verse_card' && TOOL.description.length > 40 && TOOL.parameters.type === 'object' && TOOL.parameters.additionalProperties === false);
  t('toolFor 三家', toolFor('claude').input_schema === TOOL.parameters && toolFor('openai').function.parameters === TOOL.parameters && !('additionalProperties' in toolFor('gemini').parameters) && toolFor('gemini').parameters.properties === TOOL.parameters.properties);
  t('toolFor 不認得的廠商會丟錯', (() => { try { toolFor('x'); return false; } catch { return true; } })());
  t('runTool 只給出處 ⇒ 網址 + 說明', (() => { const o = runTool({ ref: '約翰福音 3:16' }); return /pick=1/.test(o.url) && /和合本/.test(o.note) && !o.error; })());
  t('runTool 空的 ⇒ error,不丟例外', (() => { const o = runTool({}); return typeof o.error === 'string' && !o.url; })());
  t('runTool 亂給型別也不壞', (() => { const o = runTool({ ref: 123, text: null }); return typeof o.error === 'string'; })());
  t('runTool 太長會講', /只放得下/.test(runTool({ text: '愛'.repeat(200) }).note));
  t('runTool 可以換站台與加 LINE 參數', (() => { const o = runTool({ ref: '約3:16' }, { site: 'https://card.example', fromLine: true }); return o.url.startsWith('https://card.example/card?openExternalBrowser=1&'); })());

  console.log(`[verse-card-link --selftest] ${pass} 過 / ${fail} 失敗`);
  return fail === 0;
}

const isMain = typeof process !== 'undefined' && process.argv && process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, '/').replace(/^\/+/, '')}`).href;
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--selftest')) {
    process.exitCode = selftest() ? 0 : 1;
  } else {
    const val = (k) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : ''; };
    const out = verseCardLink({ ref: val('--ref'), text: val('--text'), holiday: val('--holiday'), fromLine: argv.includes('--line') });
    if (!out) {
      console.error('用法:node verse-card-link.mjs --ref "約3:16" | --text "…" [--ref "…"] | --holiday <代號> [--line] | --selftest');
      process.exitCode = 2;
    } else {
      if (out.truncated) console.error(`⚠ 文字超過 ${CARD_MAX} 個字,已截短`);
      console.log(out.url);
    }
  }
}
