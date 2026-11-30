import { describe, expect, it } from "vitest";
import { agruparPorMes, diaInicialDoMes, mesesDaAgenda } from "./agenda-meses";

describe("mesesDaAgenda", () => {
  it("mês atual e os 3 seguintes, virando o ano", () => {
    expect(mesesDaAgenda(new Date("2026-11-30T12:00:00-03:00"))).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
  it("usa o fuso de São Paulo (23h do dia 30/11 ainda é novembro)", () => {
    expect(mesesDaAgenda(new Date("2026-12-01T01:30:00Z"))[0]).toBe("2026-11");
  });
});

describe("agruparPorMes", () => {
  const ev = (id: string, inicio: string) => ({ id, inicio });
  it("separa por mês em ordem, mantém meses vazios e manda o resto para 'depois'", () => {
    const meses = ["2026-11", "2026-12", "2027-01", "2027-02"];
    const r = agruparPorMes(
      [ev("fev", "2027-02-07T12:00:00Z"), ev("dez2", "2026-12-06T21:30:00Z"), ev("dez1", "2026-12-03T22:30:00Z"), ev("mar", "2027-03-01T12:00:00Z")],
      meses,
    );
    expect(r.porMes.map((g) => [g.mes, g.eventos.map((e) => e.id)])).toEqual([
      ["2026-11", []],
      ["2026-12", ["dez1", "dez2"]],
      ["2027-01", []],
      ["2027-02", ["fev"]],
    ]);
    expect(r.depois.map((e) => e.id)).toEqual(["mar"]);
  });
  it("culto de 31/12 às 22h em São Paulo fica em dezembro", () => {
    const r = agruparPorMes([ev("virada", "2027-01-01T01:00:00Z")], ["2026-12", "2027-01"]);
    expect(r.porMes[0].eventos.map((e) => e.id)).toEqual(["virada"]);
  });
});

describe("diaInicialDoMes", () => {
  it("hoje no mês atual; dia 1º nos próximos", () => {
    expect(diaInicialDoMes("2026-11", "2026-11-30")).toBe("2026-11-30");
    expect(diaInicialDoMes("2026-12", "2026-11-30")).toBe("2026-12-01");
  });
});
