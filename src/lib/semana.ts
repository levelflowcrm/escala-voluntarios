import { diaNoFuso } from "./datas";

export type LinhaSemana = {
  evento_id: string;
  evento: string;
  inicio: string;
  ministerio_id: string;
  ministerio: string;
  pessoa_id: string;
  nome: string;
  funcao: string | null;
  status: string;
  foto: string | null;
  sou_eu: boolean;
};

export type MinisterioDoEvento = { id: string; nome: string; pessoas: LinhaSemana[] };
export type EventoDaSemana = { id: string; titulo: string; inicio: string; ministerios: MinisterioDoEvento[] };
export type DiaDaSemana = { dia: string; eventos: EventoDaSemana[] };

export function dataValida(d: string | undefined): d is string {
  return !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);
}

export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Segunda-feira da semana (AAAA-MM-DD) que contém o dia informado. */
export function segundaDaSemana(dia: string): string {
  const dow = new Date(`${dia}T00:00:00Z`).getUTCDay(); // 0 = domingo
  return somarDias(dia, -((dow + 6) % 7));
}

/** Os 7 dias (segunda a domingo) com os eventos e, dentro deles, os ministérios e as pessoas escaladas. */
export function montarSemana(linhas: LinhaSemana[], segunda: string): DiaDaSemana[] {
  const dias: DiaDaSemana[] = Array.from({ length: 7 }, (_, i) => ({ dia: somarDias(segunda, i), eventos: [] }));
  for (const l of linhas) {
    const dia = dias.find((d) => d.dia === diaNoFuso(new Date(l.inicio)));
    if (!dia) continue;
    let ev = dia.eventos.find((e) => e.id === l.evento_id);
    if (!ev) {
      ev = { id: l.evento_id, titulo: l.evento, inicio: l.inicio, ministerios: [] };
      dia.eventos.push(ev);
    }
    let min = ev.ministerios.find((m) => m.id === l.ministerio_id);
    if (!min) {
      min = { id: l.ministerio_id, nome: l.ministerio, pessoas: [] };
      ev.ministerios.push(min);
    }
    min.pessoas.push(l);
  }
  for (const d of dias) d.eventos.sort((a, b) => a.inicio.localeCompare(b.inicio));
  return dias;
}
