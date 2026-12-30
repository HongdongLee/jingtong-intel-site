/* 境瞳雷达公开站：外观切换、本地搜索与按来源筛选。
   全部在浏览器里完成，不发请求到任何接口；搜索读页面旁边的 data/items.json。 */
(function () {
  "use strict";
  var root = (document.body && document.body.getAttribute("data-root")) || "";

  // ---------- 外观：深色 / 跟随系统 / 浅色 ----------
  var THEME_KEY = "jt-theme";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function readTheme() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      return t === "light" || t === "dark" ? t : "system";
    } catch (e) {
      return "system";
    }
  }
  function resolveTheme(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return mq && mq.matches ? "dark" : "light";
  }
  function applyTheme(pref) {
    document.documentElement.setAttribute("data-theme", resolveTheme(pref));
    var dark = resolveTheme(pref) === "dark";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      if (pref === "system") return;
      m.content = dark ? "#13191c" : "#faf9f6";
    });
  }
  function paintSwitch() {
    var pref = readTheme();
    var order = ["dark", "system", "light"];
    document.querySelectorAll("[data-theme-switch]").forEach(function (box) {
      var idx = Math.max(0, order.indexOf(pref));
      var thumb = box.querySelector("[data-theme-thumb]");
      if (thumb) thumb.style.transform = "translateX(" + idx * 100 + "%)";
      box.querySelectorAll("[data-theme-choice]").forEach(function (b) {
        var on = b.getAttribute("data-theme-choice") === pref;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.classList.toggle("text-ink", on);
        b.classList.toggle("text-ink-4", !on);
        b.classList.toggle("hover:text-ink-2", !on);
      });
    });
  }
  document.querySelectorAll("[data-theme-switch]").forEach(function (box) {
    box.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-theme-choice]");
      if (!btn) return;
      var choice = btn.getAttribute("data-theme-choice");
      try {
        if (choice === "system") localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, choice);
      } catch (e) {}
      applyTheme(readTheme());
      paintSwitch();
    });
  });
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function () {
      if (readTheme() === "system") applyTheme("system");
    });
  }
  paintSwitch();

  // ---------- 手机顶栏的搜索开关 ----------
  var toggle = document.getElementById("searchToggle");
  var wrap = document.getElementById("search-wrap");
  if (toggle && wrap) {
    toggle.addEventListener("click", function () {
      var hiding = !wrap.classList.contains("hidden");
      wrap.classList.toggle("hidden", hiding);
      if (!hiding) {
        var input = wrap.querySelector('input[name="q"]');
        if (input) input.focus();
      }
    });
  }

  // ---------- 列表：搜索与按来源筛选 ----------
  var feed = document.getElementById("feed");
  if (!feed) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var NOTE_UNRATED = "未评选：未经模型评分或摘要改写，摘要取自信源自身描述。";
  var NOTE_ENRICHED = "中文标题与摘要由混元 MT-7B 翻译，注意力分由 gpt-4o-mini 给出，仅供参考。";

  function pillHtml(score) {
    if (score === null || score === undefined) {
      return '<span class="inline-flex h-[18px] shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium leading-none bg-bg-muted text-ink-3"><span class="size-[5px] rounded-full bg-current" aria-hidden="true"></span>未评选</span>';
    }
    return '<span class="inline-flex h-[18px] shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium leading-none bg-accent/10 text-accent"><span class="size-[5px] rounded-full bg-current" aria-hidden="true"></span>评分 ' + esc(score) + "</span>";
  }

  function cardHtml(it) {
    var link = root + "item/" + esc(it.id) + ".html";
    var scored = it.score !== null && it.score !== undefined;
    var orig = it.title_orig ? '<p class="mt-1 line-clamp-2 text-[13px] leading-[1.6] text-ink-4 [overflow-wrap:anywhere]">' + esc(it.title_orig) + "</p>" : "";
    return (
      '<li class="group/slot bleed touch:has-[a:active]:bg-bg-sunk/70 lg:mx-0 lg:px-0 lg:touch:has-[a:active]:bg-transparent ">' +
      '<div class="grid grid-cols-[minmax(0,1fr)] border-b border-line-soft py-3.5 group-last/slot:border-b-0 lg:grid-cols-[64px_22px_minmax(0,1fr)] lg:border-b-0 lg:py-0 lg:pb-3 lg:group-last/slot:pb-0">' +
      '<time dateTime="' + esc(it.published_at) + '" class="mono hidden text-ink-3 lg:block lg:pt-[17px] lg:text-[12.5px] lg:font-semibold lg:leading-6">' + esc(it.time || "--:--") + "</time>" +
      '<span aria-hidden="true" class="relative hidden lg:block">' +
      '<span class="absolute -bottom-[41px] left-[10.5px] top-[29px] w-px bg-line-strong group-last/slot:hidden"></span>' +
      '<span class="absolute left-[7.5px] top-[25.5px] size-[7px] rounded-full bg-accent shadow-[0_0_0_4px_var(--bg)] transition-transform duration-300 group-hover/slot:scale-[1.15]"></span>' +
      "</span>" +
      '<article class="relative min-w-0 lg:card lg:card-hover lg:px-[18px] lg:pb-[14px] lg:pt-[15px]" data-item-id="' + esc(it.id) + '" data-source="' + esc(it.source) + '">' +
      '<header class="grid min-h-[22px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 lg:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1fr)] text-[12.5px] leading-[18px] text-ink-4 lg:min-h-[18px] lg:gap-2">' +
      '<span class="flex min-w-0 items-center gap-1.5">' +
      '<span class="inline-flex min-w-0 max-w-full items-center gap-1.5 text-ink-4"><span class="min-w-0 [overflow-wrap:anywhere]">' + esc(it.source_name) + "</span></span>" +
      '<span class="inline-flex shrink-0">' + pillHtml(it.score) + "</span>" +
      "</span>" +
      '<time dateTime="' + esc(it.published_at) + '" class="mono col-span-full row-start-2 whitespace-nowrap text-[12px] text-ink-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:justify-self-center">' +
      '<span class="text-[11px] text-ink-4">发布 </span>' + esc(it.published_label) + "</time>" +
      '<span class="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-1 pl-1 lg:col-start-3 lg:gap-1.5"></span>' +
      "</header>" +
      '<div class="mt-1.5 flex items-center gap-3 lg:mt-2"><div class="min-w-0 flex-1">' +
      '<h3 class="line-clamp-2 text-[17px] font-[650] leading-[1.5] lg:line-clamp-none lg:leading-[1.55] text-ink">' +
      '<a class="after:absolute after:inset-0 after:content-[\'\']" href="' + link + '">' + esc(it.title) + "</a></h3>" +
      orig +
      (it.summary
        ? '<p class="mt-1 whitespace-pre-line line-clamp-2 text-[14.5px] leading-[1.7] text-ink-3 lg:mt-2 lg:line-clamp-3 lg:text-[15px] lg:leading-[1.75]">' + esc(it.summary) + "</p>"
        : "") +
      "</div></div>" +
      '<footer class="mt-2 grid grid-cols-[minmax(0,1fr)_max-content] items-baseline gap-x-3 border-t border-line-soft pt-2 text-[13px] leading-[1.65] lg:mt-3 lg:gap-x-4 lg:pt-3 lg:leading-[1.75]">' +
      '<p class="min-w-0 text-note [overflow-wrap:anywhere]">' + (scored ? NOTE_ENRICHED : NOTE_UNRATED) + "</p>" +
      '<a href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" class="relative z-10 ml-auto min-w-11 shrink-0 whitespace-nowrap rounded-mark text-right text-accent transition-colors before:absolute before:inset-x-0 before:-inset-y-1.5 hover:text-accent-ink hover:underline focus-visible:underline lg:before:-inset-y-[3px]">原文 <span aria-hidden="true">↗</span></a>' +
      "</footer></article></div></li>"
    );
  }

  function dayHtml(day, items) {
    var cards = items.map(cardHtml).join("");
    return (
      '<section aria-label="' + esc(day.date) + '" data-day="' + esc(day.date) + '">' +
      '<div class="bleed sticky top-[var(--bar-h)] z-20 bg-daybar lg:mx-0 lg:bg-bg lg:px-0">' +
      '<div class="flex h-9 items-center gap-2 lg:hidden">' +
      '<span class="text-[14px] font-bold text-ink">' + esc(day.date_label) + "</span>" +
      '<span class="text-[12.5px] text-ink-4">' + esc(day.wd) + "</span>" +
      '<span class="ml-auto flex items-center gap-1 text-[12.5px] text-ink-4"><span><span class="num">' + items.length + "</span> 条</span></span>" +
      "</div>" +
      '<div class="hidden h-11 items-center gap-3 lg:flex">' +
      '<time dateTime="' + esc(day.date) + '" class="whitespace-nowrap text-[18px] font-semibold leading-6 text-ink">' + esc(day.date_label) + "</time>" +
      '<span class="text-[13px] text-ink-4">' + esc(day.wdl) + "</span>" +
      '<span class="ml-auto text-[12px] text-ink-4"><span class="num">' + items.length + "</span> 条</span>" +
      "</div></div>" +
      '<ol class="lg:pt-1">' + cards + "</ol></section>"
    );
  }

  function groupDays(items) {
    var order = [];
    var map = {};
    items.forEach(function (it) {
      var key = it.date || "unknown";
      if (!map[key]) {
        map[key] = { date: key, date_label: it.date_label, wd: it.wd, wdl: it.wdl, items: [] };
        order.push(key);
      }
      map[key].items.push(it);
    });
    return order.map(function (k) { return map[k]; });
  }

  var params = new URLSearchParams(window.location.search);
  var q = (params.get("q") || "").trim();
  var source = (params.get("source") || "").trim();

  // 表单：把当前筛选带进去，并把输入框填成当前关键词
  document.querySelectorAll('form[role="search"]').forEach(function (f) {
    var input = f.querySelector('input[name="q"]');
    if (input && q && !input.value) input.value = q;
    var hidden = f.querySelector('input[name="source"]');
    if (hidden) hidden.value = source;
    else if (source) {
      var h = document.createElement("input");
      h.type = "hidden";
      h.name = "source";
      h.value = source;
      f.appendChild(h);
    }
  });

  // 药丸的高亮跟着当前 source 走
  function paintPills() {
    document.querySelectorAll("[data-pill]").forEach(function (a) {
      var on = (a.getAttribute("data-pill") || "") === source;
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
      a.classList.toggle("text-ink", on);
      a.classList.toggle("text-ink-3", !on);
      a.classList.toggle("hover:text-ink", !on);
      var existing = a.querySelector("[data-pill-thumb]");
      if (on && !existing) {
        var s = document.createElement("span");
        s.setAttribute("data-pill-thumb", "");
        s.className = "absolute inset-0 rounded-full bg-surface shadow-[var(--shadow-thumb)] ring-1 ring-line dark:bg-raised";
        a.insertBefore(s, a.firstChild);
      } else if (!on && existing) {
        existing.remove();
      }
    });
  }

  if (!q && !source) return;

  paintPills();
  var countEl = document.getElementById("feed-count");
  var pager = document.querySelector('nav[aria-label="分页"]');
  if (pager) pager.classList.add("hidden");

  fetch(feed.getAttribute("data-items-src") || root + "data/items.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var all = (data.items || []).slice();
      var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
      var hits = all.filter(function (it) {
        if (source && it.source !== source) return false;
        if (!tokens.length) return true;
        var hay = (it.title + "\n" + (it.title_orig || "") + "\n" + it.summary + "\n" + (it.summary_orig || "") + "\n" + it.source_name + "\n" + it.source_short).toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      });
      if (!hits.length) {
        feed.innerHTML =
          '<div class="flex flex-col items-center px-6 py-14 text-center">' +
          '<div class="text-[15px] font-semibold text-ink-2">没有找到匹配的动态</div>' +
          '<p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-4">换个关键词，或者切回“全部”。</p></div>';
      } else {
        feed.innerHTML = groupDays(hits).map(function (d) { return dayHtml(d, d.items); }).join("");
      }
      if (countEl) {
        var label = "找到 " + hits.length + " 条公开动态";
        if (q) label += " · 关键词 “" + q + "”";
        if (source) {
          var label2 = source;
          document.querySelectorAll("[data-pill]").forEach(function (a) {
            if ((a.getAttribute("data-pill") || "") === source) label2 = a.textContent.trim();
          });
          label += " · 来源 " + label2;
        }
        countEl.textContent = label;
      }
    })
    .catch(function () {
      if (countEl) countEl.textContent = "搜索数据加载失败，刷新页面试试";
    });

  // 桌面端按 "/" 聚焦搜索框
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "/" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var el = document.activeElement;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
    var box = document.getElementById("site-search");
    if (box) { ev.preventDefault(); box.focus(); }
  });
})();