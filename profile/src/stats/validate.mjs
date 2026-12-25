const USERNAME_RE = /^[a-zA-Z0-9-]+$/;
const ALLOWED_URL_PROTOCOLS = new Set(['https:', 'http:', 'mailto:']);

/**
 * Supported social platform keys for profile links.
 * @type {ReadonlySet<string>}
 */
export const SUPPORTED_SOCIALS = Object.freeze(
  new Set(['github', 'linkedin', 'website', 'instagram', 'tiktok', 'threads', 'x', 'email', 'discord']),
);

/**
 * @typedef {Object} SocialLink
 * @property {string} key
 * @property {string} label
 * @property {string} handle
 * @property {string} url
 * @property {boolean} enabled
 */

/**
 * @typedef {Object} ProfileConfig
 * @property {string} username
 * @property {string} name
 * @property {string} role
 * @property {string} tagline
 * @property {string} status
 * @property {string[]} pills
 * @property {string} location
 * @property {string} heroUrl
 * @property {SocialLink[]} socials
 */

function requireNonEmptyString(obj, field, context = field) {
  const value = obj[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing or invalid required field "${context}": expected a non-empty string`);
  }
  return value.trim();
}

function optionalString(obj, field, fallback = '') {
  const value = obj[field];
  if (value === undefined || value === null) {
    return fallback;
  }
  if (typeof value !== 'string') {
    throw new Error(`Invalid optional field "${field}": expected a string`);
  }
  const trimmed = value.trim();
  return trimmed === '' ? fallback : trimmed;
}

function validatePills(rawPills) {
  if (rawPills === undefined || rawPills === null) {
    return [];
  }
  if (!Array.isArray(rawPills)) {
    throw new Error('Invalid field "pills": expected an array of non-empty strings');
  }
  return rawPills.map((pill, index) => {
    if (typeof pill !== 'string' || pill.trim() === '') {
      throw new Error(`Invalid entry at "pills[${index}]": expected a non-empty string`);
    }
    return pill.trim();
  });
}

function validateUrl(rawUrl, context) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL at "${context}": expected a valid https:, http:, or mailto: URL`);
  }
  if (!ALLOWED_URL_PROTOCOLS.has(parsed.protocol)) {
    throw new Error(
      `Disallowed URL scheme "${parsed.protocol}" at "${context}": expected https:, http:, or mailto:`,
    );
  }
  return rawUrl;
}

function validateSocials(rawSocials) {
  if (!Array.isArray(rawSocials) || rawSocials.length === 0) {
    throw new Error('Missing or invalid required field "socials": expected a non-empty array');
  }

  /** @type {Set<string>} */
  const seenKeys = new Set();
  /** @type {SocialLink[]} */
  const enabledSocials = [];

  for (let index = 0; index < rawSocials.length; index += 1) {
    const entry = rawSocials[index];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`Invalid entry at "socials[${index}]": expected an object`);
    }

    const rawKey = entry.key;
    if (typeof rawKey !== 'string' || rawKey.trim() === '') {
      throw new Error(`Missing or invalid social key at "socials[${index}].key"`);
    }
    const key = rawKey.trim().toLowerCase();
    if (!SUPPORTED_SOCIALS.has(key)) {
      throw new Error(
        `Unsupported social platform "${rawKey}" at "socials[${index}].key" (supported: ${[...SUPPORTED_SOCIALS].join(', ')})`,
      );
    }
    if (seenKeys.has(key)) {
      throw new Error(`Duplicate social key "${key}" at "socials[${index}].key"`);
    }
    seenKeys.add(key);

    let enabled = true;
    if (entry.enabled !== undefined) {
      if (typeof entry.enabled !== 'boolean') {
        throw new Error(`Invalid field "socials[${index}].enabled": expected a boolean`);
      }
      enabled = entry.enabled;
    }

    const label = requireNonEmptyString(entry, 'label', `socials[${index}].label`);
    const handle = requireNonEmptyString(entry, 'handle', `socials[${index}].handle`);
    const url = validateUrl(
      requireNonEmptyString(entry, 'url', `socials[${index}].url`),
      `socials[${index}].url`,
    );

    if (enabled) {
      enabledSocials.push({ key, label, handle, url, enabled });
    }
  }

  if (enabledSocials.length === 0) {
    throw new Error(
      'Missing or invalid required field "socials": expected at least one enabled social entry',
    );
  }

  return enabledSocials;
}

/**
 * Validates and normalizes a raw profile configuration object.
 * @param {unknown} raw
 * @returns {ProfileConfig}
 */
export function validateProfile(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Profile config must be a JSON object');
  }

  const username = requireNonEmptyString(raw, 'username');
  if (!USERNAME_RE.test(username)) {
    throw new Error(
      `Invalid field "username": "${username}" must match /^[a-zA-Z0-9-]+$/`,
    );
  }
  const name = requireNonEmptyString(raw, 'name');
  const role = requireNonEmptyString(raw, 'role');
  const tagline = requireNonEmptyString(raw, 'tagline');
  const status = requireNonEmptyString(raw, 'status');
  const location = optionalString(raw, 'location', '');
  const heroUrl = validateUrl(
    optionalString(raw, 'heroUrl', `https://github.com/${encodeURIComponent(username)}`),
    'heroUrl',
  );
  const pills = validatePills(raw.pills);
  const socials = validateSocials(raw.socials);

  return {
    username,
    name,
    role,
    tagline,
    status,
    pills,
    location,
    heroUrl,
    socials,
  };
}
