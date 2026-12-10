import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { HttpExceptionFilter } from '../src/common';

interface Captured {
  status: number;
  body: any;
}

function runFilter(exception: unknown): Captured {
  const captured: Captured = { status: 0, body: undefined };
  const response = {
    status(code: number) {
      captured.status = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    },
  };
  const host: any = {
    switchToHttp: () => ({ getResponse: () => response }),
  };
  new HttpExceptionFilter().catch(exception, host);
  return captured;
}

describe('HttpExceptionFilter (§7 : format { code, message, details })', () => {
  it('traduit une exception Nest en code normalisé', () => {
    const { status, body } = runFilter(new NotFoundException('Défi introuvable'));
    expect(status).toBe(404);
    expect(body).toEqual({ code: 'not_found', message: 'Défi introuvable', details: null });
  });

  it('conserve un code métier explicite', () => {
    const { status, body } = runFilter(
      new BadRequestException({ code: 'insufficient_funds', message: 'Solde insuffisant' }),
    );
    expect(status).toBe(400);
    expect(body.code).toBe('insufficient_funds');
    expect(body.message).toBe('Solde insuffisant');
  });

  it('expose les erreurs de validation dans details', () => {
    const { body } = runFilter(new BadRequestException({ message: ['email must be an email'] }));
    expect(body.message).toBe('Requête invalide');
    expect(body.details).toEqual(['email must be an email']);
  });

  it('masque les erreurs inattendues en 500 générique', () => {
    const spy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { status, body } = runFilter(new Error('secret interne'));
    spy.mockRestore();
    expect(status).toBe(500);
    expect(body).toEqual({ code: 'internal_error', message: 'Erreur interne du serveur', details: null });
  });
});
