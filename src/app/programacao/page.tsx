import Link from "next/link";
import { redirect } from "next/navigation";
import { fmtDataHora } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata = { title: "Programação dos cultos · Mais Conectados" };

type Ev = { id: string; titulo: string; inicio: string };

export default async function Programacoes() {
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");
  const { data: producao } = await supabase.rpc("sou_producao");

  const desde = new Date(Date.now() - 6 * 3_600_000).toISOString();
  const ate = new Date(Date.now() + 21 * 86_400_000).toISOString();
  // A RLS só devolve rascunhos para a Produção; para os demais, só as publicadas.
  const [{ data: eventos }, { data: progs }] = await Promise.all([
    producao
      ? supabase.from("eventos").select("id, titulo, inicio").gte("inicio", desde).lt("inicio", ate).order("inicio")
      : Promise.resolve({ data: null }),
    supabase.from("programacoes_culto").select("evento_id, publicado, eventos!inner(id, titulo, inicio)").gte("eventos.inicio", desde).lt("eventos.inicio", ate),
  ]);
  const situacao = new Map((progs ?? []).map((p) => [p.evento_id as string, p.publicado as boolean]));
  const lista: Ev[] = producao
    ? ((eventos ?? []) as Ev[])
    : (progs ?? [])
        .filter((p) => p.publicado)
        .map((p) => p.eventos as unknown as Ev)
        .sort((a, b) => a.inicio.localeCompare(b.inicio));

  const selo = (id: string) => {
    const s = situacao.get(id);
    if (s === true) return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">Publicada</span>;
    if (s === false) return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">Rascunho</span>;
    return <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">Sem programação</span>;
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      <Link href="/" className="text-sm text-neutral-500 underline">← Voltar</Link>
      <div>
        <h1 className="text-2xl font-semibold">Programação dos cultos</h1>
        <p className="text-sm text-neutral-500">
          {producao ? "Monte a ordem do culto, publique e os voluntários escalados são avisados." : "A ordem e os horários de cada culto."}
        </p>
      </div>
      {lista.length === 0 && (
        <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-neutral-500 dark:border-neutral-700">
          {producao ? "Nenhum evento nas próximas 3 semanas." : "Nenhuma programação publicada por enquanto."}
        </p>
      )}
      {lista.map((e) => (
        <Link key={e.id} href={`/programacao/${e.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <div>
            <p className="font-medium">{e.titulo}</p>
            <p className="text-sm text-neutral-500">{fmtDataHora.format(new Date(e.inicio))}</p>
          </div>
          {selo(e.id)}
        </Link>
      ))}
    </main>
  );
}
