// 소식·가이드 목록(.nl-list)과 홈 화면 카드를 정리한다.
// 가이드: data-m(해당 월)에 이번 달이 들어 있으면 "지금 챙길 가이드"로 올린다.
// 소식 목록 자동 정리: 카드의 data-s(시행일)·data-e(기한)와 오늘(한국 시간)을 비교한다.
// data-s="미정" = 시행일 미정(정부안), data-after = 시행되거나 기한이 지난 뒤 보여 줄 문구
(function () {
  var DAY = 864e5;
  var today = Date.parse(new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10));

  var month = String(new Date(today).getUTCMonth() + 1);
  function inSeason(card) { return (card.dataset.m || "").split(" ").indexOf(month) > -1; }
  // 철이 끝날 때까지 남은 달 수. 먼저 끝나는 글을 앞에 둔다.
  function monthsLeft(card) {
    var m = card.dataset.m.split(" "), n = 0;
    while (n < 12 && m.indexOf(String((+month + n) % 12 + 1)) > -1) n++;
    return n;
  }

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
    var all = Array.from(list.querySelectorAll(".nl")).map(info);
    all.forEach(label);
    var order = {
      a: by(function (i) { return i.left; }),
      b: by(function (i) { return i.start === null ? 1e6 : i.start; }),
      c: by(function (i) { return i.over ? 1e7 - i.left : i.start === null ? 1e6 : -i.start; })
    };
    var now = list.querySelector(".nl-now .nl-grid");
    if (now) all.filter(function (i) { return inSeason(i.card); }).sort(by(function (i) { return monthsLeft(i.card); })).forEach(function (i) { now.append(i.card); });
    else ["a", "b", "c"].forEach(function (g) {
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
      list.querySelectorAll(".nl-sec").forEach(function (s) {
        var n = s.querySelectorAll(".nl:not([hidden])").length;
        s.hidden = !n;
        total += n;
      });
      find.querySelector(".nf-none").hidden = total > 0;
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
  // 홈 가이드: 이번 달에 맞는 글을 앞에 두고, 철이 지난 글은 뺀다. 개수는 index.html에 적어 둔 만큼 유지한다.
  var homeGuide = document.querySelector(".nl-home-guide");
  if (homeGuide && window.fetch) {
    fetch("guide/").then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var old = Array.from(homeGuide.querySelectorAll(".nl"));
      var rest = Array.from(doc.querySelectorAll(".nl-list .nl")).map(function (c) {
        c = document.importNode(c, true);
        c.setAttribute("href", "guide/" + c.getAttribute("href"));
        return c;
      }).filter(function (c) { return old.every(function (o) { return o.getAttribute("href") !== c.getAttribute("href"); }); });
      var season = old.concat(rest).filter(inSeason).sort(by(monthsLeft));
      var always = old.concat(rest).filter(function (c) { return !c.dataset.m; });
      homeGuide.replaceChildren.apply(homeGuide, season.concat(always).slice(0, old.length));
    }).catch(function () {});
  }
})();
