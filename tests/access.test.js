import { afterEach, describe, expect, it, jest } from "@jest/globals";

const ORIGINAL_ENV = { ...process.env };

const loadGuardAccess = async () =>
  import(`../src/common/access.js?cacheBust=${Math.random()}`);

const createResponse = () => ({
  send: jest.fn(),
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("guardAccess", () => {
  it("should allow usernames from whitelist regardless of casing", async () => {
    process.env.WHITELIST = "OctoCat";
    const { guardAccess } = await loadGuardAccess();

    const result = guardAccess({
      res: createResponse(),
      id: "octocat",
      type: "username",
      colors: {},
    });

    expect(result).toEqual({ isPassed: true });
  });

  it("should block usernames not present in whitelist", async () => {
    process.env.WHITELIST = "OctoCat";
    const { guardAccess } = await loadGuardAccess();
    const res = createResponse();

    const result = guardAccess({
      res,
      id: "anuraghazra",
      type: "username",
      colors: {},
    });

    expect(result.isPassed).toBe(false);
    expect(res.send).toHaveBeenCalledTimes(1);
  });
});
