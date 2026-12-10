import { describe, it, expect } from 'vitest';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard, RolesGuard } from '../src/common';

function context(req: any): any {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => undefined,
    getClass: () => undefined,
  };
}

describe('JwtAuthGuard (§10)', () => {
  const guard = (payload: any) => new JwtAuthGuard({ verify: () => payload } as any);

  it('refuse une requête sans jeton', () => {
    expect(() => guard({}).canActivate(context({ cookies: {} }))).toThrow(UnauthorizedException);
  });

  it('accepte le cookie de session et pose req.user', () => {
    const req: any = { cookies: { cq_access: 'token' }, headers: {} };
    const user = { sub: 'u1', pseudo: 'neo', roles: ['JOUEUR'] };
    expect(guard(user).canActivate(context(req))).toBe(true);
    expect(req.user).toEqual(user);
  });

  it('accepte un en-tête Authorization: Bearer', () => {
    const req: any = { cookies: {}, headers: { authorization: 'Bearer token' } };
    expect(guard({ sub: 'u1' }).canActivate(context(req))).toBe(true);
    expect(req.user).toEqual({ sub: 'u1' });
  });

  it('refuse un jeton invalide', () => {
    const invalid = new JwtAuthGuard({
      verify: () => {
        throw new Error('bad token');
      },
    } as any);
    expect(() => invalid.canActivate(context({ cookies: { cq_access: 'x' } }))).toThrow(UnauthorizedException);
  });
});

describe('RolesGuard (§3 RBAC)', () => {
  const guard = (required?: string[]) =>
    new RolesGuard({ getAllAndOverride: () => required } as any);

  it('laisse passer quand aucun rôle n’est requis', () => {
    expect(guard(undefined).canActivate(context({}))).toBe(true);
    expect(guard([]).canActivate(context({}))).toBe(true);
  });

  it('laisse passer un rôle autorisé', () => {
    const req = { user: { sub: 'u1', roles: ['ADMINISTRATEUR'] } };
    expect(guard(['ADMINISTRATEUR']).canActivate(context(req))).toBe(true);
  });

  it('refuse un rôle absent', () => {
    const req = { user: { sub: 'u1', roles: ['JOUEUR'] } };
    expect(() => guard(['ADMINISTRATEUR']).canActivate(context(req))).toThrow(ForbiddenException);
  });
});
