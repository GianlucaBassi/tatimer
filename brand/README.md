# Branding

Tatimer ships without any gym branding: name, logo, color and presets are
provided by whoever installs it, in this folder. Everything here except this
README is git-ignored, so a gym's files never end up in the repository.

Without `brand.json` the app uses its neutral defaults: the name "Tatimer", a
green accent and the built-in presets.

## Adding a gym's branding

1. Put the logo files in this folder (PNG or SVG).
2. Create `brand.json` next to them (see below).
3. Restart `npm run dev`, or rebuild the APK with `npm run android:apk`: the
   Android name, icon, splash screen and Fire TV banner are regenerated from the
   branding.

```text
brand/
├── README.md          # this file (the only committed one)
├── brand.json
├── logo-dark-bg.png   # full logo for the dark theme
├── logo-light-bg.png  # full logo for the light theme
├── mark-dark-bg.png   # mark only (square), for the Android icon and splash
└── mark-light-bg.png
```

## brand.json

All fields are optional.

| Field             | Purpose                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| `gymName`         | Gym name; shown as text when there is no logo                                   |
| `appName`         | App name under the Fire TV icon. Default: `gymName`                             |
| `primaryColor`    | Accent color (`#RRGGBB`): Start button, selected options, focus                 |
| `logo`            | `{ "darkBg": "...", "lightBg": "..." }`: full logo for the dark and light theme |
| `mark`            | `{ "darkBg": "...", "lightBg": "..." }`: square mark, for the Android icon      |
| `defaultLanguage` | Initial language (`it` or `en`); users can change it in the settings            |
| `presets`         | The gym's own presets, replacing the built-in ones                              |

When only one of `darkBg` and `lightBg` is given, it is used for both themes.

```json
{
  "gymName": "My Gym",
  "appName": "My Gym Timer",
  "primaryColor": "#CF2D2F",
  "logo": { "darkBg": "logo-dark-bg.png", "lightBg": "logo-light-bg.png" },
  "mark": { "darkBg": "mark-dark-bg.png" }
}
```

## Custom presets

`presets` is a list. A preset without a name is titled after its values (for
example "5 rounds of 4 min"); a name can be a plain string or a per-language
map. Missing `config` values fall back to the defaults; descriptions are
generated automatically.

```json
"presets": [
  { "id": "sparring", "config": { "workSec": 300, "restSec": 60, "rounds": 5 } },
  { "id": "match", "name": { "it": "Gara", "en": "Match" },
    "config": { "workSec": 240, "rounds": 1, "goldenScore": true } }
]
```

`config` fields: `mode` (`rounds` or `stopwatch`), `workSec`, `restSec`,
`rounds`, `unlimitedRounds`, `prepSec`, `goldenScore`.
