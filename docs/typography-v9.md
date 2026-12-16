# Drywell display type

Drywell is an original proportional face drawn on a seven-row grid for the station readouts. Two more rows allow descenders on lower-case letters. The ten digits share an advance width of 545 units per 1,000 em so hit points and percentages retain their spacing when a value changes. The typeface and its source are available under the SIL Open Font License 1.1 in `dist/art/LICENSE-Drywell.txt`.

Use `var(--terminal)` for readouts. The font stack falls back to the bundled DM Mono and the device monospace. Leave brass labels in Panel, printed notes in CRT and the targeting indicators in red. Tagged skills stay white. A muted grey-green marks inactive health conditions.

## Sizing

The monitor holds two lines of current text. Desktop also has space for two older entries. On compact displays the hover hint temporarily takes over the monitor. The log remains available by selecting the display. The record keeps its two-page phone layout. Short landscape viewports can scroll the record vertically to avoid shrinking it below 500 CSS pixels.

| Example viewport | Monitor font | Dialogue font before dialog zoom |
| --- | ---: | ---: |
| 390 × 844 | 15.6 px | 17 px |
| 844 × 390 | 14.8 px | 16 px |
| 1366 × 768 | 15.6 px | 20 px |
| 1920 × 1080 | 21.9 px | 20 px |

Normal text uses `--green` (#87f561). The nominal contrast against the lightest monitor gradient stop (#1b321b) is 10.05 to 1. The oldest line (#62b953) gives 5.65 to 1. These ratios use solid colours before texture, edge antialiasing and text shadows.

## Editing the face

Run `python3 tools/terminal-font.py` at the repository root with Python 3 and fontTools installed. The build writes the TTF and its licence, checks the printable characters in the client scripts, markup and styles, then measures the widest record labels. The original build used fontTools 4.61.1. Runtime and normal game packaging need only the checked-in files. The offline bundler embeds both the font and its licence.

Each glyph in `ROWS` uses one hexadecimal number per row. The low bit lights the rightmost cell. Letter widths follow the widest active row. Add punctuation and accents before introducing new locales. Test a sentence with descending letters, quotes, punctuation and a three-digit percentage at the smallest size. Confirm the record's counters, status descriptions and 18 skills remain readable at phone width.
