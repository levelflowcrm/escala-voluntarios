-- =============================================================================
-- Programação do culto: a PRODUÇÃO monta a ordem do culto (abertura e louvor, oração,
-- avisos, ofertas, palavra...) com emoji, responsável e duração de cada momento.
--
--   * Quem cria e edita: só quem tem a permissão "Produção" (tabela equipe_producao).
--     O master liga/desliga na tela de Permissões. Já nasce ligada para o Vanderson,
--     o William e o administrador master (levelflowcrm@gmail.com).
--   * Rascunho: só a Produção vê. Publicada: todos da igreja veem.
--   * Ao publicar (e quando a Produção pede "avisar de novo" numa atualização), os
--     voluntários escalados no evento recebem WhatsApp + push (tipo 'programacao').
--     Quem publicou não recebe o próprio aviso.
--   * Os horários de cada momento são calculados no app: início do evento + durações.
-- =============================================================================

-- 1) Permissão "Produção"
create table equipe_producao (
  pessoa_id  uuid primary key references pessoas(id) on delete cascade,
  igreja_id  uuid not null references igrejas(id) on delete cascade,
  criado_em  timestamptz not null default now()
);
alter table equipe_producao enable row level security;
create policy leitura on equipe_producao for select using (igreja_id = minha_igreja());
-- Sem políticas de escrita: só definir_producao() mexe nesta tabela.

create function sou_producao() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from equipe_producao where pessoa_id = minha_pessoa())
$$;

create function definir_producao(p_pessoa uuid, p_ativo boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not sou_admin_master() then raise exception 'Só o administrador master define quem é da Produção'; end if;
  if not exists (select 1 from pessoas where id = p_pessoa and ativo and igreja_id = minha_igreja()) then
    raise exception 'Pessoa não encontrada';
  end if;
  if p_ativo then
    insert into equipe_producao (pessoa_id, igreja_id) values (p_pessoa, minha_igreja()) on conflict do nothing;
  else
    delete from equipe_producao where pessoa_id = p_pessoa;
  end if;
end $$;

-- Já começam com a permissão: Vanderson e William (cada nome só se houver exatamente uma
-- pessoa com ele, para não dar acesso a alguém errado) e o administrador master.
insert into equipe_producao (pessoa_id, igreja_id)
select p.id, p.igreja_id from pessoas p
 cross join (values ('vanderson%'), ('william%')) as n(padrao)
 where p.ativo and p.nome ilike n.padrao
   and (select count(*) from pessoas x where x.ativo and x.nome ilike n.padrao) = 1
on conflict do nothing;

insert into equipe_producao (pessoa_id, igreja_id)
select p.id, p.igreja_id from pessoas p
 where p.ativo
   and (lower(p.email) = 'levelflowcrm@gmail.com'
        or exists (select 1 from administradores a where a.pessoa_id = p.id and a.master))
on conflict do nothing;

-- 2) Programação de cada evento
create table programacoes_culto (
  evento_id      uuid primary key references eventos(id) on delete cascade,
  igreja_id      uuid not null references igrejas(id) on delete cascade,
  itens          jsonb not null default '[]'::jsonb,   -- [{icone, titulo, responsavel, minutos}]
  publicado      boolean not null default false,
  publicado_em   timestamptz,
  versao_aviso   int not null default 0,               -- sobe a cada aviso enviado
  atualizado_por uuid references pessoas(id) on delete set null,
  atualizado_em  timestamptz not null default now()
);
alter table programacoes_culto enable row level security;
create policy leitura on programacoes_culto for select using (
  igreja_id = minha_igreja() and (publicado or sou_producao()));
-- Sem políticas de escrita: só salvar_programacao() grava (com validação).

-- Ícones aceitos (os mesmos da tela)
create function icone_programacao_valido(p text) returns boolean
language sql immutable as $$
  select p in ('🎵','🙏','▶️','👥','💰','📖','🎤','📢','🍞','💧','👶','❤️','🙌','✨','🎬','⏱️')
$$;

-- Avisa os escalados do evento (uso interno)
create function avisar_programacao(p_evento uuid, p_versao int, p_atualizacao boolean, p_excluir uuid)
returns int
language plpgsql security definer set search_path = public as $$
declare r record; rot text; n int := 0;
begin
  rot := rotulo_evento_whatsapp(p_evento);
  for r in
    select distinct p.id, p.nome
      from escalas e
      join pessoas p on p.id = e.pessoa_id
     where e.evento_id = p_evento
       and e.status in ('pendente', 'confirmado')
       and e.pessoa_id is distinct from p_excluir
  loop
    if enfileirar_whatsapp(r.id, 'programacao', 'programacao:' || p_evento || ':' || r.id || ':' || p_versao,
         'Oi, ' || split_part(r.nome, ' ', 1) || '! 📋 '
         || case when p_atualizacao then 'A programação foi ATUALIZADA: ' else 'Saiu a programação do culto: ' end
         || rot || E'.\nVeja a ordem e os horários: https://maisconectados.com.br/programacao/' || p_evento) then
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke execute on function avisar_programacao(uuid, int, boolean, uuid) from public, authenticated, anon;

-- Salva (rascunho ou publicado). p_avisar: numa programação já publicada, avisa de novo.
create function salvar_programacao(p_evento uuid, p_itens jsonb, p_publicar boolean, p_avisar boolean default false)
returns int  -- quantas pessoas foram avisadas
language plpgsql security definer set search_path = public as $$
declare
  ig uuid := minha_igreja(); ev record; atual record; x jsonb; n_itens int; versao int; avisados int := 0;
  vai_avisar boolean; atualizacao boolean;
begin
  if not sou_producao() then raise exception 'Só a Produção monta a programação do culto'; end if;
  select id, inicio into ev from eventos where id = p_evento and igreja_id = ig;
  if not found then raise exception 'Evento não encontrado'; end if;
  if ev.inicio < now() - interval '1 day' then raise exception 'Esse evento já passou'; end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then raise exception 'Programação inválida'; end if;
  n_itens := jsonb_array_length(p_itens);
  if n_itens = 0 then raise exception 'Adicione pelo menos um momento'; end if;
  if n_itens > 30 then raise exception 'No máximo 30 momentos'; end if;
  for x in select e from jsonb_array_elements(p_itens) e loop
    if jsonb_typeof(x) <> 'object'
       or not icone_programacao_valido(coalesce(x->>'icone', ''))
       or length(btrim(coalesce(x->>'titulo', ''))) not between 1 and 60
       or length(coalesce(x->>'responsavel', '')) > 60
       or coalesce(x->>'minutos', '') !~ '^\d{1,3}$'
       or (x->>'minutos')::int not between 1 and 240 then
      raise exception 'Confira os momentos: cada um precisa de emoji, nome (até 60 letras) e duração de 1 a 240 minutos';
    end if;
  end loop;

  select * into atual from programacoes_culto where evento_id = p_evento;
  atualizacao := found and atual.publicado;
  vai_avisar := p_publicar and (not coalesce(atual.publicado, false) or p_avisar);
  versao := coalesce(atual.versao_aviso, 0) + case when vai_avisar then 1 else 0 end;

  insert into programacoes_culto (evento_id, igreja_id, itens, publicado, publicado_em, versao_aviso, atualizado_por, atualizado_em)
  values (p_evento, ig, p_itens, p_publicar, case when p_publicar then now() end, versao, minha_pessoa(), now())
  on conflict (evento_id) do update set
    itens = excluded.itens,
    publicado = excluded.publicado,
    publicado_em = case when excluded.publicado then coalesce(programacoes_culto.publicado_em, now()) end,
    versao_aviso = excluded.versao_aviso,
    atualizado_por = excluded.atualizado_por,
    atualizado_em = now();

  if vai_avisar then
    avisados := avisar_programacao(p_evento, versao, atualizacao, minha_pessoa());
  end if;
  return avisados;
end $$;

-- Permissões das funções
revoke all on function sou_producao() from public, anon;
revoke all on function definir_producao(uuid, boolean) from public, anon;
revoke all on function salvar_programacao(uuid, jsonb, boolean, boolean) from public, anon;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function sou_producao() to authenticated';
    execute 'grant execute on function definir_producao(uuid, boolean) to authenticated';
    execute 'grant execute on function salvar_programacao(uuid, jsonb, boolean, boolean) to authenticated';
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on equipe_producao from anon';
    execute 'revoke all on programacoes_culto from anon';
  end if;
end $$;
