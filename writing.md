---
layout: default
title: Writing
permalink: /writing/
---

## Writing

{% assign visible_count = 0 %}
{% for post in site.posts %}
  {% if post.hidden != true %}
    {% assign visible_count = visible_count | plus: 1 %}
  {% endif %}
{% endfor %}

{% if visible_count == 0 %}
<p class="writing-empty">No posts yet.</p>
{% else %}
<ul class="writing-list">
  {% for post in site.posts %}
    {% if post.hidden != true %}
    <li>
      <a href="{{ post.url | relative_url }}">
        <span class="post-date">{{ post.date | date: "%B %-d, %Y" }}</span>
        <strong>{{ post.title }}</strong>
      </a>
    </li>
    {% endif %}
  {% endfor %}
</ul>
{% endif %}
