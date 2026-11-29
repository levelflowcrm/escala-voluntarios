"use client";

import { useRef, useState, useTransition } from "react";
import { calcularHorarios, destinoDoArraste, duracaoTotal, horaCurta, ICONES, moverItem, validarItens, type ItemProgramacao } from "@/lib/programacao";
import { salvarProgramacao } from "../acoes";
import { VisualProgramacao } from "../visual";

const campo = "w-full rounded-lg border border-neutral-300 bg-transparent px-3 dark:border-neutral-700";
/** Item no editor: o momento + uma chave fixa, para o React não trocar os campos ao reordenar. */
type ItemEditor = ItemProgramacao & { chave: number };
let proximaChave = 1;
const comChave = (it: ItemProgramacao): ItemEditor => ({ ...it, chave: proximaChave++ });

const botaoPeq = "flex h-9 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-300 text-sm disabled:opacity-30 dark:border-neutral-700";

function SeletorEmoji({ valor, aoEscolher }: { valor: string; aoEscolher: (v: string) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-label="Escolher emoji"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400 text-2xl"
      >
        {valor}
      </button>
      {aberto && (
        <div className="absolute left-0 top-14 z-10 grid w-64 grid-cols-4 gap-1 rounded-xl border border-neutral-300 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
          {ICONES.map((i) => (
            <button
              key={i.icone}
              type="button"
              onClick={() => {
                aoEscolher(i.icone);
                setAberto(false);
              }}
              className={`flex flex-col items-center rounded-lg p-1.5 text-xl ${i.icone === valor ? "bg-amber-100 dark:bg-amber-900/40" : ""}`}
            >
              {i.icone}
              <span className="text-[10px] text-neutral-500">{i.nome}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function EditorProgramacao({
  evento,
  titulo,
  inicio,
  inicial,
  publicado,
  origem,
}: {
  evento: string;
  titulo: string;
  inicio: string;
  inicial: ItemProgramacao[];
  publicado: boolean;
  origem: "salva" | "ultima" | "modelo";
}) {
  const [itens, setItens] = useState<ItemEditor[]>(() => inicial.map(comChave));
  // Arrastar: índice do momento que está sendo arrastado (ref para os eventos do ponteiro)
  const [arrastando, setArrastando] = useState<number | null>(null);
  const arrasteRef = useRef<number | null>(null);
  const listaRef = useRef<HTMLOListElement>(null);
  const [jaPublicado, setJaPublicado] = useState(publicado);
  const [avisarDeNovo, setAvisarDeNovo] = useState(false);
  const [previa, setPrevia] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const { inicios, fim, totalMin } = calcularHorarios(inicio, itens);

  const mudar = (i: number, parte: Partial<ItemProgramacao>) => setItens((l) => l.map((it, j) => (j === i ? { ...it, ...parte } : it)));
  const mover = (i: number, d: -1 | 1) => setItens((l) => moverItem(l, i, i + d));

  const comecarArraste = (i: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    arrasteRef.current = i;
    setArrastando(i);
  };
  const arrastar = (e: React.PointerEvent<HTMLButtonElement>) => {
    const de = arrasteRef.current;
    if (de === null || !listaRef.current) return;
    // Rola a tela quando o dedo chega perto da borda
    if (e.clientY < 80) window.scrollBy(0, -12);
    else if (e.clientY > window.innerHeight - 80) window.scrollBy(0, 12);
    const caixas = Array.from(listaRef.current.children).map((el) => el.getBoundingClientRect());
    const para = destinoDoArraste(e.clientY, caixas);
    if (para !== de) {
      setItens((l) => moverItem(l, de, para));
      arrasteRef.current = para;
      setArrastando(para);
    }
  };
  const soltar = () => {
    arrasteRef.current = null;
    setArrastando(null);
  };

  const salvar = (publicar: boolean) =>
    iniciar(async () => {
      const erro = validarItens(itens);
      if (erro) return setMsg({ ok: false, texto: erro });
      const r = await salvarProgramacao(evento, itens, publicar, publicar && jaPublicado && avisarDeNovo);
      if (r.erro) return setMsg({ ok: false, texto: r.erro });
      if (publicar) setJaPublicado(true);
      setAvisarDeNovo(false);
      setMsg({
        ok: true,
        texto: !publicar
          ? "Rascunho salvo. Só a Produção vê."
          : r.avisados > 0
            ? `Publicada ✓ ${r.avisados} ${r.avisados === 1 ? "voluntário avisado" : "voluntários avisados"}.`
            : "Publicada ✓",
      });
    });

  return (
    <div className="flex flex-col gap-4">
      {origem !== "salva" && (
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {origem === "ultima" ? "Comecei com a última programação publicada desse culto. Ajuste o que mudou." : "Comecei com o modelo do culto. Preencha os responsáveis."}
        </p>
      )}

      <div className="flex gap-2">
        <button onClick={() => setPrevia(false)} className={`h-10 flex-1 rounded-xl border text-sm font-medium ${!previa ? "border-violet-600 bg-violet-600 text-white" : "border-neutral-300 dark:border-neutral-700"}`}>
          Editar
        </button>
        <button onClick={() => setPrevia(true)} className={`h-10 flex-1 rounded-xl border text-sm font-medium ${previa ? "border-violet-600 bg-violet-600 text-white" : "border-neutral-300 dark:border-neutral-700"}`}>
          Ver como fica
        </button>
      </div>

      {previa ? (
        <VisualProgramacao titulo={titulo} inicio={inicio} itens={itens} />
      ) : (
        <>
          <p className="text-sm text-neutral-500">
            Início às <strong>{horaCurta(new Date(inicio))}</strong> · término previsto às <strong>{horaCurta(fim)}</strong> ({duracaoTotal(totalMin)})
          </p>
          <p className="-mt-2 text-xs text-neutral-500">Segure a alça ⠿ e arraste para mudar a ordem.</p>
          <ol ref={listaRef} className="flex flex-col gap-3">
            {itens.map((it, i) => (
              <li
                key={it.chave}
                className={`flex flex-col gap-2 rounded-xl border p-3 transition-shadow ${
                  arrastando === i
                    ? "border-violet-500 bg-violet-50 shadow-lg ring-2 ring-violet-400 dark:bg-violet-950/40"
                    : "border-neutral-200 dark:border-neutral-800"
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    aria-label={`Arrastar o momento ${i + 1} para mudar a ordem`}
                    title="Segure e arraste"
                    onPointerDown={(e) => comecarArraste(i, e)}
                    onPointerMove={arrastar}
                    onPointerUp={soltar}
                    onPointerCancel={soltar}
                    className="flex h-12 w-6 shrink-0 cursor-grab touch-none select-none items-center justify-center text-xl text-neutral-400 active:cursor-grabbing"
                  >
                    ⠿
                  </button>
                  <SeletorEmoji valor={it.icone} aoEscolher={(v) => mudar(i, { icone: v })} />
                  <div className="flex flex-1 flex-col gap-2">
                    <input className={`${campo} h-10 font-medium`} maxLength={60} placeholder="Momento (ex.: Oração da fé)" value={it.titulo} onChange={(e) => mudar(i, { titulo: e.target.value })} />
                    <input className={`${campo} h-10`} maxLength={60} placeholder="Responsável (ex.: Aline)" value={it.responsavel} onChange={(e) => mudar(i, { responsavel: e.target.value })} />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-11 shrink-0 text-sm font-semibold text-amber-700 dark:text-amber-300">{horaCurta(inicios[i])}</span>
                  <button type="button" className={botaoPeq} onClick={() => mudar(i, { minutos: Math.max(1, it.minutos - 1) })} aria-label="Menos 1 minuto">−</button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={240}
                    className="h-9 w-12 shrink-0 rounded-lg border border-neutral-300 bg-transparent text-center dark:border-neutral-700"
                    value={it.minutos}
                    onChange={(e) => mudar(i, { minutos: Number(e.target.value) || 0 })}
                    aria-label="Duração em minutos"
                  />
                  <button type="button" className={botaoPeq} onClick={() => mudar(i, { minutos: Math.min(240, it.minutos + 1) })} aria-label="Mais 1 minuto">+</button>
                  <span className="text-xs text-neutral-500">min</span>
                  <span className="ml-auto flex gap-1">
                    <button type="button" className={botaoPeq} disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                    <button type="button" className={botaoPeq} disabled={i === itens.length - 1} onClick={() => mover(i, 1)} aria-label="Descer">↓</button>
                    <button type="button" className={`${botaoPeq} text-red-600`} onClick={() => setItens((l) => l.filter((_, j) => j !== i))} aria-label="Remover momento">✕</button>
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={itens.length >= 30}
            onClick={() => setItens((l) => [...l, comChave({ icone: "🎤", titulo: "", responsavel: "", minutos: 5 })])}
            className="h-11 rounded-xl border border-dashed border-neutral-400 text-sm font-medium dark:border-neutral-600"
          >
            + Adicionar momento
          </button>
        </>
      )}

      <div className="flex flex-col gap-2 rounded-xl border border-violet-300 p-3 dark:border-violet-800">
        {jaPublicado && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4" checked={avisarDeNovo} onChange={(e) => setAvisarDeNovo(e.target.checked)} />
            Avisar os voluntários de novo (mudou algo importante)
          </label>
        )}
        <div className="flex gap-2">
          {!jaPublicado && (
            <button disabled={pendente} onClick={() => salvar(false)} className="h-12 flex-1 rounded-xl border border-neutral-300 font-medium disabled:opacity-60 dark:border-neutral-700">
              Salvar rascunho
            </button>
          )}
          <button disabled={pendente} onClick={() => salvar(true)} className="h-12 flex-1 rounded-xl bg-violet-600 font-medium text-white disabled:opacity-60">
            {pendente ? "Salvando…" : jaPublicado ? "Salvar alterações" : "Publicar e avisar"}
          </button>
        </div>
        {!jaPublicado && <p className="text-xs text-neutral-500">Ao publicar, os voluntários escalados nesse culto recebem WhatsApp e notificação no celular.</p>}
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}>{msg.texto}</p>}
      </div>
    </div>
  );
}
