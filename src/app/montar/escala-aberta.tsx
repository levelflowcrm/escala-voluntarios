"use client";

import { useState, useTransition } from "react";
import { abrirEscala, encerrarEscala } from "./acoes";

export type SituacaoEscalaAberta = {
  situacao: "fechada" | "aberta" | "encerrada";
  prazo: string | null;
  /** o prazo já passou, mas as vagas vazias continuam abertas para o time */
  prazoPassou?: boolean;
  maxPorPessoa: number | null;
  prazoPadrao: string;
  hoje: string;
  cultosFuturos: number;
  escolhidas: number;
  vazias: number;
};

const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Escala aberta: o facilitador libera o mês e cada voluntário escolhe os dias em que pode servir. */
export function EscalaAberta({ ministerioId, ministerio, mes, nomeMes, dados }: { ministerioId: string; ministerio: string; mes: string; nomeMes: string; dados: SituacaoEscalaAberta }) {
  const [pendente, iniciar] = useTransition();
  const [formulario, setFormulario] = useState(false);
  const [prazo, setPrazo] = useState(dados.prazo && dados.prazo >= dados.hoje ? dados.prazo : dados.prazoPadrao);
  const [max, setMax] = useState<string>(dados.maxPorPessoa ? String(dados.maxPorPessoa) : "");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  const rodar = (acao: () => Promise<{ erro: string | null; aviso?: string }>) =>
    iniciar(async () => {
      const r = await acao();
      setMsg(r.erro ? { ok: false, texto: r.erro } : { ok: true, texto: r.aviso ?? "Pronto" });
      if (!r.erro) setFormulario(false);
    });

  const total = dados.escolhidas + dados.vazias;
  const campo = "h-11 rounded-lg border border-violet-300 bg-white px-3 text-sm text-neutral-900 dark:border-violet-800 dark:bg-neutral-950 dark:text-neutral-100";

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-violet-300 bg-violet-50 p-4 dark:border-violet-800 dark:bg-violet-950/40">
      {dados.situacao === "aberta" ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium">🙋 Escala aberta · {nomeMes}</p>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                {dados.prazoPassou ? (
                  <>Prazo terminou em <strong>{dataCurta(dados.prazo!)}</strong>. As vagas vazias continuam abertas para o time até você preencher</>
                ) : (
                  <>O time escolhe os dias até <strong>{dataCurta(dados.prazo!)}</strong></>
                )}
                {dados.maxPorPessoa ? ` · até ${dados.maxPorPessoa} ${dados.maxPorPessoa === 1 ? "dia" : "dias"} por pessoa` : " · sem limite de dias"}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white">{dados.prazoPassou ? "Vagas abertas" : "Aberta"}</span>
          </div>
          <p className="text-sm">
            <strong>{dados.escolhidas}</strong> de {total} vagas já escolhidas pelo time · <strong>{dados.vazias}</strong> vazias
          </p>
          <div className="flex flex-wrap gap-2">
            <button disabled={pendente} onClick={() => setFormulario((v) => !v)} className="h-10 rounded-lg border border-violet-400 px-3 text-sm text-violet-700 disabled:opacity-50 dark:text-violet-300">
              Mudar prazo ou limite
            </button>
            <button
              disabled={pendente}
              onClick={() => {
                if (confirm("Encerrar a escala aberta agora? Quem já escolheu continua escalado; as vagas vazias deixam de aparecer para o time e ficam para você preencher.")) rodar(() => encerrarEscala(ministerioId, mes));
              }}
              className="h-10 rounded-lg border border-neutral-300 px-3 text-sm disabled:opacity-50 dark:border-neutral-700"
            >
              {dados.prazoPassou ? "Fechar as vagas para o time" : "Encerrar agora"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div>
            <p className="font-medium">🙋 Escala aberta{dados.situacao === "encerrada" ? ` · ${nomeMes} (encerrada)` : ""}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              {dados.situacao === "encerrada"
                ? `${dados.escolhidas} vagas foram escolhidas pelo time e ${dados.vazias} ficaram vazias. Complete manualmente ou com “Sugerir”, ou reabra.`
                : `Em vez de montar, libere ${nomeMes} para o time: cada voluntário escolhe os dias em que pode servir, e você completa o que sobrar.`}
            </p>
          </div>
          {!formulario && (
            <button
              disabled={pendente || dados.cultosFuturos === 0}
              onClick={() => setFormulario(true)}
              className="h-11 rounded-xl bg-violet-600 px-4 text-sm font-medium text-white disabled:opacity-50"
            >
              {dados.situacao === "encerrada" ? "Reabrir escala" : "Abrir escala para o time escolher"}
            </button>
          )}
        </>
      )}

      {formulario && (
        <div className="flex flex-col gap-3 rounded-lg bg-white p-3 dark:bg-neutral-900">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">O time pode escolher até</span>
            <input type="date" min={dados.hoje} value={prazo} onChange={(e) => setPrazo(e.target.value)} className={campo} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">Dias por pessoa</span>
            <select value={max} onChange={(e) => setMax(e.target.value)} className={campo}>
              <option value="">Sem limite</option>
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>Até {n} {n === 1 ? "dia" : "dias"}</option>
              ))}
            </select>
          </label>
          <p className="text-xs text-neutral-500">
            Os cultos de {nomeMes} ficam publicados com as vagas livres. Quem é apto na {ministerio} recebe aviso no WhatsApp e no app; na véspera do prazo,
            quem ainda não escolheu recebe um lembrete. Depois do prazo, você recebe o resumo, e as vagas vazias continuam abertas para o time até você preencher.
          </p>
          <div className="flex gap-2">
            <button
              disabled={pendente || !prazo}
              onClick={() => rodar(() => abrirEscala(ministerioId, mes, prazo, max ? Number(max) : null))}
              className="h-11 flex-1 rounded-xl bg-violet-600 px-4 text-sm font-medium text-white disabled:opacity-50"
            >
              {pendente ? "Abrindo..." : dados.situacao === "aberta" ? "Salvar" : "Abrir e avisar o time"}
            </button>
            <button disabled={pendente} onClick={() => setFormulario(false)} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm dark:border-neutral-700">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}>{msg.texto}</p>}
    </section>
  );
}
