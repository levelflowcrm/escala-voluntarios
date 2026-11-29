import { calcularHorarios, duracaoTotal, horaCurta, type ItemProgramacao } from "@/lib/programacao";

/**
 * A programação no estilo da arte da Produção: fundo escuro, título em dourado,
 * "Início às 9h" e cada momento com emoji, responsável, duração e horário.
 * Sempre escura (é um "cartaz"), também no tema claro.
 */
export function VisualProgramacao({ titulo, inicio, itens }: { titulo: string; inicio: string; itens: ItemProgramacao[] }) {
  const { inicios, fim, totalMin } = calcularHorarios(inicio, itens);
  const palavras = titulo.toUpperCase().split(" ");
  const meio = Math.ceil(palavras.length / 2);
  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-b from-neutral-900 via-neutral-950 to-black p-5 text-white shadow-xl ring-1 ring-amber-900/40">
      <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.3em] text-neutral-300">
        PROGRAMAÇÃO DO CULTO <span className="h-px flex-1 bg-amber-500/40" />
      </p>
      <h2 className="mt-3 text-3xl font-black leading-none tracking-tight">
        <span className="block">{palavras.slice(0, meio).join(" ")}</span>
        <span className="block bg-gradient-to-b from-amber-200 to-amber-600 bg-clip-text text-transparent">{palavras.slice(meio).join(" ")}</span>
      </h2>
      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-amber-500/40" />
        <span className="rounded-full border border-amber-400/70 px-5 py-1.5 text-sm tracking-[0.2em]">
          INÍCIO ÀS <strong className="text-lg text-amber-300">{horaCurta(new Date(inicio)).toUpperCase()}</strong>
        </span>
        <span className="h-px flex-1 bg-amber-500/40" />
      </div>

      <ol className="flex flex-col">
        {itens.map((it, i) => (
          <li key={i} className="flex items-center gap-3 border-b border-amber-500/20 py-3 last:border-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-400/70 text-xl" aria-hidden>
              {it.icone}
            </span>
            <div className="min-w-0 flex-1 border-l border-amber-500/40 pl-3">
              <p className="text-sm font-extrabold uppercase leading-tight">{it.titulo}</p>
              {it.responsavel && <p className="truncate text-sm text-neutral-300">{it.responsavel}</p>}
            </div>
            <div className="w-20 shrink-0 border-l border-amber-500/40 pl-3 text-right">
              <p className="font-bold text-amber-300">{it.minutos} min</p>
              <p className="text-xs text-neutral-400">{horaCurta(inicios[i])}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-center text-xs tracking-wide text-neutral-400">
        Término previsto às <strong className="text-amber-300">{horaCurta(fim)}</strong> · {duracaoTotal(totalMin)} de culto
      </p>
    </section>
  );
}
