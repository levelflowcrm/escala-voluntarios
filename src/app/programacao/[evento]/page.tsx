import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { fmtDataHora } from "@/lib/datas";
import { MODELO_PADRAO, type ItemProgramacao } from "@/lib/programacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { VisualProgramacao } from "../visual";
import { EditorProgramacao } from "./editor";

export const metadata = { title: "Programação do culto · Mais Conectados" };

export default async function ProgramacaoDoEvento({ params }: { params: Promise<{ evento: string }> }) {
  const { evento } = await params;
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");

  const [{ data: ev }, { data: producao }, { data: prog }] = await Promise.all([
    supabase.from("eventos").select("id, titulo, inicio, tipo_evento_id").eq("id", evento).maybeSingle(),
    supabase.rpc("sou_producao"),
    supabase.from("programacoes_culto").select("itens, publicado").eq("evento_id", evento).maybeSingle(),
  ]);
  if (!ev) notFound();
  const cabecalho = (
    <>
      <Link href="/programacao" className="text-sm text-neutral-500 underline">← Programação dos cultos</Link>
      <div>
        <h1 className="text-2xl font-semibold">{ev.titulo}</h1>
        <p className="text-neutral-500">{fmtDataHora.format(new Date(ev.inicio))}</p>
      </div>
    </>
  );

  if (producao) {
    // Ponto de partida: a programação já salva; senão a última publicada do mesmo culto fixo; senão o modelo.
    let inicial = (prog?.itens as ItemProgramacao[] | undefined) ?? null;
    let origem: "salva" | "ultima" | "modelo" = "salva";
    if (!inicial && ev.tipo_evento_id) {
      const { data: ultima } = await supabase
        .from("programacoes_culto")
        .select("itens, eventos!inner(tipo_evento_id, inicio)")
        .eq("publicado", true)
        .eq("eventos.tipo_evento_id", ev.tipo_evento_id)
        .lt("eventos.inicio", ev.inicio)
        .order("inicio", { referencedTable: "eventos", ascending: false })
        .limit(1)
        .maybeSingle();
      if (ultima) {
        inicial = ultima.itens as ItemProgramacao[];
        origem = "ultima";
      }
    }
    if (!inicial) {
      inicial = MODELO_PADRAO;
      origem = "modelo";
    }
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
        {cabecalho}
        <EditorProgramacao evento={evento} titulo={ev.titulo} inicio={ev.inicio} inicial={inicial} publicado={!!prog?.publicado} origem={origem} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      {cabecalho}
      {prog?.publicado ? (
        <VisualProgramacao titulo={ev.titulo} inicio={ev.inicio} itens={prog.itens as ItemProgramacao[]} />
      ) : (
        <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-neutral-500 dark:border-neutral-700">
          A programação desse culto ainda não foi publicada.
        </p>
      )}
    </main>
  );
}
