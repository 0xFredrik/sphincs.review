// REQ-312: each notice is a dated record that the site renders and the feed lists.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseFrontMatter } from "../../checker/src/frontmatter.ts";

const root = join(import.meta.dirname, "..", "..");
describe("notices/", () => {
  const files = readdirSync(join(root, "notices")).filter((f) => f.endsWith(".md"));
  it("every notice has id = file name, an ISO date, a title and a summary", () => {

    for (const f of files) {
      const { data } = parseFrontMatter(readFileSync(join(root, "notices", f), "utf8"), f);
      expect(`${String(data.id)}.md`).toBe(f);
      expect(String(data.date)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
      expect(String(data.title).length).toBeGreaterThan(10);
      expect(String(data.summary).length).toBeGreaterThan(10);
    }
  });
  it("is a platform path", () => {
    expect(readFileSync(join(root, "policy", "paths.yaml"), "utf8")).toContain('"notices/**"');
  });
});
