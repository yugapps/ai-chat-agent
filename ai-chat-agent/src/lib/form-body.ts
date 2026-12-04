/**
 * Flattens a form submission into flat string fields.
 *
 * Any field whose value is an object — or a JSON-object string (form-encoded
 * posts) — has its keys promoted to the top level. Promoted keys win over the
 * envelope, so data.phone beats a top-level phone. Paloma's site posts
 * { name, form, site, page, data: { phone, address, ... } } as JSON.
 */

type Obj = Record<string, unknown>;

function asObject(value: unknown): Obj | null {
  if (typeof value === 'string' && value.trim().startsWith('{')) {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Obj) : null;
}

function toText(value: unknown): string {
  if (value == null) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

// ponytail: promotes one level deep; deeper objects land in notes as JSON text.
export function flattenFormFields(raw: Obj): Record<string, string> {
  const result: Record<string, string> = {};
  for (const value of Object.values(raw)) {
    const nested = asObject(value);
    if (nested) for (const [k, v] of Object.entries(nested)) result[k] = toText(v);
  }
  for (const [key, value] of Object.entries(raw)) {
    if (!asObject(value) && !(key in result)) result[key] = toText(value);
  }
  return result;
}
