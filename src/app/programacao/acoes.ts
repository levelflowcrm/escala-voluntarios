"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { normalizarItens, validarItens, type ItemProgramacao } from "@/lib/programacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { despacharFila } from "@/lib/whatsapp";

/** Salva a programação. publicar=false: rascunho (só a Produção vê). avisar: numa já publicada, avisa de novo. */
export async function salvarProgramacao(
  evento: string,
  itens: ItemProgramacao[],
  publicar: boolean,
  avisar: boolean,
): Promise<{ erro: string | null; avisados: number }> {
  const limpos = normalizarItens(itens);
  const erro = validarItens(limpos);
  if (erro) return { erro, avisados: 0 };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("salvar_programacao", {
    p_evento: evento,
    p_itens: limpos,
    p_publicar: publicar,
    p_avisar: avisar,
  });
  if (error) return { erro: error.message, avisados: 0 };
  const avisados = (data as number | null) ?? 0;
  if (avisados > 0) after(() => despacharFila()); // WhatsApp e push na hora (o banco só enfileira)
  revalidatePath("/programacao");
  revalidatePath(`/programacao/${evento}`);
  revalidatePath("/");
  return { erro: null, avisados };
}
