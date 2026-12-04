# Regras de negócio

Combinadas com o facilitador da Transmissão em 04/11/2026.

## Ministérios do piloto

| Ministério | Facilitador | Funções |
|---|---|---|
| Transmissão | Luciano | DTV-Transmissão, Câmera Black, Câmera Grua, Câmera Móvel |
| Projeção | (a definir) | Holyrics, Resolume (2 voluntários por culto/evento, 1 em cada) |
| Iluminação | (a definir) | (a definir com o facilitador) |
| Produção | (a definir) | (a definir com o facilitador) |

## Escala

1. **1 pessoa por função** em cada evento (titular).
2. **A mesma pessoa não faz mais de uma coisa no mesmo evento**, nem em
   ministérios diferentes. O banco bloqueia isso.
3. **Apoio:** segunda pessoa numa função. Pode ser acompanhante de treinamento
   (o novato faz "sombra") ou reforço em dias intensos.
4. **Responsável do dia:** quando uma pessoa consegue operar o ministério
   inteiro sozinha, ela é escalada como responsável do dia e o ministério não
   recebe titulares nesse evento. Só quem está marcado como apto para isso
   pode assumir esse papel. Hoje: Danilo e Gabriel.
5. **Mesmo dia, eventos diferentes** (ex.: domingo manhã e noite): o sistema
   evita e mostra um alerta. Em eventos marcados como *intensivos*
   (conferências), isso é permitido sem alerta.
6. **Convocação geral ("Todos")**: reuniões e alinhamentos convocam a equipe
   toda, com confirmação de presença.
7. Quem **recusa** libera a vaga para outra pessoa, e o histórico da recusa
   fica guardado.
8. A escala fica em **rascunho** (só o facilitador vê) até ser **publicada**.
9. **Função opcional** (02/12): pode ficar sem ninguém; o facilitador decide se
   escala. Aparece como "— sem operador (opcional) —", não conta como vaga
   aberta e fica fora da sugestão automática. Hoje: **Câmera Grua** (pode ficar
   fixa no local sem operador) e **Câmera Móvel**, na Transmissão
   (coluna `funcoes.opcional`).

## Sugestão automática

Só entra na lista quem é **apto** na função, **está disponível** naquele dia e
turno, **não está bloqueado** (viagem etc.) e **ainda não está no evento**.

Entre os elegíveis, a prioridade é:

1. menos serviços no mês;
2. não servir duas vezes no mesmo dia;
3. não ter servido nos últimos dias;
4. menos serviços nos últimos 90 dias;
5. mais tempo sem servir.

As funções com menos gente habilitada são preenchidas primeiro.

## Disponibilidade

- Turnos em que a pessoa não pode (ex.: "quarta à noite").
- Exceções por ordem no mês (ex.: "não sirvo no 1º domingo").
- Bloqueios por período (ex.: "viagem de 10 a 20/04").

## Cultos fixos

| Culto | Dia | Horário |
|---|---|---|
| Encontro de Vida - Quarta | Quarta | 19h30 |
| Encontro de Vida - Domingo Manhã | Domingo | 9h |
| Encontro de Vida - Domingo Noite | Domingo | 18h30 |

## Cadastro

- Igreja: **Igreja Nasci Pra Deus**.
- Nomes unificados na importação: "Marco" → **Marcos**; "Márcio Conti" → **Márcio**.

## Pendências para confirmar

- Facilitadores e funções de Projeção e Iluminação.

## Disponibilidade

Ordem das regras (a mesma na sugestão automática, nas vagas, nas trocas e nos avisos de vaga):
1. **Bloqueio** (viagem, ausência) no dia: indisponível, sempre.
2. **Dia marcado no calendário** ("posso servir"): disponível, mesmo que a regra da semana diga que não.
3. **"Só sirvo nos dias que eu marcar"** ligado: indisponível nos dias sem marca.
4. Senão vale a **regra semanal** (por culto/turno e, nos atalhos, por dia da semana).

Atalhos: **Todos os dias**, **Só fins de semana** (sábado e domingo) e **Só durante a semana** (segunda a sexta). Substituem as regras por dia da semana e podem ser refinados por culto.

## Troca e vaga aberta

- **Pedir troca** (ou "Não posso") **abre a vaga**: a pessoa deixa a escala e todos os colegas que podem assumir (membros do ministério, aptos na função, sem conflito no evento, bloqueio ou indisponibilidade) recebem WhatsApp e veem em Vagas abertas; o primeiro que aceitar assume e a vaga volta como confirmada. Cada pessoa recebe no máximo um aviso por evento, mesmo com várias vagas abertas (a lista completa fica em Vagas). O aviso não cita quem saiu e só vale com a escala publicada e o evento no futuro.
- Alternativa: pedir a um colega específico; a pessoa continua escalada até ele aceitar.

## Eventos

- **Só o administrador master** (levelflowcrm@gmail.com) cria, altera, cancela e colore eventos, cultos fixos e pausas. Facilitadores não criam eventos.
- **Todo evento entra na Agenda da igreja e na escala de todos os ministérios** (o antigo "só agenda" deixou de existir).
- **Dispensar:** o facilitador pode dispensar um evento para o PRÓPRIO ministério ("Meu time não serve neste evento"). O evento some da escala dele, fica em "Dispensados" e dá para voltar a escalar. Não dá para dispensar com gente escalada (tire as pessoas antes); recusas antigas são limpas.
- **Voluntário em vários ministérios:** cada facilitador monta o seu time, mas a mesma pessoa **nunca** fica duas vezes no mesmo evento (o banco barra). Na escolha da vaga, quem já foi escalado por outro ministério aparece desativado com "já escalado em <ministério>", e o "Criar automático" também pula essas pessoas.

## Erros e sugestões do app

- Qualquer pessoa cadastrada registra um **erro** ou uma **sugestão** sobre o próprio app em `/mensagens` (link "Erro ou ideia do app" no rodapé da tela inicial). O nome do autor vai junto.
- Quem recebe e acompanha (Nova → Vista → Resolvida) é **só o administrador master** (levelflowcrm@gmail.com); na tela inicial dele aparece um aviso com as mensagens novas. O autor vê só o que enviou.
- O master também recebe um **aviso por WhatsApp** (mesma fila e limites dos outros avisos; precisa de celular válido no cadastro dele; não avisa sobre mensagem que ele mesmo enviou).
- Diferente de "Sugestões", que vão para o facilitador do ministério.

## Minhas escalas

- Botão "Minhas escalas" na tela inicial abre `/minhas-escalas`: o voluntário vê só os dias em que serve (pendentes e confirmadas; recusadas e trocadas não aparecem). Aba **Por mês** (setas para mês anterior/próximo) e aba **Próximas** (todas as que ainda vão acontecer). Cada escala mostra horário, evento, função, ministério, situação e "Adicionar à Agenda do Google".

## Agenda da igreja (faixa de dias)

- No topo de `/agenda`, todo voluntário vê uma faixa de 30 dias com rolagem lateral: pontinho rosa = há evento; dia preenchido de roxo = a pessoa está escalada (pendente ou confirmada; recusadas e trocadas não contam). Tocar no dia mostra os eventos dele, com horário, local e, se for o caso, a função e o ministério.

## Permissões

- A tela mostra, para cada pessoa, o que ela é no app (Administrador master, Administrador, Facilitador, Voluntário ou Sem time) e em quais times está (com "· coordena" onde coordena). Quem não tem nenhuma marcação é usuário comum; participar de um time é definido em Voluntários, e desmarcar a coordenação deixa a pessoa no time como voluntária.

## Aniversariantes

- O facilitador vê o ícone 🎂 no topo da tela inicial (`/aniversariantes`): quem faz aniversário hoje, nos próximos 30 dias (passando pela virada do ano) e todos do mês. Só aparecem os voluntários dos ministérios que ele coordena; a data vem do Perfil de cada pessoa (quem não preencheu é contado no rodapé).

## Pontuação do voluntário

Janela dos **últimos 90 dias**, só de escalas publicadas. Cada pessoa vê a
própria; o facilitador vê a de quem está nos ministérios que facilita. Não há
ranking público.

| Item | Pontos |
|---|---|
| Escala servida (confirmada, evento já realizado) | +10 |
| Chegou no horário (botão "Cheguei" até a hora do início) | +3 |
| Cobriu um colega (troca aceita) | +8 |
| Assumiu uma vaga aberta | +8 |
| Cada escala da sequência atual sem faltar (até 10) | +2 |
| Escala recusada | −4 |
| Troca pedida e aceita | −2 |
| Escala que ficou sem resposta até o evento passar | −6 |

A pontuação nunca fica abaixo de zero. Níveis, como o crescimento de uma planta (medem constância, não volume): 🌰 Semente (0–29), 🌱 Plantinha
(30–69), 🌿 Arbusto (70–119), 🌳 Árvore (120–179) e 🌳🍎 Árvore frutífera (180+, o máximo). Os cortes serão revistos depois de
um mês de uso real. A sequência é interrompida por
recusa, troca ou escala sem resposta.

## MaisFeliz

Depois do culto (de 1 h após o início até a meia-noite do mesmo dia, horário de Brasília), quem serviu escolhe um
emoji de 1 a 5. O voto é anônimo (sem nome e sem horário) e o líder só vê o
resumo por culto, com 3 respostas ou mais. Na rotina diária das 21h (Brasília; cobre também o culto de quarta, cuja janela só abre às 20h30), quem serviu hoje e ainda não avaliou recebe 1 lembrete por WhatsApp (sem nota nem resultado) com o prazo até a meia-noite.

## Cheguei

O botão abre 3 h antes do início e fecha 4 h depois. Marca a escala como
confirmada e avisa o facilitador (sino e "Chegadas de hoje").

## Avisos por WhatsApp
- **Ligado por padrão para todos com celular cadastrado** (sem opção de desligar no perfil); o sino do app continua. Quem pedir para parar: o facilitador limpa o celular na tela Voluntários.
- O banco só **enfileira** (`fila_whatsapp`, privada); o app envia pela Uazapi (instância "Mais Conectados") logo após a ação e numa rotina diária (21h, horário de Brasília; o plano gratuito da Vercel roda uma vez por dia, em qualquer minuto dessa hora).
- Quando avisa: **chegada** (facilitadores do ministério), **troca pedida** (colega) e **troca aceita/recusada** (quem pediu), **escala publicada** (quem foi escalado, 1 mensagem por pessoa por ministério por hora), **lembrete de véspera** (1 mensagem por pessoa com a lista do dia seguinte; pede confirmação se faltar).
- Proteções: interruptor `WHATSAPP_ATIVO` (só `true` envia); máx. 10 envios por ação / 30 por rotina; máx. 4 mensagens por pessoa por dia; mensagem com mais de 12 h na fila expira em vez de ser enviada atrasada; textos variam; sem celular válido, não entra na fila.
- Ainda não avisa: vagas abertas (próximo passo, para não gerar volume).

## Cheguei só no local
- O toque em "Cheguei" envia a posição do celular; o banco calcula a distância até a igreja (`igrejas.latitude/longitude`) e só aceita até `raio_cheguei_m` (250 m), com folga igual à imprecisão do GPS (máx. 150 m).
- A posição **não é guardada**. Sem permissão de localização ou longe da igreja, a chegada não é registrada (a pessoa ainda pode confirmar presença normalmente).
- Igreja sem coordenadas cadastradas: a checagem é dispensada. Nasci Pra Deus: Av. Monteiro Lobato, 1522 — Macedo, Guarulhos/SP.

- **Boas-vindas:** ao ganhar um celular válido (cadastro ou correção), a pessoa recebe uma única mensagem explicando os avisos e, se ainda não entrou no app, como entrar com o Google. Só uma vez por pessoa; trocar de número depois não repete.

## Louvor e repertório do culto

- **Louvor** é um ministério do app, por enquanto só com o facilitador (o time e as funções vêm depois). O master define o facilitador em Permissões.
- O facilitador do Louvor (e o administrador) monta o **repertório** de cada evento em `/repertorio`: **abertura de 3 a 4 músicas, ofertório opcional (0 ou 1) e 1 de encerramento**. Cada música tem título e, se quiser, artista.
- Cada gravação que **muda algo** guarda o horário (**"atualizado em 18/nov às 19:13"**, horário de Brasília), que aparece para todos que enxergam o repertório. Gravar igual não muda o horário nem avisa de novo. Dá para atualizar até 12 horas depois do início do evento.
- **Aviso à Projeção:** quem está escalado na Projeção naquele evento recebe o repertório por WhatsApp (completo, com o horário). Sem ninguém escalado, avisam-se os facilitadores da Projeção. Vale o limite de 4 mensagens por dia por pessoa.
- Quem vê: administradores, Louvor e Projeção. Só o facilitador do Louvor e os administradores gravam (função `salvar_repertorio`).

## Aviso do repertório (rascunho, agora, programar)

- O facilitador do Louvor salva de três jeitos: **Salvar rascunho** (sem avisar; só ele vê), **Notificar agora** (publica e avisa na hora) e **Programar para 7h30 do dia do culto** (publica e avisa na rotina das 7h30 do dia). Programar só aparece se ainda der tempo (antes das 7h30 do dia do culto).
- **Quem recebe:** a **equipe de Louvor escalada** no culto e a **Projeção escalada** no culto (sem ninguém da Projeção escalado, os facilitadores da Projeção). Quem recusou a escala e quem salvou o repertório não recebem. Não vai para os outros voluntários.
- Depois de **publicado**, só existe **Atualizar e notificar agora**: toda mudança avisa na hora e guarda o horário "atualizado em". Se nada mudou, ninguém é avisado; mudar só o tom não avisa.
- Enquanto for rascunho ou estiver programado, a Projeção e o Louvor não veem o repertório.

## Métricas dos cultos (painel gerencial)

- **Quem lança e vê:** só administradores. Facilitadores e voluntários não veem.
- **Ficha de contagem por evento** (`/metricas/[evento]`, abre 12 h antes do início): voluntários por área (First, Louvor, Intercessão, Cozinha, Crianças, Enfermaria, Backstage, Mídia, Diaconia), online (YouTube), visitantes, Sim pra Jesus, cadeiras vazias da Nave e da Galeria, carros e motos.
- **Presentes = 2.055 cadeiras − vazias da Nave − vazias da Galeria.** Só existe quando os dois setores foram contados. Campo em branco = "ainda não contado" (não é zero e não entra nas médias).
- **Contagem manual** = soma das áreas. **Contagem auto** = voluntários escalados que apertaram **Cheguei** (aparecem lado a lado).
- **Painel** (`/metricas`): filtros por período (30/90/180/365 dias) e tipo de evento; cartões com **média por culto** (presentes, online, voluntários, estacionamento; com o total do período no detalhe) e **total** (Sim pra Jesus, visitantes), cada um com a variação contra o período anterior de mesmo tamanho; um gráfico por culto com seletor (Presentes, Online, Sim pra Jesus, Voluntários, Veículos); média de voluntários por área; tabela dos eventos com Presentes e Voluntários manual · auto lado a lado. Nada contado aparece como "–", nunca como zero.
- Total de cadeiras e lista de áreas ficam em tabelas (`metricas_config`, `areas_contagem`); ainda não há tela para editar (por ora, pelo Supabase).

## Biblioteca de músicas do Louvor

- A **biblioteca** (`/biblioteca`) é o acervo da igreja: título, artista, **tom padrão**, links de **letra, cifra, vídeo e áudio** (só http/https) e observação. Não repete a mesma música (mesmo título + artista, sem diferença de maiúscula/acento).
- **Quem mexe:** só o facilitador do Louvor (e o administrador) cadastra, edita e exclui. **Quem vê a biblioteca:** só o Louvor e os administradores (tom e links são do Louvor). Não há importação por planilha (decisão do Luciano).
- No **repertório do culto** o facilitador escolhe a música da biblioteca (preenche artista e tom) e pode mudar o **tom só daquele culto**, sem alterar o cadastro. Música digitada que ainda não existe **entra na biblioteca sozinha**.
- O **tom é só do Louvor**: não aparece no WhatsApp nem na tela da Projeção, e mudar só o tom grava em silêncio (sem novo horário e sem avisar a Projeção). A **Projeção vê só o título e o artista** de cada música do culto (sem tom e sem links de letra, cifra, vídeo ou áudio); o Louvor abre os links direto do app.
- Excluir uma música da biblioteca **não apaga** os repertórios que já a usaram (ficam só sem o link).

## Foto de perfil e aniversário

- Cada pessoa pode ter **uma foto** no Perfil (Adicionar/Trocar/Remover foto). O app recorta em quadrado e reduz para ~320 px antes de salvar. **Só a própria pessoa vê a foto** (por enquanto).
- No **dia do aniversário, a partir das 9h (Brasília)**, ao abrir o app, aparece uma **surpresa em tela cheia** com a foto, confetes e a felicitação; fecha com "Amém, obrigado!" e não repete no mesmo dia. Sem foto, mostra a inicial e convida a adicionar. Respeita "reduzir movimento" do aparelho.
- Na rotina da manhã (**7h30**, Vercel Cron 10:30 UTC) sai **um WhatsApp de parabéns** a quem faz aniversário (29/02 comemora em 28/02 nos anos não bissextos), uma vez por ano, convidando a abrir o app.

## Time de hoje

- Na tela inicial, no dia do evento (de 6 h depois do início até 16 h antes), aparece o cartão **"Time de hoje · <ministério>"** com a **foto** de quem serve junto **no mesmo ministério e no mesmo evento** (nome e função embaixo). Quem ainda não confirmou aparece mais claro; quem não tem foto mostra a inicial; aniversariante ganha 🎂.
- Só aparece com a escala **publicada** e só para quem está escalado (pendente/confirmado). Quem recusou não vê o time, e ninguém vê a foto de quem não serve junto. Não há opção de esconder a foto; o Perfil avisa que os colegas de escala a veem.
- A tela usa uma **miniatura** (~96 px) para ser leve; a foto grande só aparece na surpresa de aniversário.

## Tipos de evento

- Os tipos (Conferência, Batismo, Noite de Unção, Reunião Backstage…) ficam na tabela `tipos_evento` e são gerenciados pelo **master** em Agenda > Gerenciar tipos de evento: criar, renomear, escolher cor padrão e desativar.
- Renomear vale para os eventos já criados (eles apontam para o tipo, não para o texto). Desativar tira o tipo da lista de novos eventos, sem apagar o histórico.
- A cor do evento: a escolhida no evento, senão a cor padrão do tipo, senão nenhuma.
- Cultos fixos da semana (com dia e hora) continuam em Cultos fixos e não aparecem na lista de tipos da agenda.

## Nome do papel: facilitador

- Na tela e nas mensagens, quem cuida de um ministério se chama **facilitador** (antes "coordenador"). No banco o papel continua gravado como `coordenador`, só o texto mudou.

## Ocorrências (21/11)

- Qualquer voluntário de qualquer ministério registra uma ocorrência: tipo (equipamento ou material; som, imagem ou transmissão; equipe ou escala; atendimento a pessoas; segurança ou saúde; espaço e estrutura; programação ou horário; outro), gravidade (só para registro, precisa de atenção, urgente), o culto em que aconteceu e o relato.
- Sempre identificada. O relato não pode ser editado nem apagado por ninguém: fica como histórico.
- Os facilitadores do ministério recebem na hora por WhatsApp (quem registrou não recebe o próprio aviso) e veem um alerta na tela inicial.
- O facilitador marca "Estou ciente" e/ou "Resolvida" e pode responder; a resposta aparece para quem registrou. Fica gravado quem tratou e quando.
- Só o autor e os facilitadores do ministério enxergam a ocorrência.

## Compromissos do time (21/11)

- O **facilitador** marca compromissos só para o próprio ministério: **Reunião on-line, Reunião presencial, Ensaio, Confraternização ou Treinamento**, com data, horário, local ou link (opcional) e observação (opcional).
- **Não fazem parte do calendário oficial**: ficam numa tabela própria (`compromissos_time`), fora de `eventos`. Não aparecem na Agenda da igreja, nas métricas, na sugestão de escala nem nos lembretes, e não contam a regra "só o master cria eventos".
- **Só quem é do ministério vê.** Só o facilitador daquele ministério cria e cancela.
- Aparecem em **amarelo pastel** (também no modo escuro) em "Minhas escalas", na tela inicial (próximos 14 dias) e na tela "Compromissos do time".

## Envio do WhatsApp (21/11)

- A fila é enviada **a cada 10 minutos** pelo agendador do Supabase (pg_cron + pg_net), que chama `/api/cron/enviar` com a senha `CRON_SECRET` guardada no cofre do Supabase (segredo `cron_secret`). As rotinas das 7h30 e das 21h e o envio logo depois de uma ação continuam funcionando.
- **Prioridade** (sai primeiro): 1) ocorrência; 2) vaga aberta, troca e "Cheguei"; 3) lembretes, escala publicada, repertório e mensagens do app; 4) parabéns, boas-vindas e MaisFeliz.
- **Validade por tipo**: "Cheguei" 3h; lembrete 14h; ocorrência, vaga, troca e repertório 24h; publicada e mensagem do app 48h; boas-vindas 72h; parabéns e MaisFeliz até o fim do dia; demais 12h. Vencida, é descartada.
- **Proteções do número**: nada sai entre **22h e 7h** (fica na fila e sai de manhã); no máximo **300 mensagens por 24h** no total e **4 por pessoa**; pausa aleatória de 1 a 3 segundos entre mensagens.
- **Sem envio em dobro**: cada rotina reserva a mensagem antes de enviar; a reserva vale 5 minutos.
- O risco de bloqueio continua enquanto o envio for pela Uazapi (não oficial); a solução definitiva é a API oficial do WhatsApp.

## Métricas só nos cultos oficiais (29/11)

> **Fora do app desde 30/11/2026** (não serão usadas por enquanto). Código guardado no branch `arquivo/metricas`; banco intacto. Ver `docs/ARQUIVO-METRICAS.md`.

- As métricas (contagem de público, online, voluntários, estacionamento etc.) são feitas **só nos cultos oficiais**: os eventos gerados dos **cultos fixos** (hoje quarta, domingo de manhã e domingo à noite).
- Conferências, reuniões, ensaios e demais eventos **não pedem contagem**: não aparecem no painel, não contam como "sem contagem", não entram nas médias nem no relatório em PDF.
- O filtro do painel lista só os cultos fixos. Se o master mudar os cultos fixos, as métricas acompanham.
- O banco recusa contagem em evento que não é culto oficial. O que já tinha sido contado em outros eventos continua guardado, mas sai do painel.

## Programação do culto (29/11)

- Só quem tem a permissão **Produção** monta e publica (o master liga/desliga em Permissões). Têm a permissão: **William Oliveira**, **Venderson Nunes** e o **administrador master** (levelflowcrm@gmail.com).
- Cada momento tem emoji (lista fixa), nome, responsável e duração. Os horários são calculados a partir do início do evento. A duração vai de 1 a 240 minutos (botões − e + de 1 em 1, ou digitando).
- Rascunho: só a Produção vê. Publicada: todos da igreja veem em /programacao.
- Ao publicar, os voluntários escalados no evento (todos os ministérios) recebem WhatsApp e push; quem publicou não. Numa alteração depois de publicada, a Produção escolhe se avisa de novo.
- Programação nova começa da última publicada do mesmo culto fixo; se não houver, do modelo (abertura e louvor, oração da fé, Nasci News, convidados de primeira vez, dízimos e ofertas, palavra oficial).

## Agenda dos próximos 3 meses (30/11)

- A Agenda da igreja é dividida por mês: o mês atual e os **3 seguintes**, cada um com o botão "+ Adicionar evento em [mês]" para o master (continua havendo o "+ Novo evento" para qualquer data).
- Os **cultos fixos** (hoje: quarta 19h30, domingo 9h e domingo 18h30, conforme a tela Cultos fixos) ficam **sempre criados** de hoje até o fim do 3º mês seguinte, com as datas certas. A criação roda ao abrir a Agenda e na rotina diária das 7h30; não duplica e nunca cria em dia que já passou.
- Na Agenda, os cultos fixos aparecem em lista compacta por mês (dia, horário e nome); os demais eventos em cartões.
- **Cancelar/apagar um culto fixo** (pela Agenda ou pelo Montar escala) registra uma pausa naquele dia, e ele não volta sozinho. Para desfazer, o master remove a pausa em Cultos fixos.

## Ocorrências: "Tudo em ordem" (30/11)

- Com o culto escolhido, o voluntário pode tocar em **"✅ Tudo em ordem neste culto"** quando não houve nada fora do normal. É um registro de um toque: já nasce resolvido, como "só para registro", e **não manda WhatsApp nem push** ao facilitador.
- Uma confirmação por voluntário, ministério e culto. Depois de confirmar, o formulário mostra "Você já confirmou que estava tudo em ordem neste culto"; ocorrências de verdade continuam podendo ser registradas.
- O facilitador vê, em "✅ Tudo em ordem (confirmado pelo time)", os últimos cultos com os nomes de quem confirmou, separado das ocorrências a tratar.

## Horário do time: Projeção 1 hora antes (02/12)

- Cada ministério tem uma **antecedência** em minutos (`ministerios.antecedencia_min`, de 0 a 240). A **Projeção** tem **60**: o time vê todos os horários **1 hora antes** do horário da agenda da igreja (domingo 9h → 8h; domingo 18h30 → 17h30; quarta 19h30 → 18h30).
- A **agenda geral da igreja não muda**: o horário oficial do evento continua o mesmo; o ajuste é só no que o time vê.
- Onde vale: tela inicial (próximo evento, minhas escalas, time de hoje, pendências do facilitador), Minhas escalas, Montar escala, Vagas abertas, Trocas, Ocorrências, "Adicionar à agenda" do celular e os WhatsApps do time (lembrete de véspera, vaga aberta, troca, chegada e ocorrência).
- Onde **não** vale: a Agenda da igreja, a programação do culto e o repertório (são o roteiro do culto, no horário oficial). No Montar escala, "Alterar dia/horário" (master) edita o horário oficial.
- **"Cheguei" (02/12)**: também segue o horário do time. Para a Projeção, o botão abre 3 h antes do horário do time e "chegou no horário" (+3 pontos) vale até o horário do time (ex.: quarta, até 18h30).
- **Atrasados (02/12)**: depois que o culto começa, o cartão vira "Acontecendo agora" e continua na tela inicial enquanto o "Cheguei" estiver aberto (até 4 h depois do horário do time), para quem chegou atrasado conseguir marcar.
- Para dar antecedência a outro ministério, basta mudar o número no banco (`update ministerios set antecedencia_min = 30 where nome = '...'`).

## Escala aberta: cada voluntário escolhe seus dias (03/12)

- Terceira forma de montar a escala, ao lado da **manual** e do **"Criar automático"**. Vale para qualquer ministério (pensada para a Projeção).
- **Facilitador** (Montar escala → "🙋 Escala aberta" → **Abrir escala para o time escolher**): escolhe **até quando** o time pode escolher (sugestão: 5 dias, sem passar da véspera do primeiro culto) e, se quiser, **quantos dias por pessoa**. Os cultos futuros do mês ficam **publicados com as vagas livres**. Pode mudar prazo/limite, **encerrar antes** ou **reabrir**. Na grade, o que o voluntário escolheu aparece com "🙋 Escolhido pelo voluntário".
- **Voluntário** (`/escolher`, "Escolha seus dias"): vê os cultos do mês no horário do time e toca em **"🙋 Quero servir · Função"**. Quem escolhe primeiro garante a vaga; o dia entra **já confirmado**. Pode **desistir** enquanto a escala estiver aberta (depois, só com "Não posso" ou troca). Dia definido pelo facilitador não pode ser desfeito por ali.
- Regras ao escolher: ser do ministério e **apto** na função; não ter marcado indisponibilidade no dia; não estar em outro ministério no culto; respeitar o **limite de dias** (um culto conta uma vez, mesmo com duas funções na Projeção). **Funções opcionais** (ex.: Câmera Grua) ficam fora.
- **Vagas que sobram depois do prazo (04/12)**: a escala **não fecha sozinha**. As vagas vazias continuam abertas para o time escolher (mesmas regras e limite) até o facilitador preenchê-las no Montar escala ou tocar em "Fechar as vagas para o time". O prazo passa a valer para o lembrete da véspera, o resumo ao facilitador e para **desistir** (depois do prazo, só com "Não posso" ou troca). O cartão da tela inicial continua enquanto houver vaga livre para a pessoa ("Ainda há vagas em dezembro: escolha a sua").
- **Avisos**: ao abrir, quem é apto recebe **WhatsApp + push** ("A escala de Projeção de dezembro está aberta: escolha os dias até 08/12") e vê o cartão **"🙋 Escala aberta · Escolher"** na tela inicial. Na **véspera do prazo**, quem ainda não está em nenhum dia do mês recebe um lembrete. **Depois do prazo**, os facilitadores recebem o resumo (vagas escolhidas e vazias); as vazias seguem abertas para o time até o facilitador preencher (manual ou "Sugerir"). Tudo pela rotina das 7h30.
