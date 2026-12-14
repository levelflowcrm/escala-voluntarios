-- Escala da semana: só publicada e ativa, só para quem serve (ou admin), nome abreviado, janela de 14 dias.
\set ON_ERROR_STOP 1
do $$
declare
  tm uuid; pj uuid; f uuid; ig uuid; ev uuid; ev_rasc uuid; a uuid; b uuid; c uuid; d uuid; n int; r record;
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); ud uuid := gen_random_uuid();
  jpeg text := 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD';
  dia date := (now() at time zone 'America/Sao_Paulo')::date + 1;
begin
  select id, igreja_id into tm, ig from ministerios where nome = 'Transmissão';
  select id into pj from ministerios where nome = 'Projeção';
  select id into f from funcoes where nome = 'Câmera Black';
  select id into a from pessoas where nome = 'Sérgio';
  select id into b from pessoas where nome = 'Diogo';
  select id into c from pessoas where nome = 'Marcos';
  select id into d from pessoas where nome = 'Thamires';
  update pessoas set auth_user_id = ua where id = a;
  update pessoas set auth_user_id = ub where id = b;
  update pessoas set auth_user_id = uc where id = c;
  update pessoas set auth_user_id = ud where id = d;
  update pessoas set nome = 'Diogo Silva Santos' where id = b;
  -- Thamires não serve em nenhum ministério
  delete from membros_ministerio where pessoa_id = d;

  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto semana', (dia::timestamp + interval '19 hours') at time zone 'America/Sao_Paulo') returning id into ev;
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev, tm, true), (ev, pj, true);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev, tm, f, b, 'confirmado');
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status)
    select ev, pj, (select id from funcoes where ministerio_id = pj limit 1), c, 'pendente';
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status)
    select ev, tm, (select id from funcoes where ministerio_id = tm and id <> f limit 1), a, 'recusado';
  insert into eventos (igreja_id, titulo, inicio) values (ig, 'Culto semana rascunho', (dia::timestamp + interval '20 hours') at time zone 'America/Sao_Paulo') returning id into ev_rasc;
  insert into escalas_ministerio (evento_id, ministerio_id, publicada) values (ev_rasc, tm, false);
  insert into escalas (evento_id, ministerio_id, funcao_id, pessoa_id, status) values (ev_rasc, tm, f, b, 'confirmado');
  delete from fotos_perfil where pessoa_id = b;
  insert into fotos_perfil (pessoa_id, foto, miniatura) values (b, jpeg || 'GRANDE', jpeg || 'MINI');

  set local role authenticated;
  -- Sérgio serve (é de ministério): vê Diogo e Marcos, com foto em miniatura e nome abreviado; nada de recusado nem rascunho
  perform set_config('request.jwt.claim.sub', ua::text, true);
  select count(*) into n from escala_da_semana(dia, 1);
  if n <> 2 then raise exception 'FALHOU: deveria ver 2 escalados, viu %', n; end if;
  select * into r from escala_da_semana(dia, 1) where pessoa_id = b;
  if r.nome <> 'Diogo S.' then raise exception 'FALHOU: nome deveria vir abreviado (%)', r.nome; end if;
  if r.foto <> jpeg || 'MINI' then raise exception 'FALHOU: deveria usar a miniatura'; end if;
  if r.status <> 'confirmado' or r.sou_eu then raise exception 'FALHOU: dados do colega errados'; end if;
  if exists (select 1 from escala_da_semana(dia, 1) where evento = 'Culto semana rascunho') then raise exception 'FALHOU: mostrou escala não publicada'; end if;
  if exists (select 1 from escala_da_semana(dia, 1) where pessoa_id = a) then raise exception 'FALHOU: mostrou quem recusou'; end if;
  -- fora da janela
  select count(*) into n from escala_da_semana(dia + 2, 7);
  if n <> 0 then raise exception 'FALHOU: janela errada, viu %', n; end if;
  -- janela máxima de 14 dias
  select count(*) into n from escala_da_semana(dia - 20, 365);
  if n <> 0 then raise exception 'FALHOU: janela deveria ser limitada a 14 dias, viu %', n; end if;

  -- Thamires não serve em ministério nenhum: não vê nada
  perform set_config('request.jwt.claim.sub', ud::text, true);
  select count(*) into n from escala_da_semana(dia, 1);
  if n <> 0 then raise exception 'FALHOU: quem não serve não deveria ver, viu %', n; end if;
  -- Sem login: nada
  perform set_config('request.jwt.claim.sub', '', true);
  select count(*) into n from escala_da_semana(dia, 1);
  if n <> 0 then raise exception 'FALHOU: sem login não deveria ver, viu %', n; end if;
  reset role;

  perform set_config('request.jwt.claim.sub', '', true);
  update pessoas set auth_user_id = null where id in (a, b, c, d);
  raise notice 'Escala da semana: OK';
end $$;
