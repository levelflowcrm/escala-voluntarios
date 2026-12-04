import { redirect } from "next/navigation";
import { diaNoFuso, limitesMes, mesAtual, mesValido } from "@/lib/datas";
import { ministeriosQueCoordeno } from "@/lib/ministerios";
import { antecedenciasDosTimes, inicioDoTime } from "@/lib/horario-time";
import { criarClienteServidor } from "@/lib/supabase/server";
import { type EventoGrade } from "./grade";
import { TelaMontar } from "./tela";

export default async function Montar({ searchParams }: { searchParams: Promise<{ min?: string; mes?: string }> }) {
  const params = await searchParams;
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");

  const ministerios = await ministeriosQueCoordeno(supabase, eu);
  if (ministerios.length === 0) redirect("/");

  const ministerio = ministerios.find((m) => m.id === params.min) ?? ministerios[0];
  const mes = mesValido(params.mes) ? params.mes : mesAtual();
  const { inicio, fim } = limitesMes(mes);
  // Horário do time: ministérios que chegam antes (ex.: Projeção) veem o horário já adiantado
  const antecedencia = (await antecedenciasDosTimes(supabase)).porId.get(ministerio.id) ?? 0;

  const [{ data: funcoes }, { data: eventosTodos }, { data: membros }, { data: dispensas }, { data: master }, { data: escaladosPeriodo }, { data: regraMin }] = await Promise.all([
    supabase.from("funcoes").select("id, nome, opcional").eq("ministerio_id", ministerio.id).eq("ativo", true).order("ordem"),
    supabase.from("eventos").select("id, titulo, inicio, convocacao_geral, intensivo, cor").eq("so_agenda", false).gte("inicio", inicio).lt("inicio", fim).order("inicio"),
    supabase
      .from("membros_ministerio")
      .select("pessoa_id, pessoas!inner(nome, ativo)")
      .eq("ministerio_id", ministerio.id),
    supabase.from("eventos_dispensados").select("evento_id").eq("ministerio_id", ministerio.id),
    supabase.rpc("sou_admin_master"),
    supabase.rpc("escalados_no_periodo", { p_inicio: inicio, p_fim: fim }),
    supabase.from("ministerios").select("permite_multiplas_funcoes").eq("id", ministerio.id).maybeSingle(),
  ]);
  // Eventos que este ministério dispensou saem da escala e ficam numa lista à parte
  const idsDispensados = new Set((dispensas ?? []).map((d) => d.evento_id as string));
  const eventos = (eventosTodos ?? []).filter((e) => !idsDispensados.has(e.id));
  const dispensados = (eventosTodos ?? []).filter((e) => idsDispensados.has(e.id)).map((e) => ({ id: e.id, titulo: e.titulo, inicio: inicioDoTime(e.inicio, antecedencia) }));
  const eventoIds = (eventos ?? []).map((e) => e.id);
  const funcaoIds = (funcoes ?? []).map((f) => f.id);

  const [{ data: escalas }, { data: situacoes }, { data: habs }, { data: aberta }] = await Promise.all([
    supabase
      .from("escalas")
      .select("id, evento_id, funcao_id, pessoa_id, papel, status, motivo, escolhida, pessoas(nome), funcoes(nome)")
      .eq("ministerio_id", ministerio.id)
      .in("evento_id", eventoIds),
    supabase.from("escalas_ministerio").select("evento_id, publicada").eq("ministerio_id", ministerio.id).in("evento_id", eventoIds),
    supabase.from("habilitacoes").select("pessoa_id, funcao_id").eq("nivel", "apto").in("funcao_id", funcaoIds),
    supabase.from("escalas_abertas").select("prazo, max_por_pessoa, encerrada_em").eq("ministerio_id", ministerio.id).eq("mes", mes).maybeSingle(),
  ]);

  const nomes = new Map(
    (membros ?? [])
      .filter((m) => (m.pessoas as unknown as { ativo: boolean }).ativo)
      .map((m) => [m.pessoa_id as string, (m.pessoas as unknown as { nome: string }).nome]),
  );
  const aptos: Record<string, { id: string; nome: string }[]> = {};
  for (const f of funcoes ?? []) {
    aptos[f.id] = (habs ?? [])
      .filter((h) => h.funcao_id === f.id && nomes.has(h.pessoa_id))
      .map((h) => ({ id: h.pessoa_id, nome: nomes.get(h.pessoa_id)! }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  const publicada = new Map((situacoes ?? []).map((s) => [s.evento_id, s.publicada as boolean]));

  type LinhaEscala = {
    id: string;
    evento_id: string;
    funcao_id: string | null;
    pessoa_id: string;
    papel: string;
    status: string;
    motivo: string | null;
    escolhida: boolean;
    pessoas: { nome: string } | null;
    funcoes: { nome: string } | null;
  };
  const lista = (escalas ?? []) as unknown as LinhaEscala[];
  // Quem já está escalado por OUTRO ministério em cada evento (o facilitador vê antes de tentar escalar)
  const ocupadosPorEvento = new Map<string, Record<string, string>>();
  for (const o of (escaladosPeriodo ?? []) as { evento_id: string; pessoa_id: string; ministerio_id: string; ministerio: string }[]) {
    if (o.ministerio_id === ministerio.id) continue;
    const atual = ocupadosPorEvento.get(o.evento_id) ?? {};
    atual[o.pessoa_id] = o.ministerio;
    ocupadosPorEvento.set(o.evento_id, atual);
  }
  const agora = Date.now();

  const grade: EventoGrade[] = (eventos ?? []).map((e) => {
    const doEvento = lista.filter((x) => x.evento_id === e.id);
    const ativos = doEvento.filter((x) => x.status === "pendente" || x.status === "confirmado");
    const responsavel = ativos.find((x) => x.papel === "responsavel_dia");
    return {
      id: e.id,
      titulo: e.titulo,
      inicio: inicioDoTime(e.inicio, antecedencia),
      inicioOficial: e.inicio,
      cor: e.cor ?? null,
      passado: new Date(e.inicio).getTime() < agora,
      reuniao: e.convocacao_geral,
      ocupados: ocupadosPorEvento.get(e.id) ?? {},
      situacao: !publicada.has(e.id) ? "vazio" : publicada.get(e.id) ? "publicada" : "rascunho",
      responsavel: responsavel ? { nome: responsavel.pessoas?.nome ?? "", status: responsavel.status } : null,
      vagas: (funcoes ?? []).map((f) => {
        const t = ativos.find((x) => x.funcao_id === f.id && x.papel === "titular");
        return {
          funcaoId: f.id,
          funcao: f.nome,
          opcional: !!f.opcional,
          pessoaId: t?.pessoa_id ?? null,
          status: t?.status ?? null,
          escolhida: !!t?.escolhida,
          recusas: doEvento
            .filter((x) => x.funcao_id === f.id && x.status === "recusado")
            .map((x) => ({ nome: x.pessoas?.nome ?? "", motivo: x.motivo })),
        };
      }),
      extras: ativos
        .filter((x) => x.papel === "apoio" || x.papel === "treinamento")
        .map((x) => ({ nome: x.pessoas?.nome ?? "", papel: x.papel, funcao: x.funcoes?.nome ?? "" })),
    };
  });

  // Escala aberta: situação do mês e prazo sugerido (5 dias, sem passar da véspera do primeiro culto)
  const hoje = diaNoFuso(new Date());
  const futuros = grade.filter((e) => !e.passado && !e.reuniao);
  const naoOpcionais = new Set((funcoes ?? []).filter((f) => !f.opcional).map((f) => f.id));
  const vagasDoMes = futuros.flatMap((e) => (e.responsavel ? [] : e.vagas.filter((v) => naoOpcionais.has(v.funcaoId))));
  const primeiro = futuros[0] ? diaNoFuso(new Date(futuros[0].inicioOficial)) : null;
  const emCinco = diaNoFuso(new Date(Date.now() + 5 * 86_400_000));
  const vespera = primeiro ? diaNoFuso(new Date(new Date(`${primeiro}T12:00:00-03:00`).getTime() - 86_400_000)) : emCinco;
  const candidato = emCinco < vespera ? emCinco : vespera;
  const prazoPadrao = candidato < hoje ? hoje : candidato;
  const escalaAberta = {
    // Depois do prazo a escala segue aberta: as vagas vazias continuam para o time até o facilitador preencher ou encerrar
    situacao: (!aberta ? "fechada" : aberta.encerrada_em ? "encerrada" : "aberta") as "fechada" | "aberta" | "encerrada",
    prazoPassou: !!aberta && aberta.prazo < hoje,
    prazo: aberta?.prazo ?? null,
    maxPorPessoa: aberta?.max_por_pessoa ?? null,
    prazoPadrao,
    hoje,
    cultosFuturos: futuros.length,
    escolhidas: vagasDoMes.filter((v) => v.pessoaId && v.escolhida).length,
    vazias: vagasDoMes.filter((v) => !v.pessoaId).length,
  };

  return (
    <TelaMontar
      escalaAberta={escalaAberta}
      ministerios={ministerios}
      ministerio={ministerio}
      mes={mes}
      temFuncoes={funcaoIds.length > 0}
      grade={grade}
      aptos={aptos}
      dispensados={dispensados}
      master={!!master}
      trocaNaGrade={!regraMin?.permite_multiplas_funcoes}
    />
  );
}
