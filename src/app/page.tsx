import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { calcularPendencias, type EscalaPend } from "@/lib/pendencias";
import { proximosAniversarios } from "@/lib/aniversarios";
import { diaNoFuso, fmtMes, limitesMes, mesAtual } from "@/lib/datas";
import { agruparTime, type LinhaTime } from "@/lib/time-de-hoje";
import { antecedenciasDosTimes, inicioDoTime } from "@/lib/horario-time";
import { situacaoChegada } from "@/lib/chegada";
import { deveAvisarDisponibilidade, proximoMes } from "@/lib/disponibilidade-mes";
import { TelaInicio, type Linha } from "./tela-inicio";

const CAMPOS = "id, papel, status, motivo, chegou_em, eventos!inner(id, titulo, inicio, cor), funcoes(nome), ministerios(nome, antecedencia_min)";

export default async function Inicio() {
  const supabase = await criarClienteServidor();
  const { data: pessoaId } = await supabase.rpc("vincular_conta");
  if (!pessoaId) redirect("/sem-cadastro");

  const agora = new Date().toISOString();
  const quinzeDias = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const [{ data: pessoa }, { data: coordenador }, { data: admin }, { data: futuras }, { data: passadas }, { data: avisos }, { data: leitura }] = await Promise.all([
    supabase.from("pessoas").select("nome").eq("id", pessoaId).single(),
    supabase.rpc("sou_coordenador_algum"),
    supabase.rpc("sou_admin"),
    supabase
      .from("escalas")
      .select(CAMPOS)
      .eq("pessoa_id", pessoaId)
      .neq("status", "trocado")
      .gte("eventos.inicio", agora)
      .order("inicio", { referencedTable: "eventos" })
      .limit(20),
    supabase
      .from("escalas")
      .select(CAMPOS)
      .eq("pessoa_id", pessoaId)
      .lt("eventos.inicio", agora)
      .order("inicio", { referencedTable: "eventos", ascending: false })
      .limit(5),
    supabase
      .from("comunicados")
      .select("id, titulo, texto, ministerios!inner(nome)")
      .gte("criado_em", quinzeDias)
      .order("criado_em", { ascending: false })
      .limit(2),
    supabase.from("leituras_comunicados").select("visto_em").eq("pessoa_id", pessoaId).maybeSingle(),
  ]);

  // Sininho: comunicados de outras pessoas criados depois da última visita à tela de comunicados.
  const desde = leitura?.visto_em ?? quinzeDias;
  const { count: novos } = await supabase
    .from("comunicados")
    .select("id", { count: "exact", head: true })
    .gt("criado_em", desde)
    .or(`autor_id.is.null,autor_id.neq.${pessoaId}`);
  // Avisos do app (ex.: voluntário adicionado a outro ministério) ainda não lidos também acendem o sino.
  const { count: avisosNaoLidos } = await supabase
    .from("notificacoes")
    .select("id", { count: "exact", head: true })
    .is("lido_em", null);
  // Cartão "Informe sua disponibilidade de <próximo mês>": a partir do dia 15, para quem serve em algum ministério.
  let avisoDisponibilidade: string | null = null;
  const hojeBr = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  if (deveAvisarDisponibilidade(hojeBr)) {
    const prox = proximoMes(hojeBr);
    const [{ data: informado }, { count: times }] = await Promise.all([
      supabase.from("disponibilidade_informada").select("mes").eq("mes", prox.mes).maybeSingle(),
      supabase.from("membros_ministerio").select("ministerio_id", { count: "exact", head: true }).eq("pessoa_id", pessoaId),
    ]);
    if (!informado && (times ?? 0) > 0) avisoDisponibilidade = prox.nome;
  }
  // Facilitador: quem avisou "Cheguei" depois da última visita também acende o sino.
  let chegadasNovas = 0;
  if (coordenador) {
    const { data: ch } = await supabase.rpc("chegadas_do_dia");
    chegadasNovas = ((ch ?? []) as { pessoa_id: string; chegou_em: string | null }[]).filter(
      (c) => c.chegou_em && c.chegou_em > desde && c.pessoa_id !== pessoaId,
    ).length;
  }

  // Administrador master: erros e sugestões do app que ainda não foram vistos.
  let mensagensNovas = 0;
  if (admin) {
    const { data: master } = await supabase.rpc("sou_admin_master");
    if (master) {
      const { count } = await supabase.from("mensagens_app").select("id", { count: "exact", head: true }).eq("status", "nova");
      mensagensNovas = count ?? 0;
    }
  }

  // Escala aberta: meses em que meus ministérios estão deixando cada um escolher os dias
  const { data: meusTimes } = await supabase.from("membros_ministerio").select("ministerio_id").eq("pessoa_id", pessoaId);
  const { data: abertas } = await supabase
    .from("escalas_abertas")
    .select("ministerio_id, mes, prazo, ministerios!inner(nome)")
    .is("encerrada_em", null)
    .gte("mes", mesAtual())
    .in("ministerio_id", (meusTimes ?? []).map((m) => m.ministerio_id as string))
    .order("prazo");
  const listaAbertas = (abertas ?? []) as unknown as { ministerio_id: string; mes: string; prazo: string; ministerios: { nome: string } }[];
  // Depois do prazo, as vagas que sobraram seguem abertas: o cartão só aparece se ainda houver vaga para mim
  const livresParaMim = new Set<string>();
  if (listaAbertas.some((a) => a.prazo < hojeBr)) {
    const { data: dias } = await supabase.rpc("dias_para_escolher");
    for (const d of (dias ?? []) as { ministerio_id: string; mes: string; ocupante: string | null; apto: boolean; disponivel: boolean }[])
      if (!d.ocupante && d.apto && d.disponivel) livresParaMim.add(`${d.ministerio_id}|${d.mes}`);
  }
  const escalasAbertas = listaAbertas
    .filter((a) => a.prazo >= hojeBr || livresParaMim.has(`${a.ministerio_id}|${a.mes}`))
    .map((a) => ({
      ministerio: a.ministerios.nome,
      mes: fmtMes.format(new Date(`${a.mes}-15T12:00:00-03:00`)).replace(/ de \d{4}$/, ""), // "dezembro"
      prazo: a.prazo,
      prazoPassou: a.prazo < hojeBr,
    }));

  // Quantas vezes servi neste mês (confirmadas, já realizadas ou não).
  const { inicio: iniMes, fim: fimMes } = limitesMes(mesAtual());
  const { data: doMes } = await supabase
    .from("escalas")
    .select("id, eventos!inner(inicio)")
    .eq("pessoa_id", pessoaId)
    .eq("status", "confirmado")
    .gte("eventos.inicio", iniMes)
    .lt("eventos.inicio", fimMes);
  const [{ data: vagas }, { data: trocas }] = await Promise.all([supabase.rpc("vagas_abertas"), supabase.rpc("minhas_trocas")]);
  const vagasParaMim = (vagas ?? []).length;
  const { data: pts } = await supabase.rpc("minha_pontuacao");
  const minhaPontuacao = ((pts ?? []) as { pontos: number; nivel: string }[])[0] ?? null;
  const { data: avaliar } = await supabase.rpc("maisfeliz_pendentes");
  const maisFeliz = ((avaliar ?? []) as { evento_id: string; titulo: string }[])[0] ?? null;
  const trocasRecebidas = ((trocas ?? []) as { direcao: string }[]).filter((t) => t.direcao === "recebida").length;

  const servidasNoMes = doMes?.length ?? 0;

  // Compromissos do time nos próximos 14 dias (a RLS devolve só os dos meus ministérios)
  const { data: comp } = await supabase
    .from("compromissos_time")
    .select("id, tipo, inicio, local, ministerios!inner(nome)")
    .gte("inicio", agora)
    .lt("inicio", new Date(Date.now() + 14 * 86_400_000).toISOString())
    .order("inicio")
    .limit(5);
  const compromissos = ((comp ?? []) as unknown as { id: string; tipo: string; inicio: string; local: string | null; ministerios: { nome: string } }[]).map(
    (c) => ({ id: c.id, tipo: c.tipo, inicio: c.inicio, local: c.local, ministerio: c.ministerios.nome }),
  );

  // Ocorrências: o facilitador vê quantas do time estão abertas (a RLS devolve só as dos ministérios dele e as próprias).
  let ocorrenciasAbertas = 0;
  if (coordenador) {
    const { count } = await supabase
      .from("ocorrencias")
      .select("id", { count: "exact", head: true })
      .eq("status", "aberta")
      .neq("autor_id", pessoaId);
    ocorrenciasAbertas = count ?? 0;
  }

  // Facilitador: o que precisa de atenção (a RLS só devolve o que ele enxerga).
  let pendencias = null;
  if (coordenador) {
    const limite = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const [{ data: esc }, { data: sit }] = await Promise.all([
      supabase
        .from("escalas")
        .select("id, evento_id, funcao_id, papel, status, motivo, pessoas(nome), funcoes(nome), ministerios(antecedencia_min), eventos!inner(titulo, inicio)")
        .gte("eventos.inicio", agora)
        .lt("eventos.inicio", limite)
        .in("status", ["pendente", "confirmado", "recusado"]),
      supabase.from("escalas_ministerio").select("evento_id").eq("publicada", true),
    ]);
    const lista: EscalaPend[] = (esc ?? []).map((e) => {
      const ev = e.eventos as unknown as { titulo: string; inicio: string };
      return {
        id: e.id,
        eventoId: e.evento_id,
        funcaoId: e.funcao_id,
        papel: e.papel,
        status: e.status,
        motivo: e.motivo,
        pessoa: (e.pessoas as unknown as { nome: string } | null)?.nome ?? "",
        funcao: (e.funcoes as unknown as { nome: string } | null)?.nome ?? "",
        evento: ev.titulo,
        inicio: inicioDoTime(ev.inicio, (e.ministerios as unknown as { antecedencia_min: number | null } | null)?.antecedencia_min),
      };
    });
    pendencias = calcularPendencias(lista, new Set((sit ?? []).map((x) => x.evento_id)), new Date());
  }

  // A ordenação por tabela relacionada não ordena as linhas principais; ordena aqui.
  const porData = (lista: Linha[], sentido: 1 | -1) =>
    lista.sort((a, b) => sentido * (+new Date(a.eventos.inicio) - +new Date(b.eventos.inicio)));
  // Horário do time: ministérios que chegam antes (ex.: Projeção) veem o horário já adiantado
  // (o "Cheguei" também conta a partir do horário do time).
  const doTime = (l: Linha): Linha => ({
    ...l,
    eventos: { ...l.eventos, inicio: inicioDoTime(l.eventos.inicio, l.ministerios?.antecedencia_min) },
  });
  const proximas = porData((futuras ?? []) as unknown as Linha[], 1).map(doTime);
  const historico = porData((passadas ?? []) as unknown as Linha[], -1).map(doTime);
  // Culto que já começou mas ainda está na janela do "Cheguei" (até 4 h depois do horário do time):
  // o cartão continua na tela para quem chegou atrasado conseguir marcar.
  const emAndamento =
    historico.find((e) => (e.status === "pendente" || e.status === "confirmado") && situacaoChegada(e.eventos.inicio) === "aberta") ?? null;
  // Serviu (ou serve) hoje: mostra o atalho para registrar ocorrência
  const hoje = diaNoFuso(new Date());
  const serviHoje = [...proximas, ...historico].some(
    (e) => e.status !== "recusado" && e.status !== "trocado" && diaNoFuso(new Date(e.eventos.inicio)) === hoje,
  );

  const { data: timeLinhas } = await supabase.rpc("time_de_hoje");
  const antecedencias = await antecedenciasDosTimes(supabase);
  const timeDeHoje = agruparTime(
    ((timeLinhas ?? []) as LinhaTime[]).map((l) => ({ ...l, inicio: inicioDoTime(l.inicio, antecedencias.porId.get(l.ministerio_id)) })),
  );
  const { data: verRepertorio } = await supabase.rpc("pode_ver_repertorio");
  // Programação do culto: a Produção monta; o voluntário vê a publicada dos cultos em que está escalado (próximos 7 dias)
  const { data: producao } = await supabase.rpc("sou_producao");
  const seteDias = Date.now() + 7 * 86_400_000;
  const meusEventos = proximas.filter((e) => e.status !== "recusado" && new Date(e.eventos.inicio).getTime() < seteDias && e.eventos.id);
  let programacoes: { eventoId: string; titulo: string; inicio: string }[] = [];
  if (meusEventos.length) {
    const { data: progs } = await supabase
      .from("programacoes_culto")
      .select("evento_id")
      .eq("publicado", true)
      .in("evento_id", meusEventos.map((e) => e.eventos.id as string));
    const publicadas = new Set((progs ?? []).map((p) => p.evento_id as string));
    const vistos = new Set<string>();
    programacoes = meusEventos
      .filter((e) => publicadas.has(e.eventos.id as string) && !vistos.has(e.eventos.id as string) && vistos.add(e.eventos.id as string))
      .map((e) => ({ eventoId: e.eventos.id as string, titulo: e.eventos.titulo, inicio: e.eventos.inicio }));
  }
  // Surpresa de aniversário (aparece a partir das 9h, no próprio aparelho)
  const hojeSp = diaNoFuso(new Date());
  const [{ data: meus }, { data: fotoLinha }, { data: igrejaLinha }] = await Promise.all([
    supabase.rpc("meus_dados").maybeSingle<{ nome: string; aniversario: string | null }>(),
    supabase.from("fotos_perfil").select("foto").eq("pessoa_id", pessoaId).maybeSingle(),
    supabase.from("igrejas").select("nome").maybeSingle<{ nome: string }>(),
  ]);
  const nomeIgreja = igrejaLinha?.nome ?? "sua igreja";
  const aniversarioHoje = meus ? proximosAniversarios([{ nome: meus.nome, aniversario: meus.aniversario }], hojeSp, 0)[0]?.faltam === 0 : false;

  return (
    <TelaInicio
      nome={pessoa?.nome ?? ""}
      coordenador={!!coordenador}
      timeDeHoje={timeDeHoje}
      repertorio={!!verRepertorio}
      producao={!!producao}
      programacoes={programacoes}
      parabens={aniversarioHoje ? { nome: (pessoa?.nome ?? "").split(" ")[0], dia: hojeSp, foto: fotoLinha?.foto ?? null, igreja: nomeIgreja.replace(/^Igreja\s+/, "") } : null}
      admin={!!admin}
      proximas={proximas}
      emAndamento={emAndamento}
      historico={historico}
      avisoDisponibilidade={avisoDisponibilidade}
      escalasAbertas={escalasAbertas}
      novosComunicados={(novos ?? 0) + chegadasNovas + (avisosNaoLidos ?? 0)}
      mensagensNovas={mensagensNovas}
      servidasNoMes={servidasNoMes}
      vagasParaMim={vagasParaMim}
      trocasRecebidas={trocasRecebidas}
      pontuacao={minhaPontuacao}
      maisFeliz={maisFeliz ? { eventoId: maisFeliz.evento_id, titulo: maisFeliz.titulo } : null}
      pendencias={pendencias}
      ocorrenciasAbertas={ocorrenciasAbertas}
      compromissos={compromissos}
      serviHoje={serviHoje}
      avisos={(avisos ?? []).map((a) => ({
        id: a.id,
        titulo: a.titulo,
        texto: a.texto,
        ministerio: (a.ministerios as unknown as { nome: string }).nome,
      }))}
    />
  );
}
