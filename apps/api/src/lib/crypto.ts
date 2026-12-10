// Chiffrement applicatif AES-256-GCM des tests et solutions de référence (§9).
// La clé est fournie par ENCRYPTION_KEY (base64, 32 octets). En développement
// et en test, une clé déterministe est dérivée si la variable est absente afin
// que le seed et l'API puissent se comprendre. En production, la clé est
// obligatoire : aucune donnée ne doit être chiffrée avec un secret implicite.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;
const KEY_LEN = 32;
const DEV_FALLBACK_SECRET = 'codequest-dev-encryption-key';

let warnedAboutFallback = false;

function loadKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY?.trim();
  if (raw) {
    const buf = Buffer.from(raw, 'base64');
    if (buf.length !== KEY_LEN) {
      throw new Error(
        `ENCRYPTION_KEY invalide : ${buf.length} octets décodés, ${KEY_LEN} attendus (base64).`,
      );
    }
    return buf;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('ENCRYPTION_KEY est obligatoire en production (base64, 32 octets).');
  }

  if (!warnedAboutFallback) {
    console.warn(
      '[crypto] ENCRYPTION_KEY absente : utilisation d’une clé de développement déterministe.',
    );
    warnedAboutFallback = true;
  }
  return createHash('sha256').update(DEV_FALLBACK_SECRET).digest();
}

export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, loadKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString('base64');
}

export function decrypt(ciphertext: string): string {
  const payload = Buffer.from(ciphertext, 'base64');
  if (payload.length <= IV_LEN + TAG_LEN) {
    throw new Error('Données chiffrées invalides (payload trop court).');
  }

  const iv = payload.subarray(0, IV_LEN);
  const tag = payload.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const body = payload.subarray(IV_LEN + TAG_LEN);

  const decipher = createDecipheriv(ALGO, loadKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

export function isEncrypted(value: string): boolean {
  // Heuristique : une valeur chiffrée est du base64 qui se déchiffre sans erreur.
  try {
    decrypt(value);
    return true;
  } catch {
    return false;
  }
}
