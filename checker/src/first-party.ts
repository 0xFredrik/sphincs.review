/** All review targets are external and read-only. */
export const FIRST_PARTY_REPOS: readonly string[] = Object.freeze([]);
export function isFirstPartyRepo(repo: string): boolean {
  return FIRST_PARTY_REPOS.includes(repo.trim().toLowerCase());
}
