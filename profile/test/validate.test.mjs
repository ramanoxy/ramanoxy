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

  assert.equal(profile.name, 'Alif');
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
