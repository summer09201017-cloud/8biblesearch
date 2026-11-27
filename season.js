// 聖誕季:從將臨期第一主日(聖誕節前的第四個主日)到 1 月 6 日主顯節,自動換上聖誕裝飾(style.css 的 html.xmas 那段);
// 過了就自動換回平常的金色樣子,不用重新部署。放在 <head> 先跑,畫面才不會先閃一下平常的樣子。
// 預覽:網址加 ?xmas=1 強制打開、?xmas=0 強制關掉。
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
  var q = /[?&]xmas=([01])\b/.exec((root.location && root.location.search) || "");
  var on = q ? q[1] === "1" : isXmasSeason(new Date());
  if (on && root.document) root.document.documentElement.classList.add("xmas");
})(window);
