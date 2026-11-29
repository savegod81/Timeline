Simile Timeline (classic 2.x) — vendored locally so the app does not depend on the
deprecated MIT CDN.

Source:  http://simile.mit.edu/timeline/api/
 - bundle.js         core, non-localized library
 - bundle.css        core styles
 - strings-en.js     English strings  (scripts/l10n/en/timeline.js)
 - labellers-en.js   English axis labellers / month names (scripts/l10n/en/labellers.js)

License: BSD (SIMILE, MIT). Original copyright (c) SIMILE.
The loader normally creates the global `Timeline` and `Timeline.Platform` objects
before loading bundle.js; the app recreates that scaffolding itself (see
components/Timeline/TimelineWrapper.tsx).
