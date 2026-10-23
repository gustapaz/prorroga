export interface Team {
  id: string;
  name: string;
  short: string;
  district: string;
  color: string;
  motto: string;
  founded: string;
  roster: string[];
}
export const teams: Team[] = [
  {
    id: "ferro",
    name: "Ferro Norte",
    short: "FER",
    district: "Vila Industrial",
    color: "#e2ff54",
    motto: "Feito de rua. Forjado no jogo.",
    founded: "2018",
    roster: [
      "Caio Santana",
      "Ivo Matos",
      "Danilo Reis",
      "Rafael Teles",
      "Bruno Vidal",
      "Luan Costa",
    ],
  },
  {
    id: "onda",
    name: "Onda Sul",
    short: "OND",
    district: "Jardim da Praia",
    color: "#82dcff",
    motto: "O jogo muda quando a maré vira.",
    founded: "2020",
    roster: [
      "André Lima",
      "Pedro Vilar",
      "Renan Alves",
      "Lucas Maia",
      "Tiago Leal",
      "Vitor Dantas",
    ],
  },
  {
    id: "concreto",
    name: "Concreto",
    short: "CON",
    district: "Centro Antigo",
    color: "#ff8eaf",
    motto: "Nossa casa é onde tem uma cesta.",
    founded: "2016",
    roster: [
      "Hugo Brito",
      "Davi Nunes",
      "Enzo Freitas",
      "Miguel Luz",
      "Noah Campos",
      "Otávio Melo",
    ],
  },
  {
    id: "vertice",
    name: "Vértice",
    short: "VER",
    district: "Alto do Sol",
    color: "#c5adff",
    motto: "Do alto, a gente enxerga o próximo passe.",
    founded: "2022",
    roster: [
      "Arthur Ramos",
      "Nicolas Prado",
      "Bento Sales",
      "Leo Faria",
      "Felipe Dias",
      "Samuel Rocha",
    ],
  },
];
export interface Score {
  home: number;
  away: number;
}
export interface Match {
  id: string;
  round: number;
  home: string;
  away: string;
  day: string;
  time: string;
  court: string;
  phase: "league" | "semi" | "final";
}
export interface State {
  version: 1;
  scores: Record<string, Score>;
  favorite: string | null;
}
export const fixtures: Match[] = [
  {
    id: "j1",
    round: 1,
    home: "ferro",
    away: "onda",
    day: "07 NOV",
    time: "16:00",
    court: "Quadra Central",
    phase: "league",
  },
  {
    id: "j2",
    round: 1,
    home: "concreto",
    away: "vertice",
    day: "07 NOV",
    time: "18:00",
    court: "Quadra Central",
    phase: "league",
  },
  {
    id: "j3",
    round: 2,
    home: "ferro",
    away: "concreto",
    day: "14 NOV",
    time: "16:00",
    court: "Quadra da Estação",
    phase: "league",
  },
  {
    id: "j4",
    round: 2,
    home: "onda",
    away: "vertice",
    day: "14 NOV",
    time: "18:00",
    court: "Quadra da Estação",
    phase: "league",
  },
  {
    id: "j5",
    round: 3,
    home: "ferro",
    away: "vertice",
    day: "21 NOV",
    time: "16:00",
    court: "Quadra Central",
    phase: "league",
  },
  {
    id: "j6",
    round: 3,
    home: "onda",
    away: "concreto",
    day: "21 NOV",
    time: "18:00",
    court: "Quadra Central",
    phase: "league",
  },
];
export function initialState(): State {
  return {
    version: 1,
    scores: {
      j1: { home: 72, away: 68 },
      j2: { home: 61, away: 75 },
      j3: { home: 80, away: 73 },
      j4: { home: 69, away: 66 },
    },
    favorite: null,
  };
}
export function team(id: string) {
  return teams.find((t) => t.id === id)!;
}
export function validScore(score: unknown): score is Score {
  if (!score || typeof score !== "object") return false;
  const s = score as Score;
  return (
    Number.isInteger(s.home) &&
    Number.isInteger(s.away) &&
    s.home >= 0 &&
    s.away >= 0 &&
    s.home <= 250 &&
    s.away <= 250 &&
    s.home !== s.away
  );
}
export function standings(s: State) {
  return teams
    .map((t) => {
      const played = fixtures.filter(
        (m) => s.scores[m.id] && (m.home === t.id || m.away === t.id),
      );
      let wins = 0,
        pf = 0,
        pa = 0;
      for (const m of played) {
        const v = s.scores[m.id];
        const a = m.home === t.id ? v.home : v.away;
        const b = m.home === t.id ? v.away : v.home;
        pf += a;
        pa += b;
        if (a > b) wins++;
      }
      return {
        ...t,
        played: played.length,
        wins,
        losses: played.length - wins,
        pf,
        pa,
        diff: pf - pa,
      };
    })
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.diff - a.diff ||
        b.pf - a.pf ||
        a.id.localeCompare(b.id),
    );
}
export function leagueComplete(s: State) {
  return fixtures.every((m) => !!s.scores[m.id]);
}
function winner(m: Match, s: State) {
  const v = s.scores[m.id];
  return v ? (v.home > v.away ? m.home : m.away) : null;
}
export function playoffs(s: State): Match[] {
  if (!leagueComplete(s)) return [];
  const table = standings(s);
  const semis: Match[] = [
    {
      id: "s1",
      round: 4,
      home: table[0].id,
      away: table[3].id,
      day: "28 NOV",
      time: "16:00",
      court: "Quadra Central",
      phase: "semi",
    },
    {
      id: "s2",
      round: 4,
      home: table[1].id,
      away: table[2].id,
      day: "28 NOV",
      time: "18:00",
      court: "Quadra Central",
      phase: "semi",
    },
  ];
  const a = winner(semis[0], s),
    b = winner(semis[1], s);
  return a && b
    ? [
        ...semis,
        {
          id: "f1",
          round: 5,
          home: a,
          away: b,
          day: "05 DEZ",
          time: "18:00",
          court: "Quadra Central",
          phase: "final",
        },
      ]
    : semis;
}
export function allMatches(s: State) {
  return [...fixtures, ...playoffs(s)];
}
export function champion(s: State) {
  const m = playoffs(s).find((m) => m.phase === "final");
  return m ? winner(m, s) : null;
}
export function changeScore(s: State, id: string, value: Score | null): State {
  if (value && !validScore(value))
    throw Error("Use pontos inteiros entre 0 e 250, sem empate.");
  if (!allMatches(s).some((m) => m.id === id))
    throw Error("Este confronto ainda não está disponível.");
  const next: State = { ...s, scores: { ...s.scores } };
  if (value) next.scores[id] = { ...value };
  else delete next.scores[id];
  const old = playoffs(s),
    now = playoffs(next);
  for (const key of ["s1", "s2"]) {
    const a = old.find((m) => m.id === key),
      b = now.find((m) => m.id === key);
    if (!a || !b || a.home !== b.home || a.away !== b.away)
      delete next.scores[key];
  }
  const a = old.find((m) => m.id === "f1"),
    b = playoffs(next).find((m) => m.id === "f1");
  if (!a || !b || a.home !== b.home || a.away !== b.away) delete next.scores.f1;
  return next;
}
export function simulateNext(s: State): State {
  const m = allMatches(s).find((m) => !s.scores[m.id]);
  if (!m) return s;
  const seed = [...(m.id + m.home + m.away)].reduce(
    (a, c) => a + c.charCodeAt(0),
    0,
  );
  const home = 62 + (seed % 25),
    away = 60 + ((seed * 7) % 24);
  return changeScore(s, m.id, { home, away: away === home ? away + 1 : away });
}
export function restore(raw: string | null): State {
  if (!raw) return initialState();
  try {
    const v = JSON.parse(raw);
    if (
      v.version !== 1 ||
      !v.scores ||
      typeof v.scores !== "object" ||
      Array.isArray(v.scores)
    )
      throw Error();
    let s: State = {
      version: 1,
      scores: {},
      favorite: teams.some((t) => t.id === v.favorite) ? v.favorite : null,
    };
    for (const m of fixtures) {
      const score = v.scores[m.id];
      if (score) {
        if (!validScore(score)) throw Error();
        s.scores[m.id] = score;
      }
    }
    for (const id of ["s1", "s2", "f1"]) {
      if (v.scores[id]) s = changeScore(s, id, v.scores[id]);
    }
    return s;
  } catch {
    throw Error(
      "O progresso salvo não pôde ser lido. A demonstração inicial foi restaurada.",
    );
  }
}
