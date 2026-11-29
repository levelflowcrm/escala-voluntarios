import Link from "next/link";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { TelaPermissoes, type PessoaPerm } from "./tela";

export default async function Permissoes() {
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");
  const { data: admin } = await supabase.rpc("sou_admin");
  if (!admin) redirect("/");
  const { data: master } = await supabase.rpc("sou_admin_master");

  const [{ data: pessoas }, { data: ministerios }, { data: membros }, { data: producao }] = await Promise.all([
    supabase.rpc("equipe_permissoes"),
    supabase.from("ministerios").select("id, nome").order("nome"),
    supabase.from("membros_ministerio").select("pessoa_id, ministerio_id, papel"),
    supabase.from("equipe_producao").select("pessoa_id"),
  ]);
  const naProducao = new Set((producao ?? []).map((x) => x.pessoa_id as string));
  // Em quais times cada pessoa está (como voluntário ou facilitador)
  const times: Record<string, { ministerioId: string; papel: string }[]> = {};
  for (const m of (membros ?? []) as { pessoa_id: string; ministerio_id: string; papel: string }[]) {
    (times[m.pessoa_id] ??= []).push({ ministerioId: m.ministerio_id, papel: m.papel });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      <Link href="/" className="text-sm text-neutral-500 underline">← Voltar</Link>
      <h1 className="text-2xl font-semibold">Permissões</h1>
      <p className="text-sm text-neutral-500">
        Administradores têm acesso total. Facilitadores montam a escala do ministério e cuidam do time.
        {!master && " Só o administrador master promove outros administradores."}
      </p>
      <TelaPermissoes
        pessoas={((pessoas ?? []) as PessoaPerm[]).map((p) => ({ ...p, times: times[p.pessoa_id] ?? [], producao: naProducao.has(p.pessoa_id) }))}
        ministerios={(ministerios ?? []) as { id: string; nome: string }[]}
        souMaster={!!master}
        euId={eu as string}
      />
    </main>
  );
}
