# DESIGN.md: 70.3 Calgary

Two friends keeping each other moving toward a 70.3. Both wear a watch that already holds the plan and records
the workouts, so this site is not the plan and not the logbook. It is the place you look to see **where you both
stand, what movement is due today, and to say "did it"**.

## Feel
Turn-of-the-millennium sport tech: a glossy black band with LED dots, a mirrored ruby-to-gold lens, white plastic
and chrome, wide type leaning forward. Bright, light on its feet, a bit cheeky. *Get out there and move.*

Not this: dark-mode grind, discipline slogans, streak guilt, "no excuses". Nothing on the site tells anyone off.

Take the feeling of that era, never a brand: no borrowed names, logos, slogans or product shapes.

## What goes where
- **Today, first screen: three things.** The device (your number, a row of lights for each of you), the movement
  that is due in one word (SWIM, RIDE, RUN, LIFT, REST) with roughly how long, and one button: "Did it".
- **The plan is there when you look for it**, folded under "The plan for this one". It is never in the way.
- **The other person is always in view.** Every band shows both of you. Nobody is ranked.
- **Movement over prescription.** A swim on a swim day counts, whatever the session said. Garmin supplies the
  numbers; one tap never invents them.
- **Fold the rest** (`More`): check-in, other days, setup guides, milestones, the season chart.

## Layout
- **One centre line.** Every page is a single column (680 px at most) in the middle of the window, phone and
  laptop alike. Lists read left to right inside it.
- **Every page starts the same way** (`PageHead`): a small context line and one wide title, with previous and
  next either side. Today has no title: the device is the header.
- **Laptop and tablet:** one glassy top bar. Mark left, sections centre, you right. **Phone:** a glassy tab bar.
- Two people are mirrored about the centre line. No side panels, no second column.

## The device (`src/components/Band.tsx`)
A glossy capsule. **Night:** black, with a ruby-to-gold number and lights that run red, yellow, green.
**Paper:** white plastic, with a green number and green lights, deep to bright.
- 4 round lights per required session: 24 on Lean, 28 on Middle. Done lights 4, part done lights 2.
- Lights fill from the left and change colour by position. Percentage = lit lights ÷ all lights.
- Holiday week: anything logged lights all 4.
- In Night the number turns green only at 100%. In Paper it is always green.
- Each row says "2 of 6" in words. One screen reader label for the whole device.

## Colour
| Token | Paper | Night | Use |
|---|---|---|---|
| `paper` | `#ECEEF1` | `#060709` | background: silver-white plastic, or black |
| `sheet` | `#FFFFFF` | `#111317` | raised pills and hover rows |
| `ink` | `#0B0C0E` | `#F4F6F8` | text and lit day marks |
| `ink2` | `#4C545E` | `#9AA3AD` | second text (7:1 or better). No third grey |
| `rule` | `#CCD1D7` | `#23272D` | hairlines and pill edges |
| `unlit` | `#D3D7DC` | `#1D2025` | day marks that are off |
| `iri` | ruby `#FF2A6D` → orange `#FF5A1F` → gold `#FFB703` → `#FFE66D` | same | the lens gradient: the main button, the current tab, the number. Text on it is `#0B0C0E` |
| device lights | `#0A7032` → `#0E8A3E` → `#109447` on white | `#FF3B30` → `#FFD60A` → `#34E36E` on black | progress, only inside the device |

Colour appears in three places only: the device, the main button, and the marker for where you are.
Sports are an icon and a word. Missed is simply dark.

## Type
- **Display** (`.disp`, `.num`): Archivo Variable italic, width 125, weight 800, caps. The movement word, page
  titles, bib numbers. Short words only.
- **Everything else:** Geist. Labels are Geist 600, 12 px, caps.

## Day marks (`src/components/Led.tsx`)
One small light per session: lit (done), half (part done), a ring (today), dark (everything else).
The words behind them, for screen readers, come from `STATES` in `src/lib/stats.ts`.

## Voice
Short, warm, forward. "Did it." "Done. Nice one." "Some of it. Still counts." "Skipped. On to the next one."
"Nothing in the last two weeks. Go get one." Never: grind, lock in, no excuses, behind, failed.

## Rules that do not bend
- Every number comes from `src/lib/stats.ts` and has words beside it.
- No text under 4.5:1. No tap target under 44 px.
- Movement only follows something you did, inside 0.7 s, and stops with reduced motion on.
