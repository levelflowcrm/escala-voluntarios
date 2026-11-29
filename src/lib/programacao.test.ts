import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ajustarMinutos, calcularHorarios, duracaoTotal, horaCurta, ICONES, MODELO_PADRAO, validarItens } from "./programacao";

describe("calcularHorarios", () => {
  it("soma as durações a partir do início do culto (modelo da arte: 9h)", () => {
    const { inicios, fim, totalMin } = calcularHorarios("2026-11-29T09:00:00-03:00", MODELO_PADRAO);
    expect(inicios.map(horaCurta)).toEqual(["9h", "9h25", "9h27", "9h30", "9h33", "9h53"]);
    expect(horaCurta(fim)).toBe("10h33");
    expect(totalMin).toBe(93);
  });
});

describe("ajustarMinutos (botões − e +)", () => {
  it("anda de 5 em 5 e encaixa no múltiplo de 5", () => {
    expect(ajustarMinutos(25, 1)).toBe(30);
    expect(ajustarMinutos(25, -1)).toBe(20);
    expect(ajustarMinutos(2, 1)).toBe(5);
    expect(ajustarMinutos(27, -1)).toBe(25);
    expect(ajustarMinutos(27, 1)).toBe(30);
  });
  it("respeita os limites de 1 e 240 minutos", () => {
    expect(ajustarMinutos(5, -1)).toBe(1);
    expect(ajustarMinutos(3, -1)).toBe(1);
    expect(ajustarMinutos(240, 1)).toBe(240);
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
