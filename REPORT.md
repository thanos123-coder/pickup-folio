# Pickup Folio

Creative production · Product report · Version 0.2.0 · 15 December 2026

**Turn overlapping audiobook correction notes into narrator sessions with lead-in context, original edit points and merged retake ranges.**

## Who would open it

As an audiobook director, you receive two correction notes at 12 and 14 seconds in the same take. Recording both in one pass would save a restart. Another character speaks at 15 seconds and needs a separate pickup. Use the proofreader’s times and your take list to prepare the session.

## Weigh a pickup against a restart

A director weighing one long pickup against two short ones needs the amount of clean speech repeated and the playback time a restart would incur. Pickup Folio merges nearby corrections at the chosen threshold and reports the resulting range. That conceals the cost of individual joins, especially when three or more errors form a chain.

The pickup sheet now prices every clean gap between correction clusters and shows which choice takes less time.

Select `joins` in **Results**. Compare clean speech inside a merged pickup with the lead replayed for a separate take. A positive savedByJoiningMs favors joining. Check the neighboring corrections before changing the threshold.

**Worked example** — Joining N1 and N2 repeats 1,100 ms of clean speech but avoids a 1,500 ms lead, saving 400 ms.

## Research and comparison

* [Audacity punch and roll manual](https://manual.audacityteam.org/man/punch_and_roll_record.html) — Pre-roll plays existing audio before recording begins and can be adjusted. A separate pickup consumes listening time as well as recording time.

* [Narrate From Home proof-listening workflow](https://narratefromhome.com/proof-listening/) — The author recommends logging errors, listening to the preceding passage and rereading in context. A time-saving cut should retain the original correction boundaries for review.

Audacity operates at the recording cursor. The existing folio groups work by take and voice. Comparing each possible break within a take lets the director judge a merge threshold before entering the booth.

## Design and verification for version 0.2

Show each clean interval between correction clusters, its current merge decision, the clean material rerecorded when joined, the lead-in replayed when split and the net difference. Include both boundary times and neighboring note references.

Sort notes per take and collapse overlapping or touching intervals into their union. At each positive gap, compare its width with the requested lead limited by time since take start. Their difference gives the marginal time for one join versus one split under a single-pass estimate. Nested notes cannot create false gaps.

**Check this case** — At Pier 1 the 1,100 ms gap between N1 and N2 costs less than replaying 1,500 ms, saving 400 ms in one pass. With a 300 ms lead, splitting saves 800 ms. A note entirely inside N1 adds no split point. Pier 2 stays separate.

Recording speed, setup, room tone and sentence boundaries can outweigh this estimate. A playback interval can include previously corrected material.

**Implementation limits** — The estimate assumes one pass at the original pace. Performance and setup costs can change the best break.

## Follow-up review

Playback totals compare the selected merge threshold with the quickest single pass, including the lead available at each take boundary.

Compare recordingMs and leadPlaybackMs in playback. Try the suggested mergeMs if the saved time warrants another read of clean speech.

**Regression case** — With separate pickups and a 1,500 ms lead, the example takes 4,900 ms. Joining the first pair lowers that to 4,500 ms.

Equal-time gaps favor joining. Totals above the safe integer range appear as exact decimal strings.

## Alternate example · The second correction starts later

Moving N2 to 14,200 ms leaves a 1,300 ms gap after N1, beyond the 1,100 ms merge limit. Mira now has two pickups, with the second starting playback at 12,700 ms.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `pickups` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check clipped lead time before sending a pickup to the narrator. Playback starts at the take boundary when the requested lead would reach into the previous take.

## Why build a separate tool

Merge nearby fixes only within compatible takes and character voices, while retaining a mapping to every listener note.

Try that task with [bugbakery/audapolis](https://github.com/bugbakery/audapolis) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`audiobook proofing stars:>=1000`](https://github.com/search?type=repositories&q=audiobook+proofing+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`audiobook proofing in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=audiobook+proofing+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`takes`** — Enter each unique take with chapter, narrator, voice, startMs and endMs on the chapter clock. Each take covers a single voice.

* **`notes`** — Identify each unique note with take, startMs, endMs and the requested fix. Intervals use nonnegative whole milliseconds with exclusive ends and must lie inside the take.

* **`settings`** — One row gives leadMs for playback context and mergeMs for the largest permitted gap, both nonnegative whole milliseconds.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Within each take, order notes by start. Extend the current retake through each overlapping note or gap within mergeMs. Clip the lead-in to the take start. Group resulting ranges by narrator and voice, retaining chapter and take boundaries.

## What to do with the result

The director checks pickups for playback start, recording limits and voice. The engineer uses editPoints to trace original note times and instructions to each pickup. Increase mergeMs to compare retake count and recorded duration.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`takes`** — `take` (string), `chapter` (string), `narrator` (string), `voice` (string), `startMs` (number), `endMs` (number)

* **`notes`** — `note` (string), `take` (string), `startMs` (number), `endMs` (number), `fix` (string)

* **`settings`** — `leadMs` (number), `mergeMs` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`pickups`** · 2 → 3 rows. `pickup`, `narrator`, `voice`, `chapter`, `take`, `playMs`, `availableLeadMs`, `clippedLeadMs`, `startMs`, `endMs`, `durationMs`, `notes`.

* **`editPoints`** · 3 → 3 rows. `pickup`, `chapter`, `note`, `take`, `startMs`, `endMs`, `fix`.

* **`joins`** · 1 → 1 rows. `take`, `chapter`, `narrator`, `voice`, `leftNote`, `rightNote`, `gapStartMs`, `gapEndMs`, `cleanMs`, `replayMs`, `savedByJoiningMs`, `current`, `shorter`.

* **`playback`** · 2 → 2 rows. `plan`, `mergeMs`, `pickups`, `recordingMs`, `leadPlaybackMs`, `totalMs`, `savedMs`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Speech rhythm and room tone may require different boundaries. Merging nearby notes can introduce additional narration.

## Acceptance cases

Touching notes merge at a zero threshold. Equal timestamps on different takes stay separate. A requested lead before the take begins is clipped.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Merged pickup preserves notes and clips the lead
* Touching notes merge across a zero gap but voices remain independent
* A note cannot overrun the take
* A nested correction does not shorten a long pickup
* Each pickup gets only the lead available within its own take
* Lead time can make re-reading a clean gap worthwhile
* Nested and touching notes never create false joins
* One-pass playback difference equals the sum of independent savings
* Playback includes clipped leads and the shortest threshold can be applied directly
* Large independent durations retain exact total milliseconds
* Reject excessive exported text before serialization

## Pilot before broader release

Try one corrected chapter. Compare restarts and overlooked proof notes with the director’s original session sheet.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
