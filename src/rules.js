import { range, zeros, shuffle, sum, take, hit, ring } from "./util.js";
export const edges = ring,
  zones = "ABCDBCD";
const chips = [1, 2, 3, 4, 5];
export const fast = [
  "",
  "Shield 2",
  "Push T1",
  "Damage 1",
  "Dual shield",
  "Cancel escalation",
];
export const slow = [
  "",
  "Destroy",
  "Pull & destroy",
  "Damage 3",
  "Push threats",
  "Dual destroy",
];
export function initial(seed = 1) {
  const s = {
    seed,
    turn: 1,
    phase: "Fast",
    pool: 6,
    threats: [[2], [1], [], [], [], [1], []],
    scars: zeros(7),
    shield: zeros(7),
    cooldown: [],
    ribbon: ["A", "B"],
  };
  s.deck = [
    ...shuffle([..."ABCD"], s),
    ...shuffle(["A+", "B+", "C+", "D+"], s),
    ...shuffle(["AC", "BD"], s),
  ];
  return s;
}
const ident = (c) => "C" + c;
function slowTargets(s, n) {
  if (s.lock === 2) {
    const pool = ring[n].flatMap((j) =>
      s.threats[j].filter((t) => t === 1).map(() => j),
    );
    const picks = new Set(["No pull"]);
    pool.forEach((j, i) => {
      picks.add(ident(j));
      pool.slice(i + 1).forEach((k) => picks.add(ident(j) + " " + ident(k)));
    });
    return [...picks];
  }
  if (
    s.lock === 4 &&
    s.threats[n].includes(2) &&
    s.threats[n].filter((t) => t === 1).length >= 2
  )
    return ring[n].flatMap((j) => [
      "T2 → C" + j,
      ...ring[n].map((k) => "T1 → C" + j + " C" + k),
    ]);
  if (
    s.lock === 4 &&
    !s.threats[n].includes(2) &&
    s.threats[n].filter((t) => t === 1).length >= 2
  )
    return ring[n].flatMap((j) => ring[n].map((k) => "C" + j + " C" + k));
  return [4, 5].includes(s.lock) ? ring[n].map(ident) : ["Resolve"];
}
export function choices(s) {
  const out = [];
  for (const n of range(7)) {
    if (s.phase === "Slow") {
      for (const dest of slowTargets(s, n))
        out.push([slow[s.lock], ident(n), dest]);
      continue;
    }
    for (const f of chips.filter((x) => !s.cooldown.includes(x)))
      for (const l of chips.filter((x) => x !== f && !s.cooldown.includes(x)))
        for (const d of [2, 4].includes(f) ? ring[n].map(ident) : ["Here"])
          out.push([fast[f], ident(n), d, slow[l]]);
  }
  return out;
}
export function resolve(s, [a, cell, d, lock]) {
  const n = +cell.slice(1),
    targets = Array.from(d.matchAll(/C(\d)/g), (m) => +m[1]),
    j = targets[0],
    t = s.threats[n];
  if (s.phase === "Slow") {
    switch (s.lock) {
      case 1:
        if (!take(t, 2)) {
          take(t, 1);
          take(t, 1);
        }
        break;
      case 2:
        for (const k of targets) if (take(s.threats[k], 1)) t.push(1);
        take(t, 1);
        break;
      case 3:
        hit(t, 3);
        break;
      case 4:
        if (!d.startsWith("T1") && take(t, 2)) s.threats[j].push(2);
        else for (const k of targets) if (take(t, 1)) s.threats[k].push(1);
        break;
      case 5:
        take(t, 1);
        take(s.threats[j], 1);
        break;
    }
    s.cooldown = [s.used, s.lock];
    delete s.used;
    delete s.lock;
    s.shield.fill(0);
    s.phase = "Fast";
    if (s.turn === 10 || (s.turn >= 5 && !s.threats.flat().length))
      s.result = "Victory";
    else s.turn++;
    return;
  }
  const f = fast.indexOf(a);
  if (f === 1) s.shield[n] += 2;
  if (f === 2 && take(t, 1)) s.threats[j].push(1);
  if (f === 3) hit(t, 1);
  if (f === 4) {
    s.shield[n]++;
    s.shield[j]++;
  }
  for (const i of range(7)) {
    if (!s.ribbon[0].includes(zones[i]) || sum(s.threats[i]) - s.shield[i] < 2)
      continue;
    const cascade = s.scars[i] > 0;
    s.scars[i]++;
    if (--s.pool === 0) {
      s.result = "Defeat";
      return;
    }
    if (cascade) {
      const k = [...ring[i]].sort(
        (x, y) => s.scars[x] - s.scars[y] || x - y,
      )[0];
      s.scars[k]++;
      if (--s.pool === 0) {
        s.result = "Defeat";
        return;
      }
    }
  }
  for (const i of range(7))
    if (
      s.ribbon[1].includes(zones[i]) &&
      s.threats[i].length &&
      !(f === 5 && n === i)
    )
      s.threats[i].push(s.threats[i].includes(2) ? 3 : 2);
  const card = s.deck.shift(),
    spawn = range(7).filter(
      (i) =>
        card.includes(zones[i]) &&
        (s.threats[i].length ||
          (i && s.threats[0].length) ||
          ring[i].some((k) => s.threats[k].some((t) => t >= 2))),
    );
  for (const i of spawn)
    s.threats[i].push(...(card.includes("+") ? [1, 1] : [1]));
  s.ribbon = [s.ribbon[1], card];
  s.phase = "Slow";
  s.lock = slow.indexOf(lock);
  s.used = f;
}
