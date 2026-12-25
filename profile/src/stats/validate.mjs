/**
 * Supported social platform keys for profile links.
 * @type {ReadonlySet<string>}
 */
export const SUPPORTED_SOCIALS = Object.freeze(
  new Set(['github', 'linkedin', 'website', 'instagram', 'x', 'email', 'discord']),
);

/**
 * @typedef {Object} SocialLink
 * @property {string} key
 * @property {string} label
 * @property {string} handle
 * @property {string} url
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

function validateSocials(rawSocials) {
  if (!Array.isArray(rawSocials) || rawSocials.length === 0) {
    throw new Error('Missing or invalid required field "socials": expected a non-empty array');
  }

  return rawSocials.map((entry, index) => {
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

    return {
      key,
      label: requireNonEmptyString(entry, 'label', `socials[${index}].label`),
      handle: requireNonEmptyString(entry, 'handle', `socials[${index}].handle`),
      url: requireNonEmptyString(entry, 'url', `socials[${index}].url`),
    };
  });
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
  const name = requireNonEmptyString(raw, 'name');
  const role = requireNonEmptyString(raw, 'role');
  const tagline = requireNonEmptyString(raw, 'tagline');
  const status = requireNonEmptyString(raw, 'status');
  const location = optionalString(raw, 'location', '');
  const heroUrl = optionalString(raw, 'heroUrl', `https://github.com/${username}`);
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
