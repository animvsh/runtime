import { compactDecrypt, CompactEncrypt } from "jose";

export type BrowserSession = {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
};

async function sessionKey(secret: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)));
}

export async function encryptSession(session: BrowserSession, secret: string): Promise<string> {
  return new CompactEncrypt(new TextEncoder().encode(JSON.stringify(session)))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM", typ: "runtime-session" })
    .encrypt(await sessionKey(secret));
}

export async function decryptSession(value: string, secret: string): Promise<BrowserSession> {
  const { plaintext } = await compactDecrypt(value, await sessionKey(secret));
  const parsed = JSON.parse(new TextDecoder().decode(plaintext)) as BrowserSession;
  if (!parsed.accessToken || parsed.expiresAt <= Date.now()) {
    throw new Error("Session expired");
  }
  return parsed;
}
