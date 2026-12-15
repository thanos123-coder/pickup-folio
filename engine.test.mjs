import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, example } from "./engine.mjs";

test("Merged pickup preserves notes and clips the lead", () => {
  const input = structuredClone(example);
  const r = analyze(input),
    p = r.pickups.find((p) => p.take === "Pier 1");
  assert.equal(p.playMs, 11000);
  assert.equal(p.durationMs, 2400);
  assert.equal(r.editPoints.filter((e) => e.pickup === p.pickup).length, 2);
});

test("Touching notes merge across a zero gap but voices remain independent", () => {
  const input = structuredClone(example);
  input.settings[0].mergeMs = 0;
  assert.equal(analyze(input).pickups.length, 3);
  input.notes[1].startMs = 12900;
  assert.equal(analyze(input).pickups.length, 2);
});

test("A note cannot overrun the take", () => {
  const input = structuredClone(example);
  input.notes[1].endMs = 15001;
  assert.throws(() => analyze(input), /outside/);
});

test("A nested correction does not shorten a long pickup", () => {
  const input = structuredClone(example);
  input.notes[0].endMs = 14900;
  assert.equal(analyze(input).pickups.find((p) => p.take === "Pier 1").endMs, 14900);
});

test("Each pickup gets only the lead available within its own take", () => {
  const x = structuredClone(example);
  x.notes[1].startMs = 14200;
  assert.deepEqual(
    analyze(x).pickups.map((p) => [p.availableLeadMs, p.clippedLeadMs]),
    [
      [0, 1500],
      [1000, 500],
      [1500, 0],
    ],
  );
});

test("Lead time can make re-reading a clean gap worthwhile", () => {
  const [j] = analyze(example).joins;
  assert.deepEqual(
    [j.leftNote, j.rightNote, j.cleanMs, j.replayMs, j.savedByJoiningMs, j.current],
    ["N1", "N2", 1100, 1500, 400, "Join"],
  );
  const x = structuredClone(example);
  x.settings[0].leadMs = 300;
  const [k] = analyze(x).joins;
  assert.equal(k.shorter, "Split");
  assert.equal(k.savedByJoiningMs, -800);
});
test("Nested and touching notes never create false joins", () => {
  const x = structuredClone(example);
  x.notes.push({ ...x.notes[0], note: "Nest", startMs: 12500, endMs: 12600 });
  assert.equal(analyze(x).joins[0].leftNote, "N1");
  x.notes.push({ ...x.notes[0], note: "Touch", startMs: 12900, endMs: 14000 });
  assert.equal(analyze(x).joins.length, 0);
});
test("One-pass playback difference equals the sum of independent savings", () => {
  const x = structuredClone(example);
  x.notes.push({ ...x.notes[0], note: "Third", startMs: 14600, endMs: 14999 });
  for (const leadMs of [0, 200, 1200, 10000]) {
    x.settings[0].leadMs = leadMs;
    const time = (mergeMs) =>
      analyze({ ...x, settings: [{ leadMs, mergeMs }] }).pickups.reduce(
        (t, p) => t + p.durationMs + p.availableLeadMs,
        0,
      );
    assert.equal(
      time(0) - time(6000),
      analyze(x).joins.reduce((n, j) => n + j.savedByJoiningMs, 0),
    );
  }
});

test("Playback includes clipped leads and the shortest threshold can be applied directly", () => {
  const x = structuredClone(example);
  x.settings[0].mergeMs = 0;
  const [current, shortest] = analyze(x).playback;
  assert.deepEqual([current.recordingMs, current.leadPlaybackMs, current.totalMs], [2400, 2500, 4900]);
  assert.deepEqual([shortest.pickups, shortest.totalMs, shortest.savedMs], [2, 4500, 400]);
  x.settings[0].mergeMs = shortest.mergeMs;
  assert.equal(analyze(x).playback[0].totalMs, shortest.totalMs);
  x.settings[0].leadMs = 300;
  assert.equal(analyze(x).playback[1].savedMs, 800);
});
test("Large independent durations retain exact total milliseconds", () => {
  const takes = Array.from({ length: 10000 }, (_, i) => ({
    ...example.takes[0],
    take: String(i),
    startMs: 0,
    endMs: 1e12,
  }));
  const notes = takes.map(({ take }, i) => ({
    take,
    note: take,
    startMs: 0,
    endMs: 1e12 - (i === 0 ? 1 : 0),
    fix: "Listen",
  }));
  assert.equal(analyze({ takes, notes, settings: example.settings }).playback[0].totalMs, "9999999999999999");
});
import { calculate } from "./workspace.mjs";
test("Reject excessive exported text before serialization", () => {
  const array = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)),
    longText = "a".repeat(20000);
  const x = {
    takes: [{ take: "T", chapter: longText, narrator: longText, voice: longText, startMs: 0, endMs: 10000 }],
    notes: array(5000, (j) => ({
      note: "N" + j,
      take: "T",
      startMs: 2 * j,
      endMs: 2 * j + 1,
      fix: "Correction",
    })),
    settings: [{ leadMs: 0, mergeMs: 0 }],
  };
  assert.throws(() => calculate(x), /too large|split|excessive|limit/i);
});
