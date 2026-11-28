// 列表卡片过滤：按卡片上的「无码」角标精确筛选（missav 列表页）
// mode: 'off' 关闭 | 'uncensored' 只看无码 | 'censored' 只看有码
// 用 missav 真实结构：网格是 class 含 grid-cols 的容器，卡片是其直接子 div，
// 懒加载图是 img.lozad[data-src]，无码角标是卡片里一小段含「无码/無碼」的短文字。
(function () {
  var RE = /无\s*码|無\s*碼/;
  var mode = window.__gbcfInit || 'off';

  function cards() {
    var out = [];
    var grids = document.querySelectorAll('[class*="grid-cols"]');
    for (var g = 0; g < grids.length; g++) {
      var ch = grids[g].children;
      for (var i = 0; i < ch.length; i++) {
        var c = ch[i];
        if (c.tagName === 'DIV' && c.querySelector('a[href]') && c.querySelector('img')) out.push(c);
      }
    }
    return out;
  }

  // 只认「短文字的角标」，不拿整张卡片的文字去判，避免标题里带「无码」字样被误判
  function hasBadge(c) {
    var els = c.querySelectorAll('span,div,p,em,b,small,i');
    for (var i = 0; i < els.length; i++) {
      var t = (els[i].textContent || '').trim();
      if (t.length <= 10 && RE.test(t)) return true;
    }
    return false;
  }

  function loadImgs(c) {
    var im = c.querySelectorAll('img[data-src]');
    for (var i = 0; i < im.length; i++) {
      var d = im[i].getAttribute('data-src');
      if (d && im[i].src !== d) im[i].src = d;
    }
  }

  function reset(c) { c.style.display = c.dataset.gbd || ''; delete c.dataset.gbf; }
  function hide(c) { if (!c.dataset.gbf) c.dataset.gbd = c.style.display; c.dataset.gbf = '1'; c.style.display = 'none'; }

  function apply(m) {
    window.__gbcfmode = m;
    var list = cards(), total = list.length, hidden = 0, kept = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (m === 'off') { reset(c); continue; }
      var keep = (m === 'uncensored') ? hasBadge(c) : !hasBadge(c);
      if (keep) { reset(c); loadImgs(c); kept++; } else { hide(c); hidden++; }
    }
    // 失败保护：开了过滤却一张都没留下（本页无角标或结构变了）—— 全部恢复
    if (m !== 'off' && kept === 0 && total > 0) {
      for (var j = 0; j < list.length; j++) reset(list[j]);
      hidden = 0;
    }
    window.__gbcfInfo = total + ',' + hidden;
    return window.__gbcfInfo;
  }

  window.__gbcf = apply;

  // 下拉/翻页会加载新卡片，监听后防抖重跑
  var t;
  try {
    new MutationObserver(function () {
      if (window.__gbcfmode && window.__gbcfmode !== 'off') {
        clearTimeout(t);
        t = setTimeout(function () { apply(window.__gbcfmode); }, 350);
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  apply(mode);
})();
