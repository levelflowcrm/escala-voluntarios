import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

/**
 * Horário do time: alguns ministérios chegam antes do horário da agenda da igreja
 * (ex.: Projeção, 60 minutos). Para o time, todos os horários aparecem já adiantados;
 * a agenda geral continua com o horário oficial.
 */
export function inicioDoTime(inicio: string, antecedenciaMin?: number | null): string {
  if (!antecedenciaMin) return inicio;
  return new Date(new Date(inicio).getTime() - antecedenciaMin * 60_000).toISOString();
}

/** Antecedência (em minutos) de cada ministério da igreja, por id e por nome. */
export async function antecedenciasDosTimes(supabase: Cliente): Promise<{ porId: Map<string, number>; porNome: Map<string, number> }> {
  const { data } = await supabase.from("ministerios").select("id, nome, antecedencia_min");
  const lista = (data ?? []) as { id: string; nome: string; antecedencia_min: number | null }[];
  return {
    porId: new Map(lista.map((m) => [m.id, m.antecedencia_min ?? 0])),
    porNome: new Map(lista.map((m) => [m.nome, m.antecedencia_min ?? 0])),
  };
}
