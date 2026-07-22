// @ts-check

import { describe, expect, it, jest } from "@jest/globals";
import "@testing-library/jest-dom";
import { RETRIES, retryer } from "../src/common/retryer.js";
import { logger } from "../src/common/log.js";

const fetcher = jest.fn((variables, token) => {
  logger.log(variables, token);
  return new Promise((res) => res({ data: "ok" }));
});

const fetcherFail = jest.fn(() => {
  return new Promise((res) =>
    res({ data: { errors: [{ type: "RATE_LIMITED" }] } }),
  );
});

const fetcherFailOnSecondTry = jest.fn((_vars, _token, retries) => {
  return new Promise((res) => {
    // faking rate limit
    // @ts-ignore
    if (retries < 1) {
      return res({ data: { errors: [{ type: "RATE_LIMITED" }] } });
    }
    return res({ data: "ok" });
  });
});

const fetcherFailWithMessageBasedRateLimitErr = jest.fn(
  (_vars, _token, retries) => {
    return new Promise((res) => {
      // faking rate limit
      // @ts-ignore
      if (retries < 1) {
        return res({
          data: {
            errors: [
              {
                type: "ASDF",
                message: "API rate limit already exceeded for user ID 11111111",
              },
            ],
          },
        });
      }
      return res({ data: "ok" });
    });
  },
);

const fetcherFailWithResourceInaccessibleErr = jest.fn(
  (_vars, _token, retries) => {
    return new Promise((res) => {
      if (retries < 1) {
        return res({
          data: {
            errors: [
              {
                type: "FORBIDDEN",
                message: "Resource not accessible by personal access token",
              },
            ],
          },
        });
      }
      return res({ data: "ok" });
    });
  },
);

const fetcherAlwaysFailWithResourceInaccessibleErr = jest.fn(() => {
  return new Promise((res) =>
    res({
      data: {
        errors: [
          {
            type: "FORBIDDEN",
            message: "Resource not accessible by personal access token",
          },
        ],
      },
    }),
  );
});

const fetcherAlwaysThrowWithBadCredentialsErr = jest.fn(() => {
  return new Promise((_res, rej) =>
    rej({
      response: {
        data: {
          message: "Bad credentials",
        },
      },
    }),
  );
});

const fetcherThrowWithResourceInaccessibleErr = jest.fn(
  (_vars, _token, retries) => {
    return new Promise((res, rej) => {
      if (retries < 1) {
        return rej({
          response: {
            data: {
              message: "Resource not accessible by personal access token",
            },
          },
        });
      }
      return res({ data: "ok" });
    });
  },
);

describe("Test Retryer", () => {
  it("retryer should return value and have zero retries on first try", async () => {
    let res = await retryer(fetcher, {});

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(res).toStrictEqual({ data: "ok" });
  });

  it("retryer should return value and have 2 retries", async () => {
    let res = await retryer(fetcherFailOnSecondTry, {});

    expect(fetcherFailOnSecondTry).toHaveBeenCalledTimes(2);
    expect(res).toStrictEqual({ data: "ok" });
  });

  it("retryer should return value and have 2 retries with message based rate limit error", async () => {
    let res = await retryer(fetcherFailWithMessageBasedRateLimitErr, {});

    expect(fetcherFailWithMessageBasedRateLimitErr).toHaveBeenCalledTimes(2);
    expect(res).toStrictEqual({ data: "ok" });
  });

  it("retryer should return value and have 2 retries with resource inaccessible GraphQL error", async () => {
    let res = await retryer(fetcherFailWithResourceInaccessibleErr, {});

    expect(fetcherFailWithResourceInaccessibleErr).toHaveBeenCalledTimes(2);
    expect(res).toStrictEqual({ data: "ok" });
  });

  it("retryer should return value and have 2 retries with resource inaccessible HTTP error", async () => {
    let res = await retryer(fetcherThrowWithResourceInaccessibleErr, {});

    expect(fetcherThrowWithResourceInaccessibleErr).toHaveBeenCalledTimes(2);
    expect(res).toStrictEqual({ data: "ok" });
  });

  it("retryer should throw specific error if maximum retries reached", async () => {
    await expect(retryer(fetcherFail, {})).rejects.toThrow(
      "Downtime due to GitHub API rate limiting",
    );
    expect(fetcherFail).toHaveBeenCalledTimes(RETRIES + 1);
  });

  it("retryer should throw token access error if all tokens cannot access the resource", async () => {
    await expect(
      retryer(fetcherAlwaysFailWithResourceInaccessibleErr, {}),
    ).rejects.toThrow("GitHub token cannot access the requested resource");
    expect(fetcherAlwaysFailWithResourceInaccessibleErr).toHaveBeenCalledTimes(
      RETRIES + 1,
    );
  });

  it("retryer should throw invalid token error if all tokens are invalid", async () => {
    await expect(
      retryer(fetcherAlwaysThrowWithBadCredentialsErr, {}),
    ).rejects.toThrow("No valid GitHub API tokens found");
    expect(fetcherAlwaysThrowWithBadCredentialsErr).toHaveBeenCalledTimes(
      RETRIES + 1,
    );
  });
});
