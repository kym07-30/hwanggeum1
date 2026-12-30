/* 탭, 용어 찾기, 상담 종류 고르기, 방문·문의 측정. 측정 번호(ID)는 만들기.js 의 CFG 에서 넣는다. */
(function () {
  document.documentElement.classList.add("js");
  var c = window.SITE_CFG || {};

  // ── 주제별 페이지로 나누기 전의 주소(auction-study.html#malso, land.html#zones)로 들어오면 새 주소로 넘긴다
  var moved = { "auction-study.html": { glossary: "auction-glossary.html", malso: "auction-malso.html", analysis: "auction-analysis.html" }, "land.html": { zones: "land-zones.html", paper: "land-paper.html", money: "land-money.html" } };
  var here = location.pathname.split("/").pop(), to = moved[here] && moved[here][location.hash.slice(1)];
  if (to) { location.replace(to); return; }

  // ── 탭: 주소 끝의 #이름 으로 바로 열 수 있다(예: auction-study.html#malso)
  var groups = [].slice.call(document.querySelectorAll("[data-tabs]"));
  function select(g, id, focus) {
    var tabs = [].slice.call(g.querySelectorAll('[role="tab"]')), found = false;
    tabs.forEach(function (t) { if (t.getAttribute("aria-controls") === id) found = true; });
    if (!found) return false;
    tabs.forEach(function (t) {
      var on = t.getAttribute("aria-controls") === id, p = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
      if (p) p.hidden = !on;
      if (on) { if (focus) t.focus(); if (t.scrollIntoView && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollLeft = t.offsetLeft - 16; }
    });
    return true;
  }
  groups.forEach(function (g) {
    var tabs = [].slice.call(g.querySelectorAll('[role="tab"]'));
    var first = tabs[0] && tabs[0].getAttribute("aria-controls");
    var want = location.hash.slice(1);
    if (!select(g, want)) select(g, first);
    else if (g.hasAttribute("data-hash")) { var up = function () { window.scrollTo(0, 0); }; setTimeout(up, 0); window.addEventListener("load", up); } // 탭 이름으로 들어오면 맨 위부터 보여 준다
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function (e) {
        select(g, t.getAttribute("aria-controls"));
        var sp = document.getElementById(t.getAttribute("aria-controls")); // 손으로 눌렀을 때만 부드럽게 바꾼다(자판으로 넘길 때는 바로)
        if (sp && e.detail) { sp.classList.remove("swap"); void sp.offsetWidth; sp.classList.add("swap"); }
        if (g.hasAttribute("data-hash")) { history.replaceState(null, "", "#" + t.getAttribute("aria-controls")); var top = g.getBoundingClientRect().top + window.scrollY - 60; if (window.scrollY > top) window.scrollTo(0, top); }
      });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        var n = tabs[(i + d + tabs.length) % tabs.length]; select(g, n.getAttribute("aria-controls"), true); e.preventDefault();
      });
    });
  });
  // 본문 안에서 다른 탭으로 가는 링크(#이름)
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null; if (!a) return;
    var id = a.getAttribute("href").slice(1), hit = false;
    groups.forEach(function (g) { if (select(g, id)) { hit = true; g.scrollIntoView(); } });
    if (hit) { e.preventDefault(); history.replaceState(null, "", "#" + id); }
  });

  // ── 휴대폰에서 지금 메뉴가 화면 밖에 있으면 보이게 민다
  var now = document.querySelector('.nav [aria-current="page"]');
  if (now && now.parentNode.scrollWidth > now.parentNode.clientWidth) now.parentNode.scrollLeft = now.offsetLeft - now.parentNode.offsetLeft - 60;

  // ── 옆으로 미는 탭 줄에는 끝이 흐려지는 표시를 붙인다
  function markScroll() { [].forEach.call(document.querySelectorAll(".tablist"), function (t) { t.classList.toggle("is-scroll", t.scrollWidth > t.clientWidth + 1); }); }
  markScroll(); window.addEventListener("resize", markScroll);

  // ── 막대그래프는 화면에 처음 들어올 때 한 번만 자란다. 떠 있는 버튼은 상담 구역·접수 양식이 보이면 비켜 준다
  if ("IntersectionObserver" in window) {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var bo = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.remove("wait"); bo.unobserve(x.target); } }); }, { threshold: .25 });
      [].forEach.call(document.querySelectorAll(".bars"), function (b) { b.classList.add("wait"); void b.offsetWidth; bo.observe(b); });
    }
    var fl = document.querySelector(".float"), seen = [];
    if (fl) {
      var fo = new IntersectionObserver(function (es) {
        es.forEach(function (x) { seen = seen.filter(function (y) { return y !== x.target; }); if (x.isIntersecting) seen.push(x.target); });
        fl.classList.toggle("off", seen.length > 0);
      }, { rootMargin: "0px 0px -120px 0px" });
      [].forEach.call(document.querySelectorAll(".contact .ways, #gform, #rqout"), function (b) { fo.observe(b); });
      // 옆 칸의 상담 버튼과 겹치는 동안에도 비켜 준다(26.12.17)
      var box = document.querySelector(".aside .box");
      if (box) {
        var dodge = function () {
          var a = box.getBoundingClientRect(), b = fl.getBoundingClientRect();
          fl.classList.toggle("dodge", a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
        };
        window.addEventListener("scroll", dodge, { passive: true }); window.addEventListener("resize", dodge); window.addEventListener("load", dodge); dodge();
      }
    }
  }

  // ── 용어 찾기
  var q = document.getElementById("glq");
  if (q) {
    var items = [].slice.call(document.querySelectorAll("dl.gl > div")), cnt = document.getElementById("glcount");
    var run = function () {
      var v = q.value.replace(/\s/g, "").toLowerCase(), n = 0;
      items.forEach(function (d) { var ok = !v || d.textContent.replace(/\s/g, "").toLowerCase().indexOf(v) > -1; d.hidden = !ok; if (ok) n++; });
      [].slice.call(document.querySelectorAll(".gl-group")).forEach(function (h) {
        var dl = h.nextElementSibling; h.hidden = dl && !dl.querySelector("div:not([hidden])"); });
      cnt.textContent = v ? "찾은 용어 " + n + "개" : "용어 " + items.length + "개";
    };
    q.addEventListener("input", run); run();
  }

  // ── 올해 흐름 그래프: 가장 가까운 주의 매매·전세 값을 보여 준다(마우스·손가락·방향키)
  [].slice.call(document.querySelectorAll("[data-line]")).forEach(function (el) {
    var d = JSON.parse(el.getAttribute("data-line")), n = d.a.length, cross = el.querySelector(".cross"), tip = el.querySelector(".tip"), cur = n - 1;
    function fmt(v) { return (v > 0 ? "+" : "") + v.toFixed(2) + "%"; }
    function row(color, name, v) { var p = document.createElement("div"), i = document.createElement("i"), b = document.createElement("b"); i.style.background = color; b.textContent = fmt(v); p.appendChild(i); p.appendChild(document.createTextNode(name)); p.appendChild(b); return p; }
    function show(i) {
      cur = Math.max(0, Math.min(n - 1, i));
      var w = el.clientWidth, x = (d.L + cur * (d.W - d.L - d.R) / (n - 1)) / d.W * w;
      cross.hidden = tip.hidden = false; cross.style.left = x + "px";
      tip.textContent = cur === n - 1 ? d.end + " 조사" : "올해 " + (cur + 1) + "번째 조사";
      tip.appendChild(row("#2F55A4", "매매", d.a[cur])); tip.appendChild(row("#B87D14", "전세", d.b[cur]));
      tip.style.left = (x + 12 + tip.offsetWidth > w ? x - 12 - tip.offsetWidth : x + 12) + "px";
    }
    function hide() { cross.hidden = tip.hidden = true; }
    el.addEventListener("pointermove", function (e) { var b = el.getBoundingClientRect(); show(Math.round(((e.clientX - b.left) / b.width * d.W - d.L) / (d.W - d.L - d.R) * (n - 1))); });
    el.addEventListener("pointerdown", function (e) { var b = el.getBoundingClientRect(); show(Math.round(((e.clientX - b.left) / b.width * d.W - d.L) / (d.W - d.L - d.R) * (n - 1))); });
    el.addEventListener("pointerleave", hide); el.addEventListener("blur", hide);
    el.addEventListener("focus", function () { if (el.matches(":focus-visible")) show(cur); });
    el.addEventListener("keydown", function (e) { var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { show(cur + k); e.preventDefault(); } });
  });

  // ── 상담 종류 고르기 → 맞는 접수 양식으로
  // ── 상담 안내의 접수 양식: 매수·임차 / 매물 고르기. contact.html?f=sell 로 들어오면 매물 양식부터 보인다
  var gf = document.getElementById("gform");
  if (gf) {
    var pick = [].slice.call(document.querySelectorAll(".formpick button")), gnew = document.getElementById("gformNew");
    var setForm = function (f, load) {
      var u = gf.getAttribute("data-" + f); if (!u) return;
      pick.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-f") === f ? "true" : "false"); });
      if (load) gf.src = u + "?embedded=true"; if (gnew) gnew.href = u;
    };
    pick.forEach(function (b) { b.addEventListener("click", function () { setForm(b.getAttribute("data-f"), true); }); });
    if (/[?&]f=sell/.test(location.search)) setForm("sell", true);
  }

  // ── 사업부지 매각·매입 요청서: 적은 내용을 글로 만든다. 저장·전송은 하지 않는다. ?f=sell 이면 매각 요청부터 보인다
  // form.rq[data-f]: 아파트 쪽 계약 조건 정리 양식(#ctform)도 모양을 맞추려고 rq 클래스를 쓰므로, 요청서 두 양식만 고른다(26.12.30)
  var rqs = [].slice.call(document.querySelectorAll("form.rq[data-f]"));
  if (rqs.length) {
    var out = document.getElementById("rqout"), txt = document.getElementById("rqtext"), msg = document.getElementById("rqmsg"), sms = document.getElementById("rqsms"), mail = document.getElementById("rqmail");
    var rqpick = [].slice.call(document.querySelectorAll("[data-rq]"));
    var setRq = function (f) {
      rqs.forEach(function (r) { r.hidden = r.getAttribute("data-f") !== f; });
      rqpick.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-rq") === f ? "true" : "false"); });
      out.hidden = true;
    };
    rqpick.forEach(function (b) { b.addEventListener("click", function () { setRq(b.getAttribute("data-rq")); }); });
    if (/[?&]f=sell/.test(location.search)) setRq("sell");
    rqs.forEach(function (rq) {
      var err = rq.querySelector(".rqerr"), title = rq.getAttribute("data-title");
      rq.addEventListener("submit", function (e) {
        e.preventDefault();
        var lines = ["[" + title + "]"], miss = [], first = null;
        [].forEach.call(rq.querySelectorAll("[data-k]"), function (b) {
          var t = b.querySelector("input[type=text],textarea"), v = t ? t.value.trim() : [].map.call(b.querySelectorAll("input:checked"), function (i) { return i.value; }).join(", ");
          var bad = b.hasAttribute("data-must") && !v; b.classList.toggle("bad", bad);
          if (bad) { miss.push(b.getAttribute("data-k")); first = first || b.querySelector("input"); }
          if (v) lines.push("- " + b.getAttribute("data-k") + ": " + v);
        });
        err.hidden = !miss.length; err.textContent = miss.length ? miss.join(", ") + " 칸을 적어 주세요." : "";
        if (miss.length) { out.hidden = true; first.focus(); return; }
        txt.value = lines.join("\n"); msg.textContent = ""; sms.href = "sms:" + sms.getAttribute("data-to") + "?&body=" + encodeURIComponent(txt.value);
        if (mail) mail.href = "mailto:" + mail.getAttribute("data-to") + "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(txt.value);
        out.hidden = false; out.focus({ preventScroll: true }); out.scrollIntoView();
      });
      rq.addEventListener("input", function () { out.hidden = true; }); // 고치면 다시 만들게 해서 옛 글을 보내지 않도록 한다
    });
    document.getElementById("rqcopy").addEventListener("click", function () {
      var ok = function () { msg.textContent = "복사했습니다. 카카오톡을 열고 대화창에 붙여 넣어 주세요."; }, no = function () { txt.focus(); txt.select(); msg.textContent = "글을 모두 선택해 두었습니다. 길게 누르거나 Ctrl+C로 복사해 주세요."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt.value).then(ok, no); else no();
    });
  }

  var chips = document.querySelector("[data-chips]");
  if (chips) {
    var go = document.getElementById("formGo");
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      [].slice.call(chips.querySelectorAll("button")).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      go.href = b.getAttribute("data-href"); go.textContent = b.getAttribute("data-label");
    });
  }

  // ── 측정
  function load(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  if (c.ga) {
    load("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(c.ga));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", c.ga);
  }
  if (c.naver) {
    var s = document.createElement("script"); s.async = true; s.src = "https://wcs.pstatic.net/wcslog.js";
    s.onload = function () { window.wcs_add = window.wcs_add || {}; window.wcs_add.wa = c.naver; if (window.wcs) window.wcs_do(); };
    document.head.appendChild(s);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null; if (!a) return;
    var h = a.getAttribute("href"), name = "";
    if (h.indexOf("tel:") === 0) name = "phone_click";
    else if (h.indexOf("open.kakao.com") > -1) name = "kakao_click";
    else if (h.indexOf("naver.me") > -1) name = "form_open";
    else if (h.indexOf("place.naver.com") > -1) name = "place_open";
    if (name && window.gtag) window.gtag("event", name, { link_url: h, page_path: location.pathname });
  });
})();

// 줄넘김 다듬기(26.12.19 대표): 다음 문장의 첫 낱말만 줄 끝에 걸리거나, 마지막 줄에 짧은 낱말 하나만 남지 않게
// 짧은 낱말을 옆 낱말과 붙인다(줄바꿈 없는 공백). 글 내용은 바꾸지 않는다
(function () {
  var NB = "\u00a0", els = document.querySelectorAll("main p, main li, main dd, main summary, main td.wrapok, main figcaption");
  [].forEach.call(els, function (el) {
    if (el.querySelector("p,li,ul,ol,table,div,input,textarea,select")) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, last = null;
    while ((n = w.nextNode())) {
      if (n.parentNode.closest("a.btn,button,code,pre")) continue;
      n.data = n.data.replace(/([다요까]\.|:) (\S{1,4}) (?=\S{1,7}(\s|$))/g, "$1 $2" + NB);
      if (/\S/.test(n.data)) last = n;
    }
    if (last && last.parentNode === el) last.data = last.data.replace(/(\S{1,8}) (\S{1,4}\s*)$/, "$1" + NB + "$2");
  });
})();

// ── 첫 화면 간편 접수(26.12.19): 필수 칸·동의를 화면에서 먼저 확인하고 보낸다. 받는 쪽은 저장 여부와 상관없이 같은 응답을 주므로 응답으로 성공을 가리지 않는다
(function () {
  var f = document.querySelector("form.ask"); if (!f) return;
  var type = "buy", msg = f.querySelector(".ask-msg"), go = f.querySelector("button[type=submit]"), q = function (n) { return f.querySelector("[name=" + n + "]"); };
  f.querySelectorAll(".ask-tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      f.querySelectorAll(".ask-tabs button").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("on"); b.setAttribute("aria-pressed", "true"); type = b.getAttribute("data-type");
      f.querySelectorAll("[data-buy]").forEach(function (el) { var v = el.getAttribute("data-" + type); if (el.tagName === "INPUT") el.placeholder = v; else el.textContent = v; });
      msg.textContent = ""; msg.className = "ask-msg";
    });
  });
  function say(t, c) { msg.textContent = t; msg.className = "ask-msg " + c; }
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var place = q("place").value.trim(), phone = q("phone").value.trim();
    if (!place) { say("지역·단지를 적어 주세요.", "warn"); q("place").focus(); return; }
    if (phone.replace(/\D/g, "").length < 9) { say("연락처를 확인해 주세요.", "warn"); q("phone").focus(); return; }
    if (!q("agree").checked) { say("개인정보 수집·이용 동의에 표시해 주세요.", "warn"); return; }
    go.disabled = true; say("보내는 중입니다…", "");
    var body = new URLSearchParams({ type: type, place: place, deal: q("deal").value, price: q("price").value.trim(), when: q("when").value.trim(), phone: phone, agree: "Y", hp: q("hp").value });
    fetch(f.getAttribute("data-url"), { method: "POST", mode: "no-cors", body: body }).then(function () {
      say("접수되었습니다. 확인 후 연락드립니다.", "ok"); ["place", "price", "when", "phone"].forEach(function (n) { q(n).value = ""; }); q("agree").checked = false;
      if (window.wcs && wcs.event) { try { wcs.event("form", "ask_" + type); } catch (x) {} }
    }).catch(function () { say("전송이 되지 않았습니다. 전화나 문자로 연락 주세요.", "warn"); }).then(function () { go.disabled = false; });
  });
})();
