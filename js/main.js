// 공통 UI 스크립트: 모바일 내비게이션 토글
document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
      var expanded = nav.classList.contains("open");
      toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    });
  }

  // 상위-하위 드롭다운 메뉴 토글
  document.querySelectorAll(".dropdown-toggle").forEach(function (dropToggle) {
    dropToggle.addEventListener("click", function (e) {
      e.preventDefault();
      var item = dropToggle.closest(".nav-item");
      if (!item) return;
      var wasOpen = item.classList.contains("open");
      document.querySelectorAll(".nav-item.open").forEach(function (openItem) {
        if (openItem !== item) openItem.classList.remove("open");
      });
      item.classList.toggle("open", !wasOpen);
    });
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav-item")) {
      document.querySelectorAll(".nav-item.open").forEach(function (item) {
        item.classList.remove("open");
      });
    }
  });
});

// 줄이 "·", "~", "%"로 시작하지 않도록 앞 글자에 붙이고(줄바꿈은 기호 뒤에서),
// "(89~92일)를"의 "를"처럼 괄호·% 뒤에 붙은 조사만 다음 줄로 떨어지지 않게 한다.
function tidyLineBreaks(root) {
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  var node, prev = "";
  while ((node = walker.nextNode())) {
    var text = node.data;
    if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|NOSCRIPT)$/.test(node.parentNode.nodeName)) continue;
    var fixed = text.replace(/(\S|^)( ?)([·~%])/g, function (m, before, space, mark, at) {
      if (!before && !prev) return m;
      if (space) return before + "\u00A0" + mark;
      return before + "\u2060" + mark + (mark === "%" ? "" : "\u200B");
    }).replace(/([)%])(?=[가-힣])/g, "$1\u2060");
    if (/[)%]/.test(prev) && /^[가-힣]/.test(text)) fixed = "\u2060" + fixed;
    prev = /\S$/.test(text) ? text.slice(-1) : "";
    if (fixed !== text) node.data = fixed;
  }
}

// 소식·가이드 찾기(news.js)가 원래 글자를 읽은 뒤에 실행되도록 load 이후에 처리.
window.addEventListener("load", function () {
  tidyLineBreaks(document.body);
  var card = document.getElementById("resultCard"); // 계산 결과는 나중에 그려지므로 그때마다 처리
  if (card) new MutationObserver(function () { tidyLineBreaks(card); }).observe(card, { childList: true });
});

// 전체 검색: 홈(계산기)·가이드·소식 목록의 카드를 읽어 찾는다. 새 글은 목록에 올리면 자동으로 검색된다.
// 검색에만 쓰는 비슷한 말은 각 카드의 data-k에 적는다. 입력한 말은 어디로도 보내지 않는다.
(function () {
  var form = document.querySelector(".site-search form");
  if (!form || !window.fetch) return;
  var input = form.querySelector("input");
  var box = form.querySelector(".ss-box");
  var pages = [
    { name: "계산기", url: "/", card: '.pension-card[href^="calculators/"], .pension-card[href="simulation"]' },
    { name: "가이드", url: "/guide/", card: ".guide-group .guide-card, .nl-list .guide-card" },
    { name: "소식", url: "/news/", card: ".nl-list .nl" }
  ];
  var loading;

  function norm(text) { return text.toLowerCase().replace(/[\s·,]/g, ""); }

  function load() {
    loading = loading || Promise.all(pages.map(function (page) {
      return fetch(page.url).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (html) {
        var seen = {};
        return Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll(page.card)).map(function (card) {
          var title = card.querySelector("h3").textContent.trim();
          var desc = card.querySelector("p");
          return { url: page.url + card.getAttribute("href"), title: title, name: norm(title), text: norm(title + " " + (card.dataset.k || "") + " " + (desc ? desc.textContent : "")) };
        }).filter(function (item) { return !seen[item.url] && (seen[item.url] = true); });
      });
    })).catch(function () { loading = null; return Promise.reject(); });
    return loading;
  }

  function add(tag, text) {
    var el = document.createElement(tag);
    el.textContent = text;
    box.append(el);
    return el;
  }

  function show() {
    var typed = input.value;
    var words = typed.split(/\s+/).map(norm).filter(Boolean);
    if (!words.length) { box.hidden = true; return; }
    load().then(function (lists) {
      if (input.value !== typed) return;
      var hits = function (key, item) { return words.filter(function (w) { return item[key].indexOf(w) > -1; }).length; };
      // 모든 낱말이 든 것을 먼저 찾고, 없으면 두 글자 이상 낱말이 가장 많이 든 것을 보여 준다
      var long = words.filter(function (w) { return w.length > 1; });
      var part = function (item) { return long.filter(function (w) { return item.text.indexOf(w) > -1; }).length; };
      var every = function (item) { return hits("text", item) === words.length; };
      var exact = lists.some(function (list) { return list.some(every); });
      var best = exact ? 0 : Math.max.apply(null, lists.map(function (list) { return Math.max.apply(null, [0].concat(list.map(part))); }));
      box.replaceChildren();
      lists.forEach(function (list, i) {
        var found = list.filter(exact ? every : function (item) { return best > 0 && part(item) === best; });
        if (!found.length) return;
        found.sort(function (a, b) { return hits("name", b) - hits("name", a); });
        add("strong", pages[i].name + " " + found.length);
        found.forEach(function (item) { add("a", item.title).href = item.url; });
      });
      if (!box.firstChild) add("p", "찾는 내용이 없습니다. '퇴직금', '연차'처럼 짧은 말로 찾아보세요.");
      tidyLineBreaks(box);
      box.scrollTop = 0;
      box.hidden = false;
    }, function () {
      box.replaceChildren();
      add("p", "검색 목록을 불러오지 못했습니다. 잠시 뒤 다시 찾아 주세요.");
      box.hidden = false;
    });
  }

  input.addEventListener("focus", function () { load().catch(function () {}); show(); });
  input.addEventListener("input", show);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!input.value.trim()) return input.focus();
    show();
    if (window.matchMedia("(pointer: coarse)").matches) input.blur(); // 휴대폰은 자판을 내려 결과를 넓게 보여 준다
  });
  form.addEventListener("keydown", function (e) {
    if (e.key === "Escape") box.hidden = true;
  });
  document.addEventListener("click", function (e) { if (!form.contains(e.target)) box.hidden = true; });
  form.addEventListener("focusout", function (e) { if (e.relatedTarget && !form.contains(e.relatedTarget)) box.hidden = true; });
})();
