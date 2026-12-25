/* 계산 결과의 헷갈리기 쉬운 항목 옆에 설명 글로 가는 "자세히" 링크를 붙인다.
   { 계산기 주소: [[결과 항목 이름의 앞부분, 설명 글 주소#위치], ...] } — 계산기마다 한두 개만 둔다.
   결과를 보던 화면이 사라지지 않도록 새 탭으로 연다. */
(function () {
  var MAP = {
    "salary-net": [["국민연금", "guide/national-pension-guide#premium"], ["소득세", "guide/income-tax-rate-guide#monthly"]],
    "four-insurance": [["장기요양보험", "guide/health-insurance-guide#long-term-care"], ["국민연금", "guide/national-pension-guide#premium"]],
    "health-insurance": [["장기요양보험료", "guide/health-insurance-guide#long-term-care"]],
    "national-pension": [["가입 시기별 계수", "guide/national-pension-guide#formula"], ["예상 수급개시연령", "guide/national-pension-guide#start-age"]],
    "employment-insurance": [["소정급여일수", "guide/employment-insurance-guide#amount"]],
    "parental-leave": [["합계", "news/2026-parental-leave-reform"]],
    "industrial-accident": [["1일 휴업급여", "guide/industrial-accident-guide#leave-benefit"]],
    "minimum-wage": [["주휴시간", "guide/weekly-holiday-pay-guide#condition"]],
    "weekly-holiday-pay": [["주휴시간", "guide/weekly-holiday-pay-guide#amount"]],
    "overtime-pay": [["통상시급", "guide/ordinary-vs-average-wage-guide#included"], ["야간근로 가산", "guide/overtime-pay-guide#overlap"]],
    "annual-leave": [["연차 발생일수", "guide/annual-leave-guide#accrual"], ["1일 통상임금", "guide/ordinary-vs-average-wage-guide#hourly"]],
    "severance-pay": [["1일 평균임금", "guide/severance-pay-guide#average-wage"], ["퇴직소득세", "guide/retirement-pension-guide#tax"]],
    "freelancer-tax": [["소득세 (", "guide/freelancer-income-tax-guide#why-report"]],
    "year-end-tax": [["인적공제", "guide/income-deduction-guide#dependents"], ["산출세액", "guide/income-tax-rate-guide#table"]],
    "civil-servant-pension": [["적용 지급률 합계", "guide/civil-servant-pension-guide#formula"], ["예상 세금", "guide/pension-income-tax-guide#public"]],
    "military-pension": [["적용 지급률 합계", "guide/military-pension-guide#formula"], ["예상 세금", "guide/pension-income-tax-guide#public"]],
    "private-school-pension": [["적용 지급률 합계", "guide/private-school-pension-guide#formula"], ["예상 세금", "guide/pension-income-tax-guide#public"]],
    "retirement-db": [["퇴직소득세", "guide/retirement-pension-guide#tax"]],
    "retirement-dc": [["퇴직소득세", "guide/retirement-pension-guide#tax"]],
    "irp": [["연금소득세", "guide/pension-income-tax-guide#private"], ["기타소득세", "guide/retirement-pension-guide#withdraw"]],
    "pension-savings": [["연금소득세", "guide/pension-income-tax-guide#private"], ["기타소득세", "guide/private-pension-guide#cancel"]],
    "personal-pension": [["과세 여부", "guide/private-pension-guide#insurance"]]
  };
  var page = location.pathname.replace(/\/$/, "").split("/").pop().replace(/\.html$/, "");
  var card = document.getElementById("resultCard");
  if (!MAP[page] || !card) return;

  function addLinks() {
    var labels = card.querySelectorAll(".result-table th, .d-row > span:first-child");
    MAP[page].forEach(function (item) {
      for (var i = 0; i < labels.length; i++) {
        var el = labels[i], name = el.textContent.replace(/[\u2060\u200b]/g, "").trim();
        if (name.indexOf(item[0]) !== 0) continue;
        if (!el.querySelector(".row-more")) {
          var a = document.createElement("a");
          a.className = "row-more";
          a.href = "../" + item[1];
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = "자세히";
          a.setAttribute("aria-label", name + " 자세히 (새 탭)");
          el.appendChild(document.createTextNode(" "));
          el.appendChild(a);
        }
        break;
      }
    });
  }
  new MutationObserver(addLinks).observe(card, { childList: true });
  addLinks();
})();
