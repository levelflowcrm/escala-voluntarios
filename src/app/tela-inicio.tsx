import Image from "next/image";
import { dadosDoNivel } from "@/lib/pontuacao";
import { CartaoMaisFeliz } from "./cartao-maisfeliz";
import { BotaoCheguei } from "./botao-cheguei";
import Link from "next/link";
import { Parabens } from "./parabens";
import { TimeDeHoje } from "./time-de-hoje";
import type { GrupoTime } from "@/lib/time-de-hoje";
import { CORES } from "@/lib/cores-evento";
import { diasAte, fmtDataHora } from "@/lib/datas";
import { sair } from "./acoes";
import { Resposta } from "./resposta";
import { IconeAgenda, IconeAniversariantes, IconePermissoes, IconeEquilibrio, IconeProgramacaoTopo } from "./icones-topo";
import { BotaoAgenda } from "./botao-agenda";
import { AvisosNoCelular } from "./avisos-no-celular";
import { IconeMontarEscala, IconeVoluntarios, IconeCompromissos, IconeProgramacaoGrande, IconeMinhasEscalas, IconeDisponibilidade, IconeVagas, IconeOcorrencias, IconeProgramacao, IconeSugestoes, IconeErroOuIdeia, IconeApoie, IconePop } from "./icones-botoes";
import { Sino } from "./sino";
import type { Pendencias } from "@/lib/pendencias";
import { BOTAO_COMPROMISSO, CARTAO_COMPROMISSO, TEXTO_COMPROMISSO, rotuloCompromisso } from "@/lib/compromissos";

const PAPEL: Record<string, string> = {
  titular: "",
  apoio: "apoio",
  treinamento: "treinamento",
  responsavel_dia: "responsável do dia",
};

/** Botões principais da tela inicial: mesma altura e largura (a grade divide o espaço). */
const botaoPrincipal =
  "flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border px-1 text-center text-sm font-medium leading-tight";
const botaoNeutro = "border-neutral-300 dark:border-neutral-700";

const STATUS: Record<string, { texto: string; classe: string }> = {
  pendente: { texto: "Aguardando você", classe: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  confirmado: { texto: "Confirmado", classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  recusado: { texto: "Não posso", classe: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
  trocado: { texto: "Trocado", classe: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300" },
};

export type Linha = {
  id: string;
  papel: string;
  status: string;
  motivo: string | null;
  chegou_em?: string | null;
  eventos: { id?: string; titulo: string; inicio: string; cor?: string | null };
  funcoes: { nome: string } | null;
  ministerios: { nome: string; antecedencia_min?: number | null } | null;
};

/** Parte visual da tela inicial (Minhas escalas). */
export function TelaInicio({
  nome,
  coordenador,
  repertorio,
  producao = false,
  programacoes = [],
  parabens = null,
  timeDeHoje = [],
  admin = false,
  proximas,
  emAndamento = null,
  historico,
  avisos = [],
  novosComunicados = 0,
  mensagensNovas = 0,
  servidasNoMes = 0,
  pendencias = null,
  vagasParaMim = 0,
  trocasRecebidas = 0,
  maisFeliz = null,
  pontuacao = null,
  ocorrenciasAbertas = 0,
  serviHoje = false,
  compromissos = [],
  avisoDisponibilidade = null,
  escalasAbertas = [],
}: {
  nome: string;
  coordenador: boolean;
  repertorio: boolean;
  producao?: boolean;
  programacoes?: { eventoId: string; titulo: string; inicio: string }[];
  timeDeHoje?: GrupoTime[];
  parabens?: { nome: string; dia: string; foto: string | null; igreja: string } | null;
  admin?: boolean;
  proximas: Linha[];
  /** escala de um culto que já começou, ainda dentro da janela do "Cheguei" */
  emAndamento?: Linha | null;
  historico: Linha[];
  avisos?: { id: string; titulo: string; texto: string; ministerio: string }[];
  novosComunicados?: number;
  mensagensNovas?: number;
  servidasNoMes?: number;
  pendencias?: Pendencias | null;
  vagasParaMim?: number;
  trocasRecebidas?: number;
  maisFeliz?: { eventoId: string; titulo: string } | null;
  ocorrenciasAbertas?: number;
  serviHoje?: boolean;
  compromissos?: { id: string; tipo: string; inicio: string; local: string | null; ministerio: string }[];
  pontuacao?: { pontos: number; nivel: string } | null;
  avisoDisponibilidade?: string | null;
  /** escalas abertas dos meus ministérios: cada voluntário escolhe seus dias */
  escalasAbertas?: { ministerio: string; mes: string; prazo: string; prazoPassou?: boolean }[];
}) {
  const aguardando = proximas.filter((e) => e.status === "pendente").length;
  const proximo = emAndamento ?? proximas.find((e) => e.status !== "recusado");
  const comecou = !!emAndamento;
  const faltam = proximo ? diasAte(proximo.eventos.inicio) : 0;
  const quando = comecou ? "Agora" : faltam <= 0 ? "Hoje" : faltam === 1 ? "Amanhã" : `Em ${faltam} dias`;

  const cartao = (e: Linha, comResposta: boolean) => {
    const s = STATUS[e.status];
    const papel = PAPEL[e.papel];
    return (
      <article key={e.id} className={`rounded-xl border p-4 ${e.eventos.cor && CORES[e.eventos.cor] ? CORES[e.eventos.cor].card : "border-neutral-200 dark:border-neutral-800"}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium capitalize">{fmtDataHora.format(new Date(e.eventos.inicio))}</p>
            <p className="text-sm text-neutral-500">
              {e.eventos.titulo} · {e.funcoes?.nome ?? e.ministerios?.nome}
              {papel && ` (${papel})`}
            </p>
            {e.status === "recusado" && e.motivo && <p className="mt-1 text-xs text-neutral-400">Motivo: {e.motivo}</p>}
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${s.classe}`}>{s.texto}</span>
        </div>
        {comResposta && <Resposta escalaId={e.id} status={e.status} />}
        {comResposta && e.papel === "titular" && e.funcoes && (e.status === "pendente" || e.status === "confirmado") && (
          <Link href={`/trocas/nova/${e.id}`} className="mt-2 inline-block text-sm text-violet-700 underline dark:text-violet-300">
            Pedir troca ou abrir a vaga
          </Link>
        )}
      </article>
    );
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-8">
      {parabens && <Parabens nome={parabens.nome} dia={parabens.dia} foto={parabens.foto} igreja={parabens.igreja} />}
      <header className="flex items-start justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm text-neutral-500">
            <Image src="/icon-192.png" alt="" width={24} height={24} className="rounded-md" />
            Igreja Nasci Pra Deus
          </p>
          <h1 className="text-2xl font-semibold">Olá, {nome} 👋</h1>
          {aguardando > 0 && (
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
              {aguardando === 1 ? "1 escala espera" : `${aguardando} escalas esperam`} sua confirmação.
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {admin && <IconePermissoes />}
            <IconeAgenda />
            <IconeProgramacaoTopo />
            {coordenador && <IconeEquilibrio />}
            {coordenador && <IconeAniversariantes />}
            <Sino novos={novosComunicados} />
          </div>
          <form action={sair} className="flex items-center gap-3">
            <Link href="/perfil" className="text-sm text-neutral-500 underline">Perfil</Link>
            <button className="text-sm text-neutral-500 underline">Sair</button>
          </form>
        </div>
      </header>

      {/* Logo abaixo do cumprimento: nível atual (ícone, nome e pontos) e quantas vezes serviu no mês */}
      {(pontuacao || servidasNoMes > 0) && (
        <div className="-mt-3 flex flex-col gap-1.5">
          {pontuacao && (
            <Link
              href="/pontuacao"
              aria-label={`Sua pontuação: ${dadosDoNivel(pontuacao.nivel).rotulo}, ${pontuacao.pontos} pontos. Ver detalhes`}
              className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 dark:border-violet-900 dark:bg-violet-950/40"
            >
              <span className="text-2xl leading-none" aria-hidden>{dadosDoNivel(pontuacao.nivel).emoji}</span>
              <span className="flex-1">
                <strong className="font-semibold">{dadosDoNivel(pontuacao.nivel).rotulo}</strong>
                <span className="text-neutral-600 dark:text-neutral-300"> · {pontuacao.pontos} {pontuacao.pontos === 1 ? "ponto" : "pontos"}</span>
              </span>
              <span aria-hidden className="text-lg text-violet-700 dark:text-violet-300">›</span>
            </Link>
          )}
          {servidasNoMes > 0 && (
            <p className="px-1 text-sm text-emerald-700 dark:text-emerald-400">
              🙌 Você serviu <strong>{servidasNoMes}</strong> {servidasNoMes === 1 ? "vez" : "vezes"} neste mês. Obrigado!
            </p>
          )}
        </div>
      )}

      {mensagensNovas > 0 && (
        <Link href="/mensagens" className="rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          📬 {mensagensNovas === 1 ? "1 mensagem nova" : `${mensagensNovas} mensagens novas`} de erros e sugestões do app
        </Link>
      )}

      {ocorrenciasAbertas > 0 && (
        <Link href="/ocorrencias" className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-900 dark:bg-red-950/40 dark:text-red-200">
          ⚠️ {ocorrenciasAbertas === 1 ? "1 ocorrência aberta" : `${ocorrenciasAbertas} ocorrências abertas`} do time. <span className="underline">Ver e responder</span>
        </Link>
      )}

      {escalasAbertas.map((e) => (
        <Link
          key={`${e.ministerio}-${e.mes}`}
          href="/escolher"
          className="flex items-center gap-3 rounded-2xl border border-violet-300 bg-violet-50 px-4 py-3 dark:border-violet-800 dark:bg-violet-950/40"
        >
          <span aria-hidden className="text-2xl">🙋</span>
          <span className="flex-1 text-sm">
            <strong>Escala aberta · {e.ministerio}</strong>
            <span className="block text-neutral-600 dark:text-neutral-300">
              {e.prazoPassou
                ? `Ainda há vagas em ${e.mes}: escolha a sua`
                : `Escolha seus dias de ${e.mes} até ${e.prazo.slice(8, 10)}/${e.prazo.slice(5, 7)}`}
            </span>
          </span>
          <span className="rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white">Escolher</span>
        </Link>
      ))}

      {avisoDisponibilidade && (
        <Link href="/disponibilidade" className="flex items-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm dark:border-neutral-800">
          <IconeDisponibilidade />
          <span className="flex-1">Informe sua disponibilidade de <strong>{avisoDisponibilidade}</strong></span>
          <span aria-hidden className="text-neutral-400">›</span>
        </Link>
      )}

      {/* Botões principais: todos do mesmo tamanho, agrupados por assunto.
          Facilitador (3 linhas de 2): gestão do time · minha escala · culto e agenda do time.
          Voluntário: minha escala e programação, numa linha de 3. */}
      <nav className={`grid gap-2 ${coordenador ? "grid-cols-2" : "grid-cols-3"}`}>
        {coordenador && (
          <>
            <Link href="/montar" className={`${botaoPrincipal} border-violet-600 bg-violet-600 text-white`}>
              <IconeMontarEscala />
              <span>Montar escala</span>
            </Link>
            <Link href="/voluntarios" className={`${botaoPrincipal} ${botaoNeutro}`}>
              <IconeVoluntarios />
              <span>Voluntários</span>
            </Link>
          </>
        )}
        <Link href="/minhas-escalas" className={`${botaoPrincipal} ${botaoNeutro}`}>
          <IconeMinhasEscalas />
          <span>Minhas escalas</span>
        </Link>
        <Link href="/vagas" className={`${botaoPrincipal} ${botaoNeutro}`}>
          <IconeVagas />
          <span>Vagas abertas</span>
        </Link>
        <Link href="/programacao" className={`${botaoPrincipal} ${botaoNeutro}`}>
          <IconeProgramacaoGrande />
          <span>Programação do culto</span>
        </Link>
        <Link href="/semana" className={`${botaoPrincipal} ${botaoNeutro}`}>
          <IconeMinhasEscalas />
          <span>Escala da semana</span>
        </Link>
        {coordenador && (
          <Link href="/compromissos" className={`${botaoPrincipal} ${BOTAO_COMPROMISSO}`}>
            <IconeCompromissos />
            <span>Compromissos do time</span>
          </Link>
        )}
      </nav>

      <AvisosNoCelular />

      {maisFeliz && <CartaoMaisFeliz key={maisFeliz.eventoId} eventoId={maisFeliz.eventoId} titulo={maisFeliz.titulo} />}

      <TimeDeHoje grupos={timeDeHoje} />

      {proximo && (
        <section className="flex flex-col gap-3 rounded-2xl bg-violet-600 p-5 text-white">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-violet-100">{comecou ? "Acontecendo agora" : "Próximo evento"}</h2>
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">{quando}</span>
          </div>
          <div>
            <p className="text-lg font-semibold">{proximo.eventos.titulo}</p>
            <p className="text-violet-100">{fmtDataHora.format(new Date(proximo.eventos.inicio))}</p>
          </div>
          <p className="rounded-xl bg-white/15 px-3 py-2 text-sm">
            {proximo.papel === "responsavel_dia" ? (
              <>Você é o <strong>responsável do dia</strong> em <strong>{proximo.ministerios?.nome}</strong></>
            ) : (
              <>
                Você serve nesse dia em <strong>{proximo.funcoes?.nome ?? proximo.ministerios?.nome}</strong>
                {proximo.funcoes && proximo.ministerios && <> · {proximo.ministerios.nome}</>}
                {PAPEL[proximo.papel] && ` (${PAPEL[proximo.papel]})`}
              </>
            )}
          </p>
          {proximo.status !== "pendente" && !comecou && (
            <BotaoAgenda
              sobreFundoEscuro
              titulo={`Servir: ${proximo.eventos.titulo}${proximo.funcoes ? ` · ${proximo.funcoes.nome}` : ""}`}
              inicio={proximo.eventos.inicio}
              descricao={[proximo.ministerios && `Ministério: ${proximo.ministerios.nome}`, proximo.funcoes && `Função: ${proximo.funcoes.nome}`, "Escala pelo Mais Conectados"].filter(Boolean).join("\n")}
            />
          )}
          {proximo.status !== "recusado" && (
            <BotaoCheguei escalaId={proximo.id} inicio={proximo.eventos.inicio} chegouEm={proximo.chegou_em ?? null} />
          )}
          {comecou ? (
            !proximo.chegou_em && <p className="text-sm text-violet-100">Já começou. Se você está chegando agora, toque em Cheguei para registrar sua presença.</p>
          ) : proximo.status === "pendente" ? (
            <div className="rounded-xl bg-white p-3 text-neutral-900">
              <p className="mb-1 text-sm font-medium">Falta você confirmar:</p>
              <Resposta escalaId={proximo.id} status={proximo.status} />
            </div>
          ) : (
            <p className="text-sm font-medium text-violet-100">✓ Presença confirmada</p>
          )}
        </section>
      )}

      {compromissos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-neutral-500">Compromissos do time</h2>
          {compromissos.map((c) => {
            const r = rotuloCompromisso(c.tipo);
            return (
              <Link key={c.id} href="/compromissos" className={`rounded-xl border p-4 ${CARTAO_COMPROMISSO}`}>
                <p className="font-medium">{fmtDataHora.format(new Date(c.inicio))}</p>
                <p className={`text-sm ${TEXTO_COMPROMISSO}`}>
                  {r.icone} {r.texto} · {c.ministerio}
                </p>
              </Link>
            );
          })}
        </section>
      )}

      {serviHoje && (
        <Link href="/ocorrencias" className="rounded-xl border border-neutral-200 px-4 py-3 text-sm dark:border-neutral-800">
          📋 Aconteceu algo no culto de hoje? <strong>Registrar ocorrência</strong>
        </Link>
      )}

      {(trocasRecebidas > 0 || vagasParaMim > 0) && (
        <section className="flex flex-col gap-2">
          {trocasRecebidas > 0 && (
            <Link href="/trocas" className="rounded-xl bg-violet-50 px-4 py-3 text-sm dark:bg-violet-950/40">
              🔁 {trocasRecebidas === 1 ? "Um colega pediu" : `${trocasRecebidas} colegas pediram`} para você cobrir uma escala. <strong>Responder</strong>
            </Link>
          )}
          {vagasParaMim > 0 && (
            <Link href="/vagas" className="rounded-xl bg-amber-50 px-4 py-3 text-sm dark:bg-amber-950/40">
              🙋 {vagasParaMim === 1 ? "Há 1 vaga aberta" : `Há ${vagasParaMim} vagas abertas`} que você pode assumir. <strong>Ver vagas</strong>
            </Link>
          )}
        </section>
      )}

      {repertorio && (
        <Link href="/repertorio" className="rounded-xl bg-pink-50 px-4 py-3 text-sm dark:bg-pink-950/30">
          🎵 Músicas dos próximos cultos. <strong>Ver repertório</strong>
        </Link>
      )}

      {programacoes.map((p) => (
        <Link key={p.eventoId} href={`/programacao/${p.eventoId}`} className="rounded-xl border border-amber-400/60 bg-neutral-950 px-4 py-3 text-sm text-white">
          📋 Saiu a programação de <strong>{p.titulo}</strong> ({fmtDataHora.format(new Date(p.inicio))}). <span className="text-amber-300 underline">Ver ordem e horários</span>
        </Link>
      ))}

      {producao && (
        <Link href="/programacao" className="rounded-xl bg-neutral-950 px-4 py-3 text-sm text-white ring-1 ring-amber-500/40">
          🎬 Produção: <strong className="text-amber-300">montar a programação do culto</strong>
        </Link>
      )}


      {coordenador && (
        <Link href="/maisfeliz" className="rounded-xl bg-violet-50 px-4 py-3 text-sm dark:bg-violet-950/40">
          😊 Como o time se sentiu nos cultos. <strong>Ver MaisFeliz</strong>
        </Link>
      )}

      {pendencias && (pendencias.vagasAbertas.length > 0 || pendencias.semResposta.length > 0) && (
        <section className="flex flex-col gap-2 rounded-2xl border border-amber-300 p-4 dark:border-amber-800">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Pendências do time</h2>
            <Link href="/montar" className="text-sm text-violet-700 underline dark:text-violet-300">Resolver</Link>
          </div>
          {pendencias.vagasAbertas.map((v) => (
            <p key={`${v.eventoId}${v.funcao}`} className="text-sm">
              <strong>Vaga aberta:</strong> {v.funcao} · <span className="capitalize">{fmtDataHora.format(new Date(v.inicio))}</span>
              <span className="text-neutral-500"> ({v.recusou} não pode{v.motivo ? `: ${v.motivo}` : ""})</span>
            </p>
          ))}
          {pendencias.semResposta.map((r) => (
            <p key={r.id} className="text-sm">
              <strong>Sem resposta:</strong> {r.pessoa} · {r.funcao} ·{" "}
              <span className="capitalize">{fmtDataHora.format(new Date(r.inicio))}</span>
            </p>
          ))}
        </section>
      )}

      {avisos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-neutral-500">Comunicados</h2>
          {avisos.map((a) => (
            <Link key={a.id} href="/comunicados" className="rounded-xl bg-violet-50 p-4 dark:bg-violet-950/40">
              <p className="font-medium">{a.titulo}</p>
              <p className="line-clamp-2 text-sm text-neutral-600 dark:text-neutral-300">{a.texto}</p>
              <p className="mt-1 text-xs text-neutral-500">{a.ministerio}</p>
            </Link>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-neutral-500">Minhas próximas escalas</h2>
        {proximas.length === 0 && (
          <p className="text-neutral-500">Nenhuma escala marcada. Quando o facilitador publicar, ela aparece aqui.</p>
        )}
        {proximas.map((e) => cartao(e, true))}
      </section>

      {historico.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-neutral-500">Últimas que você serviu</h2>
          {historico.map((e) => cartao(e, false))}
        </section>
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-neutral-200 pt-4 text-xs text-neutral-400 dark:border-neutral-800">
        <Link href="/ocorrencias" className="inline-flex items-center gap-1 underline"><IconeOcorrencias />Ocorrências</Link>
        <Link href="/programacao" className="inline-flex items-center gap-1 underline"><IconeProgramacao />Programação</Link>
        <Link href="/sugestoes" className="inline-flex items-center gap-1 underline"><IconeSugestoes />Sugestões ao time</Link>
        <Link href="/pop" className="inline-flex items-center gap-1 underline"><IconePop />POP do time</Link>
        <Link href="/mensagens" className="inline-flex items-center gap-1 underline"><IconeErroOuIdeia />Erro ou ideia do app</Link>
        <Link href="/contribuir" className="inline-flex items-center gap-1 underline"><IconeApoie />Apoie</Link>
      </footer>
    </main>
  );
}
