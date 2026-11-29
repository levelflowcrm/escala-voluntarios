import { createECDH, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
// Mesma forma de importar usada em push.ts: se a biblioteca mudar de formato de novo, este teste quebra.
import * as webpush from "web-push";

/**
 * Usa a biblioteca de verdade (sem mock) para montar uma notificação completa: chaves VAPID,
 * criptografia da mensagem e cabeçalhos. Nada é enviado: generateRequestDetails só monta o pedido.
 */
describe("biblioteca web-push", () => {
  it("expõe as funções que o envio usa", () => {
    expect(typeof webpush.setVapidDetails).toBe("function");
    expect(typeof webpush.sendNotification).toBe("function");
  });

  it("monta uma notificação criptografada e assinada para um aparelho", () => {
    const vapid = webpush.generateVAPIDKeys();
    webpush.setVapidDetails("mailto:teste@maisconectados.com.br", vapid.publicKey, vapid.privateKey);

    const aparelho = createECDH("prime256v1");
    aparelho.generateKeys();
    const assinatura = {
      endpoint: "https://fcm.googleapis.com/fcm/send/teste-sem-envio",
      keys: { p256dh: aparelho.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") },
    };
    const pedido = webpush.generateRequestDetails(assinatura, JSON.stringify({ titulo: "Teste", corpo: "Olá" }), {
      TTL: 60,
      urgency: "high",
    });

    expect(pedido.method).toBe("POST");
    expect(pedido.endpoint).toBe(assinatura.endpoint);
    expect(String(pedido.headers.Authorization)).toMatch(/^vapid t=/);
    expect(pedido.headers["Content-Encoding"]).toBe("aes128gcm");
    expect(pedido.body && pedido.body.length).toBeGreaterThan(0);
  });
});
