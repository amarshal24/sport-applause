import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_MEMBER_AGE, ageFromBirthDate, birthDateProblem } from './ageCheck';

const today = new Date(2026, 11, 20); // 20 Dec 2026

test('the minimum age matches the privacy policy', () => {
  assert.equal(MIN_MEMBER_AGE, 10);
});

test('someone who turns 10 today is accepted, one day younger is refused', () => {
  assert.equal(birthDateProblem('2016-12-20', today), null);
  assert.match(birthDateProblem('2016-12-21', today) ?? '', /at least 10/);
  assert.match(birthDateProblem('2019-01-01', today) ?? '', /at least 10/);
});

test('a missing, impossible or future date is refused', () => {
  assert.match(birthDateProblem('', today) ?? '', /Enter your date of birth/);
  assert.match(birthDateProblem('2010-02-30', today) ?? '', /valid date/);
  assert.match(birthDateProblem('2030-01-01', today) ?? '', /valid date/);
  assert.match(birthDateProblem('1850-01-01', today) ?? '', /valid date/);
});

test('age counts whole years only', () => {
  assert.equal(ageFromBirthDate('2000-12-21', today), 25);
  assert.equal(ageFromBirthDate('2000-12-20', today), 26);
});
