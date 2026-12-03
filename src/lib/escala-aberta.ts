/** Escala aberta: agrupa as vagas do "Escolha seus dias" por ministério/mês e por culto. */

export type LinhaEscolha = {
  ministerio_id: string;
  ministerio: string;
  mes: string;
  prazo: string;
  max_por_pessoa: number | null;
  evento_id: string;
  titulo: string;
  inicio: string;
  funcao_id: string;
  funcao: string;
  ordem: number;
  apto: boolean;
  ocupante: string | null;
  minha_escala: string | null;
  escolhida: boolean;
  disponivel: boolean;
};

export type VagaEscolha = { funcaoId: string; funcao: string; apto: boolean; ocupante: string | null; minhaEscala: string | null; escolhida: boolean };
export type CultoEscolha = { eventoId: string; titulo: string; inicio: string; disponivel: boolean; vagas: VagaEscolha[] };
export type GrupoEscolha = {
  chave: string;
  ministerioId: string;
  ministerio: string;
  mes: string;
  prazo: string;
  maxPorPessoa: number | null;
  /** cultos em que já estou (escolhidos por mim ou definidos pelo facilitador) */
  meusDias: number;
  /** cultos que eu mesmo escolhi (contam para o limite) */
  escolhidos: number;
  cultos: CultoEscolha[];
};

export function agruparEscolhas(linhas: LinhaEscolha[]): GrupoEscolha[] {
  const grupos = new Map<string, GrupoEscolha>();
  for (const l of linhas) {
    const chave = `${l.ministerio_id}|${l.mes}`;
    const g = grupos.get(chave) ?? {
      chave,
      ministerioId: l.ministerio_id,
      ministerio: l.ministerio,
      mes: l.mes,
      prazo: l.prazo,
      maxPorPessoa: l.max_por_pessoa,
      meusDias: 0,
      escolhidos: 0,
      cultos: [],
    };
    let c = g.cultos.find((x) => x.eventoId === l.evento_id);
    if (!c) {
      c = { eventoId: l.evento_id, titulo: l.titulo, inicio: l.inicio, disponivel: l.disponivel, vagas: [] };
      g.cultos.push(c);
    }
    c.vagas.push({ funcaoId: l.funcao_id, funcao: l.funcao, apto: l.apto, ocupante: l.ocupante, minhaEscala: l.minha_escala, escolhida: l.escolhida });
    grupos.set(chave, g);
  }
  for (const g of grupos.values()) {
    g.cultos.sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (const c of g.cultos) c.vagas.sort((a, b) => a.funcao.localeCompare(b.funcao, "pt-BR"));
    g.meusDias = g.cultos.filter((c) => c.vagas.some((v) => v.minhaEscala)).length;
    g.escolhidos = g.cultos.filter((c) => c.vagas.some((v) => v.minhaEscala && v.escolhida)).length;
  }
  return [...grupos.values()];
}

/** Ainda posso escolher um culto novo? (o limite conta cultos, não funções) */
export function podeEscolherMais(g: Pick<GrupoEscolha, "maxPorPessoa" | "escolhidos">, culto: CultoEscolha): boolean {
  if (!g.maxPorPessoa) return true;
  if (culto.vagas.some((v) => v.minhaEscala && v.escolhida)) return true;
  return g.escolhidos < g.maxPorPessoa;
}
