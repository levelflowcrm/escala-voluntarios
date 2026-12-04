# Onde paramos (02/12/2026)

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
  do Claude, nunca no chat); com ele a sessão lê o banco (`scripts/aplicar_supabase.sh`, que corta a
  resposta em 600 caracteres; para respostas longas, chamar a API direto). Em 30/11 a **gravação**
  pela sessão passou a ser **barrada pela proteção do Claude Code** (precisa de permissão explícita
  ou o master cola o SQL no SQL Editor). Se o token for revogado, colar os SQLs no SQL Editor.
- A Vercel pode **ignorar um merge** que chega colado no anterior (aconteceu com o #124 em 02/12): esperar a publicação anterior terminar antes do próximo merge. O "Redeploy" do painel republica a MESMA versão; para publicar a mais nova, use "Create Deployment" na `main` ou faça um novo merge.
- Merge de PR só com o "pode publicar" do master (a proteção barra merge sem pedido explícito).
- Tags git não podem ser enviadas deste ambiente; para guardar uma versão, usar um **branch** (ex.: `arquivo/metricas`).
- Testes do banco: `npm run test:banco` (Postgres temporário; para no primeiro erro).

## Situação em 02/12

### Tudo no ar
- #87 Ocorrências, #88 Compromissos do time, #89 WhatsApp a cada 10 min (agendador `whatsapp-envio` e `cron_secret` conferidos em produção).
- #106 Mesma pessoa em dois ministérios no mesmo evento: corrigido (SQL 60 aplicado).
- #107 Métricas só nos cultos oficiais (SQL 61 aplicado).
- #108 Push no celular corrigido. #109 Programação do culto (SQL 62 aplicado).
- #113 Ícone da Programação no topo. #114 Programação: arrastar com o dedo (alça ⠿); tela inicial com 6 botões iguais em pares (Montar escala + Voluntários · Minhas escalas + Vagas abertas · Programação do culto + Compromissos do time; voluntário: 3 numa linha).
- #115 **Agenda por mês** (mês atual + 3) com **cultos fixos sempre criados 3 meses à frente** (`garantir_cultos_fixos`, roda ao abrir a Agenda e às 7h30; SQL 63 aplicado; 39 cultos criados até fevereiro). Cancelar/apagar culto fixo registra pausa no dia.
- #116 Botão "Minha disponibilidade" em amarelo claro no Perfil.
- #118 Tela inicial: cartão do nível (ícone · nome · pontos, leva a /pontuacao) e "🙌 Você serviu N vezes neste mês" logo abaixo do cumprimento.

### Publicado em 02/12
- #121 **Horário do time**: Projeção vê tudo 1 hora antes (SQL 65 aplicado). #117 **Tudo em ordem** (SQL 64 aplicado). #119 **Métricas fora do app**. **Cheguei no horário do time** (#122, SQL 66). #123 Cheguei para atrasados ("Acontecendo agora").
- 03/12: #127 **Escala aberta** (SQL 68 aplicado). #124 **Funções opcionais**: Câmera Grua e Câmera Móvel fora da sugestão automática, escala manual (SQL 67 aplicado).

### Esperando publicação
- **Vagas da escala aberta seguem abertas depois do prazo** (até o facilitador preencher): falta rodar `supabase/migrations/20261204000069_vagas_abertas_ate_preencher.sql` **antes** do merge.

### Investigação aberta: login que não fica salvo
- Supabase sem limite de sessão (sem timebox/inatividade) e cookie do app de 400 dias: o servidor não derruba ninguém.
- Vários voluntários têm muitas sessões (até 9) = o **celular esquece o login**. Suspeita principal: links do **WhatsApp no iPhone** abrem num navegador interno, separado do Safari; o app instalado no iPhone também guarda login à parte.
- Falta o master responder: **iPhone ou Android?** e **abre pelo ícone, pelo navegador ou pelos links do WhatsApp?**
- Proposta: detectar navegador interno (WhatsApp/Instagram) e mostrar "abrir no navegador"; registrar aparelho/navegador de cada login para diagnóstico.

### Botão "Cheguei"
- Abre 3 h antes do horário do time e fecha 4 h depois. Depois do início, o cartão vira "Acontecendo agora" e fica na tela para os atrasados marcarem (PR do 02/12).

### Produção (permissão para montar a programação)
- **William Oliveira**, **Venderson Nunes** e **Luciano Oliveira (admin master)**. William e Venderson são facilitadores do ministério "Produção" (não são administradores).
- **Venderson Nunes**: cadastrado em 29/11 com e-mail nasci.eventos@gmail.com e celular 11 91330-3537 (boas-vindas por WhatsApp enfileirada ao salvar o celular).

### A confirmar
- Teste real do push no celular (ativar avisos e abrir uma vaga).
- Se já existia alguém escalado em dois ministérios no mesmo culto antes do SQL 60 (consulta no #106).

## Funcionalidades (resumo; regras completas em `docs/REGRAS.md`)

- Escala: montar, sugerir, publicar, confirmar / não posso, trocas, vagas abertas, disponibilidade, Cheguei.
- **Ocorrências** (`/ocorrencias`): qualquer voluntário registra (8 tipos amplos, gravidade); o facilitador do ministério recebe por WhatsApp/push e responde; relato não é editado nem apagado.
- **Compromissos do time** (`/compromissos`): facilitador marca reunião on-line/presencial, ensaio, confraternização ou treinamento só para o próprio ministério; fora do calendário oficial; aparecem em **amarelo suave** (faixa amarela à esquerda).
- **Métricas**: só nos cultos oficiais; **saindo do app** com o #119 (guardadas no branch `arquivo/metricas`, ver `docs/ARQUIVO-METRICAS.md`).
- **Horário do time**: Projeção vê todos os horários 1 hora antes (`ministerios.antecedencia_min = 60`), inclusive a janela e a pontualidade do Cheguei; agenda geral, programação e repertório ficam no oficial.
- **Escala aberta** (`/escolher`): o facilitador abre o mês no Montar escala (prazo e limite de dias); o time escolhe os dias; lembrete na véspera do prazo e resumo ao facilitador depois; as vagas vazias seguem abertas até o facilitador preencher.
- **Agenda** (`/agenda`): por mês, cultos fixos automáticos 3 meses à frente, "+ Adicionar evento em [mês]" para o master.
- **Ocorrências — Tudo em ordem** (#117): botão de um toque, sem aviso ao facilitador, uma vez por culto.
- **Programação do culto** (`/programacao`, após o #109): só quem tem a permissão **Produção** monta e publica (William, Venderson e o master; o master liga/desliga em Permissões). Momentos com emoji (16 opções), nome, responsável e duração (botões − e + de 1 em 1); horários calculados a partir do início do evento. Publicar avisa os escalados do evento por WhatsApp e push. Visual no estilo da arte da Produção (fundo escuro e dourado); emojis em círculo **só com borda dourada** (decisão do master: mais sutil).
- Repertório do Louvor, biblioteca de músicas, relatório do culto em PDF, pontuação e animações, aniversários, POP do time, sugestões, termômetro, comunicados.

## Decisões tomadas

- **Quiz / jogo com ranking: fora do escopo** (decidido de novo em 21/11).
- Login **só Google**. O link por e-mail foi removido porque o e-mail padrão do Supabase só atende a equipe do projeto. Se algum voluntário não tiver conta Google, configurar SMTP próprio (Resend/Brevo) e reativar.
- Contas vazias barradas (migração 29): o facilitador cadastra o e-mail do voluntário **antes** do primeiro acesso.
- Eventos oficiais: só o master cria/edita eventos, cultos fixos e pausas; facilitador pode dispensar o evento para o próprio ministério (migração 30).
- Duração dos momentos da programação: de 1 em 1 minuto (o passo de 5 em 5 foi testado e desfeito a pedido).
- Emojis da programação: círculo só com borda dourada (o fundo dourado claro foi testado e desfeito).
- Métricas fora do app por enquanto (30/11), com tudo guardado para voltar.

## Infraestrutura para ~700 usuários (análise de 21/11)

- **Supabase Pro** (~US$ 25/mês) pelo **backup diário**; o plano grátis não tem backup.
- **WhatsApp**: Uazapi é não oficial (risco de bloqueio do número); perto de 700 usuários, migrar para a **API oficial**.
- **Vercel** grátis aguenta; se virar produto vendido (ou a página "Apoie" contar como receita), Vercel Pro.
- Operação: cadastrar 700 e-mails à mão pesa; pensar em link de convite ou importação por planilha.

## Pendências

- Revogar tokens de teste do Supabase que tenham sobrado (https://supabase.com/dashboard/account/tokens).
- Avisos de lint antigos em `public/sw.js` (variável `e` não usada); inofensivos.
- Cadastro de funções e facilitadores de ministérios que ainda não têm.
- Login que não fica salvo (respostas do master, acima).
