-- =============================================================================
-- "Cheguei" no horário do time: para ministérios com antecedência (Projeção, 60 min),
--   * o botão abre 3 h antes e fecha 4 h depois do HORÁRIO DO TIME (ex.: quarta 18h30, não 19h30);
--   * "chegou no horário" (+3 pontos) vale até o horário do time.
-- Os outros ministérios (antecedência 0) continuam exatamente como antes.
-- =============================================================================

create or replace function registrar_chegada(p_escala uuid, p_lat double precision, p_lng double precision, p_precisao double precision default null)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  e record;
  ig record;
  agora timestamptz := now();
  dist double precision;
  folga double precision;
begin
  select es.status, es.chegou_em, ev.inicio - make_interval(mins => coalesce(m.antecedencia_min, 0)) as inicio, ev.igreja_id, coalesce(em.publicada, false) as publicada
    into e
    from escalas es
    join eventos ev on ev.id = es.evento_id
    join ministerios m on m.id = es.ministerio_id
    left join escalas_ministerio em on em.evento_id = es.evento_id and em.ministerio_id = es.ministerio_id
   where es.id = p_escala and es.pessoa_id = minha_pessoa();
  if not found then
    raise exception 'Escala não encontrada';
  end if;
  if e.status not in ('pendente', 'confirmado') then
    raise exception 'Esta escala não está ativa';
  end if;
  if not e.publicada then
    raise exception 'A escala ainda não foi publicada';
  end if;
  if e.chegou_em is not null then
    return e.chegou_em; -- já avisou: não muda o horário nem avisa de novo
  end if;
  if agora < e.inicio - interval '3 hours' or agora > e.inicio + interval '4 hours' then
    raise exception 'O botão Cheguei abre 3 horas antes do horário do seu time';
  end if;

  select latitude, longitude, raio_cheguei_m into ig from igrejas where id = e.igreja_id;
  if ig.latitude is not null and ig.longitude is not null then
    if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
      raise exception 'Precisamos da sua localização para confirmar que você está na igreja';
    end if;
    -- distância em metros (haversine)
    dist := 2 * 6371000 * asin(sqrt(
      power(sin(radians(p_lat - ig.latitude) / 2), 2) +
      cos(radians(ig.latitude)) * cos(radians(p_lat)) * power(sin(radians(p_lng - ig.longitude) / 2), 2)
    ));
    -- o GPS dentro de prédio erra; damos folga igual à imprecisão informada (no máximo 150 m)
    folga := least(greatest(coalesce(p_precisao, 0), 0), 150);
    if dist > ig.raio_cheguei_m + folga then
      raise exception 'Você parece estar longe da igreja. O "Cheguei" só funciona quando você está no local';
    end if;
  end if;

  update escalas
     set chegou_em = agora,
         status = 'confirmado',
         respondido_em = coalesce(respondido_em, agora)
   where id = p_escala;
  return agora;
end $$;

create or replace function calcular_pontuacao(p_pessoa uuid)
returns table (pontos int, nivel text, servidas int, no_horario int, cobriu int, assumiu int,
               trocou int, recusou int, sem_resposta int, sequencia int)
language plpgsql stable security definer set search_path = public as $$
declare
  v_serv int; v_hora int; v_assum int; v_rec int; v_sem int; v_cobriu int; v_trocou int; v_seq int; v_pts int;
begin
  select count(*) filter (where es.status = 'confirmado' and ev.inicio < now()),
         count(*) filter (where es.status = 'confirmado' and ev.inicio < now()
                            and es.chegou_em is not null and es.chegou_em <= ev.inicio - make_interval(mins => m.antecedencia_min)),
         count(*) filter (where es.status = 'confirmado' and ev.inicio < now() and es.assumida),
         count(*) filter (where es.status = 'recusado'),
         count(*) filter (where es.status = 'pendente' and ev.inicio < now())
    into v_serv, v_hora, v_assum, v_rec, v_sem
    from escalas es
    join eventos ev on ev.id = es.evento_id
    join ministerios m on m.id = es.ministerio_id
    join escalas_ministerio em on em.evento_id = es.evento_id and em.ministerio_id = es.ministerio_id and em.publicada
   where es.pessoa_id = p_pessoa and ev.inicio >= now() - interval '90 days';

  select count(*) into v_cobriu
    from trocas t join escalas e on e.id = t.escala_id join eventos ev on ev.id = e.evento_id
   where t.colega_id = p_pessoa and t.status = 'aceita' and ev.inicio >= now() - interval '90 days';
  select count(*) into v_trocou
    from trocas t join escalas e on e.id = t.escala_id join eventos ev on ev.id = e.evento_id
   where t.solicitante_id = p_pessoa and t.status = 'aceita' and ev.inicio >= now() - interval '90 days';

  -- Sequência (mesma janela de 90 dias): escalas realizadas, da mais recente para trás, até a primeira recusa, troca ou falta de resposta
  with h as (
    select es.status, row_number() over (order by ev.inicio desc) as rn
      from escalas es
      join eventos ev on ev.id = es.evento_id
      join escalas_ministerio em on em.evento_id = es.evento_id and em.ministerio_id = es.ministerio_id and em.publicada
     where es.pessoa_id = p_pessoa and ev.inicio < now() and ev.inicio >= now() - interval '90 days' and es.status in ('confirmado', 'recusado', 'pendente', 'trocado')
  )
  select coalesce(min(rn) filter (where status <> 'confirmado') - 1, count(*))::int into v_seq from h;

  v_pts := greatest(0, 10 * v_serv + 3 * v_hora + 8 * v_cobriu + 8 * v_assum + 2 * least(v_seq, 10)
                       - 4 * v_rec - 2 * v_trocou - 6 * v_sem);
  return query select v_pts,
    case when v_pts >= 180 then 'frutifera' when v_pts >= 120 then 'arvore' when v_pts >= 70 then 'arbusto' when v_pts >= 30 then 'plantinha' else 'semente' end,
    v_serv, v_hora, v_cobriu, v_assum, v_trocou, v_rec, v_sem, v_seq;
end $$;

