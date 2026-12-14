import { describe, expect, it } from "vitest";
import { dataValida, montarSemana, segundaDaSemana, somarDias, type LinhaSemana } from "./semana";

const linha = (p: Partial<LinhaSemana>): LinhaSemana => ({
  evento_id: "e1", evento: "Culto", inicio: "2026-12-16T22:30:00Z", ministerio_id: "m1", ministerio: "Projeção",
  pessoa_id: "p1", nome: "Ana S.", funcao: "Holyrics", status: "confirmado", foto: null, sou_eu: false, ...p,
});

describe("semana", () => {
  it("acha a segunda-feira da semana (domingo fecha a semana)", () => {
    expect(segundaDaSemana("2026-12-14")).toBe("2026-12-14");
    expect(segundaDaSemana("2026-12-16")).toBe("2026-12-14");
    expect(segundaDaSemana("2026-12-20")).toBe("2026-12-14");
    expect(segundaDaSemana("2026-12-21")).toBe("2026-12-21");
  });
  it("soma dias atravessando mês e ano", () => {
    expect(somarDias("2026-12-28", 7)).toBe("2027-01-04");
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("valida a data da URL", () => {
    expect(dataValida("2026-12-14")).toBe(true);
    expect(dataValida("2026-02-31")).toBe(false);
    expect(dataValida("abc")).toBe(false);
    expect(dataValida(undefined)).toBe(false);
  });
  it("agrupa por dia, evento e ministério, sempre com 7 dias", () => {
    const sem = montarSemana(
      [
        linha({}),
        linha({ pessoa_id: "p2", nome: "Beto L.", funcao: "Resolume" }),
        linha({ ministerio_id: "m2", ministerio: "Transmissão", pessoa_id: "p3", nome: "Caio M." }),
        linha({ evento_id: "e2", evento: "Culto noite", inicio: "2026-12-20T21:30:00Z", pessoa_id: "p4" }),
        linha({ evento_id: "e3", inicio: "2026-12-30T12:00:00Z" }), // fora da semana
      ],
      "2026-12-14",
    );
    expect(sem).toHaveLength(7);
    const quarta = sem[2];
    expect(quarta.dia).toBe("2026-12-16");
    expect(quarta.eventos).toHaveLength(1);
    expect(quarta.eventos[0].ministerios.map((m) => m.nome)).toEqual(["Projeção", "Transmissão"]);
    expect(quarta.eventos[0].ministerios[0].pessoas).toHaveLength(2);
    expect(sem[6].eventos[0].titulo).toBe("Culto noite");
    expect(sem.flatMap((d) => d.eventos)).toHaveLength(2);
  });
  it("usa o dia no fuso da igreja (22h de sábado em UTC-3 ainda é sábado)", () => {
    const sem = montarSemana([linha({ inicio: "2026-12-20T01:30:00Z" })], "2026-12-14"); // sábado 19/12 22:30 BRT
    expect(sem[5].eventos).toHaveLength(1);
  });
});
