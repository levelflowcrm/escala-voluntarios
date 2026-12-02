-- =============================================================================
-- Ocorrências: "✅ Tudo em ordem".
--   * O voluntário confirma, com um toque, que no culto não houve nada fora do normal
--     no ministério dele (tipo 'tudo_em_ordem').
--   * Já nasce resolvida, como "só para registro"; não manda WhatsApp nem push ao facilitador.
--   * Uma confirmação por voluntário, ministério e culto.
-- =============================================================================
alter table ocorrencias drop constraint ocorrencias_tipo_check;
alter table ocorrencias add constraint ocorrencias_tipo_check check (
  tipo in ('equipamento', 'tecnico', 'equipe', 'pessoas', 'seguranca', 'estrutura', 'programacao', 'outro', 'tudo_em_ordem'));

-- "Tudo em ordem" sempre resolvida e informativa; as demais continuam nascendo abertas
alter table ocorrencias add constraint ocorrencias_tudo_em_ordem_check check (
  tipo <> 'tudo_em_ordem' or (status = 'resolvida' and gravidade = 'informativa' and evento_id is not null));

drop policy registra on ocorrencias;
create policy registra on ocorrencias for insert with check (
  igreja_id = minha_igreja()
  and autor_id = minha_pessoa()
  and ((tipo = 'tudo_em_ordem' and status = 'resolvida') or (tipo <> 'tudo_em_ordem' and status = 'aberta'))
  and resposta is null and tratado_por is null and tratado_em is null
  and exists (select 1 from membros_ministerio mm
              where mm.ministerio_id = ocorrencias.ministerio_id and mm.pessoa_id = minha_pessoa())
  and (evento_id is null or exists (select 1 from eventos e where e.id = evento_id and e.igreja_id = minha_igreja())));

-- Uma confirmação por voluntário, ministério e culto
create unique index ocorrencias_tudo_em_ordem_unico
  on ocorrencias (evento_id, ministerio_id, autor_id) where tipo = 'tudo_em_ordem';

-- O aviso ao facilitador continua para as ocorrências de verdade, não para "tudo em ordem"
drop trigger whatsapp_ocorrencia on ocorrencias;
create trigger whatsapp_ocorrencia after insert on ocorrencias
  for each row when (new.tipo <> 'tudo_em_ordem') execute function tg_whatsapp_ocorrencia();
