import { activeBaselinePins } from "./data.ts";

/** All orientation links follow a pinned path. Never silently link to a moving branch. */
export function source(path: string) {
  const pin = activeBaselinePins().find(({ data }) => data.repo === "ethereum/lean-sphincs" && Object.hasOwn(data.paths ?? {}, path))?.data;
  return pin ? `https://github.com/${pin.repo}/blob/${pin.commit}/${path}` : "/baseline/";
}

export const signature = [
  ["Randomizer", 18, "Binds the message to the choice of signing positions."],
  ["FORS", 16 * 11 * 18, "Each of 16 trees supplies a secret value and ten sibling hashes."],
  ...[5, 5, 18].map((height, i) => [
    `Layer ${i + 1} · height ${height}`, 4 + 36 * 18 + height * 18,
    `A four-byte counter, 36 WOTS+C chain values and ${height} sibling hashes.`,
  ] as const),
] as const;
