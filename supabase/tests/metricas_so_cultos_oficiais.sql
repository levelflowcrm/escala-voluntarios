-- Métricas só nos cultos oficiais (eventos de cultos fixos): os demais eventos não aceitam contagem.
\set ON_ERROR_STOP 1
do $$
declare ig uuid; oficial uuid; conferencia uuid; tipo_fixo uuid; tipo_conf uuid;
begin
  select igreja_id into ig from ministerios where nome = 'Transmissão';
  select id into tipo_fixo from tipos_evento where igreja_id = ig and dia_semana is not null order by nome limit 1;
  select id into tipo_conf from tipos_evento where igreja_id = ig and dia_semana is null order by nome limit 1;
  if tipo_fixo is null or tipo_conf is null then raise exception 'FALHOU: faltam tipos para o teste'; end if;
  insert into eventos (igreja_id, titulo, inicio, tipo_evento_id) values (ig, 'Culto oficial teste', now() - interval '1 hour', tipo_fixo) returning id into oficial;
  insert into eventos (igreja_id, titulo, inicio, tipo_evento_id) values (ig, 'Conferência teste', now() - interval '1 hour', tipo_conf) returning id into conferencia;

  if not culto_oficial(oficial) then raise exception 'FALHOU: culto fixo deveria ser oficial'; end if;
  if culto_oficial(conferencia) then raise exception 'FALHOU: conferência não é culto oficial'; end if;

  insert into metricas_evento (evento_id, igreja_id, online) values (oficial, ig, 120);
  insert into metricas_areas (evento_id, area_id, qtd) select oficial, id, 3 from areas_contagem where igreja_id = ig limit 1;
  begin
    insert into metricas_evento (evento_id, igreja_id, online) values (conferencia, ig, 50);
    raise exception 'FALHOU: aceitou contagem em evento que não é culto oficial';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;
  begin
    insert into metricas_areas (evento_id, area_id, qtd) select conferencia, id, 3 from areas_contagem where igreja_id = ig limit 1;
    raise exception 'FALHOU: aceitou contagem de área em evento que não é culto oficial';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  delete from eventos where id in (oficial, conferencia);
  raise notice 'Métricas só nos cultos oficiais OK';
end $$;
