import { sha256 } from "./auth.service";

describe("refresh token hashing", () => {
  it("produces a 64-char hex digest that fits refresh_token.token_hash varchar(64)", () => {
    const h = sha256("some-raw-refresh-token");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is deterministic so lookups by hash work", () => {
    expect(sha256("abc")).toEqual(sha256("abc"));
    expect(sha256("abc")).not.toEqual(sha256("abd"));
  });
});
