export const example = {
  takes: [
    {
      take: "Pier 1",
      chapter: "Three",
      narrator: "Rae",
      voice: "Mira",
      startMs: 11000,
      endMs: 15000,
    },
    {
      take: "Pier 2",
      chapter: "Three",
      narrator: "Rae",
      voice: "Guide",
      startMs: 15000,
      endMs: 17000,
    },
  ],
  notes: [
    {
      note: "N1",
      take: "Pier 1",
      startMs: 12000,
      endMs: 12900,
      fix: "Correct street name",
    },
    {
      note: "N2",
      take: "Pier 1",
      startMs: 14000,
      endMs: 14400,
      fix: "Keep the final word",
    },
    {
      note: "N3",
      take: "Pier 2",
      startMs: 15000,
      endMs: 16100,
      fix: "Repeat greeting",
    },
  ],
  settings: [
    {
      leadMs: 1500,
      mergeMs: 1100,
    },
  ],
};

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function ids(rows, key) {
  const map = new Map();
  for (const row of rows) {
    fields(row, key);
    check(!map.has(row[key]), "Duplicate " + key + " " + row[key]);
    map.set(row[key], row);
  }
  return map;
}

function lookup(map, key, label) {
  check(map.has(key), "Unknown " + label + " " + key);
  return map.get(key);
}

function period(row, start = "startMs", end = "endMs") {
  whole(row[start], start);
  whole(row[end], end);
  check(row[end] > row[start], end + " must be greater than " + start);
}

function setting(rows) {
  check(rows.length === 1, "Provide one settings row");
  return rows[0];
}

function group(rows, key) {
  const out = new Map();
  for (const row of rows) {
    const k = key(row);
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(row);
  }
  return out;
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function fields(row, names) {
  for (const key of names.split(" ")) check(row[key].trim().length > 0, "Enter a nonblank " + key);
}

function whole(value, label, min = 0, max = 1e12) {
  check(
    Number.isSafeInteger(value) && value >= min && value <= max,
    label + " must be a whole number between " + min + " and " + max,
  );
}

export function analyze(input) {
  const { takes, notes } = input,
    byTake = ids(takes, "take");
  ids(notes, "note");
  const { mergeMs, leadMs } = setting(input.settings);
  whole(mergeMs, "mergeMs");
  whole(leadMs, "leadMs");
  for (const t of takes) {
    period(t);
    fields(t, "chapter narrator voice");
  }
  for (const n of notes) {
    period(n);
    fields(n, "fix");
    const t = lookup(byTake, n.take, "take");
    check(t.startMs <= n.startMs && t.endMs >= n.endMs, "Note " + n.note + " falls outside take " + n.take);
  }
  const grouped = group(notes, (x) => x.take),
    pickups = [],
    editPoints = [],
    joins = [];
  const ordered = [...takes].sort(
    (a, b) =>
      compare(a.narrator, b.narrator) ||
      compare(a.voice, b.voice) ||
      compare(a.chapter, b.chapter) ||
      a.startMs - b.startMs,
  );
  for (const { take, chapter, narrator, voice, startMs } of ordered) {
    const lines = grouped.get(take) ?? [];
    lines.sort((a, b) => a.startMs - b.startMs);
    // The correction owning the furthest end sets the boundary, even under nested notes.
    let block, edge;
    for (const line of lines) {
      if (edge && line.startMs > edge.endMs) {
        const cleanMs = line.startMs - edge.endMs;
        const replayMs = Math.min(leadMs, line.startMs - startMs);
        const savedByJoiningMs = replayMs - cleanMs;
        joins.push({
          take,
          chapter,
          narrator,
          voice,
          leftNote: edge.note,
          rightNote: line.note,
          gapStartMs: edge.endMs,
          gapEndMs: line.startMs,
          cleanMs,
          replayMs,
          savedByJoiningMs,
          current: cleanMs <= mergeMs ? "Join" : "Split",
          shorter: savedByJoiningMs > 0 ? "Join" : savedByJoiningMs < 0 ? "Split" : "Equal time",
        });
      }
      if (!edge || line.endMs > edge.endMs) edge = line;
      if (!block || line.startMs - block.endMs > mergeMs) {
        block = {
          pickup: "P" + (pickups.length + 1),
          narrator,
          voice,
          chapter,
          take,
          playMs: Math.max(startMs, line.startMs - leadMs),
          availableLeadMs: Math.min(leadMs, line.startMs - startMs),
          clippedLeadMs: Math.max(0, leadMs - (line.startMs - startMs)),
          startMs: line.startMs,
          endMs: line.endMs,
          durationMs: 0,
          notes: 0,
        };
        pickups.push(block);
      }
      block.endMs = Math.max(line.endMs, block.endMs);
      block.durationMs = block.endMs - block.startMs;
      block.notes++;
      editPoints.push({ pickup: block.pickup, chapter, ...line });
    }
  }
  // Joining replaces the next lead with the clean interval. With a clipped
  // lead, time since take start still exceeds the gap, so setting mergeMs
  // to leadMs gives every cheaper join and breaks equal times toward joining.
  let recording = 0n,
    replay = 0n;
  for (const p of pickups) {
    recording += BigInt(p.durationMs);
    replay += BigInt(p.availableLeadMs);
  }
  let shortestRecording = recording,
    shortestReplay = replay,
    shortestCount = pickups.length;
  for (const gap of joins) {
    const delta = Number(gap.savedByJoiningMs >= 0) - Number(gap.current === "Join");
    shortestRecording += BigInt(delta * gap.cleanMs);
    shortestReplay -= BigInt(delta * gap.replayMs);
    shortestCount -= delta;
  }
  const exact = (n) => (n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : String(n));
  function estimate(plan, threshold, count, recorded, lead) {
    return {
      plan,
      mergeMs: threshold,
      pickups: count,
      recordingMs: exact(recorded),
      leadPlaybackMs: exact(lead),
      totalMs: exact(recorded + lead),
      savedMs: exact(recording + replay - recorded - lead),
    };
  }
  const playback = [
    estimate("Current", mergeMs, pickups.length, recording, replay),
    estimate("Shortest one pass", leadMs, shortestCount, shortestRecording, shortestReplay),
  ];
  return { pickups, editPoints, joins, playback };
}
