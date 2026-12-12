// One-time LOCAL preparation after transferring this fork. No credentials or remote writes.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { minisignKeyId } from "../../checker/src/minisign.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const read = (file: string) => readFileSync(file, "utf8");
type Repo = { id: number; full_name: string; private: boolean; owner: { type: string }; default_branch: string };

export function checkTransfer(org: string, remote: Repo) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(org) ||
      remote.id !== 1494257570 || remote.full_name !== `${org}/sphincs.review` ||
      remote.owner.type !== "Organization" || remote.private || remote.default_branch !== "main") {
    throw new Error("Expected the same public fork on main, transferred to the named organization (use exact case)");
  }
}

export function changeOwner(path: string, text: string, from: string, to: string) {
  // The org login also matches leanSPHINCS and case-sensitive source filenames.
  if (from === to) return text;
  // Retain personal identities in the roster, CODEOWNERS and test data.
  if (path === ".github/CODEOWNERS" || path.startsWith("governance/")) return text;
  return text.replaceAll(new RegExp(`\\b${from}\\b`, "gi"), (match, pos: number) => {
    const before = text.slice(0, pos);
    if (/(?:login|granted_by):\s*"?$/.test(before) || /@"?$/.test(before) && text[pos + match.length] !== "/") return match;
    return match === from.toLowerCase() ? to.toLowerCase() : to;
  });
}

export function publicKey(file: string) {
  const lines = file.trim().split(/\r?\n/);
  const pubkey = lines[1] ?? "";
  const key_id = minisignKeyId(pubkey);
  if (lines.length !== 2 || !lines[0]?.startsWith("untrusted comment:") || !key_id ||
      Buffer.from(pubkey, "base64").toString("base64") !== pubkey) throw new Error("Expected a minisign public key file");
  return { pubkey, key_id, status: "current" };
}

async function prepare() {
  const [org, pub, apply] = process.argv.slice(2).filter(a => a !== "--");
  if (!org || !pub?.endsWith(".pub") || (apply && apply !== "--apply")) throw new Error("Usage: bun run prepare-launch -- ORG path/to/minisign.pub [--apply]");
  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });
  if (git("status", "--porcelain").trim()) throw new Error("Start from a clean checkout");
  const config = JSON.parse(read("config/project.json"));
  const owner = config.contentRepo.split("/")[0];
  const version = `protocol/versions/protocol-v${config.protocolVersion}.txt`;
  if (config.minisignPubkey || existsSync("protocol/sphincs-protocol.pub") || existsSync(version + ".minisig") ||
      existsSync("protocol/protocol.txt.minisig") || JSON.parse(read("protocol/signing-keys.json")).keys.length ||
      config.protocolVersion !== "1.0.0" || read(version) !== read("protocol/protocol.txt")) throw new Error("Only for the initial unsigned protocol");
  const key = publicKey(read(pub));
  const result = await fetch("https://api.github.com/repositories/1494257570", { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!result.ok) throw new Error(`Cannot confirm transfer (HTTP ${result.status})`);
  checkTransfer(org, await result.json() as Repo);
  const files = new Map<string, string>();
  for (const file of git("ls-files", "-z").split("\0").filter(Boolean)) {
    if (!/\.(md|ts|sh|json|ya?ml|tf|astro|sample|txt)$/.test(file) || !lstatSync(file).isFile()) continue;
    const before = read(file);
    const after = changeOwner(file, before, owner, org);
    if (before !== after) files.set(file, after);
  }
  const get = (file: string) => files.get(file) ?? read(file);
  const oldHash = sha(read(version));
  const protocol = get(version);
  if (!protocol.includes(`github.com/${org}/sphincs.review`) || !read("README.md").includes(oldHash)) throw new Error("Unexpected draft or README");
  for (const file of ["README.md", "protocol/SHA256SUMS"]) files.set(file, get(file).replaceAll(oldHash, sha(protocol)));
  const next = JSON.parse(get("config/project.json"));
  files.set("config/project.json", JSON.stringify({ ...next, minisignPubkey: key.pubkey, minisignKeyId: key.key_id }, null, 2) + "\n");
  files.set("protocol/signing-keys.json", JSON.stringify({ keys: [key] }, null, 2) + "\n");
  files.set("protocol/sphincs-protocol.pub", `untrusted comment: minisign public key ${key.key_id}\n${key.pubkey}\n`);
  for (const [file, body] of files) {
    console.log(file);
    if (apply) writeFileSync(file, body, { flag: file.endsWith(".pub") ? "wx" : "w" });
  }
  console.log(apply ? "Local files prepared. Review the diff, run checks and commit before signing." : "Preview only. Use --apply to edit the checkout.");
}

if (process.argv[1]?.endsWith("/prepare-launch.ts")) await prepare();
