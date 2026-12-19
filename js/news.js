// 소식·가이드 목록의 찾기 기능과, 소식 목록·홈 소식의 자동 정리.
// 소식 목록 자동 정리: 카드의 data-s(시행일)·data-e(기한)와 오늘(한국 시간)을 비교한다.
// data-s="미정" = 시행일 미정(정부안), data-after = 시행되거나 기한이 지난 뒤 보여 줄 문구
(function () {
  var DAY = 864e5;
  var today = Date.parse(new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10));

  function info(card) {
    var s = card.dataset.s, e = card.dataset.e;
    var left = e ? Math.round((Date.parse(e) - today) / DAY) : null;
    var start = s && s !== "미정" ? Math.round((Date.parse(s) - today) / DAY) : null;
    var group = "c";
    if (left !== null && left >= 0 && left <= 31) group = "a";
    else if (s === "미정" || start > 0) group = "b";
    return { card: card, left: left, start: start, group: group, over: left !== null && left < 0 };
  }

  function label(i) {
    var cat = i.card.querySelector(".nl-cat");
    cat.querySelectorAll(".off, .dd").forEach(function (b) { b.remove(); });
    var text = i.over ? "기한 지남" : i.group === "a" ? (i.left ? "D-" + i.left : "오늘까지") : "";
    if (text) {
      var b = document.createElement("b");
      b.className = i.over ? "off" : "dd";
      b.textContent = text;
      cat.append(b);
    }
    if (i.card.dataset.after && (i.over || (i.start !== null && i.start <= 0))) {
      i.card.querySelector(".nl-key").textContent = i.card.dataset.after;
    }
  }

  function by(key) {
    return function (x, y) { return key(x) - key(y); };
  }

  var list = document.querySelector(".nl-list");
  if (list) {
    var all = Array.from(list.querySelectorAll(".nl, .guide-card")).map(info);
    var dated = list.querySelector(".nl-a");
    if (dated) all.forEach(label);
    var order = {
      a: by(function (i) { return i.left; }),
      b: by(function (i) { return i.start === null ? 1e6 : i.start; }),
      c: by(function (i) { return i.over ? 1e7 - i.left : i.start === null ? 1e6 : -i.start; })
    };
    if (dated) ["a", "b", "c"].forEach(function (g) {
      var box = list.querySelector(".nl-" + g + " .nl-grid");
      all.filter(function (i) { return i.group === g; }).sort(order[g]).forEach(function (i) { box.append(i.card); });
    });

    var find = document.querySelector(".nf");
    var buttons = Array.from(find.querySelectorAll("button"));
    var input = find.querySelector(".nf-q");
    var topic = "";
    var norm = function (t) { return t.toLowerCase().replace(/\s/g, ""); };
    all.forEach(function (i) {
      var names = buttons.filter(function (b) { return b.dataset.t && i.card.dataset.t.split(" ").indexOf(b.dataset.t) > -1; });
      i.text = norm(i.card.querySelector("h3").textContent + " " + i.card.dataset.k + " " + names.map(function (b) { return b.firstChild.textContent; }).join(" "));
      names.forEach(function (b) { b.count = (b.count || 0) + 1; });
    });
    buttons.forEach(function (b) { b.querySelector("i").textContent = b.dataset.t ? b.count || 0 : all.length; });

    var show = function () {
      var word = norm(input.value), total = 0;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === topic)); });
      all.forEach(function (i) {
        i.card.hidden = !((!topic || i.card.dataset.t.split(" ").indexOf(topic) > -1) && (!word || i.text.indexOf(word) > -1));
      });
      list.querySelectorAll(".nl-sec, .guide-group").forEach(function (s) {
        var n = s.querySelectorAll(".nl:not([hidden]), .guide-card:not([hidden])").length;
        s.hidden = !n;
        total += n;
      });
      find.querySelector(".nf-none").hidden = total > 0;
      // 가이드: 찾는 동안에는 상황별 읽기를 접어 결과가 바로 보이게 한다
      var aside = document.querySelector(".nf-hide");
      if (aside) aside.hidden = !!(topic || word);
    };
    find.querySelector(".nf-t").addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      topic = b.dataset.t;
      input.value = "";
      show();
    });
    input.addEventListener("input", function () { topic = ""; show(); });
    find.hidden = false;
    show();
  }

  // 홈: 소식 목록을 읽어 마감이 가까운 순, 그다음 시행일이 오늘과 가까운 순으로 3개. 실패하면 적어 둔 3개를 그대로 둔다.
  var home = document.querySelector(".nl-home");
  if (home && window.fetch) {
    Array.from(home.querySelectorAll(".nl")).map(info).forEach(label);
    fetch("news/").then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var pick = Array.from(doc.querySelectorAll(".nl-list .nl")).map(info).filter(function (i) { return !i.over; });
      pick.sort(by(function (i) { return i.group === "a" ? i.left : i.start === null ? 1e6 : 100 + Math.abs(i.start); }));
      if (pick.length < 3) return;
      home.replaceChildren.apply(home, pick.slice(0, 3).map(function (i) {
        i.card = document.importNode(i.card, true);
        i.card.setAttribute("href", "news/" + i.card.getAttribute("href"));
        label(i);
        return i.card;
      }));
    }).catch(function () {});
  }
})();
