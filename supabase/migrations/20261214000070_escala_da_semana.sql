-- =============================================================================
-- Escala da semana: calendário com quem está escalado, com foto (miniatura).
--   * Só escalas PUBLICADAS, com status pendente ou confirmado, da igreja de quem consulta.
--   * Quem vê: qualquer pessoa que serve em algum ministério e o administrador.
--   * Nome abreviado (primeiro nome + inicial do último sobrenome), para o app não expor nome completo.
--   * Janela de no máximo 14 dias por consulta.
-- =============================================================================
create function escala_da_semana(p_inicio date, p_dias int default 7)
returns table (evento_id uuid, evento text, inicio timestamptz, ministerio_id uuid, ministerio text,
               pessoa_id uuid, nome text, funcao text, status text, foto text, sou_eu boolean)
language sql stable security definer set search_path = public as $$
  select ev.id, ev.titulo, ev.inicio, m.id, m.nome, p.id,
         split_part(p.nome, ' ', 1)
           || case when position(' ' in trim(p.nome)) > 0 then ' ' || left(regexp_replace(trim(p.nome), '^.* ', ''), 1) || '.' else '' end,
         f.nome, es.status::text, coalesce(fp.miniatura, fp.foto), p.id = minha_pessoa()
    from escalas es
    join eventos ev on ev.id = es.evento_id
    join escalas_ministerio em on em.evento_id = es.evento_id and em.ministerio_id = es.ministerio_id and em.publicada
    join pessoas p on p.id = es.pessoa_id
    join ministerios m on m.id = es.ministerio_id
    left join funcoes f on f.id = es.funcao_id
    left join fotos_perfil fp on fp.pessoa_id = p.id
   where minha_pessoa() is not null
     and (coalesce(sou_admin(), false)
          or exists (select 1 from membros_ministerio mm where mm.pessoa_id = minha_pessoa()))
     and ev.igreja_id = minha_igreja()
     and es.status in ('pendente', 'confirmado')
     and ev.inicio >= (p_inicio::timestamp at time zone 'America/Sao_Paulo')
     and ev.inicio <  ((p_inicio + least(greatest(coalesce(p_dias, 7), 1), 14))::timestamp at time zone 'America/Sao_Paulo')
   order by ev.inicio, m.nome, f.ordem nulls first, p.nome
$$;
revoke execute on function escala_da_semana(date, int) from public, anon;
grant execute on function escala_da_semana(date, int) to authenticated;
