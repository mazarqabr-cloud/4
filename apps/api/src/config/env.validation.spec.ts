import { validateEnv } from "./env.validation";

const base = {
  DATABASE_URL: "postgresql://chat:chat@127.0.0.1:5432/chat",
  JWT_SECRET: "a".repeat(48),
};

describe("validateEnv", () => {
  it("accepts a valid configuration", () => {
    expect(() => validateEnv(base)).not.toThrow();
  });

  it("rejects a missing JWT_SECRET", () => {
    expect(() => validateEnv({ DATABASE_URL: base.DATABASE_URL })).toThrow();
  });

  it("rejects a short JWT_SECRET", () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: "short" })).toThrow();
  });

  it("rejects the placeholder JWT_SECRET from .env.example", () => {
    expect(() =>
      validateEnv({ ...base, JWT_SECRET: "change-me-to-a-long-random-string-xxxxxxxx" }),
    ).toThrow(/placeholder/);
  });
});
