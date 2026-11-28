// 列表卡片内容过滤：按缩略图卡片上的「无码影片」角标筛选
// mode: 'off' 关闭 | 'uncensored' 只看无码 | 'censored' 只看有码
(function () {
  var KW = '无码';               // 角标关键字
  var MIN = 60;                   // 忽略小图标，只看缩略图
  var mode = window.__gbcfInit || 'off';

  // 从缩略图往上找到「卡片」：祖先中第一个其父节点含多张图片的元素，
  // 即网格里的单个条目。
  function cardOf(img) {
    var el = img;
    while (el && el.parentElement && el.parentElement !== document.body) {
      if (el.parentElement.getElementsByTagName('img').length > 1) return el;
      el = el.parentElement;
    }
    return el;
  }

  function show(card) {
    if (card.dataset.gbcf) { card.style.display = card.dataset.gbcf === 'n' ? 'none' : ''; }
    if (card.dataset.gbcfhid) { card.style.display = ''; delete card.dataset.gbcfhid; }
  }

  function apply(m) {
    mode = m;
    window.__gbcfmode = m;
    var imgs = document.images, seen = [];
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var w = img.width || img.naturalWidth || 0;
      if (w && w < MIN) continue;
      var card = cardOf(img);
      if (!card || seen.indexOf(card) >= 0) continue;
      seen.push(card);
      if (m === 'off') { show(card); continue; }
      var has = card.textContent.indexOf(KW) >= 0;
      var hide = (m === 'uncensored') ? !has : has;
      if (hide) { card.style.display = 'none'; card.dataset.gbcfhid = '1'; }
      else { show(card); }
    }
  }

  window.__gbcf = apply;

  // 无限滚动会不断加载新卡片，监听 DOM 变化后重跑（防抖）
  var t;
  try {
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { apply(window.__gbcfmode || mode); }, 300);
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  apply(mode);
})();
