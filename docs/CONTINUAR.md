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
- Em 29/11 o master gerou um token novo da API do Supabase (salvo no ambiente "escala-voluntarios"
  do Claude, nunca no chat); com ele a sessão lê e **escreve** no banco (`scripts/aplicar_supabase.sh`).
  Se o token for revogado, voltar a colar os SQLs no SQL Editor.
- Testes do banco: `npm run test:banco` (Postgres temporário; para no primeiro erro).

## Situação em 29/11 (fim do dia)

### Tudo no ar
- #87 Ocorrências, #88 Compromissos do time, #89 WhatsApp a cada 10 min (agendador `whatsapp-envio` e `cron_secret` conferidos em produção).
- #106 Mesma pessoa em dois ministérios no mesmo evento: corrigido (SQL 60 aplicado).
- #107 Métricas só nos cultos oficiais (SQL 61 aplicado; 3 cultos fixos reconhecidos: Quarta, Domingo Manhã e Domingo Noite).
- #108 Push no celular corrigido.
- #109 Programação do culto (SQL 62 aplicado).

### Produção (permissão para montar a programação)
- **William Oliveira**, **Venderson Nunes** e **Luciano Oliveira (admin master)**. William e Venderson são facilitadores do ministério "Produção" (não são administradores).
- **Venderson Nunes**: cadastrado em 29/11 **sem e-mail e sem celular**. Falta o e-mail (conta Google) para ele conseguir entrar; o celular (11) 91330-3537 deve entrar **junto com o e-mail**, porque salvar o celular dispara a boas-vindas por WhatsApp pedindo para entrar com o e-mail cadastrado.

### A confirmar
- Teste real do push no celular (ativar avisos e abrir uma vaga).
- Se já existia alguém escalado em dois ministérios no mesmo culto antes do SQL 60 (consulta no #106).

## Funcionalidades (resumo; regras completas em `docs/REGRAS.md`)

- Escala: montar, sugerir, publicar, confirmar / não posso, trocas, vagas abertas, disponibilidade, Cheguei.
- **Ocorrências** (`/ocorrencias`): qualquer voluntário registra (8 tipos amplos, gravidade); o facilitador do ministério recebe por WhatsApp/push e responde; relato não é editado nem apagado.
- **Compromissos do time** (`/compromissos`): facilitador marca reunião on-line/presencial, ensaio, confraternização ou treinamento só para o próprio ministério; fora do calendário oficial; aparecem em **amarelo suave** (faixa amarela à esquerda).
- **Métricas** (`/metricas`): após o #107, só nos **cultos oficiais** = eventos de cultos fixos (quarta, domingo manhã e noite).
- **Programação do culto** (`/programacao`, após o #109): só quem tem a permissão **Produção** monta e publica (William, Venderson e o master; o master liga/desliga em Permissões). Momentos com emoji (16 opções), nome, responsável e duração (botões − e + de 1 em 1); horários calculados a partir do início do evento. Publicar avisa os escalados do evento por WhatsApp e push. Visual no estilo da arte da Produção (fundo escuro e dourado); emojis em círculo **só com borda dourada** (decisão do master: mais sutil).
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

- E-mail e celular do Venderson Nunes (ver acima).
- Revogar tokens de teste do Supabase que tenham sobrado (https://supabase.com/dashboard/account/tokens).
- Avisos de lint antigos em `public/sw.js` (variável `e` não usada); inofensivos.
- Cadastro de funções e facilitadores de ministérios que ainda não têm.
