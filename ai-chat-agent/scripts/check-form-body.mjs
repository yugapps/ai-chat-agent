// Run: node scripts/check-form-body.mjs
import assert from 'node:assert/strict';
import { flattenFormFields } from '../src/lib/form-body.ts';

// Exact shape palomahomecare.com /book sends (src/api/submitForm.ts there).
const data = {
  reference: 'PAL-9934', service: 'Companionship', serviceId: 'comp', date: '2026-12-10',
  time: '10:00', frequency: 'weekly', caregiver: 'Maria', fullName: 'Ana Test',
  phone: '555-0100', address: '1 Main St', notes: 'gate code 12',
};
const envelope = { name: 'Ana Test', form: 'booking', site: 'paloma', page: '/book' };

for (const [label, body] of [
  ['json object', { ...envelope, data }],
  ['json string', { ...envelope, data: JSON.stringify(data) }],
  ['form-encoded', Object.fromEntries(new URLSearchParams({ ...envelope, data: JSON.stringify(data) }))],
]) {
  const f = flattenFormFields(body);
  assert.equal(f.name, 'Ana Test', label);
  assert.equal(f.phone, '555-0100', label);
  assert.equal(f.reference, 'PAL-9934', label);
  assert.equal(f.address, '1 Main St', label);
  assert.equal(f.form, 'booking', label);
  assert.ok(!('data' in f), label);
}

// Deeper objects become JSON text, not "[object Object]".
assert.equal(flattenFormFields({ data: { extra: { a: 1 } } }).extra, '{"a":1}');
// Non-JSON brace strings stay as-is.
assert.equal(flattenFormFields({ message: '{hi' }).message, '{hi');

console.log('form-body: ok');
