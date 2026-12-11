# Withyreach

[![tests](https://github.com/Atharv1414/withyreach-hotel/actions/workflows/ci.yml/badge.svg)](https://github.com/Atharv1414/withyreach-hotel/actions/workflows/ci.yml) **[See it live](https://atharv1414.github.io/withyreach-hotel/)**

A website for a fictional seven-room inn on a **tidal island**, in React, SCSS and JavaScript. The only road to the island is a causeway that the sea covers twice a day, so the whole site is built around one question: **when can you cross?**

[![The home page: the water at the causeway now, and the hero over moving lines of water](docs/home.png)](https://atharv1414.github.io/withyreach-hotel/)

## What is in it

- **A tide model** ([`tide.js`](src/lib/tide.js)). Six harmonic constituents with their real speeds (M2, S2, N2, K2, K1, O1) and invented amplitudes. It gives two tides a day, springs and neaps a fortnight apart, and some neap days when the road never clears. High and low waters are found where the rate of change crosses zero, to within a second.
- **Crossing windows.** The road counts as clear below 2.0 m, with 20 minutes kept spare at each end. Published times round inwards to five minutes, so no time on the page is earlier or later than the model allows. A window shorter than 45 minutes is shown, but marked too short.
- **A crossing planner** ([`/tides`](https://atharv1414.github.io/withyreach-hotel/tides)). Pick a day in the next fortnight, then slide to the time you would reach the causeway. It says whether the road is clear and until when, or when it next clears.
- **Booking that knows the tide.** Choose dates, a room, and then a crossing on your arrival day. The choice is limited to windows that are open after check-in at 14:00 and start before 22:00, with the boat as the fallback. The page also shows the crossing on your departure morning.
- **Room views drawn for the tide right now.** Each room's window is an SVG: the sea climbs the mudflats, creeks fill the saltmarsh, and boats on the hard float at high water and lean on their keels at low water.
- **London time done properly.** Day boundaries and labels go through `Intl` with `Europe/London`, so the 23-hour day in March and the 25-hour day in October draw and book correctly.

| The planner | Rooms, in dark mode |
|---|---|
| <img src="docs/tides.png" alt="Tide chart with clear windows shaded and the planner slider underneath" width="420"> | <img src="docs/rooms.png" alt="Room cards with window views drawn for the current tide" width="420"> |

## React Bits

Three components come from [React Bits](https://github.com/DavidHDev/react-bits) by David Haz (MIT + Commons Clause). The copies are in [`src/components/bits/`](src/components/bits) with their notices and are used only as part of this site:

- **Waves**: the WebGL lines behind the hero. Slow, faint and without click ripples. It stops when scrolled out of view and holds still when the visitor asks for reduced motion.
- **SloshGauge**: the water level at the causeway, as a meter. I added `aria-valuetext`, so a screen reader hears "1.3 m above chart datum" instead of a percentage.
- **WakeSlider**: the planner's time slider. I changed its handle from a `button` with a slider role, which accessibility checks reject, to a plain element, and gave back the focus ring that the original removes.

## Quality checks

| Check | Covers |
|---|---|
| 46 unit and component tests (Vitest) | Tide turning points, every window below the limit for its whole length, margins kept, a fixed timetable for one day so a change to the model has to be deliberate, clock-change days, prices, stay rules, availability, references, the calendar's keyboard behaviour, filters in the address, the planner, and a booking from first date to confirmation |
| 12 browser tests (Playwright, desktop and phone) | axe on every page in light and dark mode, no sideways scrolling, a booking made with the keyboard alone, the planner, and deep links after a reload |
| ESLint and Stylelint | Both clean |

The browser tests caught two problems before release: two page regions with the same name on the tides page, and a filter test that checked a box before React Router had updated the address.

## Limits

- The island, the inn, its availability (a hash of room and night) and its tides are all invented. **Never use these times to cross a real causeway.**
- The tide model has no nodal corrections, weather or surge. A real crossing table would need all three.
- Nothing is booked, sent or paid for. A booking in progress is kept in the browser tab only.

## Run it

```bash
npm install
npm run dev
npm test
npm run lint
npx playwright install chromium && npm run e2e
```

```
src/lib/         time, tide, booking: plain functions, no React
src/data/        the seven rooms
src/components/  tide chart, room view, calendar, header, footer, and bits/ from React Bits
src/pages/       home, rooms, room, tides, book, not found
src/styles/      abstracts (tokens, mixins), base, layout, components, pages
```

MIT licence for the site's own code. Fonts: Fraunces, Manrope and IBM Plex Mono (SIL Open Font Licence).
