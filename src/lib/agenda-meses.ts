/** Agenda da igreja dividida por mês: o mês atual e os 3 seguintes, sempre abertos para novos eventos. */
import { FUSO, mesAtual, somarMes } from "./datas";

export const MESES_A_FRENTE = 3;

/** ["2026-11", "2026-12", "2027-01", "2027-02"]: mês atual + os 3 seguintes. */
export function mesesDaAgenda(agora = new Date(), aFrente = MESES_A_FRENTE): string[] {
  const atual = mesAtual(agora);
  return Array.from({ length: aFrente + 1 }, (_, i) => somarMes(atual, i));
}

const mesDe = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit" }).format(new Date(iso));

/**
 * Separa os eventos por mês, na ordem dos meses da agenda (todos aparecem, mesmo vazios).
 * O que estiver depois do último mês vai para `depois`.
 */
export function agruparPorMes<T extends { inicio: string }>(eventos: T[], meses: string[]): { porMes: { mes: string; eventos: T[] }[]; depois: T[] } {
  const porMes = meses.map((mes) => ({ mes, eventos: [] as T[] }));
  const depois: T[] = [];
  const ultimo = meses[meses.length - 1];
  for (const e of [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const m = mesDe(e.inicio);
    const grupo = porMes.find((g) => g.mes === m);
    if (grupo) grupo.eventos.push(e);
    else if (m > ultimo) depois.push(e);
  }
  return { porMes, depois };
}

/** Dia sugerido ao criar um evento a partir de um mês: hoje (se for o mês atual) ou o dia 1º. */
export function diaInicialDoMes(mes: string, hoje: string): string {
  return hoje.startsWith(mes) ? hoje : `${mes}-01`;
}
