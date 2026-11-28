// 列表卡片过滤：按卡片上的「无码」角标筛选
// mode: 'off' 关闭 | 'uncensored' 只看无码 | 'censored' 只看有码
// 设计要点：
//  - 卡片 = 含有指向影片的链接 + 缩略图的网格条目；比「父节点多图」更稳。
//  - 失败保护：某模式会把一组里几乎全部卡片都藏起来时，判定为没识别到角标
//    （或该页本就没有这类影片），恢复显示整组，避免整页空白。
//  - 懒加载修复：保留的卡片强制加载真实图片，避免出现「网页无法打开」占位图。
(function () {
  var RE = /无\s*码|無\s*碼|uncensor/i;
  var mode = window.__gbcfInit || 'off';

  function realSrc(img) {
    var d = img.getAttribute('data-src') || img.getAttribute('data-original') ||
            img.getAttribute('data-lazy-src') || img.getAttribute('data-echo');
    if (d && img.src !== d) { img.src = d; }
    img.loading = 'eager';
  }

  // 收集所有「网格」：父节点下有多个各自带缩略图链接的子元素
  function collectCards() {
    var imgs = document.getElementsByTagName('img');
    var groups = new Map();           // 父容器 -> Set(卡片)
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      // 从图片往上找到带 href 的链接，再找到它所在的网格条目
      var a = img.closest && img.closest('a[href]');
      if (!a) continue;
      var href = a.getAttribute('href') || '';
      // 跳过明显不是影片的链接（分类/更多/登录等）
      if (!href || href === '#' || /load|more|login|register|logout|search/i.test(href)) continue;
      // 卡片 = 链接本身，或其含文字标题的父块
      var card = a;
      var p = a.parentElement;
      if (p && p.getElementsByTagName('a').length <= 2 &&
          p.children.length <= 4 && p !== document.body) {
        card = p;   // 把标题和缩略图包在一起
      }
      var grid = card.parentElement || document.body;
      if (!groups.has(grid)) groups.set(grid, new Set());
      groups.get(grid).add(card);
    }
    return groups;
  }

  function reset(card) {
    if (card.dataset.gbcf) { card.style.display = card.dataset.gbcfd || ''; delete card.dataset.gbcf; }
  }
  function hide(card) {
    if (!card.dataset.gbcf) card.dataset.gbcfd = card.style.display;
    card.dataset.gbcf = '1';
    card.style.display = 'none';
  }

  function apply(m) {
    mode = m;
    window.__gbcfmode = m;
    var groups = collectCards();
    var total = 0, hidden = 0;

    groups.forEach(function (set) {
      var list = Array.prototype.slice.call(set);
      if (list.length < 2) return;            // 单个的多半不是网格
      // 这一组里按模式决定每张卡片的去留
      var want = [];
      list.forEach(function (card) {
        var has = RE.test(card.textContent || '');
        var keep = (m === 'off') || (m === 'uncensored' ? has : !has);
        want.push({ card: card, keep: keep });
      });
      var keepCount = want.filter(function (x) { return x.keep; }).length;
      total += list.length;
      // 失败保护：开了过滤却一张都留不下 —— 恢复整组并计为未命中
      if (m !== 'off' && keepCount === 0) {
        want.forEach(function (x) { reset(x.card); });
        return;
      }
      want.forEach(function (x) {
        if (x.keep) {
          reset(x.card);
          var im = x.card.getElementsByTagName('img');
          for (var k = 0; k < im.length; k++) realSrc(im[k]);
        } else { hide(x.card); hidden++; }
      });
    });

    window.__gbcfInfo = total + ',' + hidden;   // 供原生读取
    return window.__gbcfInfo;
  }

  window.__gbcf = apply;

  // 下拉/翻页会不断加载新卡片，监听后防抖重跑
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
