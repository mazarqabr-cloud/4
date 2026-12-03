import { Injectable } from "@nestjs/common";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

// OWASP-recommended scrypt parameters (N=2^16, r=8, p=1).
const PARAMS = { N: 65536, r: 8, p: 1, maxmem: 160 * 65536 * 8 };
const KEYLEN = 32;
const SALT_BYTES = 16;

/**
 * Password hashing.
 *
 * Uses scrypt from Node's built-in crypto instead of argon2id: argon2 is a
 * native addon that cannot be compiled in the project's Alpine/proot arm64
 * environment. scrypt is memory-hard, FIPS-adjacent and has no build step.
 * Format: scrypt$N$r$p$<salt base64>$<hash base64>  (self-describing, so the
 * parameters can be raised later without breaking old hashes).
 */
@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const derived = await scrypt(password, salt, KEYLEN, PARAMS);
    return [
      "scrypt",
      PARAMS.N,
      PARAMS.r,
      PARAMS.p,
      salt.toString("base64"),
      derived.toString("base64"),
    ].join("$");
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const parts = stored.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;

    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) return false;

    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");

    const derived = await scrypt(password, salt, expected.length, {
      N,
      r,
      p,
      maxmem: 160 * N * r,
    });

    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  }
}
