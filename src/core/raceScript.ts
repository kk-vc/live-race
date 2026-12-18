import { rand } from './lottery';

export interface RacerScript {
  /** このレーサーがゴールする時刻(秒) */
  finishTime: number;
  /** 時刻t(秒)でのコース進捗 0..1(1=ゴール) */
  progressAt(t: number): number;
}

export interface RaceEvent {
  time: number;
  text: string;
  /** 効果音のキュー */
  sfx?: 'start' | 'crowd' | 'bell';
}

export interface RaceScript {
  winnerIndex: number;
  /** 勝者がゴールする時刻(秒) */
  duration: number;
  photoFinish: boolean;
  racers: RacerScript[];
  events: RaceEvent[];
}

/** テーマごとの実況の語彙。各項目は複数の言い回しからランダムに選ばれる */
export interface EventFlavor {
  start: string[];
  lead: Array<(name: string) => string>;
  hold: Array<(name: string) => string>;
  pass: Array<(name: string) => string>;
  corner: string[];
  closing: string[];
}

const DEFAULT_FLAVOR: EventFlavor = {
  start: ['スタート!!', 'ゲートが開いた!'],
  lead: [
    (name) => `${name} が先頭に立った!`,
    (name) => `飛び出したのは ${name}!`,
    (name) => `${name} が好スタートを切った!`,
  ],
  hold: [
    (name) => `${name} 逃げる逃げる!`,
    (name) => `${name} 、後続を離しにかかる!`,
    (name) => `${name} のペースが落ちない!`,
  ],
  pass: [
    (name) => `${name} がかわして先頭!`,
    (name) => `${name} が一気に抜け出した!`,
    (name) => `ここで ${name} が交わした!`,
  ],
  corner: ['最終コーナーを回った!', '最後のコーナーだ!'],
  closing: ['ゴール前、大接戦だーーっ!!', 'ここから壮絶な叩き合いだ!!'],
};

/** 配列からランダムに1つ選ぶ */
function pick<T>(items: T[]): T {
  return items[Math.floor(rand() * items.length)];
}

/**
 * レース台本を生成する。
 * 当選者(winnerIndex)が必ず1着になるよう各レーサーのゴール時刻を先に決め、
 * 道中の順位変動は結果に影響しない揺らぎとして合成する。
 */
export function generateRaceScript(
  names: string[],
  winnerIndex: number,
  duration: number,
  flavor: EventFlavor = DEFAULT_FLAVOR,
  cornerAt: number = 0.75,
): RaceScript {
  const n = names.length;

  // ゴール時刻: 勝者=duration、2着は僅差(写真判定の可能性あり)、以降は徐々に離す
  const finishTimes = new Array<number>(n);
  const losers = names.map((_, i) => i).filter((i) => i !== winnerIndex);
  // 道中をシャッフルして着順をランダム化
  for (let i = losers.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [losers[i], losers[j]] = [losers[j], losers[i]];
  }
  finishTimes[winnerIndex] = duration;
  losers.forEach((racerIdx, rank) => {
    if (rank === 0) {
      // 2着: 必ず僅差のデッドヒート(30秒レースで0.03〜0.09秒差。常に写真判定になる)。
      // 着差はレース時間に比例させ、どの長さでも同じ距離差になるようにする
      finishTimes[racerIdx] = duration * (1 + 0.001 + rand() * 0.002);
    } else if (rank === 1) {
      // 3着も2着のすぐ後ろに食らいつく
      finishTimes[racerIdx] = finishTimes[losers[0]] + duration * (0.0013 + rand() * 0.002);
    } else {
      // 3着以降は最大でも勝者の +10% に収める(画面外に取り残されないように)
      const spread = (rank - 1) / Math.max(1, losers.length - 2);
      finishTimes[racerIdx] = duration + 1.0 + spread * duration * 0.09 + rand() * 0.4;
    }
  });

  const photoFinish = Math.min(...losers.map((i) => finishTimes[i])) - duration < duration * 0.006;

  // 道中の揺らぎ: 中盤で大きく、スタートとゴールでゼロになる時間シフト。
  // 振幅×角速度 < 1 を保つことで進捗の単調増加(後退しない)を保証する
  const waves = names.map((_, i) => {
    const T = finishTimes[i];
    const cycles = 1.5 + rand() * 1.0; // レース中の波の回数
    const omega = (Math.PI * 2 * cycles) / T;
    return {
      T,
      omega,
      amp: (0.55 / omega) * (0.5 + rand() * 0.5),
      phase: rand() * Math.PI * 2,
    };
  });

  // 最後は必ずデッドヒート: 上位3頭(当選者と僅差の2頭)にだけ、ゴール前の
  // 追い比べの揺らぎを足す。ゴールの瞬間にはゼロに戻るので着順は変わらない。
  // 上の揺らぎと合わせても進捗が後退しないよう、振幅は小さく抑える
  const contenders = [winnerIndex, ...losers.slice(0, 2)];
  const LATE_START = 0.65;
  interface LateWave {
    amp: number;
    omega: number;
    phase: number;
  }
  const buildRacers = (late: Map<number, LateWave>): RacerScript[] =>
    waves.map(({ T, omega, amp, phase }, i) => {
      const lw = late.get(i);
      const progressAt = (t: number): number => {
        const x = Math.min(1, Math.max(0, t / T));
        let env = 4 * x * (1 - x); // 両端0・中央1
        const lateU = (x - LATE_START) / (1 - LATE_START);
        // 上位3頭は終盤に道中の揺らぎを収め、ゴール前の追い比べだけで順位が動くようにする
        if (lw && lateU > 0) env *= Math.cos((Math.PI / 2) * lateU) ** 2;
        let shifted = t + amp * Math.sin(omega * t + phase) * env;
        if (lw && lateU > 0) {
          shifted += lw.amp * Math.sin(lw.omega * t + lw.phase) * Math.sin(Math.PI * lateU);
        }
        return Math.min(1, Math.max(0, shifted / T));
      };
      return { finishTime: T, progressAt };
    });

  // ゴール前の終盤で上位3頭の先頭が必ず入れ替わる(=本当に追い比べに見える)ことを保証する
  const lateLeadChanges = (rs: RacerScript[]): number => {
    let changes = 0;
    let prev = -1;
    for (let k = 0; k <= 40; k++) {
      const t = duration * (0.75 + 0.24 * (k / 40));
      let best = contenders[0];
      for (const c of contenders) {
        if (rs[c].progressAt(t) > rs[best].progressAt(t)) best = c;
      }
      if (prev !== -1 && best !== prev) changes++;
      prev = best;
    }
    return changes;
  };

  let racers = buildRacers(new Map());
  for (let attempt = 0; attempt < 30; attempt++) {
    const late = new Map<number, LateWave>();
    for (const c of contenders) {
      const T = finishTimes[c];
      late.set(c, {
        amp: T * (0.0035 + rand() * 0.0025),
        omega: (Math.PI * 2 * (2 + rand())) / ((1 - LATE_START) * T),
        phase: rand() * Math.PI * 2,
      });
    }
    racers = buildRacers(late);
    if (lateLeadChanges(racers) >= 1) break;
  }

  const leaderAt = (t: number): number => {
    let best = 0;
    for (let i = 1; i < n; i++) {
      if (racers[i].progressAt(t) > racers[best].progressAt(t)) best = i;
    }
    return best;
  };

  // 実況テロップ: 実際の描画位置と一致するよう、台本から先頭を細かくサンプリングして生成
  const events: RaceEvent[] = [{ time: 0, text: pick(flavor.start), sfx: 'start' }];
  const midFractions = [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86];
  let prevLeader = -1;
  for (const f of midFractions) {
    const leader = leaderAt(duration * f);
    const text =
      prevLeader === -1
        ? pick(flavor.lead)(names[leader])
        : leader === prevLeader
          ? pick(flavor.hold)(names[leader])
          : pick(flavor.pass)(names[leader]);
    events.push({ time: duration * f, text });
    prevLeader = leader;
  }
  events.push({ time: duration * cornerAt, text: pick(flavor.corner), sfx: 'bell' });
  events.push({ time: duration * 0.92, text: pick(flavor.closing), sfx: 'crowd' });

  return { winnerIndex, duration, photoFinish, racers, events };
}
