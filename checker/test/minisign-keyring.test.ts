// ADR 0028: protocol signatures verify against the key valid for each version, and report which key signed.
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { effectiveKeyring, minisignKeyId, minisignVerifyKeyring, parseKeyring, protocolDate, type MinisignKey } from "../src/minisign.ts";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p));

/** A throwaway minisign key pair (test only): public key line and a signer producing .minisig text. */
function testKey(keyIdHex: string) {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const raw = Buffer.from(publicKey.export({ format: "jwk" }).x!, "base64url");
  const id = Buffer.from(keyIdHex, "hex").reverse();
  const pubkey = Buffer.concat([Buffer.from("Ed"), id, raw]).toString("base64");
  const signFile = (msg: Buffer, trusted = "timestamp:1797000000\tfile:protocol.txt") => {
    const s = sign(null, createHash("blake2b512").update(msg).digest(), privateKey);
    const g = sign(null, Buffer.concat([s, Buffer.from(trusted)]), privateKey);
    return ["untrusted comment: test", Buffer.concat([Buffer.from("ED"), id, s]).toString("base64"), `trusted comment: ${trusted}`, g.toString("base64"), ""].join("\n");
  };
  return { pubkey, signFile };
}

const ring = parseKeyring(read("protocol/signing-keys.json").toString("utf8"));

describe("protocol keyring (ADR 0028)", () => {
  it("verifies retired keys only inside their window", () => {
    const k = testKey("234567890ABCDEF1");
    const keys: MinisignKey[] = [{ keyId: minisignKeyId(k.pubkey)!, pubkey:k.pubkey, status:"retired", validFrom:"2026-01-01", validUntil:"2026-12-11" }];
    const msg = Buffer.from("protocol fixture");
    const signature = k.signFile(msg);
    expect(minisignVerifyKeyring(msg, signature, keys, "2026-12-10")).toMatchObject({ok:true,keyStatus:"retired"});
    expect(minisignVerifyKeyring(msg, signature, keys, "2026-12-12")).toMatchObject({ok:false,reason:"key-not-valid-for-version"});
    expect(minisignVerifyKeyring(msg, signature, keys, null).ok).toBe(false);
  });
  it("a new current key verifies new signatures and reports itself (same shape as the custodial key, test key pair)", () => {
    const k = testKey("ABCDEF0123456789".replace(/./g, (c, i) => (i < 2 ? "A" : c)));
    const keys: MinisignKey[] = [{ keyId: minisignKeyId(k.pubkey)!, pubkey: k.pubkey, status: "current", validFrom: "2026-12-11", validUntil: null }, ...ring.filter((x) => x.status === "retired")];
    const msg = Buffer.from("SPHINCS PROTOCOL\nVersion: 0.3.1\nDate: 2026-12-12\n\nbody\n");
    const r = minisignVerifyKeyring(msg, k.signFile(msg), keys, protocolDate(msg.toString()));
    expect(r).toMatchObject({ ok: true, signedBy: minisignKeyId(k.pubkey), keyStatus: "current" });
    expect(minisignVerifyKeyring(Buffer.concat([msg, Buffer.from("x")]), k.signFile(msg), keys, "2026-12-12")).toMatchObject({ ok: false, reason: "signature-mismatch" });
    expect(minisignVerifyKeyring(msg, k.signFile(msg), keys, "2026-12-10")).toMatchObject({ ok: false, reason: "key-not-valid-for-version" });
  });
  it("an unknown key is rejected, even with a valid signature", () => {
    const k = testKey("0123456789ABCDEF");
    const msg = Buffer.from("Version: 0.3.0\nDate: 2026-12-11\n");
    expect(minisignVerifyKeyring(msg, k.signFile(msg), ring, "2026-12-11")).toMatchObject({ ok: false, reason: "unknown-key", signedBy: "0123456789ABCDEF" });
    expect(minisignVerifyKeyring(msg, "garbage", ring, "2026-12-11")).toMatchObject({ ok: false, reason: "bad-signature-file" });
  });
  it("a configured key not in the repo (MINISIGN_PUBKEY) is added as current with an open window", () => {
    const k = testKey("1111111111111111");
    const keys = effectiveKeyring(ring, k.pubkey);
    expect(keys[0]).toMatchObject({ keyId: "1111111111111111", status: "current", validFrom: null });
    expect(effectiveKeyring(keys, k.pubkey)).toHaveLength(keys.length);
  });
  it("drops malformed entries", () => {
    expect(parseKeyring("nope")).toEqual([]);
    expect(parseKeyring(JSON.stringify({ keys: [{ key_id: "AABBCCDD11223344", pubkey: "invalid-test-public-key", status: "current" }] }))).toEqual([]);
  });
});
