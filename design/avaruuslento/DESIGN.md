# 10 · Avaruuslento (lane shooter)

A space shooter for a 5–7-year-old that teaches moving between lanes. Funny, never scary:
nothing explodes (hit things are wrapped in soap bubbles and float away) and a crash is
a Mario-style "HUPS!" tumble followed by "EI HAITTAA! JATKETAAN!".

## Controls
▲ / ▼ (left side) change lane, AMMU (right side) shoots. Keyboard: arrows or W/S, space.

## Rules (numbers live in `content/logic.js` → `avaruuslento`, tested)
- Things come from the right in lanes: asteroid (level 1) → meteor (2) → sock, rubber duck
  (3) → giant rock that needs two hits (4) → space banana (5).
- Stars are collected by flying into them; hearts (level 3+, when a heart is missing) give a
  life back. Bullets pass through both.
- 3 lives. After a crash: things near the ship are cleared and a bubble shield protects the
  ship for 2.6 s.
- Level target = 4 + 2 × level hits (stars count). Speed 0.12 px/ms at level 1 (~8 s to
  cross the screen), +0.017 per level, capped at 0.30; spawn gap 2.5 s, −0.17 s per level,
  minimum 0.8 s. 3 lanes on levels 1–3, then 5 lanes. From level 6 two things may come at
  once (never in every lane).

## "Today I got further than yesterday"
The best level reached is stored per day (`localStorage["avaruuslento_days"]`, ~60 days).
The start and end screens show bars for the last five play days plus the record. The end
screen says e.g. "Eilen taso 4 → tänään taso 5. PARANSIT!" when today beats the previous
play day.
