// The release must belong to this review. A failed refresh leaves the previous attested release in place.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { minisignVerify, type ApiSnapshot } from "../../checker/src/index.ts";

const project = JSON.parse(readFileSync("config/project.json", "utf8"));
const protocol = readFileSync("protocol/protocol.txt");
const digest = createHash("sha256").update(protocol).digest("hex");

export function checkSnapshot(data: ApiSnapshot, origin: string, now = Date.now()): void {
  if (origin !== project.siteOrigin && origin !== "https://staging.sphincs.review") throw new Error("Unrecognized site origin");
  if (data?.schema !== "sphincs-api-snapshot/1" ||
      ![data.tasks, data.leases, data.audit, data.ledger, data.people, data.intake, data.orchestrator_runs].every(Array.isArray) ||
      !data.tasks.length) throw new Error("Missing review data or incorrect snapshot schema");
  const age = now - Date.parse(data.generated_at);
  if (!Number.isFinite(age) || age < -60_000 || age > 15 * 60_000) throw new Error("Stale Task API snapshot");
  const p = data.status?.protocol;
  if (!p || p.version !== project.protocolVersion || p.sha256 !== digest ||
      !p.url.startsWith(`https://github.com/${project.contentRepo}/blob/`)) {
    throw new Error("Task API protocol or repository does not match the checkout");
  }
  if (origin === project.siteOrigin) {
    if (!p.minisign_signed || !project.minisignPubkey || project.minisignPubkey !== p.minisign_pubkey ||
        !project.minisignKeyId || project.minisignKeyId !== p.minisign_key_id) {
      throw new Error("Production requires a signed protocol with the configured project key");
    }
    const sig = readFileSync(`protocol/versions/protocol-v${p.version}.txt.minisig`, "utf8");
    if (!minisignVerify(protocol, sig, project.minisignPubkey).ok) throw new Error("Cannot verify release signature");
  }
}

async function main() {
  const origin = process.env.SITE_ORIGIN;
  const output = process.argv[2];
  if (!origin || !output || ![project.siteOrigin, "https://staging.sphincs.review"].includes(origin)) throw new Error("Expected SITE_ORIGIN and output path");
  if (process.env.GITHUB_REPOSITORY !== project.contentRepo) throw new Error("Deployment repository does not match project.json");
  const response = await fetch(`${origin}/api/v1/snapshot`, { redirect: "error", signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Task API HTTP ${response.status}`);
  const data = await response.json() as ApiSnapshot;
  checkSnapshot(data, origin);
  writeFileSync(output, JSON.stringify(data));
}

if (process.argv[1]?.endsWith("/live-snapshot.ts")) await main();
