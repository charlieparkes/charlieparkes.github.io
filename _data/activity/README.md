# Activity data

The homepage Activity chart sums per-day counts from the files listed in
`_data/activity_sources.yml`. Files that are not in that manifest are not
loaded, even if they sit in this directory. The yearly total and the
selected-day details line use the combined series. Source names are not shown
on the chart.

Shade levels use the CSS buckets `level-0` through `level-4`. Empty days stay
`level-0`. Active days are scaled from the lowest and highest nonzero counts
among the weeks currently on screen, split into four buckets. If every visible
active day has the same count, they all use `level-4`. The scale is recalculated
when the number of visible weeks changes. Per-source `level` fields in GitHub
data are ignored.

`github.json` is written by `scripts/fetch_contributions.py` from public GitHub
contributions. Point more manifest entries at other files for other sources,
such as anonymized enterprise stats. Data files can use any name and can live
anywhere under `_data/`; this folder is only a convention.

Do not commit example or sample counts as data files.

## Manifest

`_data/activity_sources.yml` lists every source. Each entry needs an `id` (or
`name`) and a `file` path relative to `_data/`. Set `enabled: false` to keep an
entry without summing it.

```yaml
- id: github
  file: activity/github.json
- id: enterprise
  file: activity/enterprise.json
  enabled: false
```

## Manual file format

Use a top-level `days` array. Each entry needs a calendar date (`YYYY-MM-DD`)
and a non-negative integer `count`. Days with zero counts can be omitted.

```json
{
  "days": [
    { "date": "2026-03-04", "count": 3 },
    { "date": "2026-03-05", "count": 1 }
  ]
}
```

YAML with the same shape also works. The GitHub file may keep its week-grouped
format (`weeks[].days[]` with `date` and `count`); the chart reads those fields
and ignores per-source color levels.
