-- =============================================================================
-- Métricas só nos cultos oficiais.
--   * Culto oficial = evento gerado de um CULTO FIXO (tipo de evento com dia da semana:
--     hoje quarta, domingo de manhã e domingo à noite). Se o master mudar os cultos
--     fixos, a regra acompanha sozinha.
--   * Conferências, reuniões, ensaios e demais eventos não pedem contagem e não entram
--     no painel, nas médias nem no relatório.
--   * O que já foi contado em outros eventos continua guardado (não é apagado), só
--     deixa de aparecer; e o banco recusa novas contagens neles.
-- =============================================================================
create function culto_oficial(p_evento uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from eventos e join tipos_evento t on t.id = e.tipo_evento_id
     where e.id = p_evento and t.dia_semana is not null
  )
$$;
revoke all on function culto_oficial(uuid) from public, anon;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function culto_oficial(uuid) to authenticated';
  end if;
end $$;

-- Rede de segurança: contagem só em culto oficial (vale para salvar_metricas e qualquer outro caminho)
create function tg_metricas_so_culto_oficial() returns trigger
language plpgsql as $$
begin
  if not culto_oficial(new.evento_id) then
    raise exception 'As métricas são lançadas só nos cultos oficiais (quarta e domingo)';
  end if;
  return new;
end;
$$;
create trigger metricas_evento_so_culto_oficial before insert or update on metricas_evento
  for each row execute function tg_metricas_so_culto_oficial();
create trigger metricas_areas_so_culto_oficial before insert or update on metricas_areas
  for each row execute function tg_metricas_so_culto_oficial();
revoke execute on function tg_metricas_so_culto_oficial() from public;
