import {
  randomBytes, scrypt as scryptCallback, timingSafeEqual,
} from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_SALT_BYTES = 16;
const SCRYPT_PREFIX = 'scrypt';
const DUMMY_SALT = Buffer.from('000102030405060708090a0b0c0d0e0f', 'hex');

const runScrypt = (
  password: string,
  salt: Buffer,
  costN: number,
  blockSizeR: number,
  parallelizationP: number,
  keyLength: number,
): Promise<Buffer> => new Promise((resolve, reject) => {
  scryptCallback(
    password,
    salt,
    keyLength,
    {
      N: costN,
      r: blockSizeR,
      p: parallelizationP,
    },
    (error, derivedKey) => {
      if (error) {
        reject(error);

        return;
      }

      resolve(derivedKey);
    },
  );
});

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(SCRYPT_SALT_BYTES);

  const derivedKey = await runScrypt(
    password,
    salt,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    SCRYPT_KEY_LENGTH,
  );

  return [
    SCRYPT_PREFIX,
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString('hex'),
    derivedKey.toString('hex'),
  ].join('$');
};

export const verifyPassword = async (
  password: string,
  storedHash: string | null | undefined,
): Promise<boolean> => {
  if (typeof password !== 'string' || !storedHash || typeof storedHash !== 'string') {
    await runScrypt(
      typeof password === 'string' ? password : '',
      DUMMY_SALT,
      SCRYPT_N,
      SCRYPT_R,
      SCRYPT_P,
      SCRYPT_KEY_LENGTH,
    );

    return false;
  }

  const parts = storedHash.split('$');
  const [prefix, nRaw, rRaw, pRaw, saltHex, hashHex] = parts;

  if (
    parts.length !== 6
    || prefix !== SCRYPT_PREFIX
    || !nRaw
    || !rRaw
    || !pRaw
    || !saltHex
    || !hashHex
    || !/^[a-f0-9]+$/i.test(saltHex)
    || !/^[a-f0-9]+$/i.test(hashHex)
  ) {
    await runScrypt(password, DUMMY_SALT, SCRYPT_N, SCRYPT_R, SCRYPT_P, SCRYPT_KEY_LENGTH);

    return false;
  }

  const costN = Number(nRaw);
  const blockSizeR = Number(rRaw);
  const parallelizationP = Number(pRaw);
  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(hashHex, 'hex');

  if (
    !Number.isSafeInteger(costN)
    || !Number.isSafeInteger(blockSizeR)
    || !Number.isSafeInteger(parallelizationP)
    || costN <= 0
    || blockSizeR <= 0
    || parallelizationP <= 0
    || salt.length === 0
    || expected.length === 0
  ) {
    await runScrypt(password, DUMMY_SALT, SCRYPT_N, SCRYPT_R, SCRYPT_P, SCRYPT_KEY_LENGTH);

    return false;
  }

  const derived = await runScrypt(
    password,
    salt,
    costN,
    blockSizeR,
    parallelizationP,
    expected.length,
  );

  if (derived.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(derived, expected);
};
