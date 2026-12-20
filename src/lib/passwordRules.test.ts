import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPasswordProblem, validateNewPassword } from './passwordReset';

test('new passwords need at least 8 characters', () => {
  assert.match(newPasswordProblem('abc1234') ?? '', /at least 8/);
  assert.equal(newPasswordProblem('tr4ck-meet'), null);
});

test('very common passwords are refused, whatever the letter case', () => {
  for (const p of ['password', 'Password123', '12345678', 'QWERTYUIOP', 'aaaaaaaa']) {
    assert.match(newPasswordProblem(p) ?? '', /too common/);
  }
});

test('a reset also needs both entries to match', () => {
  assert.match(validateNewPassword('tr4ck-meet', 'tr4ck-meat') ?? '', /don't match/);
  assert.equal(validateNewPassword('tr4ck-meet', 'tr4ck-meet'), null);
});
