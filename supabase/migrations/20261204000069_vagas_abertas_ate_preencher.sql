-- =============================================================================
-- Escala aberta: as vagas que sobram depois do prazo CONTINUAM ABERTAS até o facilitador preencher.
--   * O prazo passa a valer para: lembrete na véspera, resumo ao facilitador e limite para DESISTIR.
--   * Depois do prazo, o time ainda pode escolher as vagas vazias (com as mesmas regras e limite).
--   * Uma vaga deixa de estar aberta quando alguém a escolhe ou o facilitador a preenche no Montar escala.
--   * A escala só fecha quando o facilitador toca em "Encerrar" (ou os cultos do mês passam).
-- =============================================================================

create or replace function escala_aberta_vigente(p_ministerio uuid, p_mes text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from escalas_abertas ea
                 where ea.ministerio_id = p_ministerio and ea.mes = p_mes
                   and ea.encerrada_em is null)
$$;

create or replace function escolher_dia(p_evento uuid, p_funcao uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := minha_pessoa(); f record; ev record; ea record; n int; novo uuid;
begin
  if eu is null then raise exception 'Você não está cadastrado(a) nesta igreja'; end if;
  select id, ministerio_id, ativo, opcional into f from funcoes where id = p_funcao;
  if not found or not f.ativo or f.opcional then raise exception 'Essa função não está na escala aberta'; end if;
  select id, inicio, so_agenda, igreja_id into ev from eventos where id = p_evento;
  if not found or ev.so_agenda then raise exception 'Culto não encontrado'; end if;
  if ev.inicio <= now() then raise exception 'Esse culto já começou'; end if;
  select * into ea from escalas_abertas where ministerio_id = f.ministerio_id and mes = mes_do_evento(ev.inicio);
  -- Depois do prazo, as vagas que sobraram continuam abertas até o facilitador preencher ou encerrar
  if not found or ea.encerrada_em is not null then
    raise exception 'A escala aberta deste mês já foi encerrada';
  end if;
  if exists (select 1 from eventos_dispensados d where d.evento_id = p_evento and d.ministerio_id = f.ministerio_id) then
    raise exception 'O time não serve neste culto';
  end if;
  if not exists (select 1 from membros_ministerio where pessoa_id = eu and ministerio_id = f.ministerio_id) then
    raise exception 'Você não faz parte deste ministério';
  end if;
  if not exists (select 1 from habilitacoes where pessoa_id = eu and funcao_id = p_funcao and nivel = 'apto') then
    raise exception 'Você ainda não está apto(a) nesta função';
  end if;
  if not disponivel_no_momento(eu, ev.inicio at time zone 'America/Sao_Paulo') then
    raise exception 'Você marcou que não pode nesse dia. Se mudou, ajuste em Minha disponibilidade';
  end if;
  if exists (select 1 from escalas where evento_id = p_evento and funcao_id = p_funcao and papel = 'titular' and status in ('pendente', 'confirmado')) then
    raise exception 'Essa vaga já foi escolhida por outra pessoa';
  end if;
  -- Limite de dias (um culto conta uma vez, mesmo com duas funções)
  if ea.max_por_pessoa is not null and not exists (
    select 1 from escalas where evento_id = p_evento and pessoa_id = eu and ministerio_id = f.ministerio_id
      and escolhida and status in ('pendente', 'confirmado')) then
    select count(distinct e.evento_id) into n
      from escalas e join eventos x on x.id = e.evento_id
     where e.pessoa_id = eu and e.ministerio_id = f.ministerio_id and e.escolhida
       and e.status in ('pendente', 'confirmado') and mes_do_evento(x.inicio) = ea.mes;
    if n >= ea.max_por_pessoa then
      raise exception 'Você já escolheu % %, o máximo deste mês', n, case when n = 1 then 'dia' else 'dias' end;
    end if;
  end if;

  insert into escalas_ministerio (evento_id, ministerio_id, publicada, publicada_em) values (p_evento, f.ministerio_id, true, now())
  on conflict (evento_id, ministerio_id) do update set publicada = true, publicada_em = coalesce(escalas_ministerio.publicada_em, now());
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, papel, status, respondido_em, escolhida)
  values (p_evento, f.ministerio_id, p_funcao, eu, 'titular', 'confirmado', now(), true)
  returning id into novo;
  return novo;
exception when unique_violation then
  raise exception 'Essa vaga acabou de ser escolhida por outra pessoa';
end $$;

create or replace function desistir_dia(p_escala uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare e record;
begin
  select es.id, es.escolhida, es.ministerio_id, es.chegou_em, es.status, ev.inicio into e
    from escalas es join eventos ev on ev.id = es.evento_id
   where es.id = p_escala and es.pessoa_id = minha_pessoa();
  if not found then raise exception 'Escala não encontrada'; end if;
  if not e.escolhida then
    raise exception 'Esse dia foi definido pelo facilitador. Para sair, use "Não posso" ou peça uma troca';
  end if;
  -- Desistir só até o prazo: depois dele, quem escolheu está firme (as vagas vazias seguem abertas)
  if not escala_aberta_vigente(e.ministerio_id, mes_do_evento(e.inicio))
     or (select prazo from escalas_abertas where ministerio_id = e.ministerio_id and mes = mes_do_evento(e.inicio)) < hoje_sp()
     or e.inicio <= now() or e.chegou_em is not null then
    raise exception 'O prazo para desistir já passou. Para sair, use "Não posso" ou peça uma troca';
  end if;
  delete from escalas where id = p_escala;
end $$;

create or replace function dias_para_escolher()
returns table (ministerio_id uuid, ministerio text, mes text, prazo date, max_por_pessoa smallint,
               evento_id uuid, titulo text, inicio timestamptz, funcao_id uuid, funcao text, ordem smallint,
               apto boolean, ocupante text, minha_escala uuid, escolhida boolean, disponivel boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.nome, ea.mes, ea.prazo, ea.max_por_pessoa,
         ev.id, ev.titulo, ev.inicio - make_interval(mins => m.antecedencia_min), f.id, f.nome, f.ordem,
         exists (select 1 from habilitacoes h where h.pessoa_id = minha_pessoa() and h.funcao_id = f.id and h.nivel = 'apto'),
         t.nome, case when t.pessoa_id = minha_pessoa() then t.id end, coalesce(t.escolhida, false),
         disponivel_no_momento(minha_pessoa(), ev.inicio at time zone 'America/Sao_Paulo')
  from escalas_abertas ea
  join ministerios m on m.id = ea.ministerio_id
  join membros_ministerio mm on mm.ministerio_id = ea.ministerio_id and mm.pessoa_id = minha_pessoa()
  join eventos ev on ev.igreja_id = m.igreja_id and not ev.so_agenda and ev.inicio > now() and mes_do_evento(ev.inicio) = ea.mes
  join funcoes f on f.ministerio_id = ea.ministerio_id and f.ativo and not f.opcional
  left join lateral (
    select e.id, e.pessoa_id, e.escolhida, p.nome from escalas e join pessoas p on p.id = e.pessoa_id
     where e.evento_id = ev.id and e.funcao_id = f.id and e.papel = 'titular' and e.status in ('pendente', 'confirmado')
     limit 1
  ) t on true
  where ea.encerrada_em is null
    and not exists (select 1 from eventos_dispensados d where d.evento_id = ev.id and d.ministerio_id = ea.ministerio_id)
  order by ev.inicio, m.nome, f.ordem
$$;

create or replace function avisos_escalas_abertas()
returns int
language plpgsql security definer set search_path = public as $$
declare ea record; r record; n int := 0; mnome text; escolhidas int; vazias int;
begin
  -- Véspera do prazo: quem é apto e ainda não está em nenhum dia do mês
  for ea in
    select * from escalas_abertas
     where encerrada_em is null and aviso_prazo_em is null and prazo = hoje_sp() + 1 and aberta_em < now() - interval '12 hours'
  loop
    select nome into mnome from ministerios where id = ea.ministerio_id;
    for r in
      select distinct p.id, p.nome
      from membros_ministerio mm
      join pessoas p on p.id = mm.pessoa_id and p.ativo
      where mm.ministerio_id = ea.ministerio_id
        and exists (select 1 from habilitacoes h join funcoes f on f.id = h.funcao_id
                    where h.pessoa_id = p.id and h.nivel = 'apto' and f.ministerio_id = ea.ministerio_id and f.ativo and not f.opcional)
        and not exists (select 1 from escalas e join eventos x on x.id = e.evento_id
                        where e.pessoa_id = p.id and e.ministerio_id = ea.ministerio_id
                          and e.status in ('pendente', 'confirmado') and mes_do_evento(x.inicio) = ea.mes)
    loop
      if enfileirar_whatsapp(r.id, 'escala_aberta', 'escala_aberta_prazo:' || ea.ministerio_id || ':' || ea.mes || ':' || r.id || ':' || ea.prazo,
        'Oi, ' || split_part(r.nome, ' ', 1) || '! ⏰ A escala aberta de ' || mnome || ' (' || nome_mes_pt(ea.mes) || ') fecha amanhã, '
        || to_char(ea.prazo, 'DD/MM') || ', e você ainda não escolheu nenhum dia. Escolha aqui: https://maisconectados.com.br/escolher') then
        n := n + 1;
      end if;
    end loop;
    update escalas_abertas set aviso_prazo_em = now() where ministerio_id = ea.ministerio_id and mes = ea.mes;
  end loop;

  -- Depois do prazo: resumo aos facilitadores (uma vez). A escala NÃO encerra: as vagas vazias
  -- continuam abertas para o time escolher até o facilitador preencher ou encerrar.
  for ea in
    select * from escalas_abertas where encerrada_em is null and aviso_fim_em is null and prazo < hoje_sp()
  loop
    select nome into mnome from ministerios where id = ea.ministerio_id;
    select count(*) filter (where t.id is not null and t.escolhida), count(*) filter (where t.id is null)
      into escolhidas, vazias
      from eventos ev
      join ministerios m on m.id = ea.ministerio_id and ev.igreja_id = m.igreja_id
      join funcoes f on f.ministerio_id = ea.ministerio_id and f.ativo and not f.opcional
      left join lateral (select e.id, e.escolhida from escalas e where e.evento_id = ev.id and e.funcao_id = f.id
                           and e.papel = 'titular' and e.status in ('pendente', 'confirmado') limit 1) t on true
     where not ev.so_agenda and ev.inicio > now() and mes_do_evento(ev.inicio) = ea.mes
       and not exists (select 1 from eventos_dispensados d where d.evento_id = ev.id and d.ministerio_id = ea.ministerio_id);
    for r in
      select mm.pessoa_id from membros_ministerio mm where mm.ministerio_id = ea.ministerio_id and mm.papel = 'coordenador'
    loop
      if enfileirar_whatsapp(r.pessoa_id, 'escala_aberta_fim', 'escala_aberta_fim:' || ea.ministerio_id || ':' || ea.mes || ':' || r.pessoa_id || ':' || ea.prazo,
        '📋 A escala aberta de ' || mnome || ' (' || nome_mes_pt(ea.mes) || ') encerrou: ' || escolhidas
        || case when escolhidas = 1 then ' vaga escolhida' else ' vagas escolhidas' end || ' pelo time e '
        || vazias || case when vazias = 1 then ' ainda vazia.' else ' ainda vazias.' end
        || case when vazias > 0 then ' As vazias continuam abertas para o time escolher até você preencher pelo Montar escala (manual ou "Sugerir"): https://maisconectados.com.br/montar' else ' Escala completa! 🙌' end) then
        n := n + 1;
      end if;
    end loop;
    update escalas_abertas set aviso_fim_em = now() where ministerio_id = ea.ministerio_id and mes = ea.mes;
  end loop;
  return n;
end $$;
