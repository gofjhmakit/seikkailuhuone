# 09 · Ohjaamo (spaceship cockpit)

The child sits in an astronaut's seat, looking out through the helmet visor (dark rounded
rim) and a three-pane window into moving space. Everything on the dashboard does something;
nothing can be "done wrong". Text is short, uppercase and readable for a learner.

## Layers
`canvas#space` (stars flying out from a vanishing point) → `svg#fx` (things outside the
window, wipers, shield) → `svg#cockpit` (frame with see-through panes via `fill-rule=evenodd`,
dashboard, every control). The frame hides whatever is outside the panes, so no clip paths.

## Controls
| Control | Does |
|---|---|
| Joystick (drag) | Steers: moves the vanishing point and shifts things outside |
| NOPEUS slider (drag) | Star speed and map travel speed; streaks at high speed |
| VALO / RADIO / TÄHDET knobs | LED colour · radio stations (Kana FM clucks and may call a chicken) · star style |
| Keypad 1–6 | Shows the number in words ("3 = KOLME") and lights that many LEDs |
| LED strip | Tap to change the light pattern |
| Planet / comet / UFO / whale buttons | That thing passes the window |
| Bell, ?, RÖYH | Ding · a random surprise · a burp |
| VALOT, KILPI, PYYHI, MUSA, MAJAKKA switches | Headlight beams · shield (a dino bounces off it) · wipers (clean the dino's nose print) · music box loop · beacon |
| ÄLÄ PAINA! (flip the cover first) | Dino bonks into the window (45 %, guaranteed on the 3rd press) |
| TÖÖT | Horn; a chicken or a UFO may answer |
| HYPPY | Hyperjump: star streaks, +12 % on the map, then a planet (or a chicken) |
| Alien screen, bobblehead dino | Tap for a reaction |

## Gags
- **Chicken in space** (with a helmet) flies past: small chance from most buttons,
  switches, knobs and the keypad (`logic.ohjaamo.chance`). Counted on the counter screen.
- **Dino** comes from far away, bonks the glass (squish, dizzy stars, slides down) and
  leaves a nose print until the wipers run. With the shield on it bounces off instead.

## Progress
The map screen flies to Kuu → Mars → Jupiter → Saturnus → Neptunus → Karkkiplaneetta (about
a minute at full throttle each). Arrival: the planet comes close, celebration. Saved in
`localStorage["ohjaamo_state"]` (chickens, dinos, destination, progress).
