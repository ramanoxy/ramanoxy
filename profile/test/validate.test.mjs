import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProfile, SUPPORTED_SOCIALS } from '../src/stats/validate.mjs';

const VALID_BASE = {
  username: 'ramanoxy',
  name: 'Alif',
  role: 'Web & AI Engineer',
  tagline: 'Building crisp web apps & practical AI systems.',
  status: 'OPEN TO COLLABORATION',
  pills: ['Web Engineering', 'AI Engineering'],
  location: 'Indonesia',
  socials: [
    {
      key: 'github',
      label: 'GitHub',
      handle: '@ramanoxy',
      url: 'https://github.com/ramanoxy',
    },
  ],
};

test('accepts valid profile.json from disk', () => {
  const fileUrl = new URL('../data/profile.json', import.meta.url);
  const raw = JSON.parse(readFileSync(fileUrl, 'utf8'));
  const profile = validateProfile(raw);

  assert.ok(profile.name.length > 0);
  assert.equal(profile.username, 'ramanoxy');
  assert.equal(profile.heroUrl, 'https://github.com/ramanoxy');
  assert.ok(Array.isArray(profile.pills));
  assert.ok(profile.socials.length > 0);
  for (const social of profile.socials) {
    assert.ok(SUPPORTED_SOCIALS.has(social.key));
  }

  // Also verify heroUrl defaults when omitted
  const defaulted = validateProfile(VALID_BASE);
  assert.equal(defaulted.heroUrl, 'https://github.com/ramanoxy');
});

test('rejects missing required fields', () => {
  for (const field of ['username', 'name', 'role', 'tagline', 'status']) {
    const copy = structuredClone(VALID_BASE);
    delete copy[field];
    assert.throws(
      () => validateProfile(copy),
      (err) => err instanceof Error && err.message.includes(field),
    );
  }
});

test('rejects unknown social platform key', () => {
  const bad = {
    ...VALID_BASE,
    socials: [
      {
        key: 'myspace',
        label: 'MySpace',
        handle: '@x',
        url: 'https://example.com',
      },
    ],
  };

  assert.throws(
    () => validateProfile(bad),
    (err) => err instanceof Error && /unsupported social/i.test(err.message),
  );
});

test('rejects empty socials array', () => {
  const bad = {
    ...VALID_BASE,
    socials: [],
  };

  assert.throws(
    () => validateProfile(bad),
    (err) => err instanceof Error && /socials/i.test(err.message),
  );
});

test('filters out disabled socials and requires at least one enabled social', () => {
  const mixed = {
    ...VALID_BASE,
    socials: [
      {
        key: 'github',
        label: 'GitHub',
        handle: '@ramanoxy',
        url: 'https://github.com/ramanoxy',
        enabled: true,
      },
      {
        key: 'linkedin',
        label: 'LinkedIn',
        handle: 'in/ramanoxy',
        url: 'https://linkedin.com/in/ramanoxy',
        enabled: false,
      },
    ],
  };

  const profile = validateProfile(mixed);
  assert.equal(profile.socials.length, 1);
  assert.equal(profile.socials[0].key, 'github');

  const allDisabled = {
    ...VALID_BASE,
    socials: [
      {
        key: 'github',
        label: 'GitHub',
        handle: '@ramanoxy',
        url: 'https://github.com/ramanoxy',
        enabled: false,
      },
    ],
  };

  assert.throws(
    () => validateProfile(allDisabled),
    (err) => err instanceof Error && /at least one enabled social/i.test(err.message),
  );
});

test('rejects duplicate normalized social keys', () => {
  const dup = {
    ...VALID_BASE,
    socials: [
      {
        key: 'github',
        label: 'GitHub',
        handle: '@ramanoxy',
        url: 'https://github.com/ramanoxy',
      },
      {
        key: 'GitHub',
        label: 'GitHub Alt',
        handle: '@ramanoxy2',
        url: 'https://github.com/ramanoxy',
      },
    ],
  };

  assert.throws(
    () => validateProfile(dup),
    (err) => err instanceof Error && /duplicate social key "github"/i.test(err.message),
  );
});

test('validates username format and allowed URL schemes', () => {
  for (const badUsername of ['raman/oxy', 'user name', 'foo?bar']) {
    assert.throws(
      () => validateProfile({ ...VALID_BASE, username: badUsername }),
      (err) => err instanceof Error && /username/i.test(err.message),
    );
  }

  for (const badUrl of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://example.com']) {
    assert.throws(
      () => validateProfile({ ...VALID_BASE, heroUrl: badUrl }),
      (err) => err instanceof Error && /url scheme/i.test(err.message),
    );
    assert.throws(
      () =>
        validateProfile({
          ...VALID_BASE,
          socials: [
            {
              key: 'website',
              label: 'Website',
              handle: 'example.com',
              url: badUrl,
            },
          ],
        }),
      (err) => err instanceof Error && /url scheme/i.test(err.message),
    );
  }

  // Accepts https:, http:, and mailto:
  const validSchemes = validateProfile({
    ...VALID_BASE,
    heroUrl: 'http://github.com/ramanoxy',
    socials: [
      { key: 'github', label: 'GitHub', handle: '@ramanoxy', url: 'https://github.com/ramanoxy' },
      { key: 'website', label: 'Website', handle: 'example.com', url: 'http://example.com' },
      { key: 'email', label: 'Email', handle: 'a@b.dev', url: 'mailto:a@b.dev' },
    ],
  });
  assert.equal(validSchemes.socials.length, 3);
});
