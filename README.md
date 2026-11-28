# dt-signage

Idle screen for meeting / lecture room displays (TVZone "Web page" item), shown while a room has no booking.

- `index.html?r=<room label>&n=<next start HH:mm>&s=<gw|crs>&t=<A|B|C>`
- Clock shows Korea time from the web server clock (HTTP `Date` header), so a wrong device clock does not matter.
- Written for old Android WebView (ES5, CSS 3D transforms, no WebGL).
- No booking titles or names are put here: the page only gets a room label and a time.

Font: Paperlogy (Copyright © 2024 PT&), SIL Open Font License 1.1, full text in `fonts/OFL.txt`.
