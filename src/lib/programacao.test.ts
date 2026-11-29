import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calcularHorarios, destinoDoArraste, moverItem, duracaoTotal, horaCurta, ICONES, MODELO_PADRAO, validarItens } from "./programacao";

describe("calcularHorarios", () => {
  it("soma as durações a partir do início do culto (modelo da arte: 9h)", () => {
    const { inicios, fim, totalMin } = calcularHorarios("2026-11-29T09:00:00-03:00", MODELO_PADRAO);
    expect(inicios.map(horaCurta)).toEqual(["9h", "9h25", "9h27", "9h30", "9h33", "9h53"]);
    expect(horaCurta(fim)).toBe("10h33");
    expect(totalMin).toBe(93);
  });
});

describe("formatação", () => {
  it("hora curta e duração total", () => {
    expect(horaCurta(new Date("2026-11-29T18:30:00-03:00"))).toBe("18h30");
    expect(duracaoTotal(40)).toBe("40 min");
    expect(duracaoTotal(93)).toBe("1h33");
    expect(duracaoTotal(120)).toBe("2h");
  });
});

describe("validarItens", () => {
  it("aceita o modelo padrão e recusa erros com a posição do momento", () => {
    expect(validarItens(MODELO_PADRAO)).toBeNull();
    expect(validarItens([])).toBe("Adicione pelo menos um momento");
    expect(validarItens([{ icone: "🚀", titulo: "X", responsavel: "", minutos: 5 }])).toBe("Escolha o emoji do momento 1");
    expect(validarItens([MODELO_PADRAO[0], { icone: "🎵", titulo: " ", responsavel: "", minutos: 5 }])).toBe("Dê um nome ao momento 2");
    expect(validarItens([{ icone: "🎵", titulo: "X", responsavel: "", minutos: 0 }])).toBe("A duração do momento 1 deve ser de 1 a 240 minutos");
  });

  it("os emojis do app são os mesmos aceitos pelo banco", () => {
    const sql = readFileSync("supabase/migrations/20261129000062_programacao_do_culto.sql", "utf8");
    const lista = sql.match(/select p in \(([^)]*)\)/)?.[1] ?? "";
    const doBanco = [...lista.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(ICONES.map((i) => i.icone)).toEqual(doBanco);
  });
});

describe("arrastar para reordenar", () => {
  it("moverItem leva o item para a nova posição sem mexer no resto", () => {
    expect(moverItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moverItem(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moverItem(["a", "b", "c"], 1, 1)).toEqual(["a", "b", "c"]);
    expect(moverItem(["a", "b", "c"], 0, 99)).toEqual(["b", "c", "a"]);
  });

  it("destinoDoArraste usa o meio de cada cartão", () => {
    const caixas = [
      { top: 0, height: 100 },
      { top: 110, height: 100 },
      { top: 220, height: 100 },
    ];
    expect(destinoDoArraste(10, caixas)).toBe(0);
    expect(destinoDoArraste(49, caixas)).toBe(0);
    expect(destinoDoArraste(51, caixas)).toBe(1);
    expect(destinoDoArraste(165, caixas)).toBe(2);
    expect(destinoDoArraste(999, caixas)).toBe(2);
  });
});
