import Link from "next/link";
import { redirect } from "next/navigation";
import { diaNoFuso } from "@/lib/datas";
import { mesesDaAgenda } from "@/lib/agenda-meses";
import { montarFaixa } from "@/lib/faixa-dias";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FaixaDias, type MinhaEscala } from "./faixa";
import { emOrdemAlfabetica, type TipoEvento } from "@/lib/tipos-evento";
import { TelaAgenda, type EventoAgenda } from "./tela";

export default async function Agenda() {
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");

  const { data: master } = await supabase.rpc("sou_admin_master");
  // Cultos fixos (quarta, domingo manhã e noite) sempre criados do mês atual até 3 meses à frente
  await supabase.rpc("garantir_cultos_fixos");
  // Todos os eventos da igreja que ainda não terminaram (fim, ou início quando não há fim)
  const ontem = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await supabase
    .from("eventos")
    .select("id, titulo, inicio, fim, local, observacao, tipo_evento_id, cor, serie_id, convocacao_geral, tipos_evento(nome, cor, dia_semana)")
    .gte("inicio", ontem)
    .order("inicio");

  const eventos: EventoAgenda[] = (data ?? []).map((e) => {
    const t = e.tipos_evento as unknown as { nome: string; cor: string | null; dia_semana: number | null } | null;
    return {
      id: e.id, titulo: e.titulo, inicio: e.inicio, fim: e.fim, local: e.local, observacao: e.observacao, cor: e.cor,
      serie_id: e.serie_id, convocacao_geral: e.convocacao_geral,
      tipo_id: e.tipo_evento_id, tipo_nome: t?.nome ?? null, tipo_cor: t?.cor ?? null,
      fixo: t?.dia_semana != null,
    };
  });
  const { data: tiposBrutos } = await supabase.from("tipos_evento").select("id, nome, cor, ativo, dia_semana").order("nome");
  // Cultos fixos (com dia da semana) têm tela própria; aqui entram só os tipos de evento avulso
  const tipos: TipoEvento[] = emOrdemAlfabetica(
    (tiposBrutos ?? []).filter((t) => t.dia_semana === null).map((t) => ({ id: t.id, nome: t.nome, cor: t.cor, ativo: t.ativo })),
  );

  // Minhas escalas (pendentes e confirmadas) para destacar os dias em que eu sirvo
  const { data: minhasEscalas } = await supabase
    .from("escalas")
    .select("evento_id, status, funcoes(nome), ministerios(nome), eventos!inner(inicio)")
    .eq("pessoa_id", eu)
    .in("status", ["pendente", "confirmado"])
    .gte("eventos.inicio", ontem);
  const minhas: MinhaEscala[] = (minhasEscalas ?? []).map((m) => ({
    eventoId: m.evento_id as string,
    funcao: (m.funcoes as unknown as { nome: string } | null)?.nome ?? "",
    ministerio: (m.ministerios as unknown as { nome: string } | null)?.nome ?? "",
    status: m.status as MinhaEscala["status"],
  }));

  const hoje = diaNoFuso(new Date());
  const eventosDia = eventos.map((e) => ({ id: e.id, titulo: e.titulo, inicio: e.inicio, local: e.local, tipo_cor: e.tipo_cor, cor: e.cor, dia: diaNoFuso(new Date(e.inicio)) }));
  const porDia = new Map<string, number>();
  for (const e of eventosDia) porDia.set(e.dia, (porDia.get(e.dia) ?? 0) + 1);
  const idsMeus = new Set(minhas.map((m) => m.eventoId));
  const escaladoEm = new Set(eventosDia.filter((e) => idsMeus.has(e.id)).map((e) => e.dia));
  const faixa = montarFaixa(hoje, porDia, escaladoEm);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      <Link href="/" className="text-sm text-neutral-500 underline">← Voltar</Link>
      <h1 className="text-2xl font-semibold">Agenda da igreja</h1>
      <p className="text-sm text-neutral-500">Os eventos da igreja mês a mês. Os cultos fixos (quarta, domingo de manhã e à noite) já ficam marcados para os próximos 3 meses. Cada evento também aparece na escala dos ministérios, e o facilitador pode dispensá-lo para o time dele. Só o administrador cadastra eventos.</p>
      <FaixaDias faixa={faixa} eventos={eventosDia} minhas={minhas} hoje={hoje} />
      {master && (
        <Link href="/agenda/tipos" className="text-sm text-violet-700 underline dark:text-violet-300">Gerenciar tipos de evento</Link>
      )}
      <TelaAgenda eventos={eventos} tipos={tipos} admin={!!master} meses={mesesDaAgenda()} hoje={hoje} />
    </main>
  );
}
