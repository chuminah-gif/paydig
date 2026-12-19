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

// 줄이 "·", "~", "%"로 시작하지 않도록 앞 글자에 붙인다(줄바꿈은 기호 뒤에서).
// 소식·가이드 찾기(news.js)가 원래 글자를 읽은 뒤에 실행되도록 load 이후에 처리.
window.addEventListener("load", function () {
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  var node, prev = "";
  while ((node = walker.nextNode())) {
    var text = node.data;
    if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|NOSCRIPT)$/.test(node.parentNode.nodeName)) continue;
    var fixed = text.replace(/(\S|^)( ?)([·~%])/g, function (m, before, space, mark, at) {
      if (!before && !prev) return m;
      if (space) return before + "\u00A0" + mark;
      return before + "\u2060" + mark + (mark === "%" ? "" : "\u200B");
    });
    prev = /\S$/.test(text) ? text.slice(-1) : "";
    if (fixed !== text) node.data = fixed;
  }
});
