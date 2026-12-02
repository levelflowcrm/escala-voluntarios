import { describe, expect, it } from "vitest";
import { inicioDoTime } from "./horario-time";
import { fmtDataHora } from "./datas";

describe("inicioDoTime", () => {
  it("sem antecedência, mantém o horário da agenda", () => {
    expect(inicioDoTime("2026-12-06T12:00:00.000Z")).toBe("2026-12-06T12:00:00.000Z");
    expect(inicioDoTime("2026-12-06T12:00:00.000Z", 0)).toBe("2026-12-06T12:00:00.000Z");
    expect(inicioDoTime("2026-12-06T12:00:00.000Z", null)).toBe("2026-12-06T12:00:00.000Z");
  });

  it("Projeção (60 min): culto de domingo 9h aparece 8h", () => {
    expect(fmtDataHora.format(new Date(inicioDoTime("2026-12-06T09:00:00-03:00", 60)))).toBe("Domingo · 06/12 · 08:00");
  });

  it("culto de quarta 19h30 aparece 18h30", () => {
    expect(fmtDataHora.format(new Date(inicioDoTime("2026-12-02T19:30:00-03:00", 60)))).toBe("Quarta · 02/12 · 18:30");
  });
});
