import { describe, expect, it } from "vitest";
import { agruparEscolhas, podeEscolherMais, type LinhaEscolha } from "./escala-aberta";

const base: Omit<LinhaEscolha, "evento_id" | "inicio" | "funcao_id" | "funcao"> = {
  ministerio_id: "m1",
  ministerio: "Projeção",
  mes: "2026-12",
  prazo: "2026-12-08",
  max_por_pessoa: 2,
  titulo: "Culto",
  ordem: 1,
  apto: true,
  ocupante: null,
  minha_escala: null,
  escolhida: false,
  disponivel: true,
};

const linha = (evento: string, inicio: string, funcao: string, extra: Partial<LinhaEscolha> = {}): LinhaEscolha => ({
  ...base,
  evento_id: evento,
  inicio,
  funcao_id: funcao,
  funcao,
  ...extra,
});

describe("agruparEscolhas", () => {
  it("agrupa por ministério/mês e por culto, em ordem de data", () => {
    const g = agruparEscolhas([
      linha("e2", "2026-12-13T21:30:00Z", "Resolume"),
      linha("e1", "2026-12-06T11:00:00Z", "Holyrics"),
      linha("e1", "2026-12-06T11:00:00Z", "Resolume", { minha_escala: "x", escolhida: true, ocupante: "Ana" }),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0].cultos.map((c) => c.eventoId)).toEqual(["e1", "e2"]);
    expect(g[0].cultos[0].vagas.map((v) => v.funcao)).toEqual(["Holyrics", "Resolume"]);
    expect(g[0].meusDias).toBe(1);
    expect(g[0].escolhidos).toBe(1);
  });

  it("dia definido pelo facilitador conta como meu dia, mas não para o limite", () => {
    const g = agruparEscolhas([linha("e1", "2026-12-06T11:00:00Z", "Holyrics", { minha_escala: "x", escolhida: false })]);
    expect(g[0].meusDias).toBe(1);
    expect(g[0].escolhidos).toBe(0);
  });
});

describe("podeEscolherMais", () => {
  const culto = (meu: boolean) => ({ eventoId: "e", titulo: "", inicio: "", disponivel: true, vagas: [{ funcaoId: "f", funcao: "f", apto: true, ocupante: null, minhaEscala: meu ? "x" : null, escolhida: meu }] });
  it("sem limite sempre pode", () => expect(podeEscolherMais({ maxPorPessoa: null, escolhidos: 9 }, culto(false))).toBe(true));
  it("no limite não pega culto novo", () => expect(podeEscolherMais({ maxPorPessoa: 2, escolhidos: 2 }, culto(false))).toBe(false));
  it("no limite ainda pega a segunda função do mesmo culto", () => expect(podeEscolherMais({ maxPorPessoa: 2, escolhidos: 2 }, culto(true))).toBe(true));
});
