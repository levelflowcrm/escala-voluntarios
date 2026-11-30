"use client";

import { useState, useTransition } from "react";
import { fmtDataHora, fmtMes, primeiraMaiuscula } from "@/lib/datas";
import { agruparPorMes, diaInicialDoMes } from "@/lib/agenda-meses";
import { emOrdemAlfabetica, type TipoEvento } from "@/lib/tipos-evento";
import { CORES, corDoEvento } from "@/lib/cores-evento";
import { BotaoAgenda } from "../botao-agenda";
import { SeletorCor } from "../seletor-cor";
import { REPETICOES } from "@/lib/recorrencia";
import { apagarEventoAgenda, criarEventoAgenda, editarEventoAgenda, type Alcance, type DadosEvento } from "./acoes";

export type EventoAgenda = {
  id: string;
  titulo: string;
  inicio: string;
  fim: string | null;
  local: string | null;
  observacao: string | null;
  tipo_id: string | null;
  tipo_nome: string | null;
  tipo_cor: string | null;
  cor: string | null;
  serie_id: string | null;
  convocacao_geral: boolean;
  fixo?: boolean; // culto fixo (quarta, domingo manhã/noite): criado automaticamente
};

const campo = "h-11 w-full rounded-lg border border-neutral-300 bg-transparent px-3 dark:border-neutral-700";
const FUSO = "America/Sao_Paulo";
const diaFmt = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO });
const horaFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

const vazio = (tipo: string): DadosEvento => ({ titulo: "", tipo, cor: "", dia: "", hora: "19:30", diaFim: "", horaFim: "", local: "", descricao: "", repeticao: "nenhuma", ate: "", convocacaoGeral: false });

function corPadrao(tipos: TipoEvento[], id: string): string | null {
  const c = tipos.find((t) => t.id === id)?.cor ?? null;
  return c && CORES[c] ? c : null;
}

function doEvento(e: EventoAgenda): DadosEvento {
  const ini = new Date(e.inicio);
  const fim = e.fim ? new Date(e.fim) : null;
  return {
    titulo: e.titulo,
    tipo: e.tipo_id ?? "",
    cor: e.cor ?? "",
    dia: diaFmt.format(ini),
    hora: horaFmt.format(ini),
    diaFim: fim ? diaFmt.format(fim) : "",
    horaFim: fim ? horaFmt.format(fim) : "",
    local: e.local ?? "",
    descricao: e.observacao ?? "",
    convocacaoGeral: e.convocacao_geral,
  };
}

function Formulario({
  inicial,
  rotulo,
  aoEnviar,
  aoFechar,
  emSerie = false,
  permiteRepetir = false,
  tipos,
}: {
  tipos: TipoEvento[];
  inicial: DadosEvento;
  rotulo: string;
  emSerie?: boolean;
  permiteRepetir?: boolean;
  aoEnviar: (d: DadosEvento, alcance: Alcance) => Promise<{ erro: string | null }>;
  aoFechar: () => void;
}) {
  const [d, setD] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [alcance, setAlcance] = useState<Alcance>("este");
  const [ocupado, iniciar] = useTransition();
  const mudar = (k: keyof DadosEvento) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setD({ ...d, [k]: ev.target.value });

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-violet-300 p-3 dark:border-violet-800">
      <select className={campo} value={d.tipo} onChange={mudar("tipo")} aria-label="Tipo do evento">
        {!d.tipo && <option value="">Escolha o tipo do evento</option>}
        {emOrdemAlfabetica(tipos.filter((t) => t.ativo || t.id === d.tipo)).map((t) => (
          <option key={t.id} value={t.id}>{t.nome}{t.ativo ? "" : " (inativo)"}</option>
        ))}
      </select>
      <input className={campo} placeholder="Nome do evento (opcional: usa o nome do tipo)" maxLength={120} value={d.titulo} onChange={mudar("titulo")} />
      <SeletorCor valor={d.cor ?? ""} aoMudar={(cor) => setD({ ...d, cor })} />
      {!d.cor && corPadrao(tipos, d.tipo) && (
        <p className="text-xs text-neutral-500">Este tipo sai em {CORES[corPadrao(tipos, d.tipo) as string].nome.toLowerCase()} por padrão.</p>
      )}
      <p className="text-xs text-neutral-500">Início</p>
      <div className="flex gap-2">
        <input className={campo} type="date" value={d.dia} onChange={mudar("dia")} />
        <input className={`${campo} max-w-32`} type="time" step={300} value={d.hora} onChange={mudar("hora")} />
      </div>
      <p className="text-xs text-neutral-500">Fim (opcional)</p>
      <div className="flex gap-2">
        <input className={campo} type="date" value={d.diaFim} onChange={mudar("diaFim")} />
        <input className={`${campo} max-w-32`} type="time" step={300} value={d.horaFim} onChange={mudar("horaFim")} />
      </div>
      <input className={campo} placeholder="Local (opcional)" maxLength={120} value={d.local} onChange={mudar("local")} />
      <textarea className={`${campo} h-20 py-2`} placeholder="Descrição (opcional)" maxLength={1000} value={d.descricao} onChange={mudar("descricao")} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!d.convocacaoGeral} onChange={(ev) => setD({ ...d, convocacaoGeral: ev.target.checked })} className="h-4 w-4" />
        Reunião com todos convocados (sem escala por função)
      </label>
      {permiteRepetir && (
        <>
          <select className={campo} value={d.repeticao} onChange={mudar("repeticao")}>
            {Object.entries(REPETICOES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          {d.repeticao !== "nenhuma" && (
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              Repete até
              <input className={campo} type="date" min={d.dia} value={d.ate} onChange={mudar("ate")} />
            </label>
          )}
        </>
      )}
      {emSerie && (
        <select className={campo} value={alcance} onChange={(e) => setAlcance(e.target.value as Alcance)}>
          <option value="este">Aplicar só a este evento</option>
          <option value="proximos">Aplicar a este e aos próximos da série</option>
        </select>
      )}
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      <div className="flex gap-2">
        <button
          disabled={ocupado}
          onClick={() =>
            iniciar(async () => {
              const r = await aoEnviar(d, alcance);
              setErro(r.erro);
              if (!r.erro) aoFechar();
            })
          }
          className="h-11 flex-1 rounded-xl bg-violet-600 text-sm font-medium text-white disabled:opacity-60"
        >
          {ocupado ? "Salvando…" : rotulo}
        </button>
        <button onClick={aoFechar} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm dark:border-neutral-700">
          Cancelar
        </button>
      </div>
    </div>
  );
}

const nomeMes = (mes: string) => primeiraMaiuscula(fmtMes.format(new Date(`${mes}-15T12:00:00-03:00`)));
const mesCurto = (mes: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, month: "long" }).format(new Date(`${mes}-15T12:00:00-03:00`));
const diaCurto = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "short", day: "2-digit", month: "2-digit" });

export function TelaAgenda({
  eventos,
  tipos,
  admin,
  meses,
  hoje,
}: {
  eventos: EventoAgenda[];
  tipos: TipoEvento[];
  admin: boolean;
  meses: string[];
  hoje: string;
}) {
  const tipoPadrao = (tipos.find((t) => t.ativo && t.nome === "Conferência") ?? tipos.find((t) => t.ativo))?.id ?? "";
  // "livre" = botão geral (qualquer data); "AAAA-MM" = adicionar num mês da agenda
  const [criando, setCriando] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const { porMes, depois } = agruparPorMes(eventos, meses);

  const apagar = (e: EventoAgenda) => {
    if (e.fixo) {
      if (confirm(`Cancelar o culto “${e.titulo}” deste dia? Ele não volta sozinho; para desfazer, remova a pausa em Cultos fixos.`))
        iniciar(async () => setErro((await apagarEventoAgenda(e.id, "este")).erro));
      return;
    }
    const todos = !!e.serie_id && confirm(`“${e.titulo}” se repete. OK = apagar este e os próximos da série. Cancelar = escolher só este.`);
    const alcance: Alcance = todos ? "proximos" : "este";
    if (todos || confirm(`Apagar só este evento (“${e.titulo}”)? Isso não pode ser desfeito.`))
      iniciar(async () => setErro((await apagarEventoAgenda(e.id, alcance)).erro));
  };

  const formularioEdicao = (e: EventoAgenda) => (
    <Formulario
      key={e.id}
      tipos={!e.tipo_id || tipos.some((x) => x.id === e.tipo_id) ? tipos : [...tipos, { id: e.tipo_id, nome: e.tipo_nome ?? "", cor: e.tipo_cor, ativo: true }]}
      inicial={doEvento(e)}
      rotulo="Salvar"
      emSerie={!!e.serie_id}
      aoEnviar={(d, alcance) => editarEventoAgenda(e.id, d, alcance)}
      aoFechar={() => setEditando(null)}
    />
  );

  // Culto fixo: uma linha só, para a agenda não ficar poluída
  const linhaFixo = (e: EventoAgenda) =>
    editando === e.id ? (
      formularioEdicao(e)
    ) : (
      <div key={e.id} className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
        <div className="min-w-0 flex-1">
          <p className="font-medium capitalize">
            {diaCurto.format(new Date(e.inicio)).replace(".", "")} · {horaFmt.format(new Date(e.inicio))}
          </p>
          <p className="truncate text-xs text-neutral-500">{e.titulo}</p>
        </div>
        {admin && (
          <span className="flex shrink-0 gap-2 text-xs">
            <button onClick={() => setEditando(e.id)} className="text-neutral-500 underline">Editar</button>
            <button disabled={ocupado} onClick={() => apagar(e)} className="text-red-600 underline">Cancelar</button>
          </span>
        )}
      </div>
    );

  const cartao = (e: EventoAgenda) =>
    editando === e.id ? (
      formularioEdicao(e)
    ) : (
      <article
        key={e.id}
        className={`flex flex-col gap-1 rounded-xl border p-4 ${(() => {
          const c = corDoEvento(e.tipo_cor, e.cor);
          return c ? CORES[c].card : "border-neutral-300 dark:border-neutral-700";
        })()}`}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium capitalize">{fmtDataHora.format(new Date(e.inicio))}</p>
          {e.tipo_nome && e.tipo_nome !== e.titulo && (
            <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-black/30 dark:text-neutral-200">
              {e.tipo_nome}
            </span>
          )}
        </div>
        <p className="font-medium">{e.titulo}</p>
        {e.fim && <p className="text-sm text-neutral-500">Até <span className="capitalize">{fmtDataHora.format(new Date(e.fim))}</span></p>}
        {e.local && <p className="text-sm text-neutral-500">📍 {e.local}</p>}
        {e.observacao && <p className="text-sm text-neutral-600 dark:text-neutral-300">{e.observacao}</p>}
        <div className="mt-1 flex flex-wrap gap-3 text-sm">
          <BotaoAgenda
            titulo={e.titulo}
            inicio={e.inicio}
            duracaoMin={e.fim ? Math.round((new Date(e.fim).getTime() - new Date(e.inicio).getTime()) / 60_000) : undefined}
            descricao={e.observacao ?? undefined}
            local={e.local ?? undefined}
          />
          {admin && (
            <>
              <button onClick={() => setEditando(e.id)} className="text-neutral-500 underline">Editar</button>
              <button disabled={ocupado} onClick={() => apagar(e)} className="text-red-600 underline">Apagar</button>
            </>
          )}
        </div>
      </article>
    );

  const formularioNovo = (dia: string) => (
    <Formulario
      tipos={tipos}
      inicial={{ ...vazio(tipoPadrao), dia }}
      rotulo="Criar evento"
      permiteRepetir
      aoEnviar={(d) => criarEventoAgenda(d)}
      aoFechar={() => setCriando(null)}
    />
  );

  return (
    <>
      {admin && criando !== "livre" && (
        <button onClick={() => setCriando("livre")} className="h-12 rounded-xl bg-violet-600 font-medium text-white">
          + Novo evento
        </button>
      )}
      {criando === "livre" && formularioNovo("")}
      {erro && <p className="text-sm text-red-600">{erro}</p>}

      {porMes.map(({ mes, eventos: doMes }) => {
        const fixos = doMes.filter((e) => e.fixo);
        const outros = doMes.filter((e) => !e.fixo);
        return (
          <section key={mes} className="flex flex-col gap-2">
            <div className="mt-2 flex items-baseline justify-between gap-2 border-b border-neutral-200 pb-1 dark:border-neutral-800">
              <h2 className="text-lg font-semibold">{nomeMes(mes)}</h2>
              <span className="text-xs text-neutral-500">
                {outros.length} {outros.length === 1 ? "evento" : "eventos"} · {fixos.length} {fixos.length === 1 ? "culto fixo" : "cultos fixos"}
              </span>
            </div>

            {outros.length === 0 && <p className="text-sm text-neutral-500">Nenhum evento especial marcado ainda.</p>}
            {outros.map(cartao)}

            {admin &&
              (criando === mes ? (
                formularioNovo(diaInicialDoMes(mes, hoje))
              ) : (
                <button
                  onClick={() => setCriando(mes)}
                  className="h-11 rounded-xl border border-dashed border-violet-400 text-sm font-medium text-violet-700 dark:border-violet-700 dark:text-violet-300"
                >
                  + Adicionar evento em {mesCurto(mes)}
                </button>
              ))}

            {fixos.length > 0 && (
              <details open className="rounded-xl border border-neutral-200 p-2 dark:border-neutral-800">
                <summary className="cursor-pointer px-1 py-1 text-sm font-medium">
                  ⛪ Cultos fixos de {mesCurto(mes)} ({fixos.length})
                </summary>
                <div className="mt-2 flex flex-col gap-1.5">{fixos.map(linhaFixo)}</div>
              </details>
            )}
          </section>
        );
      })}

      {depois.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="mt-2 border-b border-neutral-200 pb-1 text-lg font-semibold dark:border-neutral-800">Mais adiante</h2>
          {depois.map((e) => (e.fixo ? linhaFixo(e) : cartao(e)))}
        </section>
      )}
    </>
  );
}
