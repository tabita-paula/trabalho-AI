# Passarela Pop

Esta versão é uma **prévia visual estática e não jogável** de Passarela Pop. Ela apresenta o conceito de uma experiência original de moda e desfile, com um exemplo de tema, categorias de look e arte de passarela. Os elementos da tela não são controles e não respondem a cliques.

## Executar

```bash
pnpm install --frozen-lockfile
pnpm dev       # preview local do conteúdo estático
pnpm build     # gera dist/ para hospedagem estática
pnpm test      # testes existentes de código e configuração
pnpm smoke     # smoke test HTTP dos arquivos estáticos, sem navegador
```

## Arquivos principais

- `index.html`: página demonstrativa sem módulo de jogo ou controles.
- `src/styles/static-preview.css`: layout responsivo da prévia.
- `assets/share/og.png`: arte original usada na ilustração da passarela e no compartilhamento.
- `src/main.ts` e `src/game/`: código da experiência jogável anterior, mantido no projeto, mas não carregado pela página estática.
- `assets.lock.json`: registro dos modelos e imagens gerenciados do projeto.

O projeto não usa login, backend nem serviços online. O build produz os metadados de compartilhamento em `dist/`.
