import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const options = { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
const keyLength = 64;

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, keyLength, options);
  return [salt, key.toString('hex')].join(':');
}

/**
 * @param {string} password
 * @param {string} encoded
 */
export async function verifyPassword(password, encoded) {
  const [salt, key] = encoded.split(':');
  const expected = Buffer.from(key, 'hex');
  const actual = await deriveKey(password, salt, keyLength, options);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
