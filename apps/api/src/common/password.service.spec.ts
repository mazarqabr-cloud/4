import { PasswordService } from "./password.service";

describe("PasswordService", () => {
  const service = new PasswordService();

  it("hashes and verifies a correct password", async () => {
    const hash = await service.hash("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    await expect(service.verify("correct horse battery staple", hash)).resolves.toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await service.hash("correct horse battery staple");
    await expect(service.verify("wrong password!!", hash)).resolves.toBe(false);
  });

  it("never produces the same hash twice (random salt)", async () => {
    const a = await service.hash("same-password-123");
    const b = await service.hash("same-password-123");
    expect(a).not.toEqual(b);
  });

  it("rejects malformed stored hashes", async () => {
    await expect(service.verify("x", "not-a-hash")).resolves.toBe(false);
  });
});
