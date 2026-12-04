# Passarela Pop

Um jogo de moda original para navegador, feito com TypeScript, HTML, CSS e Three.js. Escolha um tema, monte o visual com peças, sapatos, acessórios e cabelo; gire o avatar no camarim, desfile na passarela 3D e receba nota e feedback local. Inspirado no gênero de jogos de moda competitivos, com identidade, catálogo e regras próprios.

## Executar

```bash
pnpm install
pnpm dev       # http://localhost:5173
pnpm build     # typecheck e bundle de produção
pnpm test      # testes das regras de pontuação
pnpm smoke     # teste automatizado do navegador, depois do build
```

## Estrutura

- `src/game/fashionData.ts`: temas, roupas, acessórios e categorias.
- `src/game/fashionRules.ts`: combinação do tema, nota, estrelas e feedback.
- `src/game/fashionScene.ts`: cenário Three.js, avatar GLB, roupas e animação de passarela.
- `src/main.ts`: montagem do look, tema da rodada e fluxo de desfile/resultado.
- `src/styles/main.css`: interface responsiva.
- `assets.lock.json`: registro de assets CDN; o runtime restaura os modelos cadastrados.

## Regras e privacidade

A nota é calculada localmente a partir da aderência das quatro categorias ao tema e da coerência entre peças. Não há login, placar online nem backend. O projeto é preparado para versionamento Git; a integração com repositório do usuário deve ser conectada separadamente.

## Licenças

Three.js (MIT); verifique as licenças das dependências com `pnpm licenses list` antes de redistribuições que exijam inventário de terceiros.
