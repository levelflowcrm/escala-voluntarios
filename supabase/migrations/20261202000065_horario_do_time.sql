-- =============================================================================
-- Horário do time: alguns ministérios chegam antes do horário da agenda da igreja.
-- A Projeção vê TODOS os horários 1 hora antes (culto de domingo 9h → 8h; quarta 19h30 → 18h30).
--   * A agenda geral da igreja continua com o horário oficial (eventos.inicio não muda).
--   * O app mostra o horário do time em: tela inicial, Minhas escalas, Montar escala, Vagas,
--     Trocas, Ocorrências, Time de hoje e no "Adicionar à agenda" do celular.
--   * Os WhatsApps com horário que vão para o time (lembrete de véspera, vaga aberta, troca,
--     chegada e ocorrência) também usam o horário do time.
--   * A programação do culto e o repertório continuam com o horário oficial do culto.
-- =============================================================================

alter table ministerios add column antecedencia_min smallint not null default 0
  check (antecedencia_min between 0 and 240);
comment on column ministerios.antecedencia_min is
  'Minutos que o time chega antes do horário da agenda da igreja; o app mostra ao time o horário já adiantado.';

update ministerios set antecedencia_min = 60 where nome = 'Projeção';

-- "Culto de Domingo, domingo 06/12 às 08:00" (horário do time do ministério)
create function rotulo_evento_whatsapp(p_evento uuid, p_ministerio uuid)
returns text
language sql stable security definer set search_path = public as $$
  select ev.titulo || ', ' ||
    (array['domingo','segunda','terça','quarta','quinta','sexta','sábado'])[extract(dow from x.h)::int + 1]
    || ' ' || to_char(x.h, 'DD/MM') || ' às ' || to_char(x.h, 'HH24:MI')
  from eventos ev
  cross join lateral (
    select (ev.inicio - make_interval(mins => coalesce((select m.antecedencia_min from ministerios m where m.id = p_ministerio), 0)))
           at time zone 'America/Sao_Paulo' as h
  ) x
  where ev.id = p_evento
$$;
revoke execute on function rotulo_evento_whatsapp(uuid, uuid) from public, authenticated, anon;

-- Chegada: avisa os coordenadores do ministério (horário do time).
create or replace function tg_whatsapp_chegada()
returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; quem text; fn text; rot text; chave text;
begin
  if new.chegou_em is null or old.chegou_em is not null then return new; end if;
  select nome into quem from pessoas where id = new.pessoa_id;
  select nome into fn from funcoes where id = new.funcao_id;
  rot := rotulo_evento_whatsapp(new.evento_id, new.ministerio_id);
  for c in
    select mm.pessoa_id, p.nome from membros_ministerio mm join pessoas p on p.id = mm.pessoa_id
    where mm.ministerio_id = new.ministerio_id and mm.papel = 'coordenador' and mm.pessoa_id <> new.pessoa_id
  loop
    chave := 'chegada:' || new.id || ':' || c.pessoa_id;
    perform enfileirar_whatsapp(c.pessoa_id, 'chegada', chave,
      case abs(hashtext(chave)) % 3
        when 0 then 'Oi, ' || c.nome || '! ' || quem || ' acabou de chegar' || coalesce(' para ' || fn, '') || ' (' || rot || ').'
        when 1 then c.nome || ', aviso rápido: ' || quem || ' já está na igreja' || coalesce(' (' || fn || ')', '') || ' — ' || rot || '.'
        else 'Olá, ' || c.nome || '. ' || quem || ' chegou' || coalesce(' e vai servir em ' || fn, '') || ' (' || rot || ').'
      end);
  end loop;
  return new;
end;
$$;

-- Troca pedida / respondida (horário do time da escala).
create or replace function tg_whatsapp_troca()
returns trigger
language plpgsql security definer set search_path = public as $$
declare ev uuid; mn uuid; rot text; solic text; colega text; chave text;
begin
  select e.evento_id, e.ministerio_id into ev, mn from escalas e where e.id = new.escala_id;
  rot := rotulo_evento_whatsapp(ev, mn);
  select nome into solic from pessoas where id = new.solicitante_id;
  select nome into colega from pessoas where id = new.colega_id;
  if tg_op = 'INSERT' and new.status = 'pendente' then
    chave := 'troca:' || new.id || ':pedido';
    perform enfileirar_whatsapp(new.colega_id, 'troca', chave,
      case abs(hashtext(chave)) % 2
        when 0 then 'Oi, ' || colega || '! ' || solic || ' pediu para trocar a escala de ' || rot || ' com você. Abra o Mais Conectados para aceitar ou recusar: https://maisconectados.com.br/trocas'
        else colega || ', ' || solic || ' precisa de uma troca em ' || rot || ' e pediu a sua ajuda. Responda pelo app: https://maisconectados.com.br/trocas'
      end);
  elsif tg_op = 'UPDATE' and old.status = 'pendente' and new.status in ('aceita', 'recusada') then
    chave := 'troca:' || new.id || ':' || new.status;
    perform enfileirar_whatsapp(new.solicitante_id, 'troca', chave,
      case when new.status = 'aceita'
        then 'Oi, ' || solic || '! ' || colega || ' aceitou a troca de ' || rot || '. A escala já foi atualizada.'
        else 'Oi, ' || solic || '. ' || colega || ' não pôde trocar ' || rot || '. Você continua escalado(a); tente outro colega pelo app.'
      end);
  end if;
  return new;
end;
$$;

-- Vaga aberta (horário do time).
create or replace function tg_whatsapp_vaga_aberta()
returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; rot text; chave text;
begin
  if new.status <> 'recusado' or old.status = 'recusado' then return new; end if;
  if new.papel <> 'titular' or new.funcao_id is null then return new; end if;
  rot := rotulo_evento_whatsapp(new.evento_id, new.ministerio_id);
  for m in
    select mm.pessoa_id, p.nome from membros_ministerio mm join pessoas p on p.id = mm.pessoa_id
    where mm.ministerio_id = new.ministerio_id
      and mm.pessoa_id <> new.pessoa_id
      and pode_assumir_vaga(mm.pessoa_id, new.evento_id, new.funcao_id)
  loop
    chave := 'vaga:' || new.evento_id || ':' || m.pessoa_id;
    perform enfileirar_whatsapp(m.pessoa_id, 'vaga_aberta', chave,
      case abs(hashtext(chave)) % 2
        when 0 then 'Oi, ' || split_part(m.nome, ' ', 1) || '! 🙋 Abriu vaga para servir em ' || rot || '. Se puder ajudar, assuma pelo app: https://maisconectados.com.br/vagas'
        else split_part(m.nome, ' ', 1) || ', precisamos de voluntário em ' || rot || '. Se você puder, é só assumir a vaga aqui: https://maisconectados.com.br/vagas'
      end);
  end loop;
  return new;
end;
$$;

-- Ocorrência: avisa os facilitadores do ministério (horário do time).
create or replace function tg_whatsapp_ocorrencia()
returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; autor text; ministerio text; onde text; resumo text; alerta text;
begin
  select split_part(nome, ' ', 1) into autor from pessoas where id = new.autor_id;
  select nome into ministerio from ministerios where id = new.ministerio_id;
  onde := case when new.evento_id is null then '' else ' em ' || rotulo_evento_whatsapp(new.evento_id, new.ministerio_id) end;
  resumo := case when length(new.texto) > 280 then left(new.texto, 277) || '...' else new.texto end;
  alerta := case new.gravidade when 'urgente' then '🚨 Ocorrência URGENTE' when 'informativa' then 'ℹ️ Ocorrência' else '⚠️ Ocorrência' end;
  for c in
    select mm.pessoa_id from membros_ministerio mm
    where mm.ministerio_id = new.ministerio_id and mm.papel = 'coordenador' and mm.pessoa_id <> new.autor_id
  loop
    perform enfileirar_whatsapp(c.pessoa_id, 'ocorrencia', 'ocorrencia:' || new.id || ':' || c.pessoa_id,
      alerta || ' (' || ministerio || ')' || onde || E'\n' || autor || ' registrou: "' || resumo || '"'
      || E'\nVer e responder: https://maisconectados.com.br/ocorrencias');
  end loop;
  return new;
end;
$$;

-- Lembrete de véspera: cada linha mostra o horário do time da escala (Projeção: 1 hora antes).
create or replace function enfileirar_lembretes()
returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; amanha date := (now() at time zone 'America/Sao_Paulo')::date + 1; chave text; fecho text;
begin
  -- fila antiga (enviada há mais de 30 dias) não precisa ficar guardada
  delete from fila_whatsapp where criado_em < now() - interval '30 days';

  for r in
    select s.pessoa_id, p.nome,
           string_agg('• ' || to_char((ev.inicio - make_interval(mins => m.antecedencia_min)) at time zone 'America/Sao_Paulo', 'HH24:MI') || ' ' || ev.titulo || coalesce(' (' || f.nome || ')', ''),
                      E'\n' order by ev.inicio) as lista,
           bool_or(s.status = 'pendente') as tem_pendente
    from escalas s
    join eventos ev on ev.id = s.evento_id and not ev.so_agenda
    join pessoas p on p.id = s.pessoa_id
    join ministerios m on m.id = s.ministerio_id
    join escalas_ministerio em on em.evento_id = s.evento_id and em.ministerio_id = s.ministerio_id and em.publicada
    left join funcoes f on f.id = s.funcao_id
    where (ev.inicio at time zone 'America/Sao_Paulo')::date = amanha
      and s.status in ('pendente', 'confirmado')
    group by s.pessoa_id, p.nome
  loop
    chave := 'lembrete:' || r.pessoa_id || ':' || amanha;
    fecho := case when r.tem_pendente
      then 'Ainda falta confirmar sua presença: https://maisconectados.com.br'
      else 'Sua presença já está confirmada. Se algo mudar, avise pelo app.' end;
    if enfileirar_whatsapp(r.pessoa_id, 'lembrete', chave,
      case abs(hashtext(chave)) % 2
        when 0 then 'Oi, ' || r.nome || '! Lembrete: amanhã você serve na igreja.' || E'\n' || r.lista || E'\n' || fecho
        else r.nome || ', passando para lembrar da sua escala de amanhã:' || E'\n' || r.lista || E'\n' || fecho
      end) then
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;


