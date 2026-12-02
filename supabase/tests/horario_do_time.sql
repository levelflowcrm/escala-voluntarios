-- Horário do time: a Projeção recebe todos os horários 1 hora antes; os outros ministérios, o horário da agenda.
\set ON_ERROR_STOP 1
do $$
declare
  pj uuid; tm uuid; fpj uuid; ftm uuid; ig uuid; ev uuid; a uuid; b uuid; txt text; inicio_ev timestamptz;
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

  delete from escalas where evento_id = ev;
  delete from escalas_ministerio where evento_id = ev;
  delete from eventos where id = ev;
  delete from fila_whatsapp;
  raise notice 'OK: horário do time';
end $$;
