import { fast, slow, zones } from "./rules.js";
import { map, threats, tierChanges } from "./map.js";
import {
  caption,
  icon,
  option,
  pick,
  ribbon,
  row,
  distinct,
} from "./pieces.js";

export const objective = "Survive 10 turns or clear the grid from turn 5.";
export const guide = [
  [
    "Read the conveyor",
    "Each hex shows its cell and zone, then individual threat tiers. Add the tiers for power. P shows total power on crowded cells. A burst marks the zone about to detonate.",
  ],
  [
    "Act before the threats",
    "Pick a fast chip and tap its target. Shield 2 on C0 prevents the first scar. Reserve a different chip for later.",
  ],
  [
    "Watch the zones",
    "Power of 2 or more after shields costs one scar. A repeat hit spreads another scar to a neighbor. Occupied cells in the next zone escalate. Seed adds tier 1 threats where possible. A plus doubles them.",
  ],
  [
    "Act after the threats",
    "Aim the reserved slow chip on the updated grid. Both used chips cool down for one turn. Damage only removes whole threats. Lose when all six scars are used.",
  ],
];
const fastText = [
  "",
  "Shield one cell for 2.",
  "Move one tier 1 to a neighbor.",
  "Deal 1 damage to a cell.",
  "Shield two adjacent cells for 1 each.",
  "Stop escalation in one cell.",
];
const slowText = [
  "",
  "Remove one tier 2 or up to two tier 1s.",
  "Pull up to two tier 1s, then destroy one tier 1 here.",
  "Deal 3 damage to a cell.",
  "Push a tier 2 or up to two tier 1s to neighbors.",
  "Remove one tier 1 here and one next door.",
];
const glyph = ["", "shield", "move-right", "zap", "copy", "ban"];
const names = [
  ["", "Shield 2", "Push", "Hit 1", "Pair", "Cancel"],
  ["", "Destroy", "Pull", "Hit 3", "Push", "Sweep"],
];
export const stats = (s) => [
  ["Turn", s.turn, 10, "hourglass"],
  ["Threats", s.threats.flat().length, 0, "flame"],
  ["Scars left", s.pool, 6, "heart", s.pool < 3],
];
export const ending = (s) =>
  s.pool === 0
    ? "The last scar was spent. Shield the highest power cells before detonation."
    : s.threats.flat().length
      ? "You survived the final conveyor."
      : "The grid is clear.";
export function view(s, m, d) {
  const late = s.phase === "Slow",
    f = late
      ? s.lock
      : d.fast || [1, 2, 3, 4, 5].find((i) => !s.cooldown.includes(i));
  const ability = late ? slow[f] : fast[f];
  const matches = m.filter((a) => a[0] === ability && a[1] === d.cell);
  const dests = distinct(matches.map((a) => a[2]));
  const dest = dests.length === 1 ? dests[0] : d.dest;
  const simple = dests.length > 1 && dests.every((x) => /^C\d$/.test(x));
  const aiming = simple && !dest;
  const act = matches.find(
    (a) => a[2] === dest && (late || a[3] === slow[d.reserve]),
  );
  const cells = map((i) => {
    const key = "C" + i,
      area = zones[i],
      t = s.threats[i],
      hot = !late && s.ribbon[0].includes(area),
      scar = s.scars[i];
    const aim = aiming && dests.includes(key);
    const plan = aim
      ? { ...d, dest: key }
      : { ...d, cell: key, dest: null, part: null };
    return {
      label: `${key} zone ${area}, threat tiers ${t.join(", ") || "none"}, ${scar} scars, ${s.shield[i]} shield${hot ? ", detonates" : ""}${aim ? ", destination" : ""}`,
      body: `<small>${key} · ${area}</small><b>${threats(t)}</b>`,
      plan,
      active: d.cell === key || dest?.split(" ").includes(key),
      style: `${hot ? "hot" : ""} ${t.length ? "occupied" : ""} ${aim ? "aim" : ""}`,
      badge:
        (scar ? "×" + scar : "") +
        (s.shield[i] ? icon("shield") + s.shield[i] : hot ? icon("sun") : ""),
    };
  });
  const bar = ribbon([
    ["Detonate", s.ribbon[0], "sun"],
    ["Escalate", s.ribbon[1], "trending-up"],
    ["Seed", s.deck[0] || "–", "sprout"],
  ]);
  const chips = (slot) =>
    row(
      ...[1, 2, 3, 4, 5].map((i) => {
        const cold = s.cooldown.includes(i),
          used = slot && i === f;
        const pickNext = slot
          ? { ...d, reserve: i }
          : { fast: i, reserve: d.reserve === i ? null : d.reserve };
        const detail = cold ? "Cooling" : used ? "In use" : names[slot][i];
        return pick(
          option(`${icon(cold ? "timer" : glyph[i])} ${i}`, detail),
          cold || used ? null : pickNext,
          (slot ? d.reserve : f) === i,
          "chip",
          `Chip ${i}, ${slot ? slow[i] : fast[i]}, ${detail}`,
        );
      }),
    );
  let extra = "";
  if (dests.length > 1 && !simple) {
    // The engine may offer two ordered destinations. Narrow the second pick by the first.
    const groups = distinct(dests.map((a) => a.replace(/(C\d) C\d$/, "$1")));
    const group = d.part;
    const candidates = dests.filter(
      (x) => x === group || x.startsWith(group + " "),
    );
    extra =
      caption(s.lock === 2 ? "Pull from" : "Send to") +
      row(
        ...groups.map((a) => {
          const choices = dests.filter((x) => x === a || x.startsWith(a + " "));
          return pick(
            a,
            { ...d, part: a, dest: choices.length === 1 ? choices[0] : null },
            a === group,
          );
        }),
      );
    if (candidates.length > 1)
      extra +=
        caption("Second cell") +
        row(
          ...candidates.map((x) =>
            pick(
              x === group ? "Just one" : x.split(" ").at(-1),
              { ...d, dest: x },
              dest === x,
            ),
          ),
        );
  }
  const missing = !d.cell
    ? "Tap a target hex"
    : !dest
      ? aiming
        ? "Tap a marked neighbor"
        : "Choose destinations"
      : "Reserve a slow chip";
  const controls =
    (late
      ? caption("Reserved chip " + f, ability)
      : caption("Fast chip", d.cell ? "Target " + d.cell : "Choose a hex") +
        chips(0)) +
    (simple
      ? caption(f === 5 ? "Adjacent cell" : "Neighbor") +
        row(...dests.map((x) => pick(x, { ...d, dest: x }, dest === x)))
      : extra) +
    (late
      ? ""
      : caption("Slow chip", "Aim after the conveyor") +
        chips(1) +
        (d.reserve ? `<p class="note">${slowText[d.reserve]}</p>` : ""));
  return {
    board:
      bar +
      cells +
      `<p class="legend">${late ? "Next conveyor shown above" : "Burst = detonation"} · Tier sum ≥ 2 risks a scar</p>`,
    title: late ? "Slow action" : "Fast action",
    prompt:
      (late ? slowText : fastText)[f] +
      " " +
      (act ? "Check the forecast below." : missing + "."),
    controls,
    action: act,
    missing,
    verb: late ? "Resolve " + ability.toLowerCase() : "Run conveyor",
  };
}
export function describe(s, a, n) {
  const count = s.pool - n.pool;
  const change = tierChanges(s, n, "C");
  const effect = change.some((line) => line.includes("tiers"));
  return {
    summary:
      (count
        ? `Lose ${count} scar${count > 1 ? "s" : ""}`
        : s.phase === "Fast"
          ? "No scars lost"
          : effect
            ? "Slow action"
            : "No effect on threats") +
      ` · ${n.threats.flat().length} threats left`,
    danger: count > 0,
    details: [
      ...change,
      n.result ||
        (n.phase === "Slow"
          ? "Next action · " + slow[n.lock]
          : "Cooling chips · " + n.cooldown.join(", ")),
    ],
  };
}
