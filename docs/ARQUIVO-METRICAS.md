# Arquivo: Métricas dos cultos (fora do app desde 30/11/2026)

As Métricas foram **retiradas do app** a pedido do master, porque não serão usadas por enquanto.
Nada foi perdido: o código está guardado no GitHub e o banco de dados continua intacto.

## Onde está guardado

- **Código completo**: branch **`arquivo/metricas`** no GitHub (`levelflowcrm/escala-voluntarios`),
  no commit `ea40eec` (estado do app em 30/11/2026, com as métricas funcionando).
  Não apague esse branch.
- **Banco de dados (Supabase)**: tabelas, funções e dados **continuam lá**. Nenhuma migração foi
  desfeita, então as contagens já lançadas estão preservadas.

## O que as Métricas faziam

- **Painel** (`/metricas`): público presente (cadeiras − vazias da Nave e da Galeria), online
  (YouTube), visitantes, "Sim pra Jesus", voluntários (contagem manual por área e automática pelo
  "Cheguei") e estacionamento, com médias, comparação com o período anterior e gráficos.
- **Lançamento por culto** (`/metricas/[evento]`): formulário da contagem de cada culto oficial.
- **Relatório em PDF por WhatsApp** com análise de IA (Claude), comparando o dia, os últimos 90 dias
  e 12 meses; lista de **destinatários** (`/metricas/destinatarios`).
- Só **cultos oficiais** (eventos de cultos fixos: quarta, domingo manhã e noite).
- Quem via e lançava: **administradores** (`pode_ver_metricas()`).

## Arquivos removidos do app (estão no branch `arquivo/metricas`)

| Arquivo | Para que servia |
|---|---|
| `src/app/metricas/page.tsx`, `graficos.tsx`, `acoes.ts` | Painel e gráficos |
| `src/app/metricas/[evento]/page.tsx`, `formulario.tsx` | Lançamento da contagem |
| `src/app/metricas/relatorio-acoes.ts` | Gera o PDF e envia por WhatsApp |
| `src/app/metricas/destinatarios/page.tsx`, `acoes.ts` | Quem recebe o relatório |
| `src/lib/metricas.ts`, `metricas-dados.ts` (+ `metricas.test.ts`) | Cálculos e leitura dos dados |
| `src/lib/relatorio-metricas.ts` (+ teste), `relatorio-pdf.ts`, `relatorio-ia.ts`, `relatorio-envio.ts` | Relatório, PDF, análise com IA e envio |
| Cartão "📊 … Ver métricas dos cultos" em `src/app/tela-inicio.tsx` e a consulta `pode_ver_metricas` em `src/app/page.tsx` | Atalho na tela inicial |

## O que continua no banco (não precisa recriar)

- Migrações `20261119000045_metricas_dos_cultos.sql`, `20261126000059_relatorio_de_metricas.sql`
  e `20261129000061_metricas_so_cultos_oficiais.sql` (com os testes `supabase/tests/metricas_*.sql`).
- Tabelas: `areas_contagem`, `metricas_config`, `metricas_evento`, `metricas_areas`,
  `metricas_destinatarios`, `metricas_relatorios`.
- Funções: `pode_ver_metricas()`, `salvar_metricas()`, `metricas_auto()`, `culto_oficial()` e o gatilho
  que só aceita contagem em culto oficial.

## Configurações usadas (Vercel)

- `ANTHROPIC_API_KEY`: análise do relatório com IA.
- `UAZAPI_URL` e `UAZAPI_TOKEN`: envio do PDF por WhatsApp (as mesmas do resto do app).
- Dependência `pdf-lib` (continua no `package.json`).

## Como trazer de volta

1. Recuperar os arquivos do branch de arquivo:
   ```bash
   git fetch origin arquivo/metricas
   git checkout origin/arquivo/metricas -- src/app/metricas src/lib/metricas.ts src/lib/metricas-dados.ts src/lib/metricas.test.ts src/lib/relatorio-envio.ts src/lib/relatorio-ia.ts src/lib/relatorio-metricas.ts src/lib/relatorio-metricas.test.ts src/lib/relatorio-pdf.ts
   ```
2. Recolocar o atalho na tela inicial: em `src/app/page.tsx`, voltar a consultar
   `supabase.rpc("pode_ver_metricas")` e passar `metricas={!!verMetricas}` para a `TelaInicio`;
   em `src/app/tela-inicio.tsx`, recolocar a prop `metricas` e o cartão com link para `/metricas`
   (veja a versão do branch `arquivo/metricas`).
3. Rodar `npm test`, `npm run test:banco` e `npm run build`. O banco já está pronto, sem SQL.
