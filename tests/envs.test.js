import { afterEach, describe, expect, it } from "@jest/globals";

const ORIGINAL_ENV = { ...process.env };

const loadEnvs = async () =>
  import(`../src/common/envs.js?cacheBust=${Math.random()}`);

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("common env parsing", () => {
  it("should parse and trim ALLOWED_USERNAMES", async () => {
    process.env.ALLOWED_USERNAMES = " AnuragHazra, octocat ,,  test-user  ";

    const { whitelist } = await loadEnvs();

    expect(whitelist).toEqual(["AnuragHazra", "octocat", "test-user"]);
  });

  it("should fallback to WHITELIST when ALLOWED_USERNAMES is unset", async () => {
    process.env.ALLOWED_USERNAMES = "";
    process.env.WHITELIST = "user-1, user-2";

    const { whitelist } = await loadEnvs();

    expect(whitelist).toEqual(["user-1", "user-2"]);
  });

  it("should parse EXCLUDE_REPO without empty entries", async () => {
    process.env.EXCLUDE_REPO = "repo-a, , repo-b";

    const { excludeRepositories } = await loadEnvs();

    expect(excludeRepositories).toEqual(["repo-a", "repo-b"]);
  });
});
