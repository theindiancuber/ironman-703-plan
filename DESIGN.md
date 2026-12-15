# DESIGN.md: 70.3 Calgary

A training log for two people racing IRONMAN 70.3 Calgary. It mixes three references from
getdesign.md: the **race bib** (Nike, BMW M), the **training journal** (Oura, Claude) and the
**instrument panel** (Linear, Vercel, Stripe).
In one line: a race bib pinned to a paper training diary, read through a bike computer.

## Principles
1. **The data is the decoration.** No gradients, glows, blobs or emoji. The one hero picture
   is the season drawn as a course elevation profile, one bar per week.
2. **One loud thing per screen.** Usually a single giant condensed numeral (days to go, a
   distance). Everything else stays quiet.
3. **Rules, not cards.** Sections are separated by 1px hairlines and whitespace. Cards
   are only for things you can tap. No shadows anywhere.
4. **Sentences, not labels.** Headlines are short sentences in serif with a full stop:
   "Endurance swim, 900 m." Labels are small spaced capitals.
5. **Signal orange is scarce.** It marks only the primary action and *today / now*. Never a
   background band, never decoration.

## Colour
| Token | Light (paper) | Dark (night) | Use |
|---|---|---|---|
| `paper` | `#F2EDE4` | `#11100E` | canvas, the resting state |
| `sheet` | `#FBF8F3` | `#1A1916` | tappable rows, inputs, sheets |
| `ink` | `#16140F` | `#EEE9E0` | text, primary rules, filled data |
| `ink-2` | `#5E584E` | `#A39C90` | secondary text |
| `ink-3` | `#948C7F` | `#6E685F` | tertiary, captions |
| `rule` | `#D8D0C2` | `#2C2A26` | hairlines |
| `signal` | `#F0531C` | `#FF6A33` | primary action, today, "now" |
| `swim` | `#2D6A8A` | `#5FA3C4` | lake. Data only |
| `bike` | `#B8862B` | `#D9A84A` | prairie gold. Data only |
| `run` | `#A9472F` | `#D7714F` | clay. Data only |
| `lift` | `#5F6F52` | `#93A584` | olive. Data only |
| `good` | `#2F7A4B` | `#5DBB7E` | done ticks |

Sport colours never fill buttons or bands. They appear as dots, bars and thin keylines.

## Type
- **Numerals:** Archivo Variable, `wdth 62`, weight 800, tracking -0.02em, line-height .82.
  Only for big numbers (countdown, distances, bib numbers). Never for words.
- **Headlines:** Instrument Serif 400 (never bold), line-height 1.05, tracking -0.01em.
  Sentence case with a full stop.
- **Body:** Geist Variable 400/500, 16px, line-height 1.5. Weight 600 only for names.
- **Labels:** Geist 500, 11.5px, CAPS, tracking +0.1em. No monospace anywhere: it reads as
  code, not sport.
- **Data:** Geist with `tabular-nums`. The value is `ink` weight 500, the unit is `ink-3`
  ("16.1 km  47 min  RPE 5"). Spacing separates items, not dots.

## Alignment
- One left edge per column. Big numerals get -0.05em so the ink lines up with the text above.
- Rows stack (who and figures on one line, title below, note below) rather than squeeze into
  columns. Figures sit flush right.
- Two columns only from 1280px. Below that, everything is one column.

## Shape and space
- Radius: pill (999px) for buttons and chips; 14px for tappable rows and sheets; 0 for bands.
- Spacing: a 4px base; sections 40px apart on phones, 64px on laptops.
- Hairlines: 1px `rule`. Primary section rule: 2px `ink` (the "start line").

## Components
- **Primary button:** `signal` pill, white text, 52px tall, sentence-case label. One per view.
- **Secondary button:** transparent, 1px `ink` border, pill.
- **Row:** full-width, hairline above, caps label left, value right, 56px minimum.
- **Bib:** `sheet` card with four punched corner dots, giant numeral, name in spaced caps.
- **Scale input:** five equal segments labelled with words, not emoji.
- **Finish stamp:** a circular small-caps stamp ("DONE · 20 JAN") rotated −8°, in `good`. It shows on a logged session.

## Motion
Short and mechanical: 160ms ease-out on state changes; the stamp lands with a 220ms scale from 1.4 to 1.
Everything is off under `prefers-reduced-motion`.

## Don't
- No emoji in the interface. No confetti. No gradient text. No glassmorphism.
- No icon in a coloured rounded square. Icons are 18px line icons in `ink-2`, or none at all.
- No more than one signal-orange element per view (the today marker excepted).
- No pure black or pure white surfaces.
