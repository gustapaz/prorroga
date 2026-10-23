import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  standings,
  fixtures,
  changeScore,
  playoffs,
  allMatches,
  simulateNext,
  champion,
  restore,
  validScore,
  type State,
} from "../src/model";
function completed() {
  let s = initialState();
  while (!champion(s)) s = simulateNext(s);
  return s;
}
test("classificação inicial usa vitórias, saldo e pontos corretos", () => {
  const rows = standings(initialState());
  assert.deepEqual(
    rows.map((t) => t.id),
    ["ferro", "vertice", "onda", "concreto"],
  );
  assert.deepEqual(
    rows.map((t) => [t.wins, t.losses, t.diff]),
    [
      [2, 0, 11],
      [1, 1, 11],
      [1, 1, -1],
      [0, 2, -21],
    ],
  );
  assert.equal(
    rows.reduce((a, t) => a + t.pf, 0),
    rows.reduce((a, t) => a + t.pa, 0),
  );
});
test("placares rejeitam empate, decimais, negativos e valores fora do limite", () => {
  for (const v of [
    { home: 2, away: 2 },
    { home: -1, away: 3 },
    { home: 3.5, away: 2 },
    { home: 251, away: 2 },
    { home: NaN, away: 2 },
    { home: "4", away: 2 },
  ])
    assert.equal(validScore(v), false);
  assert.throws(() => changeScore(initialState(), "j1", { home: 0, away: 0 }));
  assert.equal(validScore({ home: 0, away: 1 }), true);
});
test("semifinais só liberam ao concluir os seis jogos", () => {
  let s = initialState();
  assert.equal(playoffs(s).length, 0);
  assert.throws(() => changeScore(s, "s1", { home: 80, away: 72 }));
  s = simulateNext(s);
  assert.equal(playoffs(s).length, 0);
  s = simulateNext(s);
  assert.equal(playoffs(s).length, 2);
  const t = standings(s),
    p = playoffs(s);
  assert.deepEqual(
    [p[0].home, p[0].away, p[1].home, p[1].away],
    [t[0].id, t[3].id, t[1].id, t[2].id],
  );
});
test("simulação completa determinística gera nove jogos e campeão", () => {
  const a = completed(),
    b = completed();
  assert.deepEqual(a, b);
  assert.equal(allMatches(a).length, 9);
  assert.equal(Object.keys(a.scores).length, 9);
  assert.ok(champion(a));
  assert.equal(simulateNext(a), a);
});
test("trocar vencedor da semifinal limpa final; ajustar pontos preserva resultado coerente", () => {
  const s = completed(),
    old = s.scores.s1;
  const same = changeScore(s, "s1", { home: old.home + 1, away: old.away + 1 });
  assert.deepEqual(same.scores.f1, s.scores.f1);
  const changed = changeScore(s, "s1", { home: old.away, away: old.home });
  assert.equal(changed.scores.f1, undefined);
  assert.deepEqual(changed.scores.s2, s.scores.s2);
  assert.ok(playoffs(changed).find((m) => m.id === "f1"));
  assert.deepEqual(s.scores.s1, old);
});
test("remover jogo da fase de grupos apaga mata-mata dependente", () => {
  const s = changeScore(completed(), "j1", null);
  assert.equal(playoffs(s).length, 0);
  assert.equal(s.scores.s1, undefined);
  assert.equal(s.scores.s2, undefined);
  assert.equal(s.scores.f1, undefined);
});
test("restauração valida dados e preserva favorito e progresso completo", () => {
  const s = { ...completed(), favorite: "onda" };
  assert.deepEqual(restore(JSON.stringify(s)), s);
  assert.throws(() => restore("{"));
  assert.throws(() =>
    restore(
      JSON.stringify({ version: 1, scores: { j1: { home: 7, away: 7 } } }),
    ),
  );
  assert.throws(() =>
    restore(
      JSON.stringify({ version: 1, scores: { s1: { home: 70, away: 50 } } }),
    ),
  );
  assert.equal(
    restore(JSON.stringify({ ...s, favorite: "inexistente" })).favorite,
    null,
  );
  assert.deepEqual(restore(null), initialState());
});
test("estado sem resultados é válido e classificação tem desempate estável", () => {
  const s: State = { version: 1, scores: {}, favorite: null };
  assert.equal(
    standings(s).every((t) => t.played === 0),
    true,
  );
  assert.deepEqual(
    standings(s).map((t) => t.id),
    ["concreto", "ferro", "onda", "vertice"],
  );
  assert.deepEqual(restore(JSON.stringify(s)), s);
  assert.equal(fixtures.length, 6);
});
