# Prorroga

Uma central de campeonato de basquete de bairro: placares, equipes, classificação e mata-mata em uma experiência totalmente local.

**[Abrir demonstração](https://gustapaz.github.io/prorroga/)** · [Repositório](https://github.com/gustapaz/prorroga)

![Central da Copa de Bairro](docs/prorroga.jpg)

## O que funciona

- Quatro equipes fictícias, seis jogos de grupos, duas semifinais e uma final.
- Calendário com busca, filtro por equipe e status; perfis com elencos e estatísticas.
- Classificação calculada por vitórias, saldo e pontos feitos, com desempate estável documentado.
- Prancheta para anotar, editar ou remover resultados, com validação de placar e simulação do próximo jogo.
- Chave dependente dos resultados: mudanças de participantes limpam placares futuros incompatíveis.
- Equipe favorita, resultados persistidos neste navegador e restauração da demonstração com confirmação.
- Navegação por teclado, HTML semântico, modais nativos com foco, avisos de estado, layout responsivo e movimento reduzido.

## Stack

Lit 3, TypeScript 7 e Vite 8. Web Components em Light DOM, sem framework de servidor. Fontes Anton e Inter distribuídas localmente. Escudos e marca construídos em SVG/CSS; sem banco de imagens ou chamadas a serviços externos.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Node.js 24. Desenvolvimento e preview em http://127.0.0.1:5185/prorroga/. O build gera `dist/`, publicado pelo GitHub Actions no GitHub Pages. Rotas por hash permitem recarregar páginas internas na hospedagem estática.

## Direção visual

Um placar de transmissão esportiva encontra a sinalização de rua: preto, rosa, numerais grandes, escudos geométricos, faixas de confrontos, tabela densa e chave conectada. O conteúdo muda de ritmo entre abertura, listas e mata-mata. Não reutiliza o tabuleiro de Quadra, a galeria Acervo ou o sequenciador Pulso. Detalhes em [docs/design.md](docs/design.md).

## Dados e privacidade

Campeonato, atletas, bairros, datas e resultados são fictícios. Não há partida ao vivo, login, backend, API, banco, análise de visitantes ou pagamentos. A simulação é determinística. O localStorage guarda somente placares e equipe favorita; limpar o armazenamento remove o progresso. A prancheta é um modo demonstrativo, sem autenticação. Todos os recursos e hospedagem são gratuitos, sem cartão ou faturamento.

## Validação

Oito testes de domínio: classificação, pontuação inválida, abertura das fases, simulação completa, dependências da chave, exclusão de resultado, restauração e estado sem jogos. TypeScript e build de produção aprovados. Revisão de navegador cobre edição, empate, busca vazia, filtros, favorito, campeão, reload, reset, teclado e telas de 320 a 1280 px. Veja [docs/validacao.md](docs/validacao.md).

A aplicação é renderizada no cliente, com metadados e introdução HTML, e não promete indexação independente de cada rota. A tabela completa mantém rolagem horizontal identificada em telas estreitas. Nenhuma nota Lighthouse ou conformidade integral com leitores de tela foi presumida.

## Licenças

Código MIT. Anton e Inter sob SIL Open Font License, textos em `docs/LICENSE-*.txt`. Dependências conservam suas próprias licenças.
