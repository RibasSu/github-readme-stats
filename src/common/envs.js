// @ts-check

const parseCsvEnv = (value) => {
  if (!value) {
    return undefined;
  }

  const values = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return values.length > 0 ? values : undefined;
};

const whitelist = parseCsvEnv(
  process.env.ALLOWED_USERNAMES || process.env.WHITELIST,
);

const gistWhitelist = parseCsvEnv(process.env.GIST_WHITELIST);

const excludeRepositories = parseCsvEnv(process.env.EXCLUDE_REPO) || [];

export { whitelist, gistWhitelist, excludeRepositories };
