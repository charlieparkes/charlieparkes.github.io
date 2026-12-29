---
layout: default
title: Home
---

## Projects
{: #projects}

<div id="projects_display">
{% for project in site.data.projects %}
  <div class="project">
    <div class="box project_inner clear">
      <div class="name clear">
        <a href="{{ project.url }}">{{ project.name }}</a>
        <span class="meta">
          <span class="year">{{ project.year }}</span>
          {% if project.stars > 0 %}
          <span class="stat" title="{{ project.stars }} stars">
            <svg class="stat-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>
            {{ project.stars }}
          </span>
          {% endif %}
          {% if project.forks > 0 %}
          <span class="stat" title="{{ project.forks }} forks">
            <svg class="stat-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>
            {{ project.forks }}
          </span>
          {% endif %}
        </span>
      </div>
      <div class="desc clear">{{ project.desc }}</div>
    </div>
  </div>
{% endfor %}
</div>

<div class="activity" id="activity">
  <div class="activity-header">
    <h2>Activity</h2>
  </div>
  <div class="activity-months" id="activity-months" aria-hidden="true"></div>
  <div class="activity-graph" id="activity-graph"></div>
  <p class="activity-readout" id="activity-readout" aria-live="polite">{{ site.data.contributions.total }} in the last year</p>
</div>

<script type="application/json" id="contributions-data">{{ site.data.contributions | jsonify }}</script>
<script>
(function () {
  var DAY_MS = 24 * 60 * 60 * 1000;
  var WEEK_COUNT = 53;
  var SLOT = 11;
  var GAP = 2;
  var PITCH = SLOT + GAP;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var dataEl = document.getElementById("contributions-data");
  var activity = document.getElementById("activity");
  var graph = document.getElementById("activity-graph");
  var monthsRow = document.getElementById("activity-months");
  var readout = document.getElementById("activity-readout");
  if (!dataEl || !activity || !graph || !monthsRow || !readout) {
    return;
  }

  var data;
  try {
    data = JSON.parse(dataEl.textContent);
  } catch (err) {
    return;
  }
  if (!data || !data.updated_at) {
    return;
  }

  var yearSummary = (typeof data.total === "number" ? data.total : 0) + " in the last year";
  var counts = {};
  var levels = {};
  var weeks = data.weeks || [];
  for (var w = 0; w < weeks.length; w++) {
    var days = (weeks[w] && weeks[w].days) || [];
    for (var d = 0; d < days.length; d++) {
      var entry = days[d];
      if (!entry || !entry.date) {
        continue;
      }
      counts[entry.date] = entry.count || 0;
      levels[entry.date] = entry.level || 0;
    }
  }

  function utcMsFromIso(iso) {
    var parts = String(iso).slice(0, 10).split("-");
    return Date.UTC(+parts[0], +parts[1] - 1, +parts[2]);
  }

  function isoFromUtcMs(ms) {
    var dt = new Date(ms);
    var month = dt.getUTCMonth() + 1;
    var day = dt.getUTCDate();
    return dt.getUTCFullYear() + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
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

  var selected = null;
  var weekEls = [];
  var monthEls = [];
  var weekMeta = [];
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

  function applyVisibleWeeks(count) {
    visibleCount = count;
    var start = WEEK_COUNT - count;
    for (var i = 0; i < WEEK_COUNT; i++) {
      var hide = i < start;
      weekEls[i].hidden = hide;
      monthEls[i].hidden = hide;
    }
    applyMonthLabels(start);
  }

  function updateScale() {
    var next = weeksThatFit(availableWidth());
    if (next === visibleCount) {
      return;
    }
    applyVisibleWeeks(next);
    syncSelection();
  }

  var endMs = utcMsFromIso(data.updated_at);
  var endDow = new Date(endMs).getUTCDay();
  var lastSunday = endMs - endDow * DAY_MS;
  var firstSunday = lastSunday - 52 * 7 * DAY_MS;

  graph.setAttribute("role", "grid");
  graph.setAttribute("aria-label", "Contribution activity in the last year");

  for (var wi = 0; wi < WEEK_COUNT; wi++) {
    var weekStart = firstSunday + wi * 7 * DAY_MS;
    var weekEl = document.createElement("div");
    weekEl.className = "activity-week";
    weekEl.setAttribute("role", "row");
    var meta = { monthStartLabel: "", firstDayMonth: "" };

    for (var di = 0; di < 7; di++) {
      var dayMs = weekStart + di * DAY_MS;
      var iso = isoFromUtcMs(dayMs);

      if (dayMs > endMs) {
        var spacer = document.createElement("div");
        spacer.className = "activity-day activity-day-blank";
        spacer.setAttribute("aria-hidden", "true");
        weekEl.appendChild(spacer);
        continue;
      }

      var dayDate = new Date(dayMs);
      if (!meta.firstDayMonth) {
        meta.firstDayMonth = MONTHS[dayDate.getUTCMonth()];
      }
      if (dayDate.getUTCDate() === 1) {
        meta.monthStartLabel = MONTHS[dayDate.getUTCMonth()];
      }

      var count = counts[iso] || 0;
      var level = count === 0 ? 0 : (levels[iso] || 0);
      var cell = document.createElement("div");
      cell.className = "activity-day level-" + level;
      cell.tabIndex = -1;
      var text = formatReadout(iso, count);
      cell.setAttribute("data-readout", text);
      cell.setAttribute("data-date", iso);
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
        }
      });
      cell.addEventListener("focus", function (event) {
        if (selected === event.currentTarget) {
          return;
        }
        selectDay(event.currentTarget);
      });
      weekEl.appendChild(cell);
    }

    graph.appendChild(weekEl);
    weekEls.push(weekEl);
    weekMeta.push(meta);

    var monthEl = document.createElement("span");
    monthEl.className = "activity-month";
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
    var next = graph.querySelector('[data-date="' + isoFromUtcMs(utcMsFromIso(date) + delta * DAY_MS) + '"]');
    if (isVisibleCell(next)) {
      selectDay(next);
      next.focus();
    }
  });

  applyVisibleWeeks(weeksThatFit(availableWidth()));
  clearSelection();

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
  <li class="exp-item{% if role.current %} is-current{% endif %}">
    <div class="exp-line1">
      <span class="exp-company">{{ role.company }}</span>
      <span class="exp-dates">{{ role.dates }}</span>
    </div>
    <div class="exp-title">{{ role.title }}</div>
    <div class="exp-loc">{{ role.location }}</div>
  </li>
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
