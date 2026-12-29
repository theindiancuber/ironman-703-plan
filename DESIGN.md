# DESIGN.md: 70.3 Calgary

A training log for two people racing IRONMAN 70.3 Calgary. The reference is an early LED fitness band:
a near-black surface, one dot-matrix number, and a row of lights that fills from orange to green as you train.
Take the feeling, not any brand.

## Rules
1. **Orange to green means progress and nothing else.** It appears only on the band.
2. **The biggest thing on a screen is something training can change.** The countdown is one small line.
3. **Every number comes from one function** (`src/lib/stats.ts`) and has words beside it.
4. **Sport is an icon and a word**, never a colour.
5. **Missed stays dark.** Words say it, not red. A passed session is "still open" until the week ends.
6. **Menu, buttons and selection are neutral**: text colour on background.
7. **Two faces.** Archivo condensed for names and numbers, Geist for the rest. Dot-matrix for the week percentage only.
8. **No text under 4.5:1. No tap target under 44 px.**
9. **Movement only follows something you did**, and finishes inside 0.7 s. Nothing moves with reduced motion on.
10. **Today's session, its length and its button sit on the first phone screen.**

## Layout
- **One centre line.** Every page is a single column (680 px at most) in the middle of the window, on a phone
  and on a laptop. Titles, the band, the session and its buttons are centred on it. Lists read left to right
  inside the column.
- **Every page starts the same way** (`PageHead`): one small context line, one title. Previous and next sit
  either side of the title.
- **Laptop and tablet:** one top bar. Mark on the left, sections in the middle, you on the right. No side rail.
  **Phone:** a tab bar at the bottom.
- **Two people are mirrored** about the centre line, side by side, with the same things in the same order.
- **Today's first screen holds three things and nothing else:** the week's number and band, the session that
  is due (sport, length, name), and one button to log it. It is sized to the window, so they sit in the middle
  with room around them.
- **Show the important part, fold the rest** (`More`). The full steps, the check-in, your teammate, the other
  days, setup guides and trivia sit below the first screen or open on request.
- Do not add side panels, cards in a second column, or anything that pulls the page to one side.

## Colour
| Token | Paper | Night | Use |
|---|---|---|---|
| `paper` | `#F1EEE8` | `#0B0B0A` | background |
| `sheet` | `#E7E3DB` | `#151412` | hover and raised rows |
| `ink` | `#12110F` | `#EEE9E0` | text, main button, filled data (16:1) |
| `ink2` | `#57524A` | `#A39C90` | second text (6.7:1 and 7.2:1). There is no third grey |
| `rule` | `#CFC9BD` | `#2B2A26` | hairlines |
| `unlit` | `#D8D2C6` | `#262521` | lights that are off |
| `miss` | `#8A8479` | `#67635A` | outlines and unfilled chart bars (3.2:1) |
| `p0` `p1` `p2` | `#C9410B` `#8F6A00` `#237A38` | `#FF6A33` `#FFCE32` `#69E060` | the band, by position. `p2` also marks 100% |

## The band (`src/components/Band.tsx`)
- 4 lights per required session: 24 on Lean, 28 on Middle. Done lights 4, part done lights 2.
- Fills from the left. Percentage = lit lights ÷ all lights, so the lights and the number always agree.
- Holiday week: any logged version lights all 4.
- The bonus run is a separate small marker. The band never passes 100%.
- The number turns green only at 100%. The words ("2 of 6 sessions done") are always beside it.
- One screen reader label per band.

## Session marks (`STATES` in `src/lib/stats.ts`)
✓ done · ◐ part done · ● today · ○ still open · – skipped · × not done · + bonus · · later.
Rows, keys and screen reader text all read from that one list.

## Type
- **Names and headings:** Archivo Variable, `wdth 62`, weight 800, sentence case.
- **Body:** Geist 15 to 16 px. **Labels:** Geist 600, 12 px, caps.
- No serif. No monospace.

## Don't
- No emoji, confetti, glow or gradient text.
- No colour on the menu, buttons, sport icons or missed sessions.
- No ranking of one person against the other. Team shows a shared band.
