import { LitElement, html, nothing, svg } from "lit";
import {
  teams,
  team,
  fixtures,
  initialState,
  standings,
  allMatches,
  playoffs,
  leagueComplete,
  champion,
  changeScore,
  simulateNext,
  restore,
  type State,
  type Match,
} from "./model";
import "./style.css";
const key = "prorroga-copa-1";
const labels: Record<string, string> = {
  inicio: "Central",
  jogos: "Jogos",
  tabela: "Classificação",
  equipes: "Equipes",
  regras: "Regulamento",
};
class TeamCrest extends LitElement {
  static properties = { tid: { type: String } };
  tid = "ferro";
  createRenderRoot() {
    return this;
  }
  render() {
    const t = team(this.tid) || teams[0];
    return html`<span
      class="crest"
      style=${`--team:${t.color}`}
      aria-hidden="true"
      >${svg`<svg viewBox="0 0 64 64" fill="none"><path d="M7 8h50v29L32 59 7 37Z" fill="currentColor"/><path d="M17 20h30M17 28h30M24 15v26M40 15v26M17 36h30" stroke="#141414" stroke-width="3"/></svg>`}<b
        >${t.short}</b
      ></span
    >`;
  }
}
customElements.define("team-crest", TeamCrest);
class ProrrogaApp extends LitElement {
  static properties = {
    state: { state: true },
    route: { state: true },
    query: { state: true },
    status: { state: true },
    filterTeam: { state: true },
    message: { state: true },
    editing: { state: true },
    formError: { state: true },
    mode: { state: true },
    storageIssue: { state: true },
  };
  state: State = initialState();
  route = location.hash.slice(1) || "inicio";
  query = "";
  status = "todos";
  filterTeam = "todos";
  message = "";
  editing: Match | null = null;
  formError = "";
  mode = false;
  storageIssue = "";
  private returnFocus: HTMLElement | null = null;
  createRenderRoot() {
    return this;
  }
  private onHash = async () => {
    this.route = location.hash.slice(1) || "inicio";
    this.query = "";
    this.status = "todos";
    this.filterTeam = "todos";
    await this.updateComplete;
    this.querySelector<HTMLElement>("main")?.focus();
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = `${labels[this.route] || "Equipe"} · Prorroga — Copa de Bairro`;
  };
  connectedCallback() {
    if (!this.hasUpdated) this.replaceChildren();
    super.connectedCallback();
    try {
      this.state = restore(localStorage.getItem(key));
    } catch (e) {
      this.storageIssue = (e as Error).message;
    }
    window.addEventListener("hashchange", this.onHash);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("hashchange", this.onHash);
  }
  private save(s: State, text: string) {
    this.state = s;
    this.message = text;
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      this.storageIssue =
        "Não foi possível salvar neste navegador. Você pode continuar nesta sessão.";
    }
  }
  private favorite(id: string) {
    this.save(
      { ...this.state, favorite: this.state.favorite === id ? null : id },
      this.state.favorite === id
        ? "Equipe removida dos favoritos."
        : `${team(id).name} é sua equipe favorita.`,
    );
  }
  private async openScore(m: Match) {
    this.returnFocus = document.activeElement as HTMLElement;
    this.editing = m;
    this.formError = "";
    await this.updateComplete;
    const form = this.querySelector<HTMLFormElement>("#score-dialog form")!;
    form.reset();
    (form.elements.namedItem("home") as HTMLInputElement).value = String(
      this.state.scores[m.id]?.home ?? "",
    );
    (form.elements.namedItem("away") as HTMLInputElement).value = String(
      this.state.scores[m.id]?.away ?? "",
    );
    this.querySelector<HTMLDialogElement>("#score-dialog")?.showModal();
  }
  private trapFocus(e: KeyboardEvent) {
    if (e.key !== "Tab") return;
    const dialog = e.currentTarget as HTMLDialogElement;
    const nodes = [
      ...dialog.querySelectorAll<HTMLElement>(
        "button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]",
      ),
    ];
    const first = nodes[0],
      last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
  private closeScore() {
    this.querySelector<HTMLDialogElement>("#score-dialog")?.close();
    this.returnFocus?.focus();
  }
  private submitScore(e: SubmitEvent) {
    e.preventDefault();
    if (!this.editing) return;
    const f = new FormData(e.target as HTMLFormElement);
    const h = String(f.get("home") || "").trim(),
      a = String(f.get("away") || "").trim();
    try {
      if (!h || !a) throw Error("Preencha os dois placares.");
      this.save(
        changeScore(this.state, this.editing.id, {
          home: Number(h),
          away: Number(a),
        }),
        "Placar salvo. Classificação e chave atualizadas.",
      );
      this.closeScore();
    } catch (err) {
      this.formError = (err as Error).message;
    }
  }
  private clearScore() {
    if (!this.editing) return;
    this.save(
      changeScore(this.state, this.editing.id, null),
      "Resultado removido. Confrontos dependentes foram recalculados.",
    );
    this.closeScore();
  }
  private simulate() {
    const next = simulateNext(this.state);
    this.save(
      next,
      champion(next)
        ? `${team(champion(next)!).name} venceu a Copa de Bairro!`
        : "Próximo jogo simulado. Veja a tabela e a chave atualizadas.",
    );
  }
  private async reset() {
    this.returnFocus = document.activeElement as HTMLElement;
    await this.updateComplete;
    this.querySelector<HTMLDialogElement>("#reset-dialog")?.showModal();
  }
  private resetYes() {
    this.save(
      initialState(),
      "Demonstração restaurada. Quatro jogos já disputados, cinco para decidir a taça.",
    );
    this.querySelector<HTMLDialogElement>("#reset-dialog")?.close();
    this.returnFocus?.focus();
  }
  private matchRow(m: Match) {
    const s = this.state.scores[m.id];
    return html`<article class="match-row ${s ? "finished" : ""}">
      <div class="match-meta">
        <span
          >${m.phase === "league" ? `RODADA 0${m.round}` : m.phase === "semi" ? "SEMIFINAL" : "FINAL"}</span
        ><strong>${m.day}</strong><small>${m.time} · ${m.court}</small>
      </div>
      <div class="match-teams">
        <a href=${`#equipe/${m.home}`}
          ><team-crest tid=${m.home}></team-crest
          ><span>${team(m.home).name}</span></a
        ><strong
          class="small-score"
          aria-label=${s ? `${s.home} a ${s.away}` : "Ainda não disputado"}
          >${s ? html`${s.home}<i>:</i>${s.away}` : html`<span class="versus">×</span>`}</strong
        ><a href=${`#equipe/${m.away}`}
          ><span>${team(m.away).name}</span
          ><team-crest tid=${m.away}></team-crest
        ></a>
      </div>
      <div class="match-action">
        <span class="pill ${s ? "muted" : ""}"
          >${s ? "Encerrado" : "Agendado"}</span
        >${this.mode ? html`<button class="text-btn" @click=${() => this.openScore(m)} aria-label=${`${s ? "Editar" : "Anotar"} placar: ${team(m.home).name} e ${team(m.away).name}`}>${s ? "Editar" : "Anotar"} ↗</button>` : nothing}
      </div>
    </article>`;
  }
  private table(compact = false) {
    return html`${compact ? nothing : html`<p class="table-hint">Deslize a tabela para ver todas as estatísticas →</p>`}
      <div
        class="table-scroll"
        tabindex="0"
        role="region"
        aria-label="Classificação do campeonato; role para ver todas as colunas"
      >
        <table class=${compact ? "compact-table" : "full-table"}>
          <caption class="sr-only">
            Classificação da fase de grupos. Desempate por saldo, pontos feitos
            e identificador da equipe.
          </caption>
          <thead>
            <tr>
              <th scope="col">POS / EQUIPE</th>
              <th scope="col"><abbr title="Jogos">J</abbr></th>
              <th scope="col"><abbr title="Vitórias">V</abbr></th>
              <th scope="col"><abbr title="Derrotas">D</abbr></th>
              ${
                compact
                  ? nothing
                  : html`<th scope="col">
                        <abbr title="Pontos feitos">PF</abbr>
                      </th>
                      <th scope="col">
                        <abbr title="Pontos sofridos">PS</abbr>
                      </th>`
              }
              <th scope="col">SALDO</th>
            </tr>
          </thead>
          <tbody>
            ${standings(this.state).map(
              (t, i) =>
                html`<tr
                  class=${this.state.favorite === t.id ? "favorite-row" : ""}
                >
                  <th scope="row">
                    <a href=${`#equipe/${t.id}`}
                      ><span class="rank">0${i + 1}</span
                      ><team-crest tid=${t.id}></team-crest
                      ><span
                        >${t.name}${this.state.favorite === t.id ? html`<small> ★ sua equipe</small>` : nothing}</span
                      ></a
                    >
                  </th>
                  <td>${t.played}</td>
                  <td class="wins">${t.wins}</td>
                  <td>${t.losses}</td>
                  ${
                    compact
                      ? nothing
                      : html`<td>${t.pf}</td>
                          <td>${t.pa}</td>`
                  }
                  <td>${t.diff > 0 ? "+" : ""}${t.diff}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </div>`;
  }
  private bracket() {
    const ms = playoffs(this.state),
      win = champion(this.state);
    return html`<div class="bracket">
      <div class="bracket-column">
        <h3>01 / SEMIFINAIS</h3>
        ${["s1", "s2"].map((id, i) => {
          const m = ms.find((m) => m.id === id),
            s = this.state.scores[id];
          return html`<div class="bracket-game">
            <small>28 NOV · ${i === 0 ? "16" : "18"}:00</small>${
              m
                ? html`<a href=${`#equipe/${m.home}`}
                      ><span>${team(m.home).name}</span
                      ><b>${s?.home ?? "—"}</b></a
                    ><a href=${`#equipe/${m.away}`}
                      ><span>${team(m.away).name}</span
                      ><b>${s?.away ?? "—"}</b></a
                    >${this.mode ? html`<button class="text-btn" aria-label=${`Resultado: ${team(m.home).name} e ${team(m.away).name}`} @click=${() => this.openScore(m)}>${s ? "Editar resultado" : "Anotar resultado"} ↗</button>` : nothing}`
                : html`<p>
                      ${i === 0 ? "1º colocado × 4º colocado" : "2º colocado × 3º colocado"}
                    </p>
                    <span class="locked">Aguardando fase de grupos</span>`
            }
          </div>`;
        })}
      </div>
      <div class="bracket-column final">
        <h3>02 / A FINAL</h3>
        <div class="bracket-game">
          ${(() => {
            const m = ms.find((m) => m.id === "f1"),
              s = this.state.scores.f1;
            return html`<small>05 DEZ · 18:00</small>${
                m
                  ? html`<a href=${`#equipe/${m.home}`}
                        ><span>${team(m.home).name}</span
                        ><b>${s?.home ?? "—"}</b></a
                      ><a href=${`#equipe/${m.away}`}
                        ><span>${team(m.away).name}</span
                        ><b>${s?.away ?? "—"}</b></a
                      >${this.mode ? html`<button class="text-btn" aria-label=${`Resultado: ${team(m.home).name} e ${team(m.away).name}`} @click=${() => this.openScore(m)}>${s ? "Editar resultado" : "Anotar resultado"} ↗</button>` : nothing}`
                  : html`<p>Vencedor SF1 × Vencedor SF2</p>
                      <span class="locked">Aguardando semifinais</span>`
              }`;
          })()}
        </div>
      </div>
      <div class="champion">
        <span class="trophy" aria-hidden="true">✳</span
        ><small>COPA DE BAIRRO</small>
        <h3>${win ? team(win).name : "A RUA TEM UM NOVO NOME."}</h3>
        <span>${win ? "CAMPEÃO DA EDIÇÃO 01" : "QUEM LEVA A TAÇA?"}</span>
      </div>
    </div>`;
  }
  private home() {
    const last =
      [...fixtures].reverse().find((m) => this.state.scores[m.id]) ||
      fixtures[0];
    const win = champion(this.state);
    const highlight = win
      ? playoffs(this.state).find((m) => m.phase === "final")!
      : last;
    const s = this.state.scores[highlight.id];
    return html`<section class="broadcast" aria-labelledby="headline">
        <div class="broadcast-top">
          <span><b class="dot"></b> COPA DE BAIRRO / EDIÇÃO 01</span
          ><span>QUATRO EQUIPES. UMA TAÇA.</span>
        </div>
        <div class="hero-title">
          <h1 id="headline">O JOGO É<br /><em>DA RUA.</em></h1>
          <div class="hero-note">
            <span class="orbit" aria-hidden="true">↗</span>
            <p>O bairro entra em quadra.<br />A história fica no placar.</p>
            <a href="#jogos"
              >Acompanhe a copa <span aria-hidden="true">↓</span></a
            >
          </div>
        </div>
        <div class="scoreboard">
          <div class="score-label">
            ${win ? "A GRANDE FINAL" : s ? "ÚLTIMO APITO" : "PRÓXIMO ENCONTRO"}<span
              >${highlight.day} · ${highlight.court}</span
            >
          </div>
          <div class="score-body">
            <a href=${`#equipe/${highlight.home}`}
              ><team-crest tid=${highlight.home}></team-crest
              ><strong>${team(highlight.home).name}</strong></a
            >
            <div class="big-score">
              <b>${s?.home ?? "—"}</b><i>:</i><b>${s?.away ?? "—"}</b
              ><span>${s ? "ENCERRADO" : "AGENDADO"}</span>
            </div>
            <a href=${`#equipe/${highlight.away}`}
              ><team-crest tid=${highlight.away}></team-crest
              ><strong>${team(highlight.away).name}</strong></a
            >
          </div>
        </div>
        <div class="broadcast-bottom">
          <span>SEM ARQUIBANCADA VAZIA.</span
          ><span>BASQUETE / COMUNIDADE / RESPEITO</span
          ><span aria-hidden="true">✳</span>
        </div>
      </section>
      <section class="section">
        <div class="section-head">
          <div>
            <p class="eyebrow">01 / CORRIDA PELA TAÇA</p>
            <h2>Quem manda no jogo.</h2>
          </div>
          <a class="text-link" href="#tabela">Tabela completa ↗</a>
        </div>
        ${this.table(true)}
      </section>
      <section class="section">
        <div class="section-head">
          <div>
            <p class="eyebrow">02 / O PRÓXIMO ENCONTRO</p>
            <h2>
              ${allMatches(this.state).some((m) => !this.state.scores[m.id]) ? "Tem jogo na agenda." : "A taça encontrou uma casa."}
            </h2>
          </div>
          <a class="text-link" href="#jogos">Todos os confrontos ↗</a>
        </div>
        ${allMatches(this.state)
          .filter((m) => !this.state.scores[m.id])
          .slice(0, 2)
          .map((m) =>
            this.matchRow(m),
          )}${champion(this.state) ? html`<p class="champion-note">${team(champion(this.state)!).name} é campeão. Ative a prancheta para explorar outros resultados.</p>` : nothing}
      </section>`;
  }
  private games() {
    const matches = allMatches(this.state).filter((m) => {
      const s = !!this.state.scores[m.id];
      return (
        (this.status === "todos" || (this.status === "encerrados" ? s : !s)) &&
        (this.filterTeam === "todos" ||
          m.home === this.filterTeam ||
          m.away === this.filterTeam) &&
        `${team(m.home).name} ${team(m.away).name} ${m.court}`
          .toLocaleLowerCase("pt-BR")
          .includes(this.query.toLocaleLowerCase("pt-BR"))
      );
    });
    return html`<section class="section page-section">
      <p class="eyebrow">CALENDÁRIO / NOVEMBRO — DEZEMBRO 2026</p>
      <h1 class="page-title">CADA JOGO<br />CONTA.</h1>
      <p class="intro">
        Seis encontros na fase de grupos. Dois nas semifinais. Um para ficar na
        memória.
      </p>
      <div class="filters">
        <label
          >Buscar confronto<input
            type="search"
            placeholder="Equipe ou quadra"
            .value=${this.query}
            @input=${(e: Event) => (this.query = (e.target as HTMLInputElement).value)} /></label
        ><label
          >Status<select
            .value=${this.status}
            @change=${(e: Event) => (this.status = (e.target as HTMLSelectElement).value)}
          >
            <option value="todos">Todos os jogos</option>
            <option value="agendados">Agendados</option>
            <option value="encerrados">Encerrados</option>
          </select></label
        ><label
          >Equipe<select
            .value=${this.filterTeam}
            @change=${(e: Event) => (this.filterTeam = (e.target as HTMLSelectElement).value)}
          >
            <option value="todos">Todas as equipes</option>
            ${teams.map((t) => html`<option value=${t.id}>${t.name}</option>`)}
          </select></label
        >
      </div>
      <p class="result-count" role="status">
        ${matches.length} confronto${matches.length === 1 ? "" : "s"}
        encontrado${matches.length === 1 ? "" : "s"}
      </p>
      ${
        matches.length
          ? matches.map((m) => this.matchRow(m))
          : html`<div class="empty">
              <h2>Nenhum jogo por aqui.</h2>
              <p>Tente outra equipe, quadra ou status.</p>
              <button
                @click=${() => {
                  this.query = "";
                  this.status = "todos";
                  this.filterTeam = "todos";
                }}
              >
                Limpar filtros
              </button>
            </div>`
      }
      <div class="notice">
        As semifinais aparecem depois dos seis jogos da fase de grupos. A final
        é definida após as duas semifinais.
      </div>
    </section>`;
  }
  private ranking() {
    return html`<section class="section page-section">
      <p class="eyebrow">DA PRIMEIRA CESTA AO ÚLTIMO APITO</p>
      <h1 class="page-title">O CAMINHO<br />DA TAÇA.</h1>
      <div class="section-head">
        <h2>Fase de grupos</h2>
        <span class="pill"
          >${fixtures.filter((m) => this.state.scores[m.id]).length} / 6
          jogos</span
        >
      </div>
      ${this.table()}
      <p class="table-note">
        V: vitórias · D: derrotas · PF: pontos feitos · PS: pontos sofridos.
        Ordem: vitórias, saldo, pontos feitos e identificador. Todos avançam; a
        posição define a chave.
      </p>
      <div class="section-head spaced">
        <h2>Mata-mata</h2>
        <a class="text-link" href="#regras">Como funciona ↗</a>
      </div>
      ${this.bracket()}
    </section>`;
  }
  private squad(id: string) {
    const t = teams.find((t) => t.id === id);
    if (!t) return this.notFound();
    const row = standings(this.state).find((t) => t.id === id)!;
    return html`<section class="section page-section">
      <a class="text-link" href="#equipes">← Todas as equipes</a>
      <div class="team-hero" style=${`--team:${t.color}`}>
        <team-crest tid=${id}></team-crest>
        <div>
          <p class="eyebrow">
            ${t.district.toUpperCase()} / DESDE ${t.founded}
          </p>
          <h1>${t.name}</h1>
          <p>${t.motto}</p>
          <button
            class="favorite-btn"
            aria-pressed=${this.state.favorite === id}
            @click=${() => this.favorite(id)}
          >
            ${this.state.favorite === id ? "★ Sua equipe favorita" : "☆ Favoritar equipe"}
          </button>
        </div>
      </div>
      <div class="team-stats">
        <div><strong>${row.played}</strong><span>JOGOS</span></div>
        <div><strong>${row.wins}</strong><span>VITÓRIAS</span></div>
        <div><strong>${row.pf}</strong><span>PONTOS FEITOS</span></div>
        <div>
          <strong>${row.diff > 0 ? "+" : ""}${row.diff}</strong
          ><span>SALDO</span>
        </div>
      </div>
      <h2 class="spaced">Quem veste a camisa.</h2>
      <ol class="roster">
        ${t.roster.map((name, i) => html`<li><span class="jersey">${[4, 7, 10, 12, 21, 33][i]}</span><span>${name}</span><small>${["ARMADOR", "ALA-ARMADOR", "ALA", "ALA-PIVÔ", "PIVÔ", "SEXTO JOGADOR"][i]}</small></li>`)}
      </ol>
      <h2 class="spaced">Os encontros da equipe.</h2>
      ${allMatches(this.state)
        .filter((m) => m.home === id || m.away === id)
        .map((m) => this.matchRow(m))}
    </section>`;
  }
  private squads() {
    return html`<section class="section page-section">
      <p class="eyebrow">QUATRO BAIRROS / A MESMA PAIXÃO</p>
      <h1 class="page-title">ESCOLHA<br />SEU LADO.</h1>
      <p class="intro">
        Camisas diferentes. A mesma vontade de ficar mais um pouco em quadra.
      </p>
      <div class="team-list">
        ${teams.map(
          (t, i) =>
            html`<article class="team-banner" style=${`--team:${t.color}`}>
              <span class="team-index">0${i + 1}</span
              ><team-crest tid=${t.id}></team-crest
              ><a href=${`#equipe/${t.id}`}
                ><small>${t.district}</small>
                <h2>${t.name} <span aria-hidden="true">↗</span></h2>
                <p>${t.motto}</p></a
              ><button
                class="star-btn"
                aria-label=${`${this.state.favorite === t.id ? "Remover favorito" : "Favoritar"} ${t.name}`}
                aria-pressed=${this.state.favorite === t.id}
                @click=${() => this.favorite(t.id)}
              >
                ${this.state.favorite === t.id ? "★" : "☆"}
              </button>
            </article>`,
        )}
      </div>
    </section>`;
  }
  private rules() {
    return html`<section class="section page-section rules">
      <p class="eyebrow">COMBINADO É COMBINADO</p>
      <h1 class="page-title">BOM JOGO.<br />DENTRO E FORA.</h1>
      <p class="intro">
        Um regulamento próprio e simplificado para esta copa fictícia. Os
        resultados e participantes são demonstrativos.
      </p>
      <div class="rule-row">
        <span>01</span>
        <div>
          <h2>Todo mundo se encontra.</h2>
          <p>
            Quatro equipes se enfrentam uma vez. São três rodadas com dois jogos
            cada. Todos avançam às semifinais: 1º × 4º e 2º × 3º.
          </p>
        </div>
      </div>
      <div class="rule-row">
        <span>02</span>
        <div>
          <h2>Vitória vem primeiro.</h2>
          <p>
            A classificação considera vitórias, saldo de pontos e pontos feitos,
            nesta ordem. Persistindo o empate, o identificador da equipe em
            ordem alfabética define a posição. Sem confrontos diretos ou
            critérios ocultos.
          </p>
        </div>
      </div>
      <div class="rule-row">
        <span>03</span>
        <div>
          <h2>Não termina empatado.</h2>
          <p>
            O placar representa o resultado final, incluindo eventuais
            prorrogações. Aceita números inteiros entre 0 e 250 e exige uma
            equipe vencedora.
          </p>
        </div>
      </div>
      <div class="rule-row">
        <span>04</span>
        <div>
          <h2>Você cuida da prancheta.</h2>
          <p>
            Ative o modo prancheta para anotar, editar ou remover resultados. A
            classificação é recalculada imediatamente. Se os participantes de um
            confronto futuro mudarem, seu resultado é apagado para manter a
            chave coerente.
          </p>
        </div>
      </div>
      <div class="rule-row">
        <span>05</span>
        <div>
          <h2>Só fica neste navegador.</h2>
          <p>
            Placar e equipe favorita são salvos localmente. Não há conta, envio
            de dados ou partida ao vivo. Simular próximo jogo usa resultados
            fictícios. Restaurar demonstração volta aos quatro placares iniciais
            e remove o favorito.
          </p>
        </div>
      </div>
      <button @click=${() => this.reset()}>Restaurar demonstração ↺</button>
    </section>`;
  }
  private notFound() {
    return html`<section class="section page-section empty">
      <h1>Essa quadra não existe.</h1>
      <p>Encontre o caminho de volta para a copa.</p>
      <a class="button" href="#inicio">Ir para a central</a>
    </section>`;
  }
  render() {
    const complete = allMatches(this.state).filter(
      (m) => this.state.scores[m.id],
    ).length;
    return html`<a
        class="skip"
        href="#conteudo"
        @click=${(e: Event) => {
          e.preventDefault();
          this.querySelector<HTMLElement>("main")?.focus();
        }}
        >Pular para o conteúdo</a
      >
      <header class="site-header">
        <a href="#inicio" class="brand" aria-label="Prorroga, central da copa"
          ><span class="brand-symbol" aria-hidden="true">↗</span>PRORROGA<span
            class="brand-period"
            >.</span
          ></a
        ><span class="header-edition"
          >COPA DE BAIRRO<br /><b>EDIÇÃO 01 / 2026</b></span
        ><button
          class="mode-btn"
          aria-pressed=${this.mode}
          @click=${() => {
            this.mode = !this.mode;
            this.message = this.mode
              ? "Prancheta ativada. Agora você pode editar placares."
              : "Modo de leitura ativado.";
          }}
        >
          ${this.mode ? "✓" : "＋"} Prancheta
          <span>${this.mode ? "ATIVA" : "OFF"}</span>
        </button>
      </header>
      <nav class="main-nav" aria-label="Principal">
        ${Object.entries(labels).map(([id, label]) => html`<a href=${`#${id}`} aria-current=${this.route === id ? "page" : nothing}>${label}</a>`)}<span
          class="demo-tag"
          >DADOS FICTÍCIOS</span
        >
      </nav>
      ${this.storageIssue ? html`<p class="storage-warning" role="alert">${this.storageIssue}</p>` : nothing}${
        this.mode
          ? html`<aside
              class="control-desk"
              aria-label="Controles da demonstração"
            >
              <div>
                <b>VOCÊ COMANDA O PLACAR.</b
                ><span
                  >${complete} de 9 jogos encerrados · alterações só neste
                  navegador</span
                >
              </div>
              <button
                ?disabled=${!!champion(this.state)}
                @click=${() => this.simulate()}
              >
                Simular próximo jogo ↗</button
              ><button class="ghost" @click=${() => this.reset()}>
                Restaurar
              </button>
            </aside>`
          : nothing
      }
      <p class="sr-only" role="status" aria-live="polite">${this.message}</p>
      ${this.message ? html`<div class="feedback"><span>${this.message}</span><button aria-label="Fechar aviso" @click=${() => (this.message = "")}>×</button></div>` : nothing}
      <main id="conteudo" tabindex="-1">
        ${this.route === "inicio" ? this.home() : this.route === "jogos" ? this.games() : this.route === "tabela" ? this.ranking() : this.route === "equipes" ? this.squads() : this.route === "regras" ? this.rules() : this.route.startsWith("equipe/") ? this.squad(this.route.split("/")[1]) : this.notFound()}
      </main>
      <footer>
        <a href="#inicio" class="footer-brand">PRORROGA.</a>
        <p>O bairro entra em quadra.<br />Uma experiência de Gustavo Paz.</p>
        <div>
          <span>CAMPEONATO FICTÍCIO · SEM PARTIDAS AO VIVO</span
          ><a href="https://github.com/gustapaz/prorroga">Código no GitHub ↗</a>
        </div>
      </footer>
      <dialog
        @keydown=${(e: KeyboardEvent) => this.trapFocus(e)}
        id="score-dialog"
        aria-labelledby="score-title"
        @cancel=${() => this.returnFocus?.focus()}
      >
        <form @submit=${(e: SubmitEvent) => this.submitScore(e)}>
          <div class="dialog-top">
            <span class="eyebrow">MODO PRANCHETA / RESULTADO FINAL</span
            ><button
              type="button"
              class="close"
              aria-label="Fechar placar"
              @click=${() => this.closeScore()}
            >
              ×
            </button>
          </div>
          <h2 id="score-title">Quem levou a melhor?</h2>
          <p>Inclua a prorrogação. Não vale empate.</p>
          ${
            this.editing
              ? html`<div class="score-fields">
                  <label
                    >${team(this.editing.home).name}<input
                      autofocus
                      name="home"
                      type="number"
                      min="0"
                      max="250"
                      step="1"
                      required
                      .value=${String(this.state.scores[this.editing.id]?.home ?? "")} /></label
                  ><span aria-hidden="true">:</span
                  ><label
                    >${team(this.editing.away).name}<input
                      name="away"
                      type="number"
                      min="0"
                      max="250"
                      step="1"
                      required
                      .value=${String(this.state.scores[this.editing.id]?.away ?? "")}
                  /></label>
                </div>`
              : nothing
          }
          <p class="form-error" role="alert">${this.formError}</p>
          <p class="dialog-note">
            Mudar o vencedor pode apagar resultados de confrontos que dependem
            dele.
          </p>
          <div class="dialog-actions">
            <button type="submit">Salvar placar ↗</button
            >${this.editing && this.state.scores[this.editing.id] ? html`<button type="button" class="ghost" @click=${() => this.clearScore()}>Remover resultado</button>` : nothing}
          </div>
        </form>
      </dialog>
      <dialog
        @keydown=${(e: KeyboardEvent) => this.trapFocus(e)}
        id="reset-dialog"
        aria-labelledby="reset-title"
      >
        <h2 id="reset-title">Voltar ao primeiro apito?</h2>
        <p>
          Seus resultados e favorito serão substituídos pelos dados iniciais
          desta demonstração.
        </p>
        <div class="dialog-actions">
          <button @click=${() => this.resetYes()}>Restaurar demonstração</button
          ><button
            class="ghost"
            @click=${() => {
              this.querySelector<HTMLDialogElement>("#reset-dialog")?.close();
              this.returnFocus?.focus();
            }}
          >
            Cancelar
          </button>
        </div>
      </dialog>`;
  }
}
customElements.define("prorroga-app", ProrrogaApp);
