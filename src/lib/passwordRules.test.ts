import { test } from "node:test";
import assert from "node:assert/strict";
import { validateNewPassword, MIN_PASSWORD_LENGTH } from "./passwordRules";

test("rejects short passwords", () => {
  assert.equal(MIN_PASSWORD_LENGTH, 8);
  assert.match(validateNewPassword("abc123")!, /at least 8/);
  assert.equal(validateNewPassword("7chars!"), "Password must be at least 8 characters");
});
test("accepts 8+ char non-common passwords", () => {
  assert.equal(validateNewPassword("river-stone-42"), null);
  assert.equal(validateNewPassword("exactly8"), null);
});
test("rejects over 128 chars", () => {
  assert.match(validateNewPassword("a1".repeat(65))!, /128/);
});
test("rejects common and repeated passwords, case-insensitively", () => {
  assert.match(validateNewPassword("Password123")!, /too common/);
  assert.match(validateNewPassword("12345678")!, /too common/);
  assert.match(validateNewPassword("zzzzzzzzz")!, /repeated/);
});
test("rejects passwords containing the email name", () => {
  assert.match(validateNewPassword("amarshal-2026", "amarshal@example.com")!, /email name/);
  assert.equal(validateNewPassword("amarshal-2026", "ab@example.com"), null);
});
