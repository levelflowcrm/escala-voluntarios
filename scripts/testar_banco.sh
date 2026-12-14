#!/usr/bin/env bash
# Sobe um Postgres temporário, aplica as migrações + seed e roda os testes SQL.
# Simula o schema "auth" do Supabase para as políticas de segurança.
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
DIR=$(mktemp -d)
PORT=55432
if [ "$(id -u)" = 0 ]; then RUN="runuser -u postgres --"; chown postgres "$DIR"; else RUN=""; fi
$RUN "$PGBIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
$RUN "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR" -l "$DIR/log" start >/dev/null
trap '$RUN "$PGBIN/pg_ctl" -D "$DIR/data" stop >/dev/null; rm -rf "$DIR"' EXIT
PSQL="psql -h $DIR -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create schema auth; create function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid \$\$; create function auth.jwt() returns jsonb language sql stable as \$\$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb \$\$;"
# Papéis e permissões padrão do Supabase
$PSQL -c "create role anon nologin; create role authenticated nologin; grant usage on schema public, auth to anon, authenticated; grant execute on function auth.uid(), auth.jwt() to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;"
for f in supabase/migrations/*.sql; do $PSQL -f "$f"; done
$PSQL -f supabase/seed.sql
$PSQL -f supabase/tests/regras.sql
$PSQL -f supabase/tests/seguranca.sql
$PSQL -f supabase/tests/vagas_abertas.sql
$PSQL -f supabase/tests/comunicados.sql
$PSQL -f supabase/tests/protege_pessoas.sql
$PSQL -f supabase/tests/sugestoes.sql
$PSQL -f supabase/tests/leitura_comunicados.sql
$PSQL -f supabase/tests/contatos_privados.sql
$PSQL -f supabase/tests/trocas.sql
$PSQL -f supabase/tests/preferencias.sql
$PSQL -f supabase/tests/administrador.sql
$PSQL -f supabase/tests/permissoes.sql
$PSQL -f supabase/tests/habilidades.sql
$PSQL -f supabase/tests/ocupacoes.sql
$PSQL -f supabase/tests/agenda_cor.sql
$PSQL -f supabase/tests/adicionar_voluntario.sql
$PSQL -f supabase/tests/cultos_fixos.sql
$PSQL -f supabase/tests/cheguei.sql
$PSQL -f supabase/tests/maisfeliz.sql
$PSQL -f supabase/tests/pontuacao.sql
$PSQL -f supabase/tests/whatsapp.sql
$PSQL -f supabase/tests/contas_vazias.sql
$PSQL -f supabase/tests/dispensar_evento.sql
$PSQL -f supabase/tests/mensagens_app.sql
$PSQL -f supabase/tests/vaga_aberta_aviso.sql
$PSQL -f supabase/tests/disponibilidade_calendario.sql
$PSQL -f supabase/tests/projecao_funcoes.sql
$PSQL -f supabase/tests/tipos_de_evento.sql
$PSQL -f supabase/tests/louvor_repertorio.sql
$PSQL -f supabase/tests/foto_e_aniversario.sql
$PSQL -f supabase/tests/time_de_hoje.sql
$PSQL -f supabase/tests/biblioteca_de_musicas.sql
$PSQL -f supabase/tests/repertorio_avisos.sql
$PSQL -f supabase/tests/metricas_dos_cultos.sql
$PSQL -f supabase/tests/metricas_so_cultos_oficiais.sql
$PSQL -f supabase/tests/ocorrencias.sql
$PSQL -f supabase/tests/compromissos_do_time.sql
$PSQL -f supabase/tests/whatsapp_ritmo.sql
$PSQL -f supabase/tests/avisos_novo_ministerio.sql
$PSQL -f supabase/tests/pop_do_time.sql
$PSQL -f supabase/tests/disponibilidade_informada.sql
$PSQL -f supabase/tests/programacao_do_culto.sql
$PSQL -f supabase/tests/cultos_fixos_3_meses.sql
$PSQL -f supabase/tests/horario_do_time.sql
$PSQL -f supabase/tests/escala_aberta.sql
$PSQL -f supabase/tests/escala_da_semana.sql
echo "OK: migrações, seed e testes passaram"
