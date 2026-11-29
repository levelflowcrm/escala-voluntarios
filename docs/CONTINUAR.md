# Onde paramos (29/11/2026)

Resumo para retomar o projeto numa nova sessão. O app se chama **Mais Conectados** (antes "Culto360"; renomeado em 16/11/2026 porque o perfil @culto360 do Instagram já estava ocupado)
(piloto: Igreja Nasci Pra Deus; ministérios Transmissão, Projeção, Iluminação, Louvor e outros).

## Contas e serviços

| Serviço | Situação |
|---|---|
| GitHub | `levelflowcrm/escala-voluntarios` (privado) |
| Supabase | projeto `escala-voluntarios`, ID `oceyznlmglxhzzcenzjt`, região us-west-2 |
| Gmail do projeto | levelflowcrm@gmail.com (é também o administrador **master** do app) |
| Vercel | no ar (time `levelflowcrm-9108`), deploy automático a cada merge na `main` |
| Login com Google | funcionando; app **Em produção** no Google Cloud (projeto e cliente OAuth chamados "Mais Conectados"; o ID técnico do projeto `aqueous-sandbox-514903-h4` não muda), sem necessidade de usuários de teste |
| Domínio | **maisconectados.com.br** (Registro.br, DNS do próprio Registro.br: A `@` → 216.198.79.1), ligado à Vercel com HTTPS; Supabase Site URL e Redirect URLs já usam o domínio; endereço provisório `escala-voluntarios-peach.vercel.app` segue válido. `www` ainda não configurado |
| WhatsApp | Uazapi (não oficial), fila no banco; ver "Envio do WhatsApp" em `docs/REGRAS.md` |
| Push no celular | `web-push` 4 (ESM): importar com `import * as webpush` (corrigido no #108) |

## Como aplicar mudanças no banco

- Novas migrações são aplicadas **colando no SQL Editor do Supabase antes do merge** que as usa
  (https://supabase.com/dashboard/project/oceyznlmglxhzzcenzjt/sql/new).
- O token da API de gerenciamento do Supabase foi **revogado** (29/11): a sessão do Claude **não lê
  nem escreve** no banco de produção. Para conferir algo em produção, rodar a consulta no SQL Editor.
- Testes do banco: `npm run test:banco` (Postgres temporário; para no primeiro erro).

## Situação em 29/11

### Já no ar (merge feito)
- #87 Ocorrências, #88 Compromissos do time, #89 WhatsApp a cada 10 min (prioridade, validade, silêncio 22h–7h, teto diário).
- #106 Correção: mesma pessoa em dois ministérios no mesmo evento (o código está no ar; a proteção só vale depois do SQL 60, abaixo).
- #108 Correção do push no celular (estava quebrado desde o #92, sem aparecer erro).

### Esperando SQL no Supabase (rodar nesta ordem, depois avisar para o merge)
1. `20261129000060_escala_duplicada_entre_ministerios.sql` (#106, já no ar): ativa a proteção.
2. `20261129000061_metricas_so_cultos_oficiais.sql` → depois merge do **#107** (métricas só nos cultos oficiais).
3. `20261129000062_programacao_do_culto.sql` → depois merge do **#109** (programação do culto). Conferir em seguida:
   `select p.nome, p.email from equipe_producao e join pessoas p on p.id = e.pessoa_id;`
   (devem aparecer Vanderson, William e o master; se faltar alguém, ligar a chave em Permissões).

Atenção: merge do #107 ou do #109 **antes** do SQL quebra a tela de métricas (ninguém mais
"precisa de contagem") ou a tela de programação.

### A confirmar com o master
- Se o WhatsApp a cada 10 min (#89) foi ativado: migração 49 rodada, segredo `cron_secret` no cofre
  do Supabase e o mesmo valor em `CRON_SECRET` na Vercel. Conferir com
  `select jobname, active from cron.job;` e `select status_code from net._http_response order by created desc limit 5;` (esperado 200).
- Se já existe alguém escalado em dois ministérios no mesmo culto (consulta no #106).
- Teste real do push no celular depois do #108 (ativar avisos e abrir uma vaga).

## Funcionalidades (resumo; regras completas em `docs/REGRAS.md`)

- Escala: montar, sugerir, publicar, confirmar / não posso, trocas, vagas abertas, disponibilidade, Cheguei.
- **Ocorrências** (`/ocorrencias`): qualquer voluntário registra (8 tipos amplos, gravidade); o facilitador do ministério recebe por WhatsApp/push e responde; relato não é editado nem apagado.
- **Compromissos do time** (`/compromissos`): facilitador marca reunião on-line/presencial, ensaio, confraternização ou treinamento só para o próprio ministério; fora do calendário oficial; aparecem em **amarelo suave** (faixa amarela à esquerda).
- **Métricas** (`/metricas`): após o #107, só nos **cultos oficiais** = eventos de cultos fixos (quarta, domingo manhã e noite).
- **Programação do culto** (`/programacao`, após o #109): só quem tem a permissão **Produção** monta e publica (Vanderson, William e o master; o master liga/desliga em Permissões). Momentos com emoji (16 opções), nome, responsável e duração (botões − e + de 1 em 1); horários calculados a partir do início do evento. Publicar avisa os escalados do evento por WhatsApp e push. Visual no estilo da arte da Produção (fundo escuro e dourado); emojis em círculo **só com borda dourada** (decisão do master: mais sutil).
- Repertório do Louvor, biblioteca de músicas, relatório do culto em PDF, pontuação e animações, aniversários, POP do time, sugestões, termômetro, comunicados.

## Decisões tomadas

- **Quiz / jogo com ranking: fora do escopo** (decidido de novo em 21/11).
- Login **só Google**. O link por e-mail foi removido porque o e-mail padrão do Supabase só atende a equipe do projeto. Se algum voluntário não tiver conta Google, configurar SMTP próprio (Resend/Brevo) e reativar.
- Contas vazias barradas (migração 29): o facilitador cadastra o e-mail do voluntário **antes** do primeiro acesso.
- Eventos oficiais: só o master cria/edita eventos, cultos fixos e pausas; facilitador pode dispensar o evento para o próprio ministério (migração 30).
- Duração dos momentos da programação: de 1 em 1 minuto (o passo de 5 em 5 foi testado e desfeito a pedido).

## Infraestrutura para ~700 usuários (análise de 21/11)

- **Supabase Pro** (~US$ 25/mês) pelo **backup diário**; o plano grátis não tem backup.
- **WhatsApp**: Uazapi é não oficial (risco de bloqueio do número); perto de 700 usuários, migrar para a **API oficial**.
- **Vercel** grátis aguenta; se virar produto vendido (ou a página "Apoie" contar como receita), Vercel Pro.
- Operação: cadastrar 700 e-mails à mão pesa; pensar em link de convite ou importação por planilha.

## Pendências

- Rodar os SQLs 60, 61 e 62 e fazer o merge do #107 e do #109 (ver acima).
- Revogar tokens de teste do Supabase que tenham sobrado (https://supabase.com/dashboard/account/tokens).
- Avisos de lint antigos em `public/sw.js` (variável `e` não usada); inofensivos.
- Cadastro de funções e facilitadores de ministérios que ainda não têm.
