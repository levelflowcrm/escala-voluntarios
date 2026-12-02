-- Horário do time: a Projeção recebe todos os horários 1 hora antes; os outros ministérios, o horário da agenda.
\set ON_ERROR_STOP 1
do $$
declare
  pj uuid; tm uuid; ev2 uuid; h0 int; h1 int; t0 int; t1 int; fpj uuid; ftm uuid; ig uuid; ev uuid; a uuid; b uuid; txt text; inicio_ev timestamptz;
begin
  select id, igreja_id into pj, ig from ministerios where nome = 'Projeção';
  select id into tm from ministerios where nome = 'Transmissão';
  -- (no banco de teste o seed cria os ministérios depois das migrações; em produção a migração já marca a Projeção)
  update ministerios set antecedencia_min = 60 where id = pj;
  if (select antecedencia_min from ministerios where id = tm) <> 0 then raise exception 'FALHOU: Transmissão não deveria ter antecedência'; end if;
  select id into fpj from funcoes where ministerio_id = pj order by ordem limit 1;
  select id into ftm from funcoes where ministerio_id = tm order by ordem limit 1;
  select id into a from pessoas where nome = 'Sérgio';
  select id into b from pessoas where nome = 'Diogo';
  update pessoas set celular = '(11) 95402-4091' where id = a;
  update pessoas set celular = '(11) 95402-4092' where id = b;

  -- Culto amanhã às 19:30 (horário de Brasília)
  inicio_ev := (((now() at time zone 'America/Sao_Paulo')::date + 1)::text || ' 19:30:00-03')::timestamptz;
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto horário do time', inicio_ev) returning id into ev;

  -- Rótulo: Projeção 18:30, Transmissão 19:30; o rótulo antigo (sem ministério) continua com o oficial
  txt := rotulo_evento_whatsapp(ev, pj);
  if txt not like '%às 18:30' then raise exception 'FALHOU: rótulo da Projeção deveria ser 18:30: %', txt; end if;
  txt := rotulo_evento_whatsapp(ev, tm);
  if txt not like '%às 19:30' then raise exception 'FALHOU: rótulo da Transmissão deveria ser 19:30: %', txt; end if;
  txt := rotulo_evento_whatsapp(ev);
  if txt not like '%às 19:30' then raise exception 'FALHOU: rótulo oficial deveria ser 19:30: %', txt; end if;

  -- Lembrete de véspera: A (Projeção) vê 18:30; B (Transmissão) vê 19:30
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev, pj, true), (ev, tm, true);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev, pj, fpj, a, 'confirmado'), (ev, tm, ftm, b, 'confirmado');
  delete from fila_whatsapp;
  perform enfileirar_lembretes();
  select texto into txt from fila_whatsapp where tipo = 'lembrete' and pessoa_id = a;
  if txt is null or txt not like '%• 18:30 Culto horário do time%' then raise exception 'FALHOU: lembrete da Projeção: %', txt; end if;
  select texto into txt from fila_whatsapp where tipo = 'lembrete' and pessoa_id = b;
  if txt is null or txt not like '%• 19:30 Culto horário do time%' then raise exception 'FALHOU: lembrete da Transmissão: %', txt; end if;

  -- A agenda da igreja não muda
  if (select inicio from eventos where id = ev) <> inicio_ev then raise exception 'FALHOU: horário oficial do evento mudou'; end if;

  -- Antecedência fora do limite é recusada
  begin
    update ministerios set antecedencia_min = 300 where id = pj;
    raise exception 'FALHOU: aceitou antecedência de 300 min';
  exception when check_violation then null;
  end;

  -- Pontuação: culto que já passou às 19:30; os dois chegaram às 18:45.
  -- Projeção (horário do time 18:30) chegou atrasada; Transmissão (19:30) chegou no horário.
  select no_horario into h0 from calcular_pontuacao(a);
  select no_horario into t0 from calcular_pontuacao(b);
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto passado horário do time', inicio_ev - interval '3 days') returning id into ev2;
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev2, pj, true), (ev2, tm, true);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status, chegou_em) values
    (ev2, pj, fpj, a, 'confirmado', inicio_ev - interval '3 days' - interval '45 minutes'),
    (ev2, tm, ftm, b, 'confirmado', inicio_ev - interval '3 days' - interval '45 minutes');
  select no_horario into h1 from calcular_pontuacao(a);
  select no_horario into t1 from calcular_pontuacao(b);
  if h1 <> h0 then raise exception 'FALHOU: Projeção chegou 18:45 para o time das 18:30 e ganhou pontualidade'; end if;
  if t1 <> t0 + 1 then raise exception 'FALHOU: Transmissão chegou 18:45 para 19:30 e não ganhou pontualidade'; end if;
  update escalas set chegou_em = inicio_ev - interval '3 days' - interval '75 minutes' where evento_id = ev2 and pessoa_id = a;
  select no_horario into h1 from calcular_pontuacao(a);
  if h1 <> h0 + 1 then raise exception 'FALHOU: Projeção chegou 18:15 e não ganhou pontualidade'; end if;
  delete from escalas where evento_id = ev2;
  delete from escalas_ministerio where evento_id = ev2;
  delete from eventos where id = ev2;

  delete from escalas where evento_id = ev;
  delete from escalas_ministerio where evento_id = ev;
  delete from eventos where id = ev;
  delete from fila_whatsapp;
  raise notice 'OK: horário do time';
end $$;

-- "Cheguei" da Projeção abre 3 h antes do horário do time (1 h antes da janela dos outros times).
do $$
declare
  pj uuid; tm uuid; fpj uuid; ftm uuid; ig uuid; ev uuid; a uuid; b uuid; esa uuid; esb uuid;
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
begin
  select id, igreja_id into pj, ig from ministerios where nome = 'Projeção';
  select id into tm from ministerios where nome = 'Transmissão';
  update ministerios set antecedencia_min = 60 where id = pj;
  select id into fpj from funcoes where ministerio_id = pj order by ordem limit 1;
  select id into ftm from funcoes where ministerio_id = tm order by ordem limit 1;
  select id into a from pessoas where nome = 'Sérgio';
  select id into b from pessoas where nome = 'Diogo';
  update pessoas set auth_user_id = ua where id = a;
  update pessoas set auth_user_id = ub where id = b;

  -- Culto daqui a 3h30: a Projeção (time às 2h30 daqui) já pode marcar; a Transmissão ainda não
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto cheguei do time', now() + interval '3 hours 30 minutes') returning id into ev;
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev, pj, true), (ev, tm, true);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev, pj, fpj, a, 'confirmado') returning id into esa;
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev, tm, ftm, b, 'confirmado') returning id into esb;

  perform set_config('request.jwt.claim.sub', ua::text, true);
  perform registrar_chegada(esa, -23.465533, -46.5133597);
  if (select chegou_em from escalas where id = esa) is null then raise exception 'FALHOU: Projeção não conseguiu marcar Cheguei na janela do time'; end if;

  perform set_config('request.jwt.claim.sub', ub::text, true);
  begin
    perform registrar_chegada(esb, -23.465533, -46.5133597);
    raise exception 'FALHOU: Transmissão marcou Cheguei antes da janela';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', '', true);
  delete from escalas where evento_id = ev;
  delete from escalas_ministerio where evento_id = ev;
  delete from eventos where id = ev;
  delete from fila_whatsapp;
  raise notice 'OK: Cheguei no horário do time';
end $$;
