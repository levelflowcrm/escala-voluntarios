import { NextResponse } from "next/server";
import { clienteServico, despacharFila, MAX_POR_RODADA_CRON, ORCAMENTO_CRON_MS, whatsappAtivo } from "@/lib/whatsapp";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Rotina das 7h30 (Vercel Cron, 10:30 UTC): garante os cultos fixos dos próximos 3 meses, publica e avisa os repertórios programados para hoje,
 * enfileira o parabéns de quem faz aniversário hoje, os avisos da escala aberta e envia a fila. Protegida por CRON_SECRET.
 */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const db = clienteServico();
  if (!db) return NextResponse.json({ erro: "sem chave de serviço" }, { status: 500 });

  // Agenda: cultos fixos sempre criados até 3 meses à frente (independe do WhatsApp)
  const { data: cultos } = await db.rpc("garantir_cultos_fixos_todas");
  if (!whatsappAtivo()) return NextResponse.json({ ok: true, cultos: cultos ?? 0, motivo: "desligado" });

  const { data: repertorios, error } = await db.rpc("enviar_repertorios_programados");
  // Falha no aniversário não impede o envio da fila
  const { data: aniversarios } = await db.rpc("enfileirar_aniversarios");
  // Escala aberta: lembrete na véspera do prazo e resumo ao facilitador depois do prazo
  const { data: escalasAbertas } = await db.rpc("avisos_escalas_abertas");
  const r = await despacharFila(MAX_POR_RODADA_CRON, ORCAMENTO_CRON_MS);
  return NextResponse.json({ ok: !error, cultos: cultos ?? 0, repertorios: repertorios ?? 0, aniversarios: aniversarios ?? 0, escalasAbertas: escalasAbertas ?? 0, enviados: r.enviados, ...(r.motivo ? { motivo: r.motivo } : {}) });
}
