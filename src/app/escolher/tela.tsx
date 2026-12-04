"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { fmtDataHora, fmtMes, primeiraMaiuscula } from "@/lib/datas";
import { podeEscolherMais, type CultoEscolha, type GrupoEscolha } from "@/lib/escala-aberta";
import { desistirDia, escolherDia } from "./acoes";

const diaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long" });
const prazoTexto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)} (${diaSemana.format(new Date(`${d}T12:00:00Z`)).replace(/-feira$/, "")})`;

function Culto({ g, c, rodar, ocupado, prazoPassou }: { g: GrupoEscolha; c: CultoEscolha; rodar: (f: () => Promise<{ erro: string | null }>) => void; ocupado: boolean; prazoPassou: boolean }) {
  const meu = c.vagas.some((v) => v.minhaEscala);
  const livresParaMim = c.vagas.filter((v) => !v.ocupante && v.apto);
  const podeMais = podeEscolherMais(g, c);
  return (
    <article className={`flex flex-col gap-2 rounded-xl border p-4 ${meu ? "border-emerald-400 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30" : "border-neutral-200 dark:border-neutral-800"}`}>
      <div>
        <p className="font-medium capitalize">{fmtDataHora.format(new Date(c.inicio))}</p>
        <p className="text-sm text-neutral-500">{c.titulo}</p>
      </div>
      {!c.disponivel && !meu && <p className="text-sm text-amber-700 dark:text-amber-400">Você marcou que não pode nesse dia.</p>}
      <ul className="flex flex-col gap-2">
        {c.vagas.map((v) => {
          if (v.minhaEscala)
            return (
              <li key={v.funcaoId} className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">✓ Você · {v.funcao}</span>
                {v.escolhida && !prazoPassou ? (
                  <button disabled={ocupado} onClick={() => rodar(() => desistirDia(v.minhaEscala!))} className="text-sm text-neutral-500 underline disabled:opacity-50">
                    Desistir
                  </button>
                ) : (
                  <span className="text-xs text-neutral-500">{v.escolhida ? "confirmado" : "definido pelo facilitador"}</span>
                )}
              </li>
            );
          if (v.ocupante)
            return (
              <li key={v.funcaoId} className="text-sm text-neutral-500">
                {v.funcao} · {v.ocupante}
              </li>
            );
          if (!v.apto) return null;
          return (
            <li key={v.funcaoId}>
              <button
                disabled={ocupado || !c.disponivel || !podeMais}
                onClick={() => rodar(() => escolherDia(c.eventoId, v.funcaoId))}
                className="h-11 w-full rounded-xl bg-violet-600 px-4 text-sm font-medium text-white disabled:bg-neutral-300 disabled:text-neutral-600 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-400"
              >
                🙋 Quero servir · {v.funcao}
              </button>
            </li>
          );
        })}
      </ul>
      {!meu && livresParaMim.length === 0 && c.vagas.every((v) => v.ocupante || !v.apto) && c.vagas.some((v) => !v.ocupante) && (
        <p className="text-xs text-neutral-500">Vaga livre só em função que você ainda não opera.</p>
      )}
    </article>
  );
}

export function TelaEscolher({ grupos, hoje }: { grupos: GrupoEscolha[]; hoje: string }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const rodar = (f: () => Promise<{ erro: string | null }>) =>
    iniciar(async () => {
      const r = await f();
      setErro(r.erro);
    });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      <Link href="/" className="text-sm text-neutral-500 underline">← Voltar</Link>
      <div>
        <h1 className="text-2xl font-semibold">Escolha seus dias</h1>
        <p className="text-sm text-neutral-500">A escala está aberta: escolha os cultos em que você pode servir. Quem escolhe primeiro garante a vaga, e o dia já entra confirmado nas suas escalas.</p>
      </div>
      {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{erro}</p>}
      {grupos.length === 0 && <p className="text-neutral-500">Nenhuma escala aberta para você agora. Quando o facilitador abrir, você recebe aviso no WhatsApp e no app. 🙌</p>}
      {grupos.map((g) => (
        <section key={g.chave} className="flex flex-col gap-3">
          <div className="rounded-xl bg-violet-600 p-4 text-white">
            <p className="text-lg font-semibold">
              {g.ministerio} · {primeiraMaiuscula(fmtMes.format(new Date(`${g.mes}-15T12:00:00-03:00`)))}
            </p>
            <p className="text-sm text-violet-100">
              {g.prazo < hoje ? `O prazo terminou em ${prazoTexto(g.prazo)}, mas as vagas que sobraram continuam abertas` : `Escolha até ${prazoTexto(g.prazo)}`}
            </p>
            <p className="mt-2 rounded-lg bg-white/15 px-3 py-1.5 text-sm">
              {g.maxPorPessoa
                ? `Você escolheu ${g.escolhidos} de ${g.maxPorPessoa} ${g.maxPorPessoa === 1 ? "dia" : "dias"}`
                : `Você está em ${g.meusDias} ${g.meusDias === 1 ? "dia" : "dias"} deste mês`}
            </p>
          </div>
          {g.cultos.map((c) => (
            <Culto key={c.eventoId} g={g} c={c} rodar={rodar} ocupado={ocupado} prazoPassou={g.prazo < hoje} />
          ))}
        </section>
      ))}
      <Link href="/disponibilidade" className="text-center text-sm text-violet-700 underline dark:text-violet-300">
        Ajustar minha disponibilidade
      </Link>
    </main>
  );
}
