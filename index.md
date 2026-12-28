---
layout: default
---

<div class="activity" id="activity">
  <div class="activity-header">
    <h2>Activity</h2>
    <span class="activity-total">{{ site.data.contributions.total }} in the last year</span>
  </div>
  <div class="activity-months" id="activity-months" aria-hidden="true"></div>
  <div class="activity-graph" id="activity-graph"></div>
  <p class="activity-readout" id="activity-readout" aria-live="polite"></p>
</div>

<script type="application/json" id="contributions-data">{{ site.data.contributions | jsonify }}</script>
<script>
(function () {
  var DAY_MS = 24 * 60 * 60 * 1000;
  var WEEK_COUNT = 53;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var dataEl = document.getElementById("contributions-data");
  var graph = document.getElementById("activity-graph");
  var monthsRow = document.getElementById("activity-months");
  var readout = document.getElementById("activity-readout");
  if (!dataEl || !graph || !monthsRow || !readout) {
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
  var mostRecentActive = null;

  function selectDay(btn) {
    if (!btn) {
      return;
    }
    if (selected) {
      selected.classList.remove("is-selected");
      selected.tabIndex = -1;
    }
    selected = btn;
    btn.classList.add("is-selected");
    btn.tabIndex = 0;
    readout.textContent = btn.getAttribute("data-readout") || "";
  }

  var endMs = utcMsFromIso(data.updated_at);
  var endDow = new Date(endMs).getUTCDay();
  var lastSunday = endMs - endDow * DAY_MS;
  var firstSunday = lastSunday - 52 * 7 * DAY_MS;
  var lastLabelWeek = -99;

  graph.setAttribute("role", "grid");
  graph.setAttribute("aria-label", "Contribution activity in the last year");

  for (var wi = 0; wi < WEEK_COUNT; wi++) {
    var weekStart = firstSunday + wi * 7 * DAY_MS;
    var weekEl = document.createElement("div");
    weekEl.className = "activity-week";
    weekEl.setAttribute("role", "row");
    var monthLabel = "";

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

      var count = counts[iso] || 0;
      var level = count === 0 ? 0 : (levels[iso] || 0);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "activity-day level-" + level;
      btn.tabIndex = -1;
      var text = formatReadout(iso, count);
      btn.setAttribute("data-readout", text);
      btn.setAttribute("data-date", iso);
      btn.setAttribute("aria-label", text);
      btn.setAttribute("role", "gridcell");
      btn.addEventListener("mouseenter", function (event) {
        selectDay(event.currentTarget);
      });
      btn.addEventListener("focus", function (event) {
        selectDay(event.currentTarget);
      });
      btn.addEventListener("click", function (event) {
        selectDay(event.currentTarget);
      });
      weekEl.appendChild(btn);

      if (count > 0) {
        mostRecentActive = btn;
      }

      if (new Date(dayMs).getUTCDate() === 1) {
        monthLabel = MONTHS[new Date(dayMs).getUTCMonth()];
      }
    }

    graph.appendChild(weekEl);

    var monthEl = document.createElement("span");
    monthEl.className = "activity-month";
    if (monthLabel && wi - lastLabelWeek >= 2) {
      monthEl.textContent = monthLabel;
      lastLabelWeek = wi;
    }
    monthsRow.appendChild(monthEl);
  }

  graph.addEventListener("keydown", function (event) {
    if (!selected) {
      return;
    }
    var date = selected.getAttribute("data-date");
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
    if (next) {
      selectDay(next);
      next.focus();
    }
  });

  if (mostRecentActive) {
    selectDay(mostRecentActive);
  }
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
