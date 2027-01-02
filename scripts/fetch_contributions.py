#!/usr/bin/env python3
"""Fetch public GitHub contribution counts into _data/activity/github.json.

The homepage chart only loads this file if it is listed in
_data/activity_sources.yml.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any


GRAPHQL_URL = "https://api.github.com/graphql"
DEFAULT_USERNAME = "charlieparkes"
DEFAULT_OUTPUT = "_data/activity/github.json"
USER_AGENT = "charlieparkes.github.io-contributions"

LEVELS = {
    "NONE": 0,
    "FIRST_QUARTILE": 1,
    "SECOND_QUARTILE": 2,
    "THIRD_QUARTILE": 3,
    "FOURTH_QUARTILE": 4,
}

QUERY = """
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
"""


def iso_z(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def token_from_env() -> str:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        sys.exit("error: set GITHUB_TOKEN or GH_TOKEN")
    return token


def graphql(token: str, variables: dict[str, Any]) -> dict[str, Any]:
    payload = json.dumps({"query": QUERY, "variables": variables}).encode("utf-8")
    request = urllib.request.Request(
        GRAPHQL_URL,
        data=payload,
        method="POST",
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        sys.exit(f"error: GitHub GraphQL HTTP {exc.code}: {detail}")
    except urllib.error.URLError as exc:
        sys.exit(f"error: GitHub GraphQL request failed: {exc.reason}")

    errors = body.get("errors")
    if errors:
        messages = "; ".join(
            err.get("message", json.dumps(err)) for err in errors
        )
        sys.exit(f"error: GitHub GraphQL: {messages}")

    data = body.get("data")
    if not isinstance(data, dict):
        sys.exit("error: GitHub GraphQL returned no data")
    return data


def map_level(raw: str) -> int:
    try:
        return LEVELS[raw]
    except KeyError:
        sys.exit(f"error: unknown contributionLevel {raw!r}")


def calendar_to_payload(
    username: str, calendar: dict[str, Any], updated_at: str
) -> dict[str, Any]:
    weeks = []
    for week in calendar.get("weeks") or []:
        days = []
        for day in week.get("contributionDays") or []:
            count = day.get("contributionCount")
            if not isinstance(count, int) or count < 0:
                sys.exit(f"error: invalid contributionCount {count!r}")
            if count == 0:
                continue
            days.append(
                {
                    "date": day["date"],
                    "count": count,
                    "level": map_level(day["contributionLevel"]),
                }
            )
        if days:
            weeks.append({"days": days})

    total = calendar.get("totalContributions")
    if not isinstance(total, int) or total < 0:
        sys.exit(f"error: invalid totalContributions {total!r}")

    return {
        "updated_at": updated_at,
        "username": username,
        "total": total,
        "weeks": weeks,
    }


def comparable(data: dict[str, Any]) -> dict[str, Any]:
    return {
        "username": data.get("username"),
        "total": data.get("total"),
        "weeks": data.get("weeks"),
    }


def load_existing(path: Path) -> dict[str, Any] | None:
    if not path.exists():
        return None
    try:
        loaded = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    return loaded if isinstance(loaded, dict) else None


def write_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fetch public GitHub contribution counts into _data/activity/github.json."
    )
    parser.add_argument("--username", default=DEFAULT_USERNAME)
    parser.add_argument("--output", default=DEFAULT_OUTPUT)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    window_end = now
    window_start = now - timedelta(weeks=52)

    data = graphql(
        token_from_env(),
        {
            "login": args.username,
            "from": iso_z(window_start),
            "to": iso_z(window_end),
        },
    )
    user = data.get("user")
    if not user:
        sys.exit(f"error: GitHub user {args.username!r} not found")

    collection = user.get("contributionsCollection") or {}
    calendar = collection.get("contributionCalendar")
    if not isinstance(calendar, dict):
        sys.exit("error: contributionCalendar missing from GraphQL response")

    payload = calendar_to_payload(args.username, calendar, iso_z(now))
    output = Path(args.output)
    existing = load_existing(output)
    if existing is not None and comparable(existing) == comparable(payload):
        print(f"unchanged: {output}")
        return 0

    write_json(output, payload)
    print(f"wrote {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
