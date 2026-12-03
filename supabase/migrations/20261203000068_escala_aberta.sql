-- =============================================================================
-- Escala aberta: o facilitador abre o mês e cada voluntário escolhe os dias em que pode servir.
--   * Terceira forma de montar a escala (além de manual e "Criar automático").
--   * Abrir publica os cultos futuros do mês para o ministério (vagas livres à vista) e avisa
--     por WhatsApp + push quem é apto em alguma função do time.
--   * O voluntário escolhe em /escolher ("Escolha seus dias"): entra como titular já confirmado.
--     Pode desistir enquanto a escala estiver aberta. Respeita aptidão, disponibilidade,
--     conflito com outros ministérios e o limite de dias por pessoa (se houver).
--   * Prazo: até o fim do dia escolhido pelo facilitador. Na véspera do prazo, quem ainda não
--     escolheu nada recebe um lembrete. Depois do prazo, os facilitadores recebem o resumo
--     (vagas escolhidas e vazias) para completar no Montar escala.
--   * Funções opcionais (ex.: Câmera Grua) ficam fora da escolha.
-- =============================================================================

create table escalas_abertas (
  ministerio_id  uuid not null references ministerios(id) on delete cascade,
  mes            text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  prazo          date not null,
  max_por_pessoa smallint check (max_por_pessoa between 1 and 31),
  aberta_por     uuid references pessoas(id) on delete set null,
  aberta_em      timestamptz not null default now(),
  encerrada_em   timestamptz,
  aviso_prazo_em timestamptz,
  aviso_fim_em   timestamptz,
  primary key (ministerio_id, mes)
);
alter table escalas_abertas enable row level security;
create policy leitura on escalas_abertas for select to authenticated using (
  ministerio_id in (select id from ministerios where igreja_id = minha_igreja())
  and (sou_coordenador(ministerio_id)
       or exists (select 1 from membros_ministerio mm where mm.ministerio_id = escalas_abertas.ministerio_id and mm.pessoa_id = minha_pessoa()))
);
revoke insert, update, delete on escalas_abertas from anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on escalas_abertas from anon';
  end if;
end $$;

-- Marca o que o próprio voluntário escolheu (só isso pode ser desfeito por ele enquanto a escala está aberta)
alter table escalas add column escolhida boolean not null default false;

create function hoje_sp() returns date
language sql stable as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create function mes_do_evento(p_inicio timestamptz) returns text
language sql immutable as $$ select to_char(p_inicio at time zone 'America/Sao_Paulo', 'YYYY-MM') $$;

-- "2026-12" → "dezembro"
create function nome_mes_pt(p_mes text) returns text
language sql immutable as $$
  select (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[split_part(p_mes, '-', 2)::int]
$$;

-- Escala aberta em vigor (não encerrada e dentro do prazo)
create function escala_aberta_vigente(p_ministerio uuid, p_mes text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from escalas_abertas ea
                 where ea.ministerio_id = p_ministerio and ea.mes = p_mes
                   and ea.encerrada_em is null and ea.prazo >= hoje_sp())
$$;

-- Facilitador abre (ou reabre, mudando prazo/limite) a escala do mês
create function abrir_escala(p_ministerio uuid, p_mes text, p_prazo date, p_max smallint default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  ig uuid; mnome text; n int := 0; ev record; r record; chave text;
begin
  if not sou_coordenador(p_ministerio) then raise exception 'Só o facilitador do ministério pode abrir a escala'; end if;
  if p_mes is null or p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mês inválido'; end if;
  if p_prazo is null or p_prazo < hoje_sp() then raise exception 'O prazo precisa ser hoje ou uma data futura'; end if;
  if p_max is not null and (p_max < 1 or p_max > 31) then raise exception 'Limite de dias por pessoa inválido'; end if;
  select igreja_id, nome into ig, mnome from ministerios where id = p_ministerio;
  if not exists (select 1 from funcoes where ministerio_id = p_ministerio and ativo and not opcional) then
    raise exception 'Cadastre as funções do ministério antes de abrir a escala';
  end if;

  for ev in
    select e.id from eventos e
    where e.igreja_id = ig and not e.so_agenda and e.inicio > now() and mes_do_evento(e.inicio) = p_mes
      and not exists (select 1 from eventos_dispensados d where d.evento_id = e.id and d.ministerio_id = p_ministerio)
  loop
    insert into escalas_ministerio (evento_id, ministerio_id, publicada, publicada_em) values (ev.id, p_ministerio, true, now())
    on conflict (evento_id, ministerio_id) do update set publicada = true, publicada_em = coalesce(escalas_ministerio.publicada_em, now());
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'Não há cultos futuros neste mês para abrir'; end if;

  insert into escalas_abertas (ministerio_id, mes, prazo, max_por_pessoa, aberta_por)
  values (p_ministerio, p_mes, p_prazo, p_max, minha_pessoa())
  on conflict (ministerio_id, mes) do update
    set prazo = excluded.prazo, max_por_pessoa = excluded.max_por_pessoa,
        encerrada_em = null, aviso_prazo_em = null, aviso_fim_em = null;

  -- Aviso para quem pode escolher (apto em alguma função não opcional do time)
  for r in
    select distinct p.id, p.nome
    from membros_ministerio mm
    join pessoas p on p.id = mm.pessoa_id and p.ativo
    where mm.ministerio_id = p_ministerio
      and exists (select 1 from habilitacoes h join funcoes f on f.id = h.funcao_id
                  where h.pessoa_id = p.id and h.nivel = 'apto' and f.ministerio_id = p_ministerio and f.ativo and not f.opcional)
  loop
    chave := 'escala_aberta:' || p_ministerio || ':' || p_mes || ':' || r.id || ':' || p_prazo;
    perform enfileirar_whatsapp(r.id, 'escala_aberta', chave,
      case abs(hashtext(chave)) % 2
        when 0 then 'Oi, ' || split_part(r.nome, ' ', 1) || '! 🙋 A escala de ' || mnome || ' de ' || nome_mes_pt(p_mes)
                    || ' está aberta: escolha os dias em que você pode servir até ' || to_char(p_prazo, 'DD/MM') || '.'
        else split_part(r.nome, ' ', 1) || ', abrimos a escala de ' || nome_mes_pt(p_mes) || ' da ' || mnome
                    || ' 🙋 Escolha seus dias até ' || to_char(p_prazo, 'DD/MM') || '.'
      end
      || coalesce(' Cada pessoa escolhe até ' || p_max || case when p_max = 1 then ' dia.' else ' dias.' end, '')
      || E'\nÉ só abrir: https://maisconectados.com.br/escolher');
  end loop;
  return n;
end $$;

-- Facilitador encerra antes do prazo
create function encerrar_escala(p_ministerio uuid, p_mes text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not sou_coordenador(p_ministerio) then raise exception 'Só o facilitador do ministério pode encerrar a escala'; end if;
  update escalas_abertas set encerrada_em = now(), aviso_fim_em = coalesce(aviso_fim_em, now())
   where ministerio_id = p_ministerio and mes = p_mes and encerrada_em is null;
end $$;

-- Voluntário escolhe um dia (uma função de um culto)
create function escolher_dia(p_evento uuid, p_funcao uuid)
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
  if not found or ea.encerrada_em is not null or ea.prazo < hoje_sp() then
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

-- Voluntário desiste de um dia que ele mesmo escolheu (só com a escala ainda aberta)
create function desistir_dia(p_escala uuid)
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
  if not escala_aberta_vigente(e.ministerio_id, mes_do_evento(e.inicio)) or e.inicio <= now() or e.chegou_em is not null then
    raise exception 'A escala aberta já encerrou. Para sair, use "Não posso" ou peça uma troca';
  end if;
  delete from escalas where id = p_escala;
end $$;

-- O que o voluntário vê em "Escolha seus dias" (horário já no horário do time)
create function dias_para_escolher()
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
  where ea.encerrada_em is null and ea.prazo >= hoje_sp()
    and not exists (select 1 from eventos_dispensados d where d.evento_id = ev.id and d.ministerio_id = ea.ministerio_id)
  order by ev.inicio, m.nome, f.ordem
$$;

-- Rotina diária: lembrete na véspera do prazo e resumo para o facilitador depois do prazo
create function avisos_escalas_abertas()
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

  -- Depois do prazo: encerra e manda o resumo aos facilitadores
  for ea in
    select * from escalas_abertas where encerrada_em is null and prazo < hoje_sp()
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
        || case when vazias > 0 then ' Complete pelo Montar escala (manual ou "Sugerir"): https://maisconectados.com.br/montar' else ' Escala completa! 🙌' end) then
        n := n + 1;
      end if;
    end loop;
    update escalas_abertas set encerrada_em = now(), aviso_fim_em = now() where ministerio_id = ea.ministerio_id and mes = ea.mes;
  end loop;
  return n;
end $$;

-- Prioridade e validade dos novos avisos na fila
create or replace function tg_fila_whatsapp_regras()
returns trigger
language plpgsql as $$
begin
  new.prioridade := case new.tipo
    when 'ocorrencia'   then 1
    when 'vaga_aberta'  then 2
    when 'troca'        then 2
    when 'chegada'      then 2
    when 'aniversario'  then 4
    when 'boas_vindas'  then 4
    when 'maisfeliz'    then 4
    else 3                       -- lembrete, publicada, repertorio, mensagem_app, escala_aberta e novos tipos
  end;
  if new.valido_ate is null then
    new.valido_ate := case new.tipo
      when 'chegada'      then now() + interval '3 hours'
      when 'lembrete'     then now() + interval '14 hours'
      when 'aniversario'  then fim_do_dia_sp()
      when 'maisfeliz'    then fim_do_dia_sp()
      when 'ocorrencia'   then now() + interval '24 hours'
      when 'vaga_aberta'  then now() + interval '24 hours'
      when 'troca'        then now() + interval '24 hours'
      when 'repertorio'   then now() + interval '24 hours'
      when 'escala_aberta' then now() + interval '24 hours'
      when 'escala_aberta_fim' then now() + interval '48 hours'
      when 'publicada'    then now() + interval '48 hours'
      when 'mensagem_app' then now() + interval '48 hours'
      when 'boas_vindas'  then now() + interval '72 hours'
      else now() + interval '12 hours'
    end;
  end if;
  return new;
end;
$$;

-- Permissões: só quem está logado usa as funções do app; as internas só o servidor
revoke all on function abrir_escala(uuid, text, date, smallint), encerrar_escala(uuid, text), escolher_dia(uuid, uuid),
  desistir_dia(uuid), dias_para_escolher(), avisos_escalas_abertas(), escala_aberta_vigente(uuid, text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function abrir_escala(uuid, text, date, smallint), encerrar_escala(uuid, text), escolher_dia(uuid, uuid), desistir_dia(uuid), dias_para_escolher() to authenticated';
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function abrir_escala(uuid, text, date, smallint), encerrar_escala(uuid, text), escolher_dia(uuid, uuid), desistir_dia(uuid), dias_para_escolher(), avisos_escalas_abertas(), escala_aberta_vigente(uuid, text) from anon';
  end if;
end $$;
