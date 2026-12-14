import Link from "next/link";
import { redirect } from "next/navigation";
import { diaNoFuso } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { dataValida, montarSemana, segundaDaSemana, somarDias, type LinhaSemana } from "@/lib/semana";

const diaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long" });
const diaMes = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });
const mesAno = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function nomeDoDia(dia: string): string {
  const d = new Date(`${dia}T00:00:00Z`);
  const s = diaSemana.format(d).replace(/-feira$/, "");
  return `${s.charAt(0).toUpperCase()}${s.slice(1)} · ${diaMes.format(d)}`;
}

export default async function EscalaDaSemana({ searchParams }: { searchParams: Promise<{ inicio?: string }> }) {
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");

  const hoje = diaNoFuso(new Date());
  const { inicio } = await searchParams;
  const segunda = segundaDaSemana(dataValida(inicio) ? inicio : hoje);
  const domingo = somarDias(segunda, 6);

  const { data } = await supabase.rpc("escala_da_semana", { p_inicio: segunda, p_dias: 7 });
  const semana = montarSemana((data ?? []) as LinhaSemana[], segunda);
  const total = new Set(semana.flatMap((d) => d.eventos.flatMap((e) => e.ministerios.flatMap((m) => m.pessoas.map((p) => p.pessoa_id))))).size;
  const mesDaSemana = mesAno.format(new Date(`${somarDias(segunda, 3)}T00:00:00Z`));
  const estaSemana = segundaDaSemana(hoje) === segunda;

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 px-4 py-8">
      <Link href="/" className="text-sm text-neutral-500 underline">← Voltar</Link>
      <h1 className="text-2xl font-semibold">Escala da semana</h1>

      <nav className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800">
        <Link href={`/semana?inicio=${somarDias(segunda, -7)}`} className="rounded-lg px-3 py-2 text-sm underline" aria-label="Semana anterior">← Anterior</Link>
        <div className="text-center">
          <p className="font-medium capitalize">{mesDaSemana}</p>
          <p className="text-xs text-neutral-500">{diaMes.format(new Date(`${segunda}T00:00:00Z`))} a {diaMes.format(new Date(`${domingo}T00:00:00Z`))}</p>
        </div>
        <Link href={`/semana?inicio=${somarDias(segunda, 7)}`} className="rounded-lg px-3 py-2 text-sm underline" aria-label="Próxima semana">Próxima →</Link>
      </nav>
      {!estaSemana && <Link href="/semana" className="self-center text-sm text-violet-700 underline dark:text-violet-300">Voltar para esta semana</Link>}
      <p className="text-sm text-neutral-500">
        {total === 0 ? "Nenhuma escala publicada nesta semana." : `${total} ${total === 1 ? "pessoa escalada" : "pessoas escaladas"} nesta semana.`} Aparecem só as escalas já publicadas; foto mais clara significa que a pessoa ainda não confirmou.
      </p>

      <div className="flex flex-col gap-3">
        {semana.map((d) => {
          const ehHoje = d.dia === hoje;
          return (
            <section key={d.dia} className={`rounded-2xl border p-4 ${ehHoje ? "border-violet-500" : "border-neutral-200 dark:border-neutral-800"}`}>
              <h2 className="flex items-center gap-2 font-medium">
                {nomeDoDia(d.dia)}
                {ehHoje && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-medium text-white">Hoje</span>}
              </h2>
              {d.eventos.length === 0 ? (
                <p className="mt-1 text-sm text-neutral-400">Sem escala publicada.</p>
              ) : (
                <div className="mt-3 flex flex-col gap-4">
                  {d.eventos.map((e) => (
                    <div key={e.id} className="flex flex-col gap-3">
                      <p className="text-sm font-medium">{hora.format(new Date(e.inicio))} · {e.titulo}</p>
                      {e.ministerios.map((m) => (
                        <div key={m.id}>
                          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">{m.nome}</p>
                          <ul className="flex flex-wrap gap-4">
                            {m.pessoas.map((p) => (
                              <li key={p.pessoa_id} className={`flex w-16 flex-col items-center gap-1 text-center ${p.status === "pendente" ? "opacity-60" : ""}`}>
                                {p.foto ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={p.foto} alt={p.nome} className={`h-14 w-14 rounded-full object-cover ring-2 ${p.sou_eu ? "ring-violet-500" : "ring-neutral-200 dark:ring-neutral-700"}`} />
                                ) : (
                                  <div aria-hidden className={`flex h-14 w-14 items-center justify-center rounded-full bg-violet-100 text-lg font-semibold text-violet-700 ring-2 dark:bg-violet-950 dark:text-violet-300 ${p.sou_eu ? "ring-violet-500" : "ring-neutral-200 dark:ring-neutral-700"}`}>
                                    {p.nome.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="w-full truncate text-xs font-medium">{p.sou_eu ? "Você" : p.nome}</span>
                                <span className="w-full truncate text-[11px] text-neutral-500">{p.funcao ?? "Responsável"}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
