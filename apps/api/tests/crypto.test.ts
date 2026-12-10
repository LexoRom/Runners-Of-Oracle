import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';
import { decrypt, encrypt, isEncrypted } from '../src/lib/crypto';

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;
const ORIGINAL_NODE_ENV = process.env.NODE_ENV;

function restoreEnv(): void {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
  if (ORIGINAL_NODE_ENV === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = ORIGINAL_NODE_ENV;
}

describe('crypto AES-256-GCM (§9)', () => {
  beforeEach(() => {
    delete process.env.ENCRYPTION_KEY;
    process.env.NODE_ENV = 'test';
  });

  afterEach(restoreEnv);

  it('chiffre puis déchiffre un contenu JSON', () => {
    const plaintext = JSON.stringify([
      { input: [3, 1, 2], expected: [1, 2, 3] },
      { input: [], expected: [] },
    ]);

    const encrypted = encrypt(plaintext);

    expect(encrypted).not.toContain('expected');
    expect(decrypt(encrypted)).toBe(plaintext);
  });

  it('produit un chiffré différent à chaque appel (IV aléatoire)', () => {
    expect(encrypt('same')).not.toBe(encrypt('same'));
  });

  it('rejette un chiffré altéré (authentification GCM)', () => {
    const encrypted = encrypt('secret');
    const tampered = Buffer.from(encrypted, 'base64');
    tampered[tampered.length - 1] ^= 0xff;

    expect(() => decrypt(tampered.toString('base64'))).toThrow();
  });

  it('rejette un payload vide ou trop court', () => {
    expect(() => decrypt('')).toThrow();
    expect(() => decrypt(Buffer.alloc(4).toString('base64'))).toThrow();
  });

  it('distingue un contenu chiffré d’un JSON en clair', () => {
    const plaintext = JSON.stringify([{ input: 1, expected: 2 }]);
    expect(isEncrypted(encrypt(plaintext))).toBe(true);
    expect(isEncrypted(plaintext)).toBe(false);
  });

  it('accepte une clé base64 de 32 octets', () => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
    const encrypted = encrypt('avec clé explicite');
    expect(decrypt(encrypted)).toBe('avec clé explicite');
  });

  it('refuse une clé de mauvaise taille', () => {
    process.env.ENCRYPTION_KEY = randomBytes(16).toString('base64');
    expect(() => encrypt('x')).toThrow(/ENCRYPTION_KEY invalide/);
  });

  it('exige une clé en production', () => {
    process.env.NODE_ENV = 'production';
    expect(() => encrypt('x')).toThrow(/obligatoire en production/);
  });
});
