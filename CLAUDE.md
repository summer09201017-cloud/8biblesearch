# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠ 2026-11-14 使用者指示:這一站不要套「長輩友善放大」

- 2026-11-13 的 v105(經文預設字 19px、手機按鈕/分頁/下拉放大、頁尾版本列、匯入確認、部署改發 `.deploy/`)沒有先給使用者看過就上線。
  他在自己手機上看到分頁與底部列各被撐成三行、搜尋與結果只剩約三成畫面(他的字級設得很小),決定**整版退回 v104**。
- 2026-11-14 已退回:線上用 Netlify 把 2026-09-27 那一次發布重新設為正式版(沒有重新建置);repo 以 `cac84a4` 還原 `c44afcc`、`eeafdfb`,內容與 `d61c2fd` 逐檔相同。
- **以後不要再對這一站做放大字級、放大按鈕、改版面這類改動,除非使用者自己點名要。** 要動任何他看得到的地方,先把「會改到哪些畫面」列給他看、他點頭再做。
- **頁尾版本號刻意不做**(2026-11-29 使用者看過改前改後截圖後說「不改」):這站已有頁尾「改版簡歷・看看前幾版做了什麼」鈕(點開是每一版的更新紀錄)和開頁時右下角 10 秒淡出的版號,不另外在頁尾寫「版本 vN(日期)」。上新功能時照舊在改版簡歷最上面加一條白話、SW 版號 +1。

## 聖誕季自動換裝(v106 起;2026-12-03 v107 換成全艦隊新版腳本、v108 沒網路時也有裝飾)

- `season.js`(放 `<head>`、進 SW 預先快取)在將臨期第一主日到 1/6 替 `<html>` 加 class `xmas`;樣式在 index.html 主樣式表最後一段,**只裝飾標題列 `.app-brand`**(背景圖與上方留白),經文區、字級、按鈕、版面都不動。
- **`season.js` 不要在這裡改**:正本在大廳 `hfpc-bible-games/public/season.js`,整支照抄(七站同一份)。v107 換上的版本:頁面一直開著跨過日子、手機從背景叫回、每分鐘各重判一次(不用重新整理);`?xmas=1` / `?xmas=0` 強制開關只認這兩個值。
- **聖誕樣式包在 `@media screen` 裡**(v107,使用者 2026-12-03 說「換」):列印時不套用,印出來的標題列跟平常一樣。以後加聖誕樣式也要放在限螢幕的 `@media` 裡,部署閘門會逐條檢查。
- **沒網路時也要有裝飾(v108,2026-12-03)**:`sw.js` 的 fetch 段有接 `/season.js`(網路優先;斷網時交出預先快取那一份)。v106、v107 只把它放進 `SHELL`、fetch 段沒接 ⇒ **存了不讀**:斷網重開時 `<head>` 那支載不到,頁面照開但變回平常的樣子。**以後往 `SHELL` 加東西,fetch 段也要接**——閘門第 7 段會把 sw.js 真的跑起來(假快取、假網路:安裝 → 斷網 → 逐項要),交不出來就紅。
- 測試都在部署閘門 `scripts/validate-deploy.mjs` 第 6 段(日期邊界、視窗與文件事件表分開的假環境、定時重判、預覽參數、列印)與第 7 段(斷網重開)。列印那條:外層 `@media` 逗號分開的每一支都要以 `screen` 開頭(`screen, all`、`not screen` 都不算),選擇器只要帶 `.xmas` 就檢查;主樣式表以外(別的 `<style>` 或程式裡)出現 `.xmas` 直接紅——**聖誕樣式一律放主樣式表**。2026-12-03 故意改壞 22 種都會紅。
- 2026-12-03 用 `/peer-review` 請別家審 v107(GPT 回 9 條;Gemini 照預設的思考深度兩次都沒回來,加 `--effort low` 才在 25 秒內回 4 條):成立 5 條已修(上面的斷網〔兩家都指到〕、列印檢查三條、預覽參數測試);**不成立 5 條別再改**——①`classList.toggle` 第二個參數舊瀏覽器不認(兩家都提):只有 IE11 那一級,本站主程式用了箭頭函式與 async,在那些瀏覽器本來就跑不起來 ②沒有 `URLSearchParams` 的瀏覽器預覽參數失效:預覽是給我們自己看的,退回照日期是安全的 ③假環境不准 `visibilitychange` 綁在視窗上:刻意的,腳本整支照抄正本、正本綁在文件上 ④定時重判允許到十分鐘:刻意留的寬限 ⑤先刪註解再刪字串可能吞掉規則:主樣式表 110 個字串沒有一個含註解記號。
- 真瀏覽器驗法:本機 `python -m http.server`,Playwright 開新 context(`serviceWorkers:'block'`、攔掉統計與外部請求),`page.clock.install` 設到 1/6 23:59:30 開頁、`clock.runFor(90000)` 後裝飾要自己消失;`emulateMedia({media:'print'})` 時 `?xmas=1` 與 `?xmas=0` 的標題列留白、背景要相同。
- 斷網重開的真瀏覽器驗法:本機伺服器的回應標頭要跟 Netlify 一樣(`Cache-Control: public,max-age=0,must-revalidate` + ETag),不要用 `python -m http.server`(它不帶這個標頭,瀏覽器可能拿自己的快取頂上,毛病不一定重現)。新 context **不擋** Service Worker:開頁 → 等 SW 接管 → 重新整理一次 → `context.setOffline(true)` → 再重新整理,`<html>` 要有 `xmas`、`window.isXmasSeason` 要在、不能有載入失敗的請求。本機網址不會送統計。

## 手機底部工具列可收合 + 節標題的「章:節」不被切(v110,2026-12-13 使用者點名)

- 使用者原話(附他手機截圖,畫面寬 320px、經文字 13px):「下面綠色的固定選單,要做收合,只留最後一行固定,上面的朗讀行與譯本行做收合,與帖前後的第10節之後的表題,變...,看不到是第幾節,修正」。
- **底部列(`.font-size-bar`)**:裡面多了兩個包裝層——`.fs-bar-extra`(會收起來的:文字大小標籤、A-、字級數字、A+、🔊 朗讀、朗讀譯本下拉、⬇ 存語音)與 `.fs-bar-pinned`(固定留著的最後一行:收合鈕 `#fs-bar-toggle` + 朗讀速度下拉 + 字級拉桿)。
  - 桌機(>600px,列在標題右側、不固定):兩層都是 `display:contents`、收合鈕 `display:none` ⇒ 版面與 v109 逐像素相同(2026-12-13 實量 1280 寬每個控制項位置都沒變)。
  - 手機(≤600px,列固定在底部):`.fs-bar-pinned` 自己佔一整行;列上有 class `fs-collapsed` 時 `.fs-bar-extra` 不顯示。320 寬實量:收合 49px、展開 125px(v109 是 124px)。
  - **預設收合**(`fs-collapsed` 直接寫在 HTML 上,免得開頁閃一下三行);`toggleFontBar()` 切換、`applyFontBarState()` 套用並呼叫 `syncFontBarPad()` 重算內容底部留白;選擇記在 `bible-fsbar-open`(`"1"`=展開;其他=收合)。
  - 展開時 360px 以上比 v109 高 16px(朗讀速度下拉從第二行搬到固定那一行)——刻意的,固定那一行在每種寬度都要長一樣。
  - **⬆ 回頂鈕沒動**:它本來就疊在底部列右邊(會蓋住拉桿最右邊一小段);收合後它有一半露在列的上方。使用者沒點名,不要自己搬。
- **節標題(`.verse-ref-title`)**:`renderVerseGroup()` 把 `ref` 拆成 `<span class="vrt-book">書名</span><span class="vrt-cv"> 章:節</span>`(外層多 class `vrt-split`;兩段文字接起來仍等於原本的 `ref`)。`.vrt-cv` 不縮、`.vrt-book` 放不下才變「…」⇒ **章:節一定看得到**。書名 6 個字以上(只有帖撒羅尼迦前書、後書)多掛 `vrt-long`,400px 以下字級 0.88rem→0.8rem,320 寬才放得下整個書名。整列仍是同一行(見下面 `verse-header` 一節,2026-08-02 使用者要求)。
  - 根因:320 寬時標題只有 124px,「帖撒羅尼迦前書 5:14」要 130px,差 6px ⇒ 兩位數的節(5:10 起 19 節)整段「章:節」被「…」吃掉;一位數的節剛好放得下。
- **關鍵字搜尋結果的標題(`.search-ref-link`)**——同一天稍後修的。v109 在 320 寬時標題只剩 52px,**每一卷**都被切(「約翰福音 3:16」顯示成「約翰…」),因為那一列多一顆「⊕ 前後文」。Claude 提議「窄手機把『⊕ 前後文』縮成只剩『⊕』,位置讓給章節」,使用者回「直接做,上線」(沒有先看這一項的改前改後圖)。做了三件:
  - 400px 以下 `.btn-ctx` 只留圖示:鈕上的字包在 `.btn-ctx-label`,窄螢幕 `display:none`;`toggleSearchContext()` 改由 `setCtxBtnLabel()` 換字(⊕ 前後文 ↔ ⊖ 收合)並更新 `aria-label`。320 寬標題因此從 52px 變 93px、360 寬從 92px 變 133px;412 寬以上與電腦版不變。
  - 標題同樣拆成 `.vrt-book` + `.vrt-cv`(章:節不縮)。`.vrt-book` 裡同時放全名 `.vrt-full` 與簡稱 `.vrt-short`(`bookShortName()`,取 `BOOKS[].chineses`)。**這是 Claude 自己加的、使用者沒有逐字點名**:只縮成「…」的話,「哥林多… 13:4」「撒母耳… 17:4」分不出前書後書、上下卷,所以放不下時改顯示簡稱(林前 13:4、撒上 17:4、帖前 5:14)。使用者若不喜歡簡稱,拿掉 `fitSearchRefs()` 的呼叫就回到「書名變 …、章:節仍在」。
  - `fitSearchRefs()`:先全部還原成全名 → 量 `.vrt-book` 的 `scrollWidth > clientWidth` → 放不下的那幾筆替 `.search-ref-link` 加 `vrt-use-short`。在 `doSearch()` 塞完結果後呼叫一次;另由 `watchSearchRefs()` 掛視窗 `resize`/`orientationchange` 與 `#results-search` 的 `ResizeObserver`(分頁藏起來時寬度是 0 量不出來,再顯示時重量)。
  - 2026-12-13 實量(改前 → 改後,被切的筆數):320 寬「歌利亞」9 → 0(8 筆換簡稱)、「神愛世人」1 → 0(全名)、「愛是恆久忍耐」1 → 0(林前);360 寬「歌利亞」8 → 0(全名);換分頁回來、橫放再直放都會重量。讀經分頁的節標題**沒有**簡稱這一套(320 寬已放得下全名),放不下時仍是書名變「…」。
- 驗法(Playwright,`serviceWorkers:'block'`、擋掉非本機請求):開頁前在 localStorage 放 `bible-seen-welcome=1`、`bible-verse-px=13`、`bible-last-read={bid:52,chap:5,secStart:1,secEnd:200}`,寬 320;量 `.verse-ref-title`(與它的子元素)`scrollWidth > clientWidth` 的個數要是 0、`.font-size-bar` 高度、按 `#fs-bar-toggle` 後重新整理狀態要留著。

## What this project is

A multi-translation Bible reader PWA (繁體中文介面). Single static HTML file + per-translation JSON data, no backend, no build step. Deploys to Netlify as-is. Local-first: all user data lives in `localStorage`; optional Google Drive sync writes to the user's own `appDataFolder`.

Production translations（**9 本離線** + **1 本線上** = 10）:
和合本 (unv) · ESV · NIV · WEB · BBE · 新譯本 (ncv) · 呂振中 (lcc) · ASV · KJV
+ **和修本／和合本2010 (rcuv)＝線上譯本**（不在 `data/`，逐章向信望愛 qb.php 取；見下方「和修本」節）。

## 現況 (2026-09-27) — 已完成 vs 待做

**完整、會更新的「已完成 vs 真正待做」清單見 `roadmap.md`（單一真相）。** 交接快照見 `讀我-HANDOFF.txt`。

最近一輪 (2026-09-27，agape250 機) 新增——**關鍵字搜尋兩修：頓號分隔（v103）＋查無結果相近詞提示（v104）**，皆已部署上線並線上驗過：
- 🔍 **v103**：`parseSearchTokens` 分隔符加上頓號「、」與半形/全形分號（原本只有空白/逗號，「拿八、大衛」整串當一個 token 永遠查無結果——使用者截圖回報）。placeholder 與 💡 提示同步。
- 🔎 **v104**：查無結果 → 「找不到『X』，你是不是要找：」最多 6 顆標籤（標節數、點了就換詞重搜）。實作在 index.html 的 `// ====== NEAR-WORDS BEGIN/END` 區塊：
  候選＝同長度只差一字，掃已載入的離線譯本；排序四訊號依序＝**同音且 ≥2 節優先 → 去虛字/稱謂字假詞 → 去長詞碎片 → 節數**。
  ★ 純節數排序實測會漏掉「拿八」「查出」（被拿單/拿著/趕出/發出擠掉），所以才加同音表——**改排序前先對真實資料量，別憑直覺**。
  讀音表 `data/readings.json`（74KB；不是譯本，部署閘門對賬自動略過）由 `scripts/gen-readings.mjs`（pinyin-pro，建置時跑一次）產生，**只在查無結果時延遲 fetch**，走 SW 的 data 快取優先；載不到就退回不看同音，功能不壞。
  多關鍵字湊不到同一節 → 各詞「單搜」標籤；換詞只換打錯的 token。`_nearWordsSeq` 防連搜兩次舊提示疊上。
- ⚠ 動 index.html 用 anchored 補丁時：檔案是 **LF/CRLF 混用**（2684 行起帶 \r），多行錨點要用 `\r?\n` 比對，否則 0 命中。
- 驗法：node 抽正式 NEAR-WORDS 區塊對 `data/unv.json` 跑錯字例子（模西→摩西、撒母爾→撒母耳、尼西米→尼希米、保罗→保羅）＋ Playwright 真瀏覽器（本機 `python -m http.server`）＋ `validate-deploy --selftest`。
  ⚠ 試提示時別用「拿巴」（其實有 28 節＝巴拿巴）、「察出」（2 節）、「亞比孩」（真名，5 節）。

前一輪 (2026-08-14，HFP 機) 新增——**第 10 本譯本：和修本（線上）**：
- 📖 **v92 和修本（和合本2010, `rcuv`）**：信望愛 `qb.php?version=rcuv` **逐章即時查**。
  **刻意不打包**進 `data/`：`abv.php` 對 rcuv 標 `candownload=0`（不可下載離線資料庫），
  且 `https://bible.fhl.net/json/` 明載「有些譯本僅授權給信望愛站使用…請勿任意使用」
  ⇒ 走查詢導流，不重新散布經文。（順帶查到 `ncv`/`esv` 也是 `candownload=0` 而目前仍打包在
  `data/`——**待使用者決定**，別擅自改。`unv`/`lcc`/`kjv`/`asv`/`web`/`bbe` 是 `candownload=1`。）
- 🧱 **資料落點刻意分兩處**（這是整個功能的關鍵設計，改動前必懂）：
  `bibleData.rcuv[bid][chap][sec]` = **純淨經文字串**（不含 `[n]` 標記）→ 於是 `getLocalVerse` /
  `getLocalChapter` / 複製 / 朗讀 / 字級對比**全部自動吃到乾淨版**；
  `rcuvMeta[bid][chap][sec]` = `{heading, notes:[{pos,body}]}`，**只有 renderer 會讀**。
  ⇒「朗讀一律唸乾淨版、複製不帶註腳編號」是**結構保證**，不是靠每個呼叫端記得處理。
- 🔖 **段落標題外提**：rcuv 節文內嵌 `<h2>…</h2>`，留在句子裡會在中間爆出大標題 ⇒ 提到該節之上
  （`.rcuv-heading`）。**註腳可點開**：`( [3.16] 或譯…)` 抽成上標 `[n]` 按鈕，點開在該節下方展開。
- 🩹 **v93 修 v92 的隱形地雷**：註腳佔位符原本寫成**字面 NUL 位元組**而非 `'\0'` 轉義，
  等於把 2 個 U+0000 烤進 `index.html`（功能正常、已上線，但原始碼裡完全看不見）。
  ★ 抓到它的是「同一份程式抄進 7bible 後 `git diff` 顯示 `- -`（binary）」——
  **git 的 binary 判定只掃前 8000 位元組**，index.html 的 NUL 在 offset ~133,700 處所以躲過了，
  4KB 的 `rcuv-core.js` 藏不住。⇒ **大檔比小檔更容易藏住同一個病，體積本身就是偽裝。**
- ⚠ **界線（畫面上都有明示，別默默拿掉）**：①**全文搜尋不含線上譯本**（手上只有讀過的章，不是全本）；
  只勾和修本時說「無法做全文搜尋」而**不是**騙人的「查無結果」。②取失敗時該章**不排出和修本列**
  ＋顯示失敗橫幅＋重試鈕——**不可**讓它退化成每列「（此版本無此節經文）」，那句話是騙人的
  （經文存在，是我們沒取到）。③**字級對比（`DIFF_VERSIONS`）這輪未接和修本**。
- 🧰 跨專案沉澱：`rcuv-core.js` 正本進 skill `fhl-bible-api/assets/`（7bible 用 ES module 版，
  本站是去 `export` 貼進 index.html 的同一份邏輯）。

最近一輪 (2026-07-19，agape250 機) 新增——**白屏事故閉環＋部署閘門**：
- 🚨 **白屏事故與修復**：play-stats beacon 批次（別台機器 push）把 snippet 插進 `buildNotesPrintHtml()` 模板字串（字串裡含完整 `</body></html>`），未跳脫的 `</script>` 提早關閉主腳本 → 整站 JS 變頁面文字。已移到真正頁尾獨立 `<script>`（`window.psPing`＋`ps-last-8biblesearch` 10 分去重）。**教訓：對本 repo 注入頁尾程式必須錨定「檔案最後一個 `</body>`」＋逐塊驗證。**
- 🛡 **部署閘門 v2**：`scripts/validate-deploy.mjs`，netlify.toml `[build].command = "node scripts/validate-deploy.mjs --selftest"`——失敗＝部署失敗、線上維持前一版。檢查：真兇 fixture 自測（`tests/fixtures/broken-20260719-whitescreen.html`）／內嵌 JS 逐塊 `new Function`／列印模板完整性／衝突標記／`data/*.json` 完整性／**VERSE_COUNTS↔資料逐格一致**／SW+manifest。本機另有全域 pre-push hook（skill `deploy-gate`）。**改了閘門本身要跑 `--selftest` 且故意弄壞測一次。**
- 🐛 **VERSE_COUNTS 修正**：手抄常數錯 43+ 格（民數記漏第 9 章→後 27 章位移、箴言漏 10 章、撒上 20/23/24、林前 16）。已改「9 譯本資料檔最大值」程式化重生成（約 7:53 和合本 52 節、他版 53 節——取最大）。**別手改這條常數；要更新就從 data/ 重生成，閘門會逐格對賬。**
- 📑 分頁順序改為：閱讀／搜尋／**📖 足跡**／快速查詢／筆記／📊 對讀／設定。
- 🏆 **讀完一卷書里程碑**：`recordChapterRead()` 落帳後呼叫 `checkBookMilestone(bid)`——該卷全部章都讀過且沒慶祝過 → 中心爆彩帶（`celebrateConfetti`，零相依、尊重 reduced-motion、自清）＋toast。**完成判定永遠從 readingLog 現算**（`isBookComplete`）；`bible-book-milestones` 只記「慶祝過沒」。啟動/匯入/雲端還原/快照還原都跑 `backfillBookMilestones()` 靜默補記號（彩帶只留給讀完當下）。（⚠ 0809 使用者拍板拿掉「清除全部足跡」鈕＋函式＝不清除路線，「清除時連同清掉」的行為已不存在。）足跡分頁：🏆 統計卡＋金色 chips＋「還差 N 章」前 3＋地圖書名掛 🏆。
- 📤 **足跡月報分享卡**：足跡分頁「📤 產生本月讀經卡」→ `buildMonthCardCanvas()` 畫 1080×1440 PNG（統計四格＋本月日曆熱圖＋熱區前 3＋金句**詩 119:105 已 cuv 核對**——換金句必先 lookup）→ `#share-card-modal` 預覽＋Web Share（不支援退下載）。固定亮色不隨主題；**圓角用 `_cardRR` 手繪 path，別用 `ctx.roundRect`（舊 iOS Safari 沒有）**。SW **v63**。
- 🧰 跨專案沉澱：skill `deploy-gate`（閘門範式＋全域 hook）、skill `bible-ref-kit`（66 卷表＋1189 章節數＋參照解析，抽自本 repo）、cuv MCP **v1.2.0**（+`parse_ref`/`search`）。

上一輪 (2026-07-04，agape250 機) 新增：
- 🔊 **朗讀改進三件套**（機器味＋破音字，函式都在朗讀區塊）：①**選聲排序** `rankZhVoices()/_scoreZhVoice()`——Edge Natural 神經語音 > Google 國語 > 傳統 SAPI，zh-TW 優先；設定頁新卡「🔊 朗讀聲音」（`#speak-voice-sel` 下拉＋▶ 試聽 `previewSpeakVoice()`，存 `bible-speak-voice`，`''`＝自動）。②**斷句抑揚** `chunkClauses()`——主要標點切短句逐句唸（問句尾音升 pitch+0.1、感嘆 +0.06、末句 rate−0.05 收尾），`_speakQueue` 由「字串陣列」改為 `{text,lang,pitch,rate}` 物件陣列（改 `_speakNext`/`toggleReadAloud` 時注意）。③**破音字同音替換** `toSpeakable()`＋`TTS_PHRASES` 字典（行傳→行撰、便→變雅憫、供物→貢物…）——**只影響唸給引擎的字串，絕不動畫面經文**；牧者回報唸錯的詞就加一條（先耳朵驗收）。正本心法在 skills 合輯 `web-speech-scripture/assets/tts-fix.js`。SW **v58**。

上一輪 (2026-07-03，在 HFP 那台) 新增：
- 📖 **讀經足跡**（新分頁，排第 4 格）：查了就自動打卡。誠實性規則與實作細節見下方「讀經足跡」架構節——**改動前必讀**，尤其 `_autoQueryEnabled` 閘門與 dwell timer 兩個防灌水機制。
- 🔗 **「啟動時自動連結 Google」開關**（`bible-auto-relink`，預設開）：見下方 Connection persistence 節。
- 📑 分頁順序：足跡與對讀比較對調。SW 目前 **v57**。
- 🧰 跨專案沉澱：skill `reading-footprint`（skill 合輯 repo 已有）。
- ⚠ 本機路徑（HFP 那台）：正本 clone 在 `C:\Users\HFP\Downloads\hfpc\8biblesearch`；桌面舊交接資料夾 `聖經查詢CUR-交接-2026-06-29` **比遠端舊，別用**。

上一輪 (2026-06-29) 新增，動程式碼前請先知道這些已存在：
- 🔊 **朗讀經文** (Web Speech API)：讀「目前分頁畫面上可見」的經文，連續逐節、中英依文字自動選語音 (zh-TW/en)、無語音時靜默 fallback、切分頁自動停。函式 `initSpeech / toggleReadAloud / _gatherVisibleVerses / stopReadAloud`，按鈕 `#btn-speak` 在 `.font-size-bar`。
- 🔊 **朗讀版本選擇器** `#speak-ver`：下拉只列「畫面上有的譯本」(掃 `.version-badge`)，預設第一個譯本 (value `''`)，可選任一中/英版；`refreshSpeakOptions()` 在 mousedown/focus/switchTab 重建；選擇存 `bible-speak-version`。
- 📱 **手機 `.font-size-bar` 改固定底部** (`position:fixed; bottom:0` + `env(safe-area-inset-bottom)`)：避開瀏海/動態島把頂端拉桿蓋住。桌機維持右上角。`body` 補底部留白。
- 📱 **手機頂部精簡**：`.app-brand h1` 隱藏；`.brand-row` 包住「副標+主題鈕」(桌機 `display:contents` 不變、手機 flex 並排)；主題鈕 24→20px；安裝鈕由 `.app-header` 移入 `.app-brand`；空 `.app-header` 在手機塌成 0 (`padding:0`，font-size-bar 是 fixed 不受影響)。
- 📱 **經文卡片加寬**：手機 `.container` 左右 padding 10→2px、`.verse-translation` 12→10px。
- 🛠 **`/ship`** (`.claude/commands/ship.md`)：上線前一條龍 (驗證內嵌 JS + 檢查/bump SW + 資料健檢 + 部署提醒)。
- 🛠 **SW-bump 提醒 hook** (`.claude/settings.local.json` PostToolUse)：改到 `index.html` 自動提醒 bump SW。
- 🔌 **cuv MCP 升級 9 譯本**：`~/.claude/cuv-data/` 補 niv/web/bbe/lcc，`mcp__cuv__lookup` 可查全部 9 譯本 (寫經文前核對用)。

`localStorage` 新增鍵：`bible-speak-version`（朗讀選擇的譯本，`''`＝第一個）。

## Common commands

```powershell
# Local dev server (must be HTTP, not file://, because of fetch('data/*.json'))
py -3 -m http.server 8081
# or just double-click 啟動網站.bat
# Then open http://localhost:8081/

# Re-download all Chinese + public-domain English translations from 信望愛
node download_bible.js

# Re-fetch NIV (one of two options — see DEPLOY.md)
$env:API_BIBLE_KEY="..."; node fetch_niv_apibible.js   # licensed NIV via API.Bible
node fetch_niv_legal.js                                # BBE fallback when no key
```

There are **no tests, no linter, no build pipeline** — the deploy gate is the check. Run it before any push (the global pre-push hook and Netlify build both run it automatically):

```bash
node scripts/validate-deploy.mjs --selftest
```

It validates: the 07-19 white-screen fixture is still caught, every inline `<script>` block parses (index.html has **2+ blocks** since 07-19 — never validate only the first), the print-template literal isn't broken by a stray `</script>`, no git conflict markers, `data/*.json` all parse, `VERSE_COUNTS` matches the data files cell-by-cell, and sw.js/manifest are intact.

For local OAuth/Drive testing, the `http://localhost:8081` origin **must** be added to the OAuth Client's authorized JavaScript origins in Google Cloud Console (see `GOOGLE_DRIVE_SETUP.md`).

## Architecture

### Single-file design
Everything user-facing lives in `index.html` — CSS, HTML, and ~2700 lines of inline JS (≈5000 lines total). There is no module system. Globals (`bibleData`, `userData`, `activeVersions`, `userVersionOrder`, `_notesView`, `_notesTypeFilter`, etc.) are intentional. Don't introduce a build step or framework unless explicitly requested.

### Data shape (`data/<ver>.json`)
```
{ "<bid>": { "<chap>": { "<sec>": "經文..." } } }
```
`bid` = 1..66 (Protestant book order). All numbers are JSON string keys. Books are mapped to abbreviations and English names via the `BOOKS` array near the top of the script. Per-chapter verse counts are baked into `VERSE_COUNTS` (used to populate the verse selectors before data has loaded).

### 連讀模式（Continuous read）
`fetchVerses(opts)` accepts an optional `{ appendMode, bid, chap }` to append a chapter to the existing DOM instead of replacing it. When `_continuousRead` is on:
- 一個 `IntersectionObserver` 監看 `.verse-group:last-child`，進入視窗時自動 `appendNextChapter()`。
- `appendNextChapter()` 處理跨書卷邊界（馬太 28→馬可 1，創世記 50→出埃及記 1）。讀到啟示錄 22 章末才停下並顯示「📖 已讀至聖經末尾」。
- append 出來的 `.verse-group` 會打上 `data-continuous="1"`；關閉連讀時用此屬性清掉所有 append 內容，恢復為單章顯示。
- 連讀只影響閱讀分頁；搜尋／快速查詢／我的筆記不受影響。
- `bible-last-read` 只在使用者「主動查詢」（非 append）時更新；自動接章不會把「上次位置」推進到很遠。

### 讀經足跡（查了就自動打卡；分頁「📖 足跡」）
「什麼才算讀過」是牧者定案的誠實性規則（2026-07-03），改動前先確認：
- 閱讀分頁成功顯示一章且**停留 15 秒**＝算（`scheduleChapterRead()` dwell timer；新查詢會取消上一章未到期的計時——這擋掉「換書卷時章選單重設到第 1 章自動查詢」的路過灌水）。連讀 append 同樣走 dwell。
- 快速查詢「整章」（`parseQuickRef` 無 `secRange`）＝算，立即記（使用者親手輸入的 ref，意圖明確）；查單節/範圍不算。
- 關鍵字搜尋不算；啟動自動還原上次位置不算——`recordChapterRead()` 開頭以 `_autoQueryEnabled` 當閘門，**注意它是啟動完成後才被賦值的隱式全域，啟動期間是 `undefined`，所以判斷式必須把 undefined 也擋掉**。
- 同一章 30 分鐘內只算一次（`bible-reading-log-last`）。

按月分桶（見 localStorage 表），`sumTrackRange(log, '1'|'3'|'6'|'12'|'all')` 加總月桶得出任意範圍的每章次數；`trackStreak()` 由 `d` 桶往回數連續天。`renderTrackPanel()` 產出統計卡＋範圍 chips＋熱區排行＋全卷 1189 章格子圖（格子 onclick `goReadChapter()` 直接翻開那章）。設定頁可停用（`bible-reading-track='0'`，記錄保留）或清除。7 個分頁在手機靠 `.tabs { overflow-x:auto }` 橫向捲動。

### 筆記匯出（人類可讀格式）
設定/資料頁有兩個按鈕：「📋 匯出 Markdown」（modal 顯示文字 + 複製/下載）與「🖨 列印 / 另存 PDF」（新視窗 + 自動 `window.print()`）。兩者共用 `gatherNotesForExport()` 抽取資料，依「釘選優先 → 月份分組（updatedAt desc）」排版。

- Markdown：每則用 `### ref` 起頭，內容轉成 `> ` 引用塊；包含類型徽章、釘選/書籤標記、禱告/問題狀態、等候天數、標籤、建立/更新時間。
- HTML 列印：行內 CSS（無 var()，獨立於 App theme），用 `Noto Sans TC / PingFang TC / Microsoft JhengHei` 字體 stack，每則 `break-inside:avoid` 避免跨頁切斷。彈窗失敗時 fallback 到 `Blob` URL。
- 中文 PDF 用「瀏覽器列印 → 另存 PDF」獲得最佳效果，不引入 jsPDF（會帶 5MB+ 中文字體）。

### 快速查詢支援多段
`doQuickLookup()` 把輸入用 `[,，\n\r]+` 切成多段 ref，每段呼叫 `quickLookupSegment(seg, vers)`（已抽出的單段查詢函式）。多段模式下每段前面加 `.quick-segment-header` 標題，失敗的段以 `.quick-segment-error` 顯示警告但不中斷其他段。輸入框是 textarea 而非 input — Enter 送出，Shift+Enter 換行。

### 對讀比較分頁（Diff）
新分頁 `#panel-diff`，自選基準與對比版本的 diff，**中文用 dmp（diff-match-patch）+ cleanupSemantic、英文用自寫 word-level LCS**，支援單節或範圍，並支援 **3-way unified diff**。
- 9 個版本（中文 unv/ncv/lcc + 英文 esv/niv/kjv/web/asv/bbe），`DIFF_VERSIONS` 表帶 `lang:'zh'|'en'`。基準下拉用 `<optgroup>` 分中／英；對比下拉透過 `rebuildDiffCompOptions()` **只列出與基準同語言的選項**（中英不能跨）。
- 預設：基準=ESV、對比=NIV；切到 unv 為基準時對比預設自動切到 ncv。`DIFF_DEFAULT_COMP_BY_LANG = { zh:'ncv', en:'niv' }`。
- 範圍輸入：「起始節 / 結束節」（start+end → 範圍；只有 start → **單節**（選項標籤=「單節」）；都空 → 整章）。⚠ v100 起與閱讀分頁**不同**：閱讀分頁「只有 start（結束節=末節）」= 讀到本章最後一節（0830 使用者回報修正）；Diff 分頁維持只比一節（畫面說明文字即如此承諾）。
- 中文路徑：`computeDiffChinese(a, b, baseVer, compVer)` 用 `dmp.diff_main()` + `dmp.diff_cleanupSemantic()`，把零碎 LCS 匹配（譬如「逗號被孤立成綠色」這種視覺噪音）合併成有意義的短語塊。`buildDiffHtmlFromDmp()` 把 `[op, text]` 段落直接轉成 baseHtml / compHtml（已 escHtml 處理）。和合本兩側都套 `normalizeUnvSpacesBeforeShen()` 去除「神」前空白。
- 英文路徑：保留原 `diffLcsMatch()` word-level LCS（純 LCS 對英文表現已足夠好，沒必要用 dmp 的 char-level）。
- dmp 懶載入：`loadDiffMatchPatch()` 在第一次中文 diff 時動態 inject `<script src="vendor/diff_match_patch.js">`（~78 KB unmin），之後 SW 預快取接手。dmp 載入失敗時 `computeDiffChinese()` 自動降級回 char-level LCS。
- SW v44 把 `/vendor/diff_match_patch.js` 加進 SHELL 預快取；`/vendor/*` 走 cache-first，PWA 離線可用。
- 卡片設計：每節一張 `.diff-card`，內含基準/對比兩個 `.diff-verse-row`（紅/綠 tag + 紅/綠高亮獨有字）。範圍模式上方多一張 `.diff-summary`，顯示「總相似度 X%」= 加權平均 `2 × ΣLCS / (Σ基準字數 + Σ對比字數)`。
- `.diff-verse-text.zh` 用 sans-serif 中文字體 stack，letter-spacing 加大；紅綠高亮 padding 縮小避免方塊矩陣感。
- 紅色高亮 **沒有刪除線**——避免「這些字應該刪掉」的誤導語意。
- 已驗證 dmp 在 J3:16：和合本 vs 新譯本 = 97%（只有「將/把」差異，標點完全乾淨）；和合本 vs 呂振中 = 29%（dmp 給整段 chunk，視覺結構符合人類「這兩段差很多」直覺，比舊 LCS 64% 散布的紅綠標點容易讀）。

#### 3-way unified diff
第三版本下拉 `#diff-sel-comp2` 預設「（不用）」=2-way 模式；選一個第三版本後切換成 3-way unified mode。
- **Lonely 規則**：某 token 高亮 ⇔ 在另外兩個版本中**都沒有匹配**（在 2 個以上版本出現的字 = 多數一致，不標）。這個規則的好處是只突顯「真正獨有的差異」，避免 3 色聖誕樹效果。
- 演算法：對 (A,B)、(A,C)、(B,C) 各做一次 pairwise diff（中文用 dmp + cleanupSemantic、英文用 LCS），把 6 個 match 陣列合成各版本的 lonely 陣列。verse 級長度三組 dmp/LCS 加起來毫無壓力。
- 助手 `dmpCharMatch(diffs, sideA)` 把 dmp 段落輸出展開成該邊每個字元的 matched 布林陣列。`renderLonelyGroups(items, lonelyArr, diffClass, joinSep)` 把連續 lonely 字元合併成一個 span（避免破碎效果）。
- 第三版本顏色：藍色 `.diff-comp2-unique` / `.diff-verse-tag.comp2`（紅綠藍三色組合在 sepia/dark/black 主題各有覆寫）。
- 卡片標題顯示 3 個 pairwise 相似度（譬如 `和合本↔新譯本 97%`、`和合本↔呂振中 30%`、`新譯本↔呂振中 30%`），讀者一眼看出版本之間的兩兩距離。範圍模式 summary 同樣顯示 3 個總相似度。
- 下拉相依鏈：`onDiffBaseChange()` 重建 comp1 + comp2；`onDiffComp1Change()` 只重建 comp2。`rebuildDiffComp2Options()` 排除 base 與 comp1 已選版本，且第一個選項永遠是「（不用）」。切換語言會把 comp2 退回 ''。
- 已驗證 J3:16 三方：和合本 lonely=「將」一字、新譯本 lonely=「把」一字、呂振中 lonely=「上帝這樣地…而」整段——精確命中 3 個版本各自的「真正獨有」訊號。

### Three render paths converge on `sortedVers()`
Read / Search / Quick-lookup all build a `verseMap` keyed by `chap:sec`, then render via `renderVerseGroup(...)` or inline equivalents. **All three paths sort their translation columns through `sortedVers()`**, which reads `userVersionOrder` from `localStorage`. If you add a new place that lists translations or builds copy/share text, run it through `sortedVers()` so the user's drag-to-reorder preference is respected.

`renderVerseGroup` accepts an optional `opts.copyHandler` string (a JS expression like `'copyReadSelection()'`) — when present, a 📋 button is added to the verse-header. The "read" path passes `copyReadSelection()`; the search path inlines a similar button calling `copyPickedSearchVerses()` directly in its template. Quick-lookup intentionally omits the inline copy button.

The inline 📋 button label is **dynamic**: it shows 「📋 複製 N 節」when N > 0 verses are checked in the same area, and 「📋 勾選後複製」when N = 0. Each button has a `data-copy-mode="read"` or `"search"` attribute so `updateCopyButtonCounts(mode)` can find them. Counts update via delegated `change` listeners on `#results-read` / `#results-search`. Programmatic toggles (`toggleAllReadPicks`, `toggleAllSearchPicks`) call `updateCopyButtonCounts(mode)` explicitly because setting `checked` in JS does not fire `change`.

### `verse-header` row layout
**(2026-12-13 更正:這一段原本寫「`flex-wrap:wrap`、窄螢幕折成兩行是刻意的」,那是 2026-08-02 以前的做法。程式從 0802 起就是 `flex-wrap:nowrap`——使用者點名「章節+註釋+筆記+複製+勾選全在同一行,不要折成兩行」,以 `.verse-header` 那條樣式的註解為準。窄螢幕時是標題縮短、右邊那串控制項不換行;v110 起標題拆成書名+章:節,只縮書名。下面英文保留作歷史,其中「wraps to a second line」已不成立。)** A `flex-wrap:wrap` row: book+chapter ref on the left, then the right-side action cluster `📖註釋 / 📝筆記 / 📋複製 / ☑勾選` (in that order) inside `.verse-read-pick`. On wide screens or short refs both stay on one line; on narrow screens or with long book names (e.g. 撒迦利亞) the cluster wraps to a second line — this is intentional and replaces an earlier `nowrap` design where 📝 筆記 visually overlapped 📖 註釋. Keep all four actions in the right cluster (don't put 📖 註釋 inside `.verse-ref-title` again — `text-overflow:ellipsis` can't truncate `<a>` children, and the layout breaks). On mobile the verse-read-check label is also hidden via CSS to keep the cluster compact.

### Translation visibility
- `VERSIONS[].hideInUi: true` — never appears as a toggle pill or in the order list, but data is still loadable if some other path activates it. (No version currently uses this; WEB used to be hidden but is now visible at the end of the order.)
- `VERSIONS` array order = the **default display order** for new users. WEB intentionally sits last (after KJV) because it duplicates the public-domain English niche already covered by ASV/KJV — keep it last unless you have a reason.
- `loadVersionOrder()` appends new versions to the end of an existing user's saved order via the `missing` patch — adding a new version to `VERSIONS` will not disturb the user's drag-reorder preference.
- `LOCAL_VERSIONS` — codes that have a `data/<code>.json`. **不要把 `rcuv` 加進去**（它沒有本機檔）。
- `ONLINE_VERSIONS = ['rcuv']` — 線上譯本。三個判斷函式別搞混：
  - `LOCAL_VERSIONS.includes(v)` — 只用在「載哪些資料檔」（`loadLocalData` / `setVersionChecked` /
    `ensureActiveVersionsData`）與**全文搜尋**（搜尋只能搜離線譯本）。
  - `hasVerseData(v)` — 有沒有任何經文可用；給**複製/匯出**這種不綁單一章的路徑。
  - `hasChapterData(v, bid, chap)` — **這一章**有沒有經文可渲染。渲染路徑一律用這個。
    ⚠ **不可只判 `bibleData.rcuv` 存在**：抓過約 3 之後它就是 truthy，再翻到抓失敗的約 5 會照樣
    排出和修本列、每列印「（此版本無此節經文）」——而那句話是騙人的。0814 斷網實測抓到 47 列假訊息。
  - ⚠⚠ **`renderVerseGroup` 收的清單決定「排幾列」**：`fetchVerses` 必須傳**章層過濾後的
    `localVers`**，不是 `vers`。`localVers` 只管「收哪些資料」是不夠的——列是從傳進去的清單排的。
    （這正是上面那 47 列假訊息的真因；第一次修錯地方，改了過濾卻沒改渲染。）

### 和修本（rcuv）線上譯本
- `cleanRcuvVerse(raw)` → `{heading, text, notes:[{pos,body}]}`。已對真實資料驗證 16 章 619 節，
  零殘留註腳編號、零殘留 HTML 標籤、零佔位符外洩。**改它之前先對真實資料跑一輪**再看自測。
- 佔位符用 `'\0'` **轉義**（不是字面 NUL 位元組——v93 修過這個，別改回去）。
- `fetchRcuvChapter(bid, chap)`：單飛（同章同時被要求只打一次）＋12s timeout ＋
  `bible-rcuv-cache-v1` 逐章 localStorage 快取（上限 60 章，**刻意不進備份鏈**＝可重取的衍生資料）。
- ⚠ **信望愛失敗時 `status` 是一長串 SQL，不是丟 HTTP 錯** ⇒ 必須查 `j.status === 'success'`
  且 `record` 有長度。只看 `resp.ok` 會把失敗當成功。
- ⚠⚠ **`version=unv,rcuv` 這種逗號串多譯本會回「整本聖經」31,103 節 / 5.8MB，而 `status` 仍是
  `success`**。一定要一個版本一次呼叫。
- ⚠ 書卷參數只能用 `chineses=`（`engs=John` 會回**羅馬書**）。全 66 卷已對 rcuv 實測通過。
- 註腳框**刻意掛在 `.verse-translations` 之外**：並排模式的 grid 是
  `repeat(auto-fit,minmax(220px,1fr))`，把它塞進 grid 當第 3 個項目會讓空軌不再收合 ⇒
  兩個譯本從 453px 被擠成 226px 並在右側留一片空白（0814 截圖實際抓到；加 `grid-column:1/-1`
  只解決跨欄、擠窄依舊）。
- 和修本只有**上帝版**，信望愛沒有神版代碼 ⇒ 與和合本並排時一邊「神」一邊「上帝」是正常的。
- SW 第 26 行 `if (url.origin !== self.location.origin) return;` **不可刪**：若讓 SW 攔跨域請求
  並用 `caches.match('/')` 當退路，FHL 這類 API 會拿到我們自己的首頁 HTML 而 `res.ok` 仍是 true
  ＝壞得像成功（0812 sheepflock3d 實錘）。

### 和合本 search quirk
和合本 prepends an ideographic space before 神. `normalizeUnvSpacesBeforeShen()` strips those spaces before substring matching, and the highlight regex uses a parallel `escQUnvHighlight` so search still highlights the 神 even with the space. Preserve this behavior when touching `searchLocal()` or the search render path.

### Search query parsing (AND mode)
`parseSearchTokens(q)` splits the query on whitespace / 全形空白 / `,` / `，` and dedupes. Single-token query behaves identically to the old single-substring search. Multi-token query enters **AND mode**: a verse only matches if it contains ALL tokens (case-insensitive substring per token). For 和合本, each token is independently passed through `normalizeUnvSpacesBeforeShen()` before matching.

The highlight regex joins all escaped tokens with `|` so every matched token gets `.highlight-match`. Stats line displays `「token1」「token2」（全部都要包含）` in multi-token mode.

Intentionally **no support for**: phrase-quotes (`"..."` is just literal substring already because no tokenization), OR (`|`), exclude (`-X`), or scope syntax. The tier-1 AND-only feature covers ~80% of search refinement needs without adding learning curve for non-technical church users.

### localStorage keys (all writes are best-effort, wrapped in try/catch)
| Key | Contents |
|---|---|
| `bible-user-data` | `{ "<bid>-<chap>-<sec>": <NoteEntry> }` — see "Notes data shape" below |
| `bible-search-history`, `bible-quick-history` | last-10 query string arrays |
| `bible-version-order` | array of version codes (drag/reorder result) |
| `bible-verse-px`, `bible-comment-fs` | font-size sliders |
| `bible-note-fullscreen` | "1" / "0" — PC note modal fullscreen preference |
| `bible-fsbar-open` | `"1"` = 手機底部工具列展開;`"0"` 或沒有這個鍵 = 收合(預設)。v110(2026-12-13)。偏好設定,**不進備份鏈**(同 `bible-theme`、`bible-verse-px`) |
| `bible-last-backup-time`, `bible-backup-snooze-until` | reminder banner timing |
| `bible-local-snapshots` | up to 3 pre-sync snapshots (safety fuse #1) |
| `bible-theme` | `paper` (default) / `sepia` / `dark` / `black` |
| `bible-last-read` | `{bid, chap, secStart, secEnd, ts}` — last successful `fetchVerses()` query, restored on next launch |
| `bible-continuous-read` | `"1"` / `"0"` — 連讀模式開關（讀到章末自動接下一章） |
| `bible-layout-mode` | `"auto"` / `"stacked"` / `"parallel"` — 多譯本排版偏好。auto = 桌機並排手機堆疊；其他 = 強制 |
| `bible-seen-welcome` | `"1"` — 首次使用歡迎卡片已關閉的記號（設定頁有「重新顯示」按鈕） |
| `bible-auto-cloud-check` | `"1"` / `"0"` — 啟動時是否自動偵測雲端有無更新（半自動同步開關，預設 `"0"`） |
| `bible-cloud-linked` | `"1"` — 表示使用者曾成功連結 Google 帳號；啟動時用來決定是否要 silent refresh |
| `bible-cloud-token-cache` | `{access_token, expiry, email}` — 快取 Google access token（~1 小時）避免每次 reload 都打網路；登出或撤銷時清除 |
| `bible-auto-relink` | `"1"`(預設) / `"0"` — 啟動時要不要自動連結 Google。`"0"` = 啟動完全不碰 Google（不還原快取、不 silent refresh、也跳過 autoCheckCloudOnLaunch），顯示「尚未連結」，手動按「連結」才動；token 快取保留，重新開啟開關下次啟動即恢復 |
| `bible-reading-track` | `"1"`(預設) / `"0"` — 讀經足跡開關；停用只是不再記錄，既有記錄保留 |
| `bible-reading-log` | `{ m:{ "YYYY-MM":{ "bid:chap":次數 } }, d:{ "YYYY-MM-DD":章次 } }` — 讀經足跡按月分桶；本月/近3月/近6月/近12月/歷年都靠加總月桶 |
| `bible-reading-log-last` | `{ "bid:chap": ts }` — 同一章 30 分鐘防重計；寫入時順手清掉超過 1 小時的舊項 |
| `bible-speak-voice` | 朗讀聲音的 `voice.name`（設定頁「🔊 朗讀聲音」下拉；`''`＝自動挑最佳中文語音） |
| `ps-last-8biblesearch` | play-stats 匿名開啟 ping 的 10 分鐘去重時戳（頁尾 beacon；只在 netlify.app 網域發送、零個資）。**不進備份鏈**——純去重用，遺失無所謂 |
| `ps-did` | 🪪 匿名裝置編號(v109,2026-12-06 使用者拍板):第一次開站隨機產生的 12 碼小寫英數,頁尾 beacon 的 `psDid()` 產生,每一發統計帶 `d=`;後台 play-stats `/ips` 的「裝置」表靠它把同一台裝置併成一列。**不進備份鏈**(匯入到另一台會變成兩台共用一個編號)。退出統計(`setStatsEnabled(false)`)時刪掉、之後不產生也不送;存不進去(私密模式)就不送。設定頁「匿名使用統計」那段說明有寫到它,改行為要一起改那段字。那段說明也寫了後台會看到連線來源(IP、城市、電信、裝置與瀏覽器種類,保留約 400 天)——play-stats 那邊記的東西有增減,這段字要跟著改 |
| `bible-book-milestones` | `{ "<bid>": ts }` — 讀完一卷書「慶祝過了沒」的記號（防重複放彩帶）。完成與否永遠從 `bible-reading-log` 現算，此鍵只管慶祝去重。已接備份鏈七站（0809 起無清除足跡功能＝使用者拍板不清除路線） |

The export/import JSON in 設定/資料 includes `userData`, `historySearch`, `historyQuick`, `readingLog`, `exportedAt`. The cloud sync payload (schema 3) additionally carries `versionOrder`, `noteCount`, `timestamp`, `readingLog`. Schema bumped 2 → 3 when notes gained type/tags/dates/status fields, but no read-side branching exists — `schema` is just a label, all readers do best-effort field access with fallbacks.

### Notes data shape (`NoteEntry` in `bible-user-data`)
Each entry keyed by `bid-chap-sec`. Schema is **forward-only and tolerant** — readers must default-coalesce missing fields. Required (since v3):

```js
{
  note: '',                    // free text
  color: '',                   // '' or '#fff3cd'/'#d4edda'/'#f8d7da'/'#d1ecf1'
  type: '',                    // '' | 'devotion' | 'prayer' | 'question' | 'action' | 'sermon'
  tags: [],                    // string[]
  createdAt: 0,                // ms timestamp
  updatedAt: 0,                // ms timestamp
  pinnedAt: 0,                 // ms timestamp; 0 / absent = 未釘選；釘選永遠置頂於每個視圖
  bookmarkedAt: 0,             // ms timestamp; 0 / absent = 未加書籤；書籤視圖以此倒序
  // optional, only present when type matches:
  prayerStatus: 'open',        // 'open' | 'answered' | 'paused'  (only when type==='prayer')
  prayerAnsweredAt: 0,         // ms timestamp                     (only when type==='prayer' && prayerStatus==='answered')
  prayerAnswerNote: '',        // free text                        (only when type==='prayer')
  questionStatus: 'open',      // 'open' | 'resolved'              (only when type==='question')
  questionAnswer: '',          // free text                        (only when type==='question')
}
```

`NOTE_TYPES` is the single source of truth (id/label/icon) — read it instead of hard-coding the 5 types in new code. `NOTE_TYPE_MAP[id]` gives O(1) lookup.

`saveNote()` strips type-specific fields when the user changes type (e.g. switching prayer→devotion drops `prayerStatus`). This avoids polluted entries; readers should still tolerate stray fields from old data.

### `migrateUserDataLazy()` — pattern for schema upgrades
Called at every entry point that sets `userData`: page load, JSON import, snapshot restore, Drive restore. Idempotent — only writes back to `localStorage` when at least one entry is missing a required field. New schema versions should extend this function rather than do eager migration in a separate codepath. The function intentionally tolerates partial entries — it never deletes user data, only fills defaults.

### "我的筆記" tab views
Single state var `_notesView` ∈ `{'list', 'timeline', 'prayer', 'question', 'bookmark'}` drives `renderNotesList()`'s dispatch at the bottom. Bookmark view is "filter-only" (shows only entries with `bookmarkedAt`); prayer/question views also imply a `type` filter. The function:
1. Builds `allEntries` from `userData` once (used for both stats and filtering).
2. Updates view-chip selected state and `renderNotesStats(...)` using the unfiltered set.
3. Computes `effectiveType = viewType || _notesTypeFilter` (prayer/question views imply a type without the user picking).
4. Hides the type-filter row when `viewType` is set; status-filter row keys off `effectiveType`.
5. Splits entries into `pinnedEntries` / `otherEntries`; **pinned always sort to top** of every view. In list/prayer/question this is a flat prepend; in timeline pinned forms its own `📌 釘選 (N)` group above the month groups.
6. Sorts/groups per view: list = bid/chap/sec; timeline = `updatedAt` desc grouped by `YYYY 年 M 月`; prayer = `open(by createdAt asc) → paused → answered(by prayerAnsweredAt desc)`; question = `open → resolved` each `updatedAt` desc; bookmark = `bookmarkedAt` desc (most recently bookmarked first).
7. Cards rendered through shared `renderNoteCardHtml(e, opts)`. `opts.showWait` adds the "等候 N 天" chip used by the prayer wall; `opts.hideTypeChip` suppresses the type chip in views where it'd be redundant. Pinning shows a 📌 marker before the ref and a `.pinned` class on the card. `togglePinFromList(bid,chap,sec)` writes immediately to `userData` (no modal needed); modal-side toggle (`toggleNotePinInModal`) only updates `currentNotePinnedAt` and is persisted by `saveNote()`. Bookmarks (🔖) follow the same pattern: `toggleBookmarkFromList()` is immediate, `toggleNoteBookmarkInModal()` is staged. Pin and bookmark are independent — a note can be both, neither, or either.

When adding a new view, add a chip in the HTML, a branch in `setNotesView()` if it implies a type, and a branch in the dispatch — don't introduce a parallel render function.

### Theming
Four themes selectable from chips under the brand title: `paper` (default 米紙) / `sepia` (印刷棕) / `dark` (深色) / `black` (純黑/OLED). Implementation:
- All colors come from CSS variables on `:root` and `[data-theme="..."]`. Adding a new theme = adding one block of variable overrides.
- `setTheme(name)` toggles `document.documentElement.dataset.theme`, syncs `<meta name="theme-color">` (mobile status bar tint), and persists to `bible-theme`.
- Identity colors (translation badges, the red 📋 / 複製 gradient buttons) intentionally **stay constant across themes** — they're brand/recognition, not chrome.
- Highlight color classes (`hl-yellow/green/pink/blue`) are remapped per theme so user-saved highlights stay readable on dark backgrounds.
- The 信望愛 註釋 modal is an iframe to a third-party origin; theme cannot reach inside (cross-origin). Acceptable.

### Google Drive sync (manual, opt-in)
Lives entirely client-side using Google Identity Services (GIS) + Drive REST. Configured by setting `GOOGLE_CLIENT_ID` near the bottom of the script. Scope is `drive.appdata` only (cannot read user's other Drive files).

Five safety fuses are non-negotiable; do not remove any when refactoring:
1. **Local snapshot before every overwrite** — `snapshotLocal(reason)` keeps last 3.
2. **Cloud rotation** — `bible_backup_a/b/c.json` written round-robin (oldest replaced).
3. **Direction confirmation modal** — `openSyncConfirm(...)` always shown; warns red when local/cloud counts diverge by >5; warning block now includes a "數字差很多代表可能按錯方向" tip below the red banner.
4. **No silent overwrite** — uploads/restores always require a manual button click OR an explicit user confirmation in `openSyncConfirm`. The half-auto detection in `autoCheckCloudOnLaunch()` only *fetches* and *shows the modal*; it never writes without the user clicking 確定 in the modal.
5. **No-op when `GOOGLE_CLIENT_ID === ''`** — the UI shows a "not configured" notice and no sync code paths run.

#### Connection persistence (`autoRelinkOnLaunch`)
**使用者可關（2026-07-03 牧者要求）**：sync 區塊有勾選框「🔗 啟動時自動連結 Google 帳號（這台裝置）」（`bible-auto-relink`，預設開＝現行行為）。關掉後三個啟動路徑都被 `autoRelinkEnabled()` 擋住：init 的同步 `restoreCachedToken()`、1.5s 的 `autoRelinkOnLaunch()`、連帶 `autoCheckCloudOnLaunch()`（沒 token 必失敗，一起跳過）。只管「自動連結」；上傳／還原的五道安全保險不受影響。
Critical UX fix — Google access tokens used to live only in memory, so every page reload / F5 / PWA restart forced the user to click 「🔗 連結 Google 帳號」 again. Now:
- On every successful sign-in/refresh, `persistCloudLinkedState()` writes `{access_token, expiry, email}` to `bible-cloud-token-cache` and sets `bible-cloud-linked = "1"`.
- Init script does a synchronous `restoreCachedToken()` before the first `updateSyncUi()` so the UI shows 「已連結」immediately (no flash of 「尚未連結」) when cache is fresh (<55 min old).
- 1.5s after page load, `autoRelinkOnLaunch()` runs — if cache is expired, it calls `silentTokenRefresh()` (i.e. `requestAccessToken({prompt:''})`), which uses the user's existing Google session cookie to mint a new token without any popup. Result is persisted again.
- On revoke/logout/access_denied error, both keys are cleared so we don't keep retrying a dead session.
- `gisSignOut()` calls `clearCloudLinkedState()` to forget the link explicitly.

Storing access tokens in localStorage is acceptable here because (a) the scope is `drive.appdata` only — no access to user's other Drive files, (b) the app is a static HTML with no user-generated HTML rendering paths (low XSS surface), (c) tokens self-expire in ~1 hour, (d) the alternative (popup every reload) is a worse UX for non-technical users.

#### Half-auto cloud detection (`autoCheckCloudOnLaunch`)
Opt-in checkbox 「🔄 啟動時自動偵測雲端」 inside `#sync-signed-in` (persisted in `bible-auto-cloud-check`, default off). When on:
1. ~1.5s after page load (delayed so initial render isn't blocked), runs *after* `autoRelinkOnLaunch()` so token is already valid.
2. Fetches the latest cloud backup, parses payload, compares `cloudTime` vs local `BACKUP_TIME_KEY`.
3. Only when `cloudTime > localTime + 60s` (clock-drift tolerance) does it call `openSyncConfirm(...)` — same modal as manual restore, with both counts and the >5 divergence warning.
4. User confirms → goes through the full restore path (snapshot before write, all storage keys, UI re-render). User cancels → silent.
5. When cloud is **not** newer, sets a status line 「雲端已是最新（HH:MM 檢查）」 so the user sees the check actually ran (otherwise the feature looked broken).
6. Any exception in auto mode → swallowed with `console.warn`. Never toasts errors to non-technical users.
7. Guarded by `_autoCloudCheckedThisSession` so reloads in the same tab don't re-trigger.
8. Manual mode: `autoCheckCloudOnLaunch({manual:true})` is wired to a 「🔍 立刻檢查雲端」 button — bypasses both the once-per-session guard and the toggle pref, and shows toasts/status on every outcome (good for debugging and on-demand checks).

Setup procedure for the OAuth Client ID is documented in `GOOGLE_DRIVE_SETUP.md`. Don't commit a real Client ID without the user's go-ahead — it's not secret but it ties the deployment to a specific Cloud project.

#### Sign-in UX wrapper for non-technical users
The "🔗 連結 Google 帳號" button calls `gisSignInWithWarning()`, **not** `gisSignIn()` directly. The wrapper pops a native `confirm()` first that explains:
- Google's "未驗證的 App" red warning is normal during the test phase (not a virus)
- The user must remember which Google account they linked, because cross-device restore requires the same account

Reasons for this layer:
- App users are non-technical (church members) — without this 80% bounce at the warning screen
- The "test phase" warning cannot be removed without going through Google's verification process (1–4 weeks)

The 雲端同步 section in 設定/資料 is wrapped in a `<details>` that **defaults to collapsed** with a「進階功能；建議先用 JSON 備份就夠了」tag, so non-technical users never trip on it. Inside, an **opened-by-default** `<details class="sync-tutorial">` walks through the 4-step linking flow with the "未驗證 App" warning highlighted in red. After link, a persistent orange `.sync-account-warning` reminds the user to remember the linked account; the upload/restore buttons each get a `.sync-button-hint` line explaining the direction (覆蓋雲端為本地版本 / 覆蓋本機為雲端版本).

Where backups actually live: in the linked Google account's `drive.appdata` (a hidden per-app folder). Not visible at drive.google.com; verifiable via Drive API Explorer with `q='appDataFolder' in parents` and `spaces=appDataFolder`. This invisibility is intentional Google design but **confuses non-technical users** — that's why the in-app status text (last sync time + cloud note count) is the primary affordance for "did it work?".

### Service Worker (`sw.js`)
- `CACHE_NAME = 'bible-multi-vN'` — **bump N when shipping any change to `index.html`, `manifest.webmanifest`, or icons**, otherwise installed PWA users keep the stale shell.
- `SHELL` **must not list `/index.html`** (0914, v101): fleet-wide fix for "installed app opens to ERR_FAILED" — Cloudflare sites 308 `/index.html`→`/` and a cached redirected response is rejected by the browser on navigation. Netlify has no such 308, but the same rule applies: shell is cached under `/` only (`put('/')` guarded by `ok && !redirected`), fallback `caches.match('/')`, `addAll` → per-item `add().catch()`. Patch: skills repo `static-pwa-ship/patches/patch-sw-index.mjs` (no `--cf` on Netlify).
- `data/*.json` is cache-first (offline read), `index.html` is network-first with cache fallback.
- `netlify.toml` sets `Cache-Control: no-cache` on `sw.js` so the SW registration sees updates promptly.

### PWA manifest / install
`manifest.webmanifest` declares standalone mode. Install button visibility is platform-aware: iOS Safari can't `beforeinstallprompt`, so the button always shows on mobile and toggles a usage hint instead.

## Conventions

- **Commit messages**: Chinese, conventional-commit style (`feat:` / `fix:` / `style:` / `docs:`). Recent history is the reference.
- **Keep `index.html` editable**: prefer small, scoped edits; the file is large but each feature region is grouped (CSS → HTML → JS by section). Don't reformat or split files unless asked.
- **No backend**: every feature must work as a static page. If a feature seems to need a server, propose it before implementing.
- **Don't strip `localStorage` try/catch wrappers** — Safari Private Mode / iOS storage quotas throw on `setItem`, and the app's user is non-technical; silent degradation is intentional.
- **i18n / wording**: All UI strings are Traditional Chinese (zh-Hant). When adding strings, match the existing terse Chinese tone; English is acceptable inside developer-facing comments and `.md` files.

## Things that look like bugs but aren't

- **`download_bible.js` won't redownload existing files** — by design (skips when file exists and is "big enough"). Delete the file to force.
- **Empty `data/_tmp_bbe.json`** — gitignored scratch file from the download script.
- **`download_err.log` / `download.log`** — runtime logs, gitignored.
- **Most `NoteEntry` objects don't have `prayerStatus` / `questionStatus` / `questionAnswer` fields** — by design. They're only written when `type` matches; absence means "not applicable", not "data lost". Readers default-coalesce.
- **`createdAt` looks identical across many old notes after first launch of a new build** — `migrateUserDataLazy()` stamps `Date.now()` on entries that pre-date the v3 schema. Real creation dates for pre-v3 notes are unrecoverable; this is the best fallback.
- **`schema: 3` field in cloud payload is never read** — it's a label for humans/future-debugging, not a runtime gate. All payload fields are read with `?? defaults`.
- **`verse-header` stays on ONE line (`flex-wrap:nowrap`) and the book name may shrink to 「…」on narrow screens** — 2026-08-02 使用者點名「全在同一行,不要折成兩行」;do not switch it back to `wrap`. (這一條在 2026-12-13 以前寫反了,寫成「折兩行是刻意的、不要改回 nowrap」。)The 章:節 part never truncates since v110 (`.vrt-cv`).
- **手機底部綠色工具列開頁時只有一行** — v110 起預設收合(使用者點名),按「▲ 展開」才看得到朗讀、A-/A+、朗讀譯本、存語音;不是東西不見了。
- **LINE 分享 / Email 分享 wrapped in `<span class="share-btn-group">`** — `flex-wrap:nowrap` keeps these two buttons glued together on every viewport; the outer search-actions row may still wrap them as a unit. Don't unwrap.
- **歡迎卡片 (`#welcome-modal`) middle area scrolls on mobile** — `.welcome-feature-list` is `flex:1 1 auto; overflow-y:auto; min-height:0`. The footer (「先看看」/「知道了，不再顯示」) is `flex-shrink:0` so it stays pinned to the bottom of the viewport. Without these, the two buttons get pushed below the fold and users can't dismiss the modal.
- **「☁️ 跨裝置自動同步」section is collapsed by default** (`<details class="sync-section-details">` without `open`) — intentional, see "Sign-in UX wrapper for non-technical users" above. The inner 4-step tutorial card (`<details class="sync-tutorial" open>`) **is** open by default so first-time users see it the moment they expand the section.
