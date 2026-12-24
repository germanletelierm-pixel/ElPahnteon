import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import {
  isValidPantheonEmail,
  isValidPantheonUsername,
  normalizePantheonEmail,
  normalizePantheonUsername,
} from '@labrute/core';
import { PrismaClient } from '@labrute/prisma';
import { hashPassword, verifyPassword } from '../lib/pantheon/password.js';

test('hashPassword and verifyPassword round-trip with random salts', async () => {
  const hashA = await hashPassword('superSecret123');
  const hashB = await hashPassword('superSecret123');

  assert.match(hashA, /^scrypt\$16384\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.notEqual(hashA, hashB, 'Salts must be random per hash');

  assert.equal(await verifyPassword('superSecret123', hashA), true);
  assert.equal(await verifyPassword('superSecret123', hashB), true);
  assert.equal(await verifyPassword('wrongPassword', hashA), false);
});

test('verifyPassword safely rejects null, empty, and malformed hashes', async () => {
  assert.equal(await verifyPassword('superSecret123', null), false);
  assert.equal(await verifyPassword('superSecret123', undefined), false);
  assert.equal(await verifyPassword('superSecret123', ''), false);
  assert.equal(await verifyPassword('superSecret123', 'not-a-valid-hash'), false);
  assert.equal(await verifyPassword('superSecret123', 'scrypt$0$8$1$aa$bb'), false);
  assert.equal(await verifyPassword('superSecret123', 'scrypt$16384$8$1$zz$bb'), false);
});

test('pantheon username and email validators enforce contract rules', () => {
  assert.equal(normalizePantheonUsername('  Bruto_99  '), 'Bruto_99');
  assert.equal(isValidPantheonUsername('abc'), true);
  assert.equal(isValidPantheonUsername('Bruto_99-test'), true);
  assert.equal(isValidPantheonUsername('ab'), false);
  assert.equal(isValidPantheonUsername('a'.repeat(25)), false);
  assert.equal(isValidPantheonUsername('has space'), false);
  assert.equal(isValidPantheonUsername('bad@char'), false);

  assert.equal(normalizePantheonEmail('  Test@ElBruto.Local '), 'test@elbruto.local');
  assert.equal(isValidPantheonEmail('player@example.com'), true);
  assert.equal(isValidPantheonEmail('invalid-email'), false);
  assert.equal(isValidPantheonEmail(''), false);
  assert.equal(isValidPantheonEmail(`${'a'.repeat(251)}@b.co`), false);
});

test('User table enforces unique username/email and omits passwordHash by default', async () => {
  const prisma = new PrismaClient({
    omit: {
      brute: { nameLower: true },
      user: { passwordHash: true },
    },
  });

  const suffix = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const duplicateUserId = randomUUID();
  const username = `auth_${suffix}`;
  const email = `auth_${suffix}@example.local`;

  try {
    const passwordHash = await hashPassword('nativePass123');

    await prisma.user.create({
      data: {
        id: userId,
        name: username,
        username,
        email,
        passwordHash,
        termsAccepted: true,
      },
    });

    const defaultRead = await prisma.user.findUnique({ where: { id: userId } });

    assert.ok(defaultRead);
    assert.equal('passwordHash' in defaultRead, false, 'passwordHash must be omitted by default');
    assert.equal(defaultRead.username, username);
    assert.equal(defaultRead.email, email);

    const explicitRead = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    assert.ok(explicitRead?.passwordHash);
    assert.equal(await verifyPassword('nativePass123', explicitRead.passwordHash), true);
    assert.equal(await verifyPassword('incorrect123', explicitRead.passwordHash), false);

    await assert.rejects(
      () => prisma.user.create({
        data: {
          id: duplicateUserId,
          name: 'Duplicate',
          username,
          email: `other_${suffix}@example.local`,
          passwordHash,
          termsAccepted: true,
        },
      }),
      (error) => error?.code === 'P2002',
    );
  } finally {
    await prisma.user.deleteMany({
      where: { id: { in: [userId, duplicateUserId] } },
    });
    await prisma.$disconnect();
  }
});
