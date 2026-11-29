# dt-signage

Idle screen for meeting / lecture room displays (TVZone "Web page" item), shown while a room has no booking.

- `index.html?r=<room label>&n=<next start HH:mm>&s=<gw|crs>&t=<A|B|C>`
- Clock shows Korea time from the web server clock (HTTP `Date` header), so a wrong device clock does not matter.
- Written for old Android WebView (ES5, CSS 3D transforms, no WebGL).
- No booking titles or names are put here: the page only gets a room label and a time.

## tpl/ (alternative looks, trial)

Four other looks for the same two screens. Each file draws both: the idle screen (query as `index.html`) and the booking screen (query as `room.html`, chosen when `d` or `e` is given, or `v=idle|room`). `at=HH:mm` previews a time, `demo=idle|room` shows sample data. Shared data logic is `tpl/common.js`. Each look also has a 1F lobby screen `tpl/N-name-lobby.html` (same data and rules as `lobby.html`, shared logic `tpl/lobby-common.js`, `?demo=1`, `?at=HH:mm`, `?dur=20`). The web server lets devices keep `.js` for 7 days, so raise the `?v=` number on the script tags whenever a shared script changes.

- `1-line.html` bright wayfinding sign with a route line (start, now, end, next)
- `2-editorial.html` bright paper, rolling digits, running headline band
- `3-neon.html` night sign with a moving grid floor
- `5-blocks.html` flat colour blocks and turning shapes

Font: Paperlogy (Copyright © 2024 PT&), SIL Open Font License 1.1, full text in `fonts/OFL.txt`.

Which look is shown: room screens get their address from `dt-run.ps1` (`web.rotate` in `dt-config.json`: `basic` = `index.html` / `room.html`, other names = `tpl/<name>.html`; a new look every 30 minutes, or one pinned look). The 1F lobby playlist always opens `lobby.html`; `lobby-pick.js` (on every lobby page) reads `rot` in `data/lobby.json` (`lobby.rotate`) and moves on to the look that is due (faster steps in the peak hours, the `&v=2` copy one look ahead). `?nopick=1` or `?demo=` shows a page as it is.

`lounge.html` is the same picture for one unsplit 1920 x 1080 screen (B1 lounge): the lobby page (1920 x 980) over the news band (`ticker.html`, 1920 x 100), two frames in one stage. The Neon grid floor is drawn by `tpl/neon-floor.js` with 2D transforms only (a CSS 3D plane does not show on the devices' remote capture).
