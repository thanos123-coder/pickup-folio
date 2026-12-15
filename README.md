# Pickup Folio

Turn overlapping audiobook correction notes into narrator sessions with lead-in context, original edit points and merged retake ranges.

As an audiobook director, you receive two correction notes at 12 and 14 seconds in the same take. Recording both in one pass would save a restart. Another character speaks at 15 seconds and needs a separate pickup. Use the proofreader’s times and your take list to prepare the session.

## Weigh a pickup against a restart

The pickup sheet now prices every clean gap between correction clusters and shows which choice takes less time. Joining N1 and N2 repeats 1,100 ms of clean speech but avoids a 1,500 ms lead, saving 400 ms.

Playback totals compare the selected merge threshold with the quickest single pass, including the lead available at each take boundary.

![Pickup Folio offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `joins` in Results. Compare clean speech inside a merged pickup with the lead replayed for a separate take. A positive savedByJoiningMs favors joining. Check the neighboring corrections before changing the threshold.

Compare recordingMs and leadPlaybackMs in playback. Try the suggested mergeMs if the saved time warrants another read of clean speech.

The estimate assumes one pass at the original pace. Performance and setup costs can change the best break. Equal-time gaps favor joining. Totals above the safe integer range appear as exact decimal strings.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The second correction starts later** — Moving N2 to 14,200 ms leaves a 1,300 ms gap after N1, beyond the 1,100 ms merge limit. Mira now has two pickups, with the second starting playback at 12,700 ms.

Choose **Compare examples** to load the second case and inspect `pickups`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check clipped lead time before sending a pickup to the narrator. Playback starts at the take boundary when the requested lead would reach into the previous take.

## Input reference

- **`takes`** · Enter each unique take with chapter, narrator, voice, startMs and endMs on the chapter clock. Each take covers a single voice.
  
  Headers — `take`, `chapter`, `narrator`, `voice`, `startMs`, `endMs`
- **`notes`** · Identify each unique note with take, startMs, endMs and the requested fix. Intervals use nonnegative whole milliseconds with exclusive ends and must lie inside the take.
  
  Headers — `note`, `take`, `startMs`, `endMs`, `fix`
- **`settings`** · One row gives leadMs for playback context and mergeMs for the largest permitted gap, both nonnegative whole milliseconds.
  
  Headers — `leadMs`, `mergeMs`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `pickups` · 2 sample rows
- `editPoints` · 3 sample rows
- `joins` · 1 sample rows
- `playback` · 2 sample rows

First row of `joins` from the included example

```json
{
  "take": "Pier 1",
  "chapter": "Three",
  "narrator": "Rae",
  "voice": "Mira",
  "leftNote": "N1",
  "rightNote": "N2",
  "gapStartMs": 12900,
  "gapEndMs": 14000,
  "cleanMs": 1100,
  "replayMs": 1500,
  "savedByJoiningMs": 400,
  "current": "Join",
  "shorter": "Join"
}
```

The director checks pickups for playback start, recording limits and voice. The engineer uses editPoints to trace original note times and instructions to each pickup. Increase mergeMs to compare retake count and recorded duration.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv joins
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace takes=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `pickup-folio --demo`. Remove it with `npm uninstall --global pickup-folio`.

## Method and limits

Within each take, order notes by start. Extend the current retake through each overlapping note or gap within mergeMs. Clip the lead-in to the take start. Group resulting ranges by narrator and voice, retaining chapter and take boundaries.

Speech rhythm and room tone may require different boundaries. Merging nearby notes can introduce additional narration.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
