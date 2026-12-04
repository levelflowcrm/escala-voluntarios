-- Escala aberta: o facilitador abre o mês, cada voluntário escolhe seus dias (com limite), desiste, encerra e avisos.
\set ON_ERROR_STOP 1
do $$
declare
  tm uuid; f uuid; f2 uuid; ig uuid; ev1 uuid; ev2 uuid; v_mes text; n int; esc uuid; txt text;
  a uuid; b uuid; c uuid; coord uuid;
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); ucoord uuid := gen_random_uuid();
begin
  select id, igreja_id into tm, ig from ministerios where nome = 'Transmissão';
  select id into f from funcoes where nome = 'Câmera Black';
  select id into f2 from funcoes where nome = 'Câmera Grua';
  update funcoes set opcional = true where id = f2;
  select id into a from pessoas where nome = 'Sérgio';
  select id into b from pessoas where nome = 'Diogo';
  select id into c from pessoas where nome = 'Thamires';
  select id into coord from pessoas where nome = 'Marcos';
  update pessoas set auth_user_id = ua, celular = '(11) 95402-4101' where id = a;
  update pessoas set auth_user_id = ub, celular = '(11) 95402-4102' where id = b;
  update pessoas set auth_user_id = uc, celular = '(11) 95402-4103' where id = c;
  update pessoas set auth_user_id = ucoord, celular = '(11) 95402-4104' where id = coord;
  insert into membros_ministerio (pessoa_id, ministerio_id, papel) values (a, tm, 'voluntario'), (b, tm, 'voluntario'), (c, tm, 'voluntario'), (coord, tm, 'coordenador')
    on conflict (pessoa_id, ministerio_id) do update set papel = excluded.papel;
  insert into habilitacoes (pessoa_id, funcao_id, nivel) values (a, f, 'apto'), (b, f, 'apto'), (c, f, 'aprendiz')
    on conflict (pessoa_id, funcao_id) do update set nivel = excluded.nivel;
  delete from bloqueios where pessoa_id in (a, b, c);

  -- Dois cultos num mês bem à frente (sem cultos fixos)
  v_mes := to_char((now() + interval '300 days') at time zone 'America/Sao_Paulo', 'YYYY-MM');
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto aberto 1', (v_mes || '-10 19:30:00-03')::timestamptz) returning id into ev1;
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto aberto 2', (v_mes || '-17 19:30:00-03')::timestamptz) returning id into ev2;
  delete from fila_whatsapp;

  -- Voluntário não abre a escala
  perform set_config('request.jwt.claim.sub', ua::text, true);
  begin
    perform abrir_escala(tm, v_mes, hoje_sp() + 5, 1::smallint);
    raise exception 'FALHOU: voluntário abriu a escala';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  -- Facilitador abre: publica os cultos e avisa quem é apto (A e B; C é aprendiz)
  perform set_config('request.jwt.claim.sub', ucoord::text, true);
  n := abrir_escala(tm, v_mes, hoje_sp() + 5, 1::smallint);
  if n < 2 then raise exception 'FALHOU: deveria abrir os 2 cultos (%)', n; end if;
  if not exists (select 1 from escalas_ministerio where evento_id = ev1 and ministerio_id = tm and publicada) then raise exception 'FALHOU: não publicou o culto'; end if;
  select texto into txt from fila_whatsapp where tipo = 'escala_aberta' and pessoa_id = a;
  if txt is null or txt not like '%/escolher%' or txt not like '%até 1 dia%' then raise exception 'FALHOU: aviso de escala aberta: %', txt; end if;
  if not exists (select 1 from fila_whatsapp where tipo = 'escala_aberta' and pessoa_id = b) then raise exception 'FALHOU: B não foi avisado'; end if;
  if exists (select 1 from fila_whatsapp where tipo = 'escala_aberta' and pessoa_id = c) then raise exception 'FALHOU: aprendiz foi avisado'; end if;

  -- A escolhe o culto 1: entra confirmado e marcado como escolhido
  perform set_config('request.jwt.claim.sub', ua::text, true);
  esc := escolher_dia(ev1, f);
  if not exists (select 1 from escalas where id = esc and status = 'confirmado' and escolhida and pessoa_id = a) then raise exception 'FALHOU: escolha não gravou'; end if;
  select count(*) into n from dias_para_escolher() where evento_id = ev1 and funcao_id = f and minha_escala = esc;
  if n <> 1 then raise exception 'FALHOU: dias_para_escolher não mostra a minha escolha'; end if;
  if exists (select 1 from dias_para_escolher() where funcao_id = f2) then raise exception 'FALHOU: função opcional apareceu para escolher'; end if;

  -- Limite de 1 dia: A não escolhe o culto 2
  begin
    perform escolher_dia(ev2, f);
    raise exception 'FALHOU: passou do limite de dias';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  -- B não pega a vaga que A escolheu; aprendiz C não escolhe
  perform set_config('request.jwt.claim.sub', ub::text, true);
  begin
    perform escolher_dia(ev1, f);
    raise exception 'FALHOU: B pegou a vaga já escolhida';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', uc::text, true);
  begin
    perform escolher_dia(ev2, f);
    raise exception 'FALHOU: aprendiz escolheu';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  -- A desiste do culto 1 e escolhe o 2
  perform set_config('request.jwt.claim.sub', ua::text, true);
  perform desistir_dia(esc);
  if exists (select 1 from escalas where id = esc) then raise exception 'FALHOU: desistir não tirou a escala'; end if;
  esc := escolher_dia(ev2, f);

  -- Indisponível no dia: B não escolhe
  insert into bloqueios (pessoa_id, inicio, fim) values (b, (v_mes || '-09')::date, (v_mes || '-11')::date);
  perform set_config('request.jwt.claim.sub', ub::text, true);
  begin
    perform escolher_dia(ev1, f);
    raise exception 'FALHOU: escolheu num dia bloqueado';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  delete from bloqueios where pessoa_id = b;

  -- Facilitador encerra: ninguém escolhe nem desiste mais
  perform set_config('request.jwt.claim.sub', ucoord::text, true);
  perform encerrar_escala(tm, v_mes);
  perform set_config('request.jwt.claim.sub', ub::text, true);
  begin
    perform escolher_dia(ev1, f);
    raise exception 'FALHOU: escolheu com a escala encerrada';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', ua::text, true);
  begin
    perform desistir_dia(esc);
    raise exception 'FALHOU: desistiu com a escala encerrada';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  if exists (select 1 from dias_para_escolher() where mes = v_mes) then raise exception 'FALHOU: escala encerrada ainda aparece para escolher'; end if;

  -- Rotina diária: véspera do prazo avisa só quem não escolheu nada; depois do prazo, resumo ao facilitador
  update escalas_abertas set encerrada_em = null, aviso_fim_em = null, prazo = hoje_sp() + 1, aberta_em = now() - interval '1 day'
   where ministerio_id = tm and mes = v_mes;
  delete from fila_whatsapp;
  perform avisos_escalas_abertas();
  if not exists (select 1 from fila_whatsapp where tipo = 'escala_aberta' and pessoa_id = b and texto like '%fecha amanhã%') then raise exception 'FALHOU: B (sem dias) não recebeu o lembrete do prazo'; end if;
  if exists (select 1 from fila_whatsapp where tipo = 'escala_aberta' and pessoa_id = a) then raise exception 'FALHOU: A (já escolheu) recebeu lembrete'; end if;

  update escalas_abertas set prazo = hoje_sp() - 1 where ministerio_id = tm and mes = v_mes;
  perform avisos_escalas_abertas();
  select texto into txt from fila_whatsapp where tipo = 'escala_aberta_fim' and pessoa_id = coord;
  if txt is null or txt not like '%1 vaga escolhida%' then raise exception 'FALHOU: resumo ao facilitador: %', txt; end if;
  if txt not like '%continuam abertas%' then raise exception 'FALHOU: resumo deveria dizer que as vagas seguem abertas: %', txt; end if;
  if (select encerrada_em from escalas_abertas where ministerio_id = tm and mes = v_mes) is not null then raise exception 'FALHOU: encerrou sozinha depois do prazo'; end if;
  -- Resumo vai uma vez só
  delete from fila_whatsapp;
  perform avisos_escalas_abertas();
  if exists (select 1 from fila_whatsapp where tipo = 'escala_aberta_fim') then raise exception 'FALHOU: repetiu o resumo'; end if;

  -- Depois do prazo: a vaga vazia continua aberta (B escolhe), mas A não desiste mais
  perform set_config('request.jwt.claim.sub', ub::text, true);
  if not exists (select 1 from dias_para_escolher() where evento_id = ev1 and funcao_id = f and ocupante is null) then
    raise exception 'FALHOU: vaga vazia sumiu depois do prazo';
  end if;
  perform escolher_dia(ev1, f);
  perform set_config('request.jwt.claim.sub', ua::text, true);
  begin
    perform desistir_dia(esc);
    raise exception 'FALHOU: desistiu depois do prazo';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  -- Vaga preenchida some da lista de vagas livres
  if exists (select 1 from dias_para_escolher() where evento_id = ev1 and funcao_id = f and ocupante is null) then
    raise exception 'FALHOU: vaga preenchida continua livre';
  end if;

  perform set_config('request.jwt.claim.sub', '', true);
  delete from escalas where evento_id in (ev1, ev2);
  delete from escalas_ministerio where evento_id in (ev1, ev2);
  delete from eventos where id in (ev1, ev2);
  delete from escalas_abertas where ministerio_id = tm;
  delete from fila_whatsapp;
  update funcoes set opcional = false where id = f2;
  raise notice 'OK: escala aberta';
end $$;
