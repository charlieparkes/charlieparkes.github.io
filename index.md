---
layout: default
---

## Projects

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
