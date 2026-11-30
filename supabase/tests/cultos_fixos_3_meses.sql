-- Cultos fixos sempre criados para os próximos 3 meses: datas certas, sem duplicar, respeitando
-- pausas, nunca no passado, e culto apagado não volta.
\set ON_ERROR_STOP 1

do $$
declare
  ig uuid; n int; n2 int; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  limite date; esperado int := 0; tp record; d date; ev uuid; dia_apagado date; qua uuid;
begin
  select igreja_id into ig from ministerios where nome = 'Transmissão';
  limite := (date_trunc('month', hoje) + interval '4 months')::date - 1;
  -- começa do zero: sem cultos fixos de hoje em diante e sem pausas
  delete from eventos e using tipos_evento t
   where t.id = e.tipo_evento_id and t.dia_semana is not null
     and coalesce(e.ocorrencia, (e.inicio at time zone 'America/Sao_Paulo')::date) >= hoje;
  delete from pausas_cultos where igreja_id = ig;

  -- quantos deveriam existir: um por dia da semana de cada culto fixo ativo, de hoje até o fim do 3º mês seguinte
  for tp in select dia_semana from tipos_evento where igreja_id = ig and ativo and dia_semana is not null loop
    d := hoje;
    while d <= limite loop
      if extract(dow from d) = tp.dia_semana then esperado := esperado + 1; end if;
      d := d + 1;
    end loop;
  end loop;
  if esperado < 30 then raise exception 'FALHOU: teste sem cultos fixos suficientes (%)', esperado; end if;

  create temp table _antes on commit drop as select id from eventos;
  n := garantir_cultos_fixos_da_igreja(ig, 3);
  if n <> esperado then raise exception 'FALHOU: criou % cultos, esperava %', n, esperado; end if;

  -- datas e horários certos (dia da semana e hora do culto fixo, no fuso de São Paulo)
  if exists (
    select 1 from eventos e join tipos_evento t on t.id = e.tipo_evento_id
     where t.dia_semana is not null and e.ocorrencia >= hoje
       and (extract(dow from e.ocorrencia) <> t.dia_semana
            or (e.inicio at time zone 'America/Sao_Paulo')::time <> coalesce(t.hora, '19:00')
            or (e.inicio at time zone 'America/Sao_Paulo')::date <> e.ocorrencia
            or e.titulo <> t.nome)) then
    raise exception 'FALHOU: culto fixo com dia, hora ou título errado';
  end if;
  if exists (select 1 from eventos e where e.id not in (select id from _antes)
              and (e.ocorrencia < hoje or e.inicio < now() - interval '1 day')) then
    raise exception 'FALHOU: criou culto em dia que já passou';
  end if;

  -- rodar de novo não duplica
  n2 := garantir_cultos_fixos_da_igreja(ig, 3);
  if n2 <> 0 then raise exception 'FALHOU: segunda execução criou % cultos', n2; end if;

  -- culto que mudou de horário continua contando como "existe" no dia dele
  select e.id, e.ocorrencia into ev, dia_apagado from eventos e join tipos_evento t on t.id = e.tipo_evento_id
   where t.dia_semana is not null and e.ocorrencia > hoje order by e.ocorrencia limit 1;
  update eventos set inicio = inicio + interval '1 hour' where id = ev;
  if garantir_cultos_fixos_da_igreja(ig, 3) <> 0 then raise exception 'FALHOU: recriou culto que só mudou de horário'; end if;

  -- apagar um culto fixo deixa uma pausa e ele não volta
  delete from eventos where id = ev;
  if not exists (select 1 from pausas_cultos where igreja_id = ig and dia_apagado between de and ate) then
    raise exception 'FALHOU: apagar o culto não registrou a pausa';
  end if;
  if garantir_cultos_fixos_da_igreja(ig, 3) <> 0 then raise exception 'FALHOU: culto apagado voltou'; end if;

  -- removida a pausa, o culto volta
  delete from pausas_cultos where igreja_id = ig and dia_apagado between de and ate;
  if garantir_cultos_fixos_da_igreja(ig, 3) <> 1 then raise exception 'FALHOU: culto não voltou depois de remover a pausa'; end if;

  -- pausa de um período (ex.: férias) para todos os cultos impede a criação nesses dias
  -- um culto fixo qualquer (os outros testes podem ter mudado o dia da quarta)
  select id into qua from tipos_evento where igreja_id = ig and ativo and dia_semana is not null order by nome limit 1;
  delete from eventos where tipo_evento_id = qua and ocorrencia between hoje + 14 and hoje + 27;
  delete from pausas_cultos where igreja_id = ig;
  insert into pausas_cultos (igreja_id, tipo_evento_id, de, ate, motivo) values (ig, null, hoje + 14, hoje + 27, 'Recesso');
  if garantir_cultos_fixos_da_igreja(ig, 3) <> 0 then raise exception 'FALHOU: criou culto dentro do recesso'; end if;

  delete from pausas_cultos where igreja_id = ig;
  raise notice 'Cultos fixos 3 meses: % criados, sem duplicar, com pausas OK', esperado;
end $$;

-- Pela função do app (pessoa logada) também funciona e não duplica
do $$
declare u uuid := gen_random_uuid(); p uuid; n int;
begin
  select id into p from pessoas where nome = 'Diogo';
  update pessoas set auth_user_id = u where id = p;
  perform set_config('request.jwt.claim.sub', u::text, true);
  set local role authenticated;
  n := garantir_cultos_fixos();
  if n <> 2 then raise exception 'FALHOU: a função do app deveria recriar os 2 cultos do recesso (criou %, igreja %)', n, minha_igreja(); end if;
  if garantir_cultos_fixos() <> 0 then raise exception 'FALHOU: a função do app duplicou'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
  update pessoas set auth_user_id = null where id = p;
  raise notice 'Cultos fixos 3 meses pela função do app OK';
end $$;
