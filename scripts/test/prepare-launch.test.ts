import { expect, it } from "vitest";
import { changeOwner, checkTransfer, publicKey } from "../ops/prepare-launch.ts";

const remote = { id: 1494257570, full_name: "TestOrg/sphincs.review", owner: { type: "Organization" }, private: false, default_branch: "main" };

it("requires the same repository in the intended organization", () => {
  checkTransfer("TestOrg", remote);
  for (const bad of [{ id: 1 }, { private: true }, { owner: { type: "User" } }, { default_branch: "dev" }]) {
    expect(() => checkTransfer("TestOrg", { ...remote, ...bad })).toThrow();
  }
  expect(() => checkTransfer("another", remote)).toThrow();
});

it("updates exact repository guards and keeps the individual maintainer identity", () => {
  const rebind = (s: string) => changeOwner("example.ts", s, "SomeUser", "TestOrg");
  expect(rebind('login: "SomeUser", owner: "SomeUser"')).toBe('login: "SomeUser", owner: "TestOrg"');
  expect(rebind("@SomeUser @someuser/maintainers")).toBe("@SomeUser @testorg/maintainers");
  expect(rebind("SomeUser/sphincs.review someuser/sphincs.review")).toBe("TestOrg/sphincs.review testorg/sphincs.review");
  expect(rebind("SomeUser2/sphincs.review")).toBe("SomeUser2/sphincs.review");
});

it("preserves scheme names and paths when registering a key after the transfer", () => {
  const text = "leanSPHINCS evm/src/LeanSphincs.sol leansphincs/sphincs.review";
  expect(changeOwner("README.md", text, "leansphincs", "leansphincs")).toBe(text);
});

it("registers only minisign public data", () => {
  const pub = Buffer.concat([Buffer.from("Ed"), Buffer.alloc(40, 4)]).toString("base64");
  expect(publicKey("untrusted comment: example\n" + pub).key_id).toBe("0404040404040404");
  expect(() => publicKey("untrusted comment: example\nwrong")).toThrow();
  expect(() => publicKey("untrusted comment: example\n" + pub + "\nextra")).toThrow();
});
