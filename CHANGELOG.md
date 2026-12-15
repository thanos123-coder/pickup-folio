# Changes

## 0.2.0 · 15 December 2026

The pickup sheet now prices every clean gap between correction clusters and shows which choice takes less time.

Joining N1 and N2 repeats 1,100 ms of clean speech but avoids a 1,500 ms lead, saving 400 ms.

Playback totals compare the selected merge threshold with the quickest single pass, including the lead available at each take boundary.

With separate pickups and a 1,500 ms lead, the example takes 4,900 ms. Joining the first pair lowers that to 4,500 ms.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Turn overlapping audiobook correction notes into narrator sessions with lead-in context, original edit points and merged retake ranges. Includes offline editing, example inputs, CLI, result exports and automated checks.
