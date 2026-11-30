-- =============================================================================
-- Agenda sempre com os cultos fixos dos próximos 3 meses.
--
--   * garantir_cultos_fixos(): cria, de HOJE até o fim do 3º mês seguinte, os cultos fixos
--     (tipos de evento com dia da semana: quarta, domingo manhã e noite) que ainda não existem.
--     Respeita as pausas e não duplica (um culto fixo "existe" no dia para o qual foi gerado,
--     mesmo se depois mudou de horário). Nunca cria culto em dia que já passou.
--     Roda ao abrir a Agenda (qualquer pessoa da igreja) e na rotina diária das 7h30.
--   * Apagar um culto fixo (pela Agenda, pelo Montar escala ou direto no banco) registra uma
--     pausa naquele dia, para a criação automática não trazê-lo de volta. Para desfazer,
--     o master remove a pausa em "Cultos fixos".
-- =============================================================================

-- Núcleo: garante os cultos de UMA igreja (uso interno e da rotina diária)
create function garantir_cultos_fixos_da_igreja(p_igreja uuid, p_meses int default 3)
returns int
language plpgsql security definer set search_path = public as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ate date;
  t record; d date; n int := 0;
begin
  if p_igreja is null then return 0; end if;
  -- fim do mês que está p_meses à frente do mês atual
  ate := (date_trunc('month', hoje) + make_interval(months => p_meses + 1))::date - 1;
  -- uma criação por vez por igreja (duas telas abertas ao mesmo tempo não duplicam)
  perform pg_advisory_xact_lock(hashtext('cultos_fixos:' || p_igreja));

  for t in
    select id, nome, dia_semana, coalesce(hora, '19:00'::time) as hora
      from tipos_evento
     where igreja_id = p_igreja and ativo and dia_semana is not null
  loop
    -- primeiro dia >= hoje com o dia da semana do culto
    d := hoje + ((t.dia_semana - extract(dow from hoje)::int + 7) % 7);
    while d <= ate loop
      if not exists (
           select 1 from eventos e
            where e.igreja_id = p_igreja and e.tipo_evento_id = t.id
              and coalesce(e.ocorrencia, (e.inicio at time zone 'America/Sao_Paulo')::date) = d)
         and not exists (
           select 1 from pausas_cultos pc
            where pc.igreja_id = p_igreja
              and (pc.tipo_evento_id is null or pc.tipo_evento_id = t.id)
              and d between pc.de and pc.ate) then
        insert into eventos (igreja_id, tipo_evento_id, titulo, inicio, ocorrencia)
        values (p_igreja, t.id, t.nome, (d + t.hora) at time zone 'America/Sao_Paulo', d);
        n := n + 1;
      end if;
      d := d + 7;
    end loop;
  end loop;
  return n;
end $$;
revoke all on function garantir_cultos_fixos_da_igreja(uuid, int) from public, anon, authenticated;

-- Para o app: garante os cultos da igreja de quem está logado
create function garantir_cultos_fixos() returns int
language sql security definer set search_path = public as $$
  select garantir_cultos_fixos_da_igreja(minha_igreja(), 3)
$$;
revoke all on function garantir_cultos_fixos() from public, anon;

-- Para a rotina diária: todas as igrejas
create function garantir_cultos_fixos_todas() returns int
language sql security definer set search_path = public as $$
  select coalesce(sum(garantir_cultos_fixos_da_igreja(id, 3)), 0)::int from igrejas
$$;
revoke all on function garantir_cultos_fixos_todas() from public, anon, authenticated;

-- Apagar um culto fixo de hoje em diante deixa uma pausa no dia (não volta sozinho)
create function tg_culto_fixo_apagado() returns trigger
language plpgsql security definer set search_path = public as $$
declare dia date;
begin
  if old.tipo_evento_id is null then return old; end if;
  if not exists (select 1 from tipos_evento t where t.id = old.tipo_evento_id and t.dia_semana is not null) then return old; end if;
  if not exists (select 1 from igrejas where id = old.igreja_id) then return old; end if;  -- igreja sendo apagada
  dia := coalesce(old.ocorrencia, (old.inicio at time zone 'America/Sao_Paulo')::date);
  if dia < (now() at time zone 'America/Sao_Paulo')::date then return old; end if;
  if not exists (select 1 from pausas_cultos pc
                  where pc.igreja_id = old.igreja_id and pc.tipo_evento_id = old.tipo_evento_id
                    and dia between pc.de and pc.ate) then
    insert into pausas_cultos (igreja_id, tipo_evento_id, de, ate, motivo)
    values (old.igreja_id, old.tipo_evento_id, dia, dia, 'Culto apagado');
  end if;
  return old;
end $$;
create trigger culto_fixo_apagado after delete on eventos
  for each row execute function tg_culto_fixo_apagado();
revoke execute on function tg_culto_fixo_apagado() from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function garantir_cultos_fixos() to authenticated';
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function garantir_cultos_fixos_todas() to service_role';
  end if;
end $$;
