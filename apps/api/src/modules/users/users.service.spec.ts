import { normalizeUsername } from "./users.service";

describe("normalizeUsername", () => {
  it("lower-cases and trims, matching the DB check lower(btrim(username))", () => {
    expect(normalizeUsername("  Ali.Reza_01 ")).toBe("ali.reza_01");
  });

  it("is idempotent", () => {
    const once = normalizeUsername("MiXeD");
    expect(normalizeUsername(once)).toBe(once);
  });
});
