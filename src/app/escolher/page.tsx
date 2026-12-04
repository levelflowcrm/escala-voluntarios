import { redirect } from "next/navigation";
import { agruparEscolhas, type LinhaEscolha } from "@/lib/escala-aberta";
import { diaNoFuso } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { TelaEscolher } from "./tela";

/** "Escolha seus dias": escalas abertas dos meus ministérios. */
export default async function Escolher() {
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) redirect("/sem-cadastro");
  const { data } = await supabase.rpc("dias_para_escolher");
  return <TelaEscolher grupos={agruparEscolhas((data ?? []) as LinhaEscolha[])} hoje={diaNoFuso(new Date())} />;
}
