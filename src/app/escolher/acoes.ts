"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

function texto(e: { code?: string; message: string } | null): string | null {
  if (!e) return null;
  if (e.code === "23505") return "Essa vaga acabou de ser escolhida por outra pessoa";
  return e.message;
}

/** Voluntário escolhe um dia na escala aberta (entra já confirmado). */
export async function escolherDia(eventoId: string, funcaoId: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("escolher_dia", { p_evento: eventoId, p_funcao: funcaoId });
  revalidatePath("/escolher");
  revalidatePath("/");
  return { erro: texto(error) };
}

/** Voluntário desiste de um dia que ele mesmo escolheu (só com a escala ainda aberta). */
export async function desistirDia(escalaId: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("desistir_dia", { p_escala: escalaId });
  revalidatePath("/escolher");
  revalidatePath("/");
  return { erro: texto(error) };
}
