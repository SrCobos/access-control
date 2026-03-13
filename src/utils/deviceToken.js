function generateFallbackUuid() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));

  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10, 16).join(""),
  ].join("-");
}

export function getDeviceToken() {
  const key = "device_token";
  let token = localStorage.getItem(key);

  if (token) return token;

  const cryptoObj = globalThis.crypto;

  if (!cryptoObj) {
    throw new Error("Crypto API no disponible en este dispositivo.");
  }

  if (typeof cryptoObj.randomUUID === "function") {
    token = cryptoObj.randomUUID();
  } else if (typeof cryptoObj.getRandomValues === "function") {
    token = generateFallbackUuid();
  } else {
    throw new Error("No se pudo generar un identificador seguro para este dispositivo.");
  }

  localStorage.setItem(key, token);
  return token;
}