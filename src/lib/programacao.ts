/** Programação do culto: emojis, modelo padrão, horários de cada momento e validação. */

export type ItemProgramacao = { icone: string; titulo: string; responsavel: string; minutos: number };

/** Emojis aceitos (os mesmos que o banco aceita em icone_programacao_valido). */
export const ICONES: { icone: string; nome: string }[] = [
  { icone: "🎵", nome: "Louvor" },
  { icone: "🙏", nome: "Oração" },
  { icone: "▶️", nome: "Vídeo" },
  { icone: "👥", nome: "Pessoas" },
  { icone: "💰", nome: "Ofertas" },
  { icone: "📖", nome: "Palavra" },
  { icone: "🎤", nome: "Ministração" },
  { icone: "📢", nome: "Avisos" },
  { icone: "🍞", nome: "Santa ceia" },
  { icone: "💧", nome: "Batismo" },
  { icone: "👶", nome: "Crianças" },
  { icone: "❤️", nome: "Apelo" },
  { icone: "🙌", nome: "Encerramento" },
  { icone: "✨", nome: "Especial" },
  { icone: "🎬", nome: "Mídia" },
  { icone: "⏱️", nome: "Intervalo" },
];

/** Modelo do culto (o mesmo da arte que a Produção já usa). */
export const MODELO_PADRAO: ItemProgramacao[] = [
  { icone: "🎵", titulo: "Abertura e louvor", responsavel: "", minutos: 25 },
  { icone: "🙏", titulo: "Oração da fé", responsavel: "", minutos: 2 },
  { icone: "▶️", titulo: "Nasci News", responsavel: "Mídia", minutos: 3 },
  { icone: "👥", titulo: "Convidados de primeira vez", responsavel: "", minutos: 3 },
  { icone: "💰", titulo: "Dízimos e ofertas", responsavel: "", minutos: 20 },
  { icone: "📖", titulo: "Palavra oficial", responsavel: "", minutos: 40 },
];

const FUSO = "America/Sao_Paulo";
const fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "09:00" → "9h"; "18:30" → "18h30". */
export function horaCurta(d: Date): string {
  const [h, m] = fmtHora.format(d).split(":");
  return `${Number(h)}h${m === "00" ? "" : m}`;
}

/** Horário de cada momento (início do evento + durações anteriores) e o término. */
export function calcularHorarios(inicio: string | Date, itens: Pick<ItemProgramacao, "minutos">[]): { inicios: Date[]; fim: Date; totalMin: number } {
  const t0 = new Date(inicio).getTime();
  let acumulado = 0;
  const inicios = itens.map((it) => {
    const d = new Date(t0 + acumulado * 60_000);
    acumulado += Math.max(0, Math.round(Number(it.minutos) || 0));
    return d;
  });
  return { inicios, fim: new Date(t0 + acumulado * 60_000), totalMin: acumulado };
}

/**
 * Botões − e + da duração: andam de 5 em 5 e "encaixam" no múltiplo de 5 mais próximo
 * (2 → + → 5; 27 → − → 25). Mínimo 1, máximo 240. Digitar continua aceitando qualquer minuto.
 */
export const PASSO_MINUTOS = 5;
export function ajustarMinutos(atual: number, direcao: 1 | -1): number {
  const m = Math.round(Number(atual) || 0);
  const alvo = direcao === 1 ? Math.floor(m / PASSO_MINUTOS) * PASSO_MINUTOS + PASSO_MINUTOS : Math.ceil(m / PASSO_MINUTOS) * PASSO_MINUTOS - PASSO_MINUTOS;
  return Math.min(240, Math.max(1, alvo));
}

/** "105" → "1h45"; "40" → "40 min". */
export function duracaoTotal(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Mesmas regras do banco, para avisar antes de salvar. Devolve a mensagem de erro ou null. */
export function validarItens(itens: ItemProgramacao[]): string | null {
  if (itens.length === 0) return "Adicione pelo menos um momento";
  if (itens.length > 30) return "No máximo 30 momentos";
  for (const [i, it] of itens.entries()) {
    const n = i + 1;
    if (!ICONES.some((x) => x.icone === it.icone)) return `Escolha o emoji do momento ${n}`;
    const t = it.titulo.trim();
    if (t.length < 1) return `Dê um nome ao momento ${n}`;
    if (t.length > 60) return `O nome do momento ${n} passou de 60 letras`;
    if (it.responsavel.length > 60) return `O responsável do momento ${n} passou de 60 letras`;
    if (!Number.isInteger(it.minutos) || it.minutos < 1 || it.minutos > 240) return `A duração do momento ${n} deve ser de 1 a 240 minutos`;
  }
  return null;
}

/** Limpa os campos antes de enviar ao banco. */
export function normalizarItens(itens: ItemProgramacao[]): ItemProgramacao[] {
  return itens.map((it) => ({ icone: it.icone, titulo: it.titulo.trim(), responsavel: it.responsavel.trim(), minutos: Math.round(it.minutos) }));
}
