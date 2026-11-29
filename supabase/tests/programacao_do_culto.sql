-- Programação do culto: só a Produção (Vanderson) monta; rascunho invisível; publicar avisa os escalados.
\set ON_ERROR_STOP 1

do $$
declare ig uuid; tm uuid; f uuid; ev uuid; vand uuid; vol uuid; outro uuid; mst uuid;
  uv uuid := gen_random_uuid(); uo uuid := gen_random_uuid(); um uuid := gen_random_uuid(); ux uuid := gen_random_uuid();
begin
  select id, igreja_id into tm, ig from ministerios where nome = 'Transmissão';
  select id into f from funcoes where ministerio_id = tm order by nome limit 1;
  select id into vand from pessoas where nome = 'Vanderson';
  select id into vol from pessoas where nome = 'Diogo';
  select id into outro from pessoas where nome = 'Josy';
  select id into mst from pessoas where nome = 'Sérgio';
  -- no teste os dados da planilha entram depois das migrações; em produção a migração já liga o Vanderson
  insert into equipe_producao (pessoa_id, igreja_id) values (vand, ig) on conflict do nothing;
  update pessoas set auth_user_id = uv where id = vand;
  update pessoas set auth_user_id = uo where id = vol;
  update pessoas set auth_user_id = ux where id = outro;
  update pessoas set auth_user_id = um where id = mst;
  update pessoas set celular = '(11) 95402-8001' where id = vol;
  update pessoas set celular = '(11) 95402-8002' where id = vand;
  insert into administradores (pessoa_id, master) values (mst, true) on conflict (pessoa_id) do update set master = true;
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto programação', now() + interval '2 days') returning id into ev;
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev, tm, true);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev, tm, f, vol, 'confirmado');
  delete from fila_whatsapp;
  perform set_config('test.ev', ev::text, false);
  perform set_config('test.uv', uv::text, false);
  perform set_config('test.uo', uo::text, false);
  perform set_config('test.um', um::text, false);
  perform set_config('test.vol', vol::text, false);
  perform set_config('test.vand', vand::text, false);
end $$;

set role authenticated;

-- 1) Voluntário comum não monta programação
select set_config('request.jwt.claim.sub', current_setting('test.uo'), false);
do $$
begin
  begin
    perform salvar_programacao(current_setting('test.ev')::uuid, '[{"icone":"🎵","titulo":"Louvor","responsavel":"","minutos":25}]', true);
    raise exception 'FALHOU: voluntário montou a programação';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  begin
    insert into programacoes_culto (evento_id, igreja_id, itens, publicado) select current_setting('test.ev')::uuid, igreja_id, '[]', true from eventos where id = current_setting('test.ev')::uuid;
    raise exception 'FALHOU: gravou direto na tabela';
  exception when insufficient_privilege then null; end;
  raise notice 'Programação: voluntário não monta OK';
end $$;

-- 2) Vanderson salva rascunho: ninguém mais vê e ninguém é avisado
select set_config('request.jwt.claim.sub', current_setting('test.uv'), false);
do $$
declare n int;
begin
  -- validação
  begin
    perform salvar_programacao(current_setting('test.ev')::uuid, '[{"icone":"🚀","titulo":"X","minutos":5}]', false);
    raise exception 'FALHOU: aceitou emoji fora da lista';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;
  begin
    perform salvar_programacao(current_setting('test.ev')::uuid, '[{"icone":"🎵","titulo":"X","minutos":0}]', false);
    raise exception 'FALHOU: aceitou duração zero';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;
  begin
    perform salvar_programacao(current_setting('test.ev')::uuid, '[]', false);
    raise exception 'FALHOU: aceitou programação vazia';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;

  n := salvar_programacao(current_setting('test.ev')::uuid,
    '[{"icone":"🎵","titulo":"Abertura e louvor","responsavel":"Nasci Worship","minutos":25},
      {"icone":"🙏","titulo":"Oração da fé","responsavel":"Aline","minutos":2},
      {"icone":"📖","titulo":"Palavra oficial","responsavel":"Douglas Sellis","minutos":40}]', false);
  if n <> 0 then raise exception 'FALHOU: rascunho avisou % pessoas', n; end if;
  if (select count(*) from programacoes_culto) <> 1 then raise exception 'FALHOU: Produção não vê o próprio rascunho'; end if;
  raise notice 'Programação: rascunho e validação OK';
end $$;

select set_config('request.jwt.claim.sub', current_setting('test.uo'), false);
do $$
begin
  if (select count(*) from programacoes_culto) <> 0 then raise exception 'FALHOU: voluntário vê rascunho'; end if;
end $$;

-- 3) Publica: o escalado é avisado (WhatsApp); quem publicou não
select set_config('request.jwt.claim.sub', current_setting('test.uv'), false);
do $$
declare n int;
begin
  n := salvar_programacao(current_setting('test.ev')::uuid,
    '[{"icone":"🎵","titulo":"Abertura e louvor","responsavel":"Nasci Worship","minutos":25}]', true);
  if n <> 1 then raise exception 'FALHOU: publicar deveria avisar 1 escalado (%)', n; end if;
  -- salvar de novo sem pedir aviso não manda nada
  n := salvar_programacao(current_setting('test.ev')::uuid,
    '[{"icone":"🎵","titulo":"Abertura e louvor","responsavel":"Nasci Worship","minutos":30}]', true, false);
  if n <> 0 then raise exception 'FALHOU: atualização sem pedir aviso avisou'; end if;
  -- pedindo aviso, manda de novo como ATUALIZADA
  n := salvar_programacao(current_setting('test.ev')::uuid,
    '[{"icone":"🎵","titulo":"Abertura e louvor","responsavel":"Nasci Worship","minutos":30}]', true, true);
  if n <> 1 then raise exception 'FALHOU: atualização com aviso deveria avisar 1'; end if;
  raise notice 'Programação: publicar e avisar de novo OK';
end $$;

select set_config('request.jwt.claim.sub', current_setting('test.uo'), false);
do $$
begin
  if (select count(*) from programacoes_culto where publicado) <> 1 then raise exception 'FALHOU: voluntário não vê a programação publicada'; end if;
end $$;

-- 4) Só o master liga/desliga a Produção
select set_config('request.jwt.claim.sub', current_setting('test.uv'), false);
do $$
begin
  begin
    perform definir_producao(current_setting('test.vol')::uuid, true);
    raise exception 'FALHOU: quem não é master deu permissão de Produção';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub', current_setting('test.um'), false);
do $$
begin
  perform definir_producao(current_setting('test.vol')::uuid, true);
  if not exists (select 1 from equipe_producao where pessoa_id = current_setting('test.vol')::uuid) then raise exception 'FALHOU: master não deu a permissão'; end if;
  perform definir_producao(current_setting('test.vol')::uuid, false);
  if exists (select 1 from equipe_producao where pessoa_id = current_setting('test.vol')::uuid) then raise exception 'FALHOU: master não tirou a permissão'; end if;
  raise notice 'Programação: só o master define a Produção OK';
end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);

-- 5) Conteúdo dos avisos
do $$
declare n int; txt text;
begin
  select count(*), max(texto) filter (where texto like '%ATUALIZADA%') into n, txt from fila_whatsapp where tipo = 'programacao';
  if n <> 2 then raise exception 'FALHOU: esperava 2 avisos (publicação + atualização), achei %', n; end if;
  if exists (select 1 from fila_whatsapp where tipo = 'programacao' and pessoa_id = current_setting('test.vand')::uuid) then
    raise exception 'FALHOU: quem publicou recebeu o próprio aviso';
  end if;
  if txt is null or txt not like '%Culto programação%' or txt not like '%/programacao/%' then raise exception 'FALHOU: texto do aviso: %', txt; end if;
  raise notice 'Programação: avisos por WhatsApp OK';
end $$;

-- Limpeza
delete from fila_whatsapp where tipo = 'programacao';
delete from eventos where titulo = 'Culto programação';
alter table administradores disable trigger administradores_master;
delete from administradores where pessoa_id = (select id from pessoas where nome = 'Sérgio') and master;
alter table administradores enable trigger administradores_master;
update pessoas set auth_user_id = null where nome in ('Vanderson', 'Diogo', 'Josy', 'Sérgio');
