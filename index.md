---
layout: default
title: Home
---

## Projects
{: #projects}

<div id="projects_display">
{% for project in site.data.projects %}
  {% assign github_parts = project.url | replace: 'https://github.com/', '' | replace: 'http://github.com/', '' | split: '/' %}
  <a class="project" href="{{ project.url }}"{% if github_parts[0] and github_parts[1] %} data-github="{{ github_parts[0] }}/{{ github_parts[1] }}"{% endif %}>
    <div class="project-head">
      <span class="project-name">{{ project.name }}</span>
      <span class="project-year">{{ project.year }}</span>
    </div>
    <div class="project-desc">{{ project.desc }}</div>
    <div class="project-footer">
      <span class="project-lang"{% unless project.language %} hidden{% endunless %}>
        <span class="lang-dot"{% if project.language %} data-lang="{{ project.language }}"{% endif %}></span>
        <span class="lang-name">{{ project.language }}</span>
      </span>
      <span class="project-stats">
        <span class="stat stars"{% unless project.stars > 0 %} hidden{% endunless %} title="{{ project.stars | default: 0 }} stars">
          <svg class="stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          <span class="stat-count">{{ project.stars | default: 0 }}</span>
        </span>
        <span class="stat forks"{% unless project.forks > 0 %} hidden{% endunless %} title="{{ project.forks | default: 0 }} forks">
          <svg class="stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9"/><path d="M12 12v3"/></svg>
          <span class="stat-count">{{ project.forks | default: 0 }}</span>
        </span>
      </span>
    </div>
  </a>
{% endfor %}
</div>
<script>
(function () {
  var cards = document.querySelectorAll("#projects_display .project[data-github]");
  if (!cards.length) {
    return;
  }

  function applyRepo(card, data) {
    if (!data) {
      return;
    }

    var lang = data.language || "";
    var stars = data.stargazers_count || 0;
    var forks = data.forks_count || 0;

    var langWrap = card.querySelector(".project-lang");
    var langDot = card.querySelector(".lang-dot");
    var langName = card.querySelector(".lang-name");
    if (langWrap && langDot && langName) {
      if (lang) {
        langName.textContent = lang;
        langDot.setAttribute("data-lang", lang);
        langWrap.hidden = false;
      } else {
        langWrap.hidden = true;
      }
    }

    var starEl = card.querySelector(".stat.stars");
    var starCount = starEl && starEl.querySelector(".stat-count");
    if (starEl && starCount) {
      starCount.textContent = String(stars);
      starEl.setAttribute("title", stars === 1 ? "1 star" : stars + " stars");
      starEl.hidden = stars <= 0;
    }

    var forkEl = card.querySelector(".stat.forks");
    var forkCount = forkEl && forkEl.querySelector(".stat-count");
    if (forkEl && forkCount) {
      forkCount.textContent = String(forks);
      forkEl.setAttribute("title", forks === 1 ? "1 fork" : forks + " forks");
      forkEl.hidden = forks <= 0;
    }
  }

  Array.prototype.forEach.call(cards, function (card) {
    var slug = card.getAttribute("data-github");
    if (!slug) {
      return;
    }
    fetch("https://api.github.com/repos/" + slug)
      .then(function (res) {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .then(function (data) {
        applyRepo(card, data);
      })
      .catch(function () {});
  });
})();
</script>

{% assign activity_manifest = site.data.activity_sources %}
{% if activity_manifest.sources %}
  {% assign activity_manifest = activity_manifest.sources %}
{% endif %}
{% assign activity_total = 0 %}
{% for activity_entry in activity_manifest %}
  {% unless activity_entry.enabled == false %}
    {% include activity-source.html %}
    {% if activity_node.total %}
      {% assign activity_total = activity_total | plus: activity_node.total %}
    {% elsif activity_node.days %}
      {% for activity_day in activity_node.days %}
        {% assign activity_total = activity_total | plus: activity_day.count %}
      {% endfor %}
    {% endif %}
  {% endunless %}
{% endfor %}
<div class="activity" id="activity">
  <div class="activity-header">
    <h2>Activity</h2>
  </div>
  <div class="activity-months" id="activity-months" aria-hidden="true"></div>
  <div class="activity-graph" id="activity-graph"></div>
  <p class="activity-readout" id="activity-readout" aria-live="polite">{{ activity_total }} in the last year</p>
</div>

<script type="application/json" id="activity-data">[{% assign activity_json_sep = "" %}{% for activity_entry in activity_manifest %}{% unless activity_entry.enabled == false %}{% include activity-source.html %}{% if activity_node.weeks or activity_node.days or activity_node[0] %}{{ activity_json_sep }}{% assign activity_json_sep = "," %}{{ activity_node | jsonify }}{% endif %}{% endunless %}{% endfor %}]</script>
<script>
(function () {
  var WEEK_COUNT = 53;
  var SLOT = 11;
  var GAP = 2;
  var PITCH = SLOT + GAP;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var dataEl = document.getElementById("activity-data");
  var activity = document.getElementById("activity");
  var graph = document.getElementById("activity-graph");
  var monthsRow = document.getElementById("activity-months");
  var readout = document.getElementById("activity-readout");
  if (!dataEl || !activity || !graph || !monthsRow || !readout) {
    return;
  }

  var sources;
  try {
    sources = JSON.parse(dataEl.textContent);
  } catch (err) {
    return;
  }
  if (!Array.isArray(sources)) {
    sources = [];
  }

  var counts = {};

  function addDay(entry) {
    if (!entry || entry.date == null) {
      return;
    }
    var date = String(entry.date).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return;
    }
    var count = entry.count;
    if (typeof count !== "number" || !isFinite(count) || count < 0) {
      return;
    }
    counts[date] = (counts[date] || 0) + Math.floor(count);
  }

  function addSource(source) {
    if (!source) {
      return;
    }
    if (Array.isArray(source)) {
      for (var i = 0; i < source.length; i++) {
        addDay(source[i]);
      }
      return;
    }
    if (typeof source !== "object") {
      return;
    }
    if (Array.isArray(source.days)) {
      for (var d = 0; d < source.days.length; d++) {
        addDay(source.days[d]);
      }
      return;
    }
    var weeks = source.weeks || [];
    for (var w = 0; w < weeks.length; w++) {
      var days = (weeks[w] && weeks[w].days) || [];
      for (var di = 0; di < days.length; di++) {
        addDay(days[di]);
      }
    }
  }

  for (var s = 0; s < sources.length; s++) {
    addSource(sources[s]);
  }

  var yearSummary = "0 in the last year";

  function localMsFromIso(iso) {
    var parts = String(iso).slice(0, 10).split("-");
    return new Date(+parts[0], +parts[1] - 1, +parts[2]).getTime();
  }

  function isoFromLocalMs(ms) {
    var dt = new Date(ms);
    var month = dt.getMonth() + 1;
    var day = dt.getDate();
    return dt.getFullYear() + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
  }

  function addLocalDays(ms, days) {
    var dt = new Date(ms);
    dt.setDate(dt.getDate() + days);
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  }

  function formatReadout(iso, count) {
    var parts = iso.split("-");
    var label = MONTHS[+parts[1] - 1] + " " + (+parts[2]) + ", " + parts[0];
    if (!count) {
      return "No contributions on " + label;
    }
    if (count === 1) {
      return "1 contribution on " + label;
    }
    return count + " contributions on " + label;
  }

  function levelForCount(count, min, max) {
    if (count <= 0) {
      return 0;
    }
    if (min === max) {
      return 4;
    }
    var t = (count - min) / (max - min);
    var bucket = Math.floor(t * 4);
    if (bucket > 3) {
      bucket = 3;
    }
    if (bucket < 0) {
      bucket = 0;
    }
    return bucket + 1;
  }

  function cellCount(cell) {
    return parseInt(cell.getAttribute("data-count"), 10) || 0;
  }

  function setCellLevel(cell, level) {
    var i;
    for (i = 0; i <= 4; i++) {
      cell.classList.remove("level-" + i);
    }
    cell.classList.add("level-" + level);
  }

  var selected = null;
  var weekEls = [];
  var monthEls = [];
  var weekMeta = [];
  var dayCells = [];
  var hoverMonth = null;
  var visibleCount = 0;

  function ensureTabStop() {
    if (selected) {
      return;
    }
    var fallback = latestVisibleDay();
    if (fallback) {
      fallback.tabIndex = 0;
    }
  }

  function clearSelection() {
    if (selected) {
      selected.classList.remove("is-selected");
      selected.removeAttribute("aria-selected");
      selected.tabIndex = -1;
      selected = null;
    }
    readout.textContent = yearSummary;
    ensureTabStop();
  }

  function selectDay(cell) {
    if (!cell || selected === cell) {
      return;
    }
    if (selected) {
      selected.classList.remove("is-selected");
      selected.removeAttribute("aria-selected");
      selected.tabIndex = -1;
    }
    selected = cell;
    cell.classList.add("is-selected");
    cell.setAttribute("aria-selected", "true");
    cell.tabIndex = 0;
    readout.textContent = cell.getAttribute("data-readout") || "";
  }

  function toggleDay(cell) {
    if (!cell) {
      return;
    }
    if (selected === cell) {
      clearSelection();
      return;
    }
    selectDay(cell);
  }

  function isVisibleCell(cell) {
    return !!(cell && cell.parentNode && !cell.parentNode.hidden);
  }

  function availableWidth() {
    if (activity.clientWidth) {
      return activity.clientWidth;
    }
    var col = document.getElementById("column");
    return (col && col.clientWidth) || 0;
  }

  function weeksThatFit(width) {
    var n = width ? Math.floor((width + GAP) / PITCH) : WEEK_COUNT;
    if (n < 1) {
      n = 1;
    }
    if (n > WEEK_COUNT) {
      n = WEEK_COUNT;
    }
    return n;
  }

  function latestVisibleDay() {
    var start = WEEK_COUNT - visibleCount;
    for (var i = WEEK_COUNT - 1; i >= start; i--) {
      var cells = weekEls[i].querySelectorAll("[data-date]");
      if (cells.length) {
        return cells[cells.length - 1];
      }
    }
    return null;
  }

  function applyMonthLabels(start) {
    var labels = [];
    var i;
    for (i = start; i < WEEK_COUNT; i++) {
      labels[i] = weekMeta[i].monthStartLabel;
    }
    if (!labels[start] && weekMeta[start].firstDayMonth) {
      var weeksOfMonth = 0;
      for (i = start; i < WEEK_COUNT; i++) {
        if (i > start && weekMeta[i].monthStartLabel) {
          break;
        }
        weeksOfMonth++;
      }
      if (weeksOfMonth >= 2) {
        labels[start] = weekMeta[start].firstDayMonth;
      }
    }
    var lastLabelWeek = start - 99;
    for (i = 0; i < WEEK_COUNT; i++) {
      var text = "";
      if (i >= start && labels[i] && i - lastLabelWeek >= 2 && WEEK_COUNT - i >= 2) {
        text = labels[i];
        lastLabelWeek = i;
      }
      monthEls[i].textContent = text;
    }
  }

  function syncSelection() {
    if (!selected) {
      ensureTabStop();
      return;
    }
    if (isVisibleCell(selected)) {
      return;
    }
    clearSelection();
  }

  function applyVisibleLevels() {
    var min = Infinity;
    var max = -Infinity;
    var i;
    var cell;
    var count;
    for (i = 0; i < dayCells.length; i++) {
      cell = dayCells[i];
      if (!isVisibleCell(cell)) {
        continue;
      }
      count = cellCount(cell);
      if (count > 0) {
        if (count < min) {
          min = count;
        }
        if (count > max) {
          max = count;
        }
      }
    }
    if (min === Infinity) {
      min = 0;
      max = 0;
    }
    for (i = 0; i < dayCells.length; i++) {
      cell = dayCells[i];
      setCellLevel(cell, levelForCount(cellCount(cell), min, max));
    }
  }

  function applyVisibleWeeks(count) {
    visibleCount = count;
    var start = WEEK_COUNT - count;
    for (var i = 0; i < WEEK_COUNT; i++) {
      var hide = i < start;
      weekEls[i].hidden = hide;
      monthEls[i].hidden = hide;
    }
    applyMonthLabels(start);
    applyVisibleLevels();
  }

  function updateScale() {
    var next = weeksThatFit(availableWidth());
    if (next === visibleCount) {
      return;
    }
    applyVisibleWeeks(next);
    syncSelection();
  }

  var now = new Date();
  var endMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  var lastSunday = addLocalDays(endMs, -new Date(endMs).getDay());
  var firstSunday = addLocalDays(lastSunday, -52 * 7);
  var yearTotal = 0;
  for (var cursor = firstSunday; cursor <= endMs; cursor = addLocalDays(cursor, 1)) {
    yearTotal += counts[isoFromLocalMs(cursor)] || 0;
  }
  yearSummary = yearTotal + " in the last year";

  graph.setAttribute("role", "grid");
  graph.setAttribute("aria-label", "Contribution activity in the last year");

  for (var wi = 0; wi < WEEK_COUNT; wi++) {
    var weekStart = addLocalDays(firstSunday, wi * 7);
    var weekEl = document.createElement("div");
    weekEl.className = "activity-week";
    weekEl.setAttribute("role", "row");
    var meta = { monthStartLabel: "", firstDayMonth: "", monthStartKey: "", firstDayKey: "" };

    for (var di = 0; di < 7; di++) {
      var dayMs = addLocalDays(weekStart, di);
      var iso = isoFromLocalMs(dayMs);

      if (dayMs > endMs) {
        var spacer = document.createElement("div");
        spacer.className = "activity-day activity-day-blank";
        spacer.setAttribute("aria-hidden", "true");
        weekEl.appendChild(spacer);
        continue;
      }

      var dayDate = new Date(dayMs);
      var monthKey = iso.slice(0, 7);
      if (!meta.firstDayMonth) {
        meta.firstDayMonth = MONTHS[dayDate.getMonth()];
        meta.firstDayKey = monthKey;
      }
      if (dayDate.getDate() === 1) {
        meta.monthStartLabel = MONTHS[dayDate.getMonth()];
        meta.monthStartKey = monthKey;
      }

      var count = counts[iso] || 0;
      var cell = document.createElement("div");
      cell.className = "activity-day level-0";
      cell.tabIndex = -1;
      var text = formatReadout(iso, count);
      cell.setAttribute("data-readout", text);
      cell.setAttribute("data-date", iso);
      cell.setAttribute("data-count", String(count));
      cell.setAttribute("data-month", monthKey);
      cell.setAttribute("aria-label", text);
      cell.setAttribute("role", "gridcell");
      cell.addEventListener("mousedown", function (event) {
        event.preventDefault();
      });
      cell.addEventListener("click", function (event) {
        var target = event.currentTarget;
        toggleDay(target);
        if (selected === target) {
          target.focus();
        } else if (document.activeElement === target) {
          target.blur();
        }
      });
      cell.addEventListener("focus", function (event) {
        if (selected === event.currentTarget) {
          return;
        }
        selectDay(event.currentTarget);
      });
      weekEl.appendChild(cell);
      dayCells.push(cell);
    }

    graph.appendChild(weekEl);
    weekEls.push(weekEl);
    weekMeta.push(meta);

    var monthEl = document.createElement("span");
    monthEl.className = "activity-month";
    if (meta.monthStartKey || meta.firstDayKey) {
      monthEl.setAttribute("data-month", meta.monthStartKey || meta.firstDayKey);
    }
    monthsRow.appendChild(monthEl);
    monthEls.push(monthEl);
  }

  graph.addEventListener("keydown", function (event) {
    var from = selected;
    if (!from && document.activeElement && graph.contains(document.activeElement)) {
      from = document.activeElement;
    }
    if (!from || !from.getAttribute("data-date")) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleDay(from);
      return;
    }
    var date = from.getAttribute("data-date");
    var delta = 0;
    if (event.key === "ArrowLeft") {
      delta = -7;
    } else if (event.key === "ArrowRight") {
      delta = 7;
    } else if (event.key === "ArrowUp") {
      delta = -1;
    } else if (event.key === "ArrowDown") {
      delta = 1;
    } else {
      return;
    }
    event.preventDefault();
    var next = graph.querySelector('[data-date="' + isoFromLocalMs(addLocalDays(localMsFromIso(date), delta)) + '"]');
    if (isVisibleCell(next)) {
      selectDay(next);
      next.focus();
    }
  });

  applyVisibleWeeks(weeksThatFit(availableWidth()));
  clearSelection();

  function monthKeyFromTarget(target) {
    var day = target.closest("[data-date]");
    if (day && graph.contains(day)) {
      return day.getAttribute("data-month") || day.getAttribute("data-date").slice(0, 7);
    }
    var label = target.closest(".activity-month[data-month]");
    if (label && monthsRow.contains(label)) {
      return label.getAttribute("data-month");
    }
    return null;
  }

  function setHoverMonth(key) {
    if (key === hoverMonth) {
      return;
    }
    hoverMonth = key;
    for (var i = 0; i < dayCells.length; i++) {
      var cell = dayCells[i];
      var on = !!(key && cell.getAttribute("data-month") === key && cell.classList.contains("level-0"));
      if (on) {
        cell.classList.add("is-month-hover");
      } else {
        cell.classList.remove("is-month-hover");
      }
    }
  }

  function onMonthPointerOver(event) {
    var key = monthKeyFromTarget(event.target);
    if (key) {
      setHoverMonth(key);
    }
  }

  function onMonthPointerLeave(event) {
    var to = event.relatedTarget;
    if (to && (graph.contains(to) || monthsRow.contains(to))) {
      return;
    }
    setHoverMonth(null);
  }

  if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
    graph.addEventListener("mouseover", onMonthPointerOver);
    monthsRow.addEventListener("mouseover", onMonthPointerOver);
    graph.addEventListener("mouseleave", onMonthPointerLeave);
    monthsRow.addEventListener("mouseleave", onMonthPointerLeave);
  }

  if (typeof ResizeObserver === "function") {
    var resizeObserver = new ResizeObserver(function () {
      updateScale();
    });
    resizeObserver.observe(activity);
  }
  window.addEventListener("resize", updateScale);
})();
</script>

## Experience
{: #experience}

<ol class="exp-timeline">
{% for role in site.data.experience %}
  {% assign date_parts = role.dates | split: " - " %}
  {% assign display_dates = "" %}
  {% for part in date_parts %}
    {% assign tokens = part | split: " " %}
    {% assign year_token = tokens | last %}
    {% if display_dates == "" %}
      {% assign display_dates = year_token %}
    {% else %}
      {% assign display_dates = display_dates | append: " - " | append: year_token %}
    {% endif %}
  {% endfor %}
  {% if role.earlier %}
  <li class="exp-item is-earlier">
    <div class="exp-line1">
      <span class="exp-loc">{{ role.title }} · {{ role.company }}</span>
      <span class="exp-dates">{{ display_dates }}</span>
    </div>
  </li>
  {% elsif role.kind == 'education' %}
  <li class="exp-item is-education">
    <span class="exp-cap" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="11" height="11" focusable="false">
        <path fill="currentColor" d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/>
      </svg>
    </span>
    <div class="exp-line1">
      <span class="exp-company">{{ role.title }}</span>
      <span class="exp-dates">{{ display_dates }}</span>
    </div>
    <div class="exp-title">{{ role.company }}</div>
  </li>
  {% else %}
  <li class="exp-item{% if role.current %} is-current{% endif %}">
    <div class="exp-line1">
      <span class="exp-company">{{ role.company }}</span>
      <span class="exp-dates">{{ display_dates }}</span>
    </div>
    <div class="exp-title">{{ role.title }}</div>
    {% if role.location %}
    <div class="exp-loc">{{ role.location }}</div>
    {% endif %}
  </li>
  {% endif %}
{% endfor %}
</ol>

<!-- <hr class="underline"> -->

<!-- ## Timeline

<ul id="feed">
  {% for post in site.posts %}
  {% if post.hidden != true %}
    <li>
      <a href="{{ post.url }}"><span style="font-weight: bold">{{ post.date | date: "%Y-%m-%d" }}</span> {{ post.title }} ({{ post.layout }})</a>
    </li>
  {% endif %}
  {% endfor %}
</ul> -->
