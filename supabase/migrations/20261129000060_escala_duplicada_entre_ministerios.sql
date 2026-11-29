-- =============================================================================
-- Correção: a mesma pessoa voltou a poder ser escalada em DOIS ministérios no mesmo evento.
--
-- Desde a migração 55 (Projeção com duas funções), quem barra a duplicidade é a função
-- validar_escala(), e não mais um índice único. Ela rodava com a visão de quem está
-- escalando (RLS): o facilitador da Iluminação não enxerga a escala da Transmissão
-- enquanto ela está em rascunho, então a checagem não via o conflito e deixava passar.
--
-- Agora validar_escala() roda com a visão completa do banco (security definer), como um
-- índice único faria. Ela só CONFERE; não devolve nem mostra nada a ninguém.
-- =============================================================================
alter function validar_escala() security definer set search_path = public;
revoke execute on function validar_escala() from public;
