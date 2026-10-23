# Validação

## Automatizada

Oito testes de domínio aprovados em Node.js. Cobrem classificação e conservação dos pontos, validação do resultado, bloqueio de fases, campeonato completo determinístico, edição de semifinal, remoção de jogo de grupos, restauração e desempate sem partidas.

`npm run build` executa TypeScript em modo estrito e Vite. Fontes, favicon e scripts usam o prefixo /prorroga/. `npm audit` sem vulnerabilidades no conjunto instalado na data da entrega.

## Navegador

- Edição de placar, erro de empate e salvamento válido.
- Busca sem resultados e limpeza; filtros combinados de equipe e status.
- Simulação até o campeão, classificação e desbloqueio das etapas.
- Favorito e resultados preservados após recarregar.
- Restauração com confirmação e Escape; foco do formulário.
- Rotas principais em 320 e 390 px, sem overflow horizontal da página. A tabela completa possui rolagem própria intencional.
- Revisão visual desktop, tablet e celular, incluindo placar, chave e equipe.

Nenhuma nota de Lighthouse ou auditoria integral de tecnologia assistiva é declarada. O projeto usa renderização do cliente, e o armazenamento pode ser bloqueado pelo navegador; nesse caso, uma mensagem informa que os dados permanecem apenas na sessão.
