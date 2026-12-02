// 聖誕季:從將臨期第一主日(聖誕節前的第四個主日)到 1 月 6 日主顯節,自動換上聖誕裝飾(樣式表的 html.xmas 那段);
// 過了就自動換回平常的樣子,不用重新部署。放在 <head> 先跑,畫面才不會先閃一下平常的樣子。
// 頁面一直開著、或手機從背景叫回來時(pageshow、visibilitychange)會再判斷一次,跨過 1/6 那天不用重新整理;
// 整夜開在最前面沒動的話這兩個訊號都不會來,所以另外每分鐘看一次日期(只比日期,樣子沒變就什麼都不動)。
// 預覽:網址加 ?xmas=1 強制打開、?xmas=0 強制關掉(只認這兩個值,其他照日期)。
(function (root) {
  function isXmasSeason(d) {
    var m = d.getMonth();
    if (m === 0) return d.getDate() <= 6;
    if (m < 10) return false;
    var y = d.getFullYear(), w = new Date(y, 11, 25).getDay();
    var advent1 = new Date(y, 11, 25 - (w || 7) - 21);   // 第四主日往前推三週;12 月的負數日期會自動退回 11 月
    return d >= advent1;
  }
  root.isXmasSeason = isXmasSeason;
  var forced = null;
  try {
    var v = new URLSearchParams((root.location && root.location.search) || "").get("xmas");
    if (v === "1" || v === "0") forced = v === "1";
  } catch (e) {}
  function apply() {
    var doc = root.document;
    if (!doc || !doc.documentElement) return;
    doc.documentElement.classList.toggle("xmas", forced === null ? isXmasSeason(new Date()) : forced);
  }
  apply();
  if (root.addEventListener) root.addEventListener("pageshow", apply);
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("visibilitychange", function () { if (!root.document.hidden) apply(); });
  }
  if (forced === null && root.setInterval) root.setInterval(apply, 60000);
})(window);
