import { NextResponse } from "next/server";
import { montarIcs } from "@/lib/ics";
import { criarClienteServidor } from "@/lib/supabase/server";
import { inicioDoTime } from "@/lib/horario-time";

/** Baixa um .ics da minha escala (a RLS garante que só vejo o que é meu ou publicado). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const { data: eu } = await supabase.rpc("minha_pessoa");
  if (!eu) return new NextResponse("Não autorizado", { status: 401 });

  const { data: e } = await supabase
    .from("escalas")
    .select("id, papel, eventos!inner(titulo, inicio), funcoes(nome), ministerios(nome, antecedencia_min)")
    .eq("id", id)
    .eq("pessoa_id", eu)
    .maybeSingle();
  if (!e) return new NextResponse("Escala não encontrada", { status: 404 });

  const ev = e.eventos as unknown as { titulo: string; inicio: string };
  const funcao = (e.funcoes as unknown as { nome: string } | null)?.nome;
  const min = e.ministerios as unknown as { nome: string; antecedencia_min: number | null } | null;
  const ministerio = min?.nome;
  const ics = montarIcs({
    id: e.id,
    titulo: `Servir: ${ev.titulo}${funcao ? ` · ${funcao}` : ""}`,
    inicio: inicioDoTime(ev.inicio, min?.antecedencia_min),
    descricao: [ministerio && `Ministério: ${ministerio}`, funcao && `Função: ${funcao}`, "Escala pelo Mais Conectados"].filter(Boolean).join("\n"),
  });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="escala.ics"',
    },
  });
}
