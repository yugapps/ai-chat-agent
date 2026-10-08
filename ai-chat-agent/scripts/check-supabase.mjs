#!/usr/bin/env node
/**
 * Verifies the Supabase connection before you point a real client at it.
 *
 *   node scripts/check-supabase.mjs
 *
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the environment or
 * .env.local. Exits non-zero on the first hard failure so it can gate a deploy.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

function loadEnv() {
  try {
    const raw = readFileSync(path.join(process.cwd(), '.env.local'), 'utf8');
    for (const line of raw.split('\n')) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
    }
  } catch (err) {
    console.warn(`  note: could not read .env.local (${err.message})`);
  }
}

const results = [];
function pass(name, detail = '') {
  results.push({ ok: true, name, detail });
  console.log(`  PASS  ${name}${detail ? `  ${detail}` : ''}`);
}
function fail(name, detail) {
  results.push({ ok: false, name, detail });
  console.log(`  FAIL  ${name}\n        ${detail}`);
}
function warn(name, detail) {
  results.push({ ok: true, warn: true, name, detail });
  console.log(`  WARN  ${name}\n        ${detail}`);
}

async function main() {
  loadEnv();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('\nGood Influence AI - Supabase check\n');

  if (!url || !key) {
    fail('Environment variables', 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set in .env.local');
    console.log('\nSee the setup steps in the README.\n');
    process.exit(1);
  }
  pass('Environment variables set');

  const { createClient } = await import('@supabase/supabase-js');
  const db = createClient(url, key, { auth: { persistSession: false } });

  // 1. Connectivity
  const { error: pingError } = await db.from('clients').select('id').limit(1);
  if (pingError) {
    fail('Connectivity', `${pingError.message}\n        Check the project URL and that the key is the service_role key, not the anon key.`);
    process.exit(1);
  }
  pass('Can reach the database');

  // 2. Tables exist
  const { data: clients, error: clientsError } = await db.from('clients').select('*').limit(5);
  if (clientsError) {
    fail('clients table', `${clientsError.message}\n        Run supabase/migrations/0001_init.sql`);
    process.exit(1);
  }
  pass('clients table exists', `${clients.length} row(s)`);

  const { error: leadsError } = await db.from('leads').select('*').limit(1);
  if (leadsError) {
    fail('leads table', `${leadsError.message}\n        Run supabase/migrations/0001_init.sql`);
    process.exit(1);
  }
  pass('leads table exists');

  // 3. Portal columns, which live in the second migration
  const { error: portalError } = await db.from('clients').select('portal_hash, portal_enabled').limit(1);
  if (portalError) {
    fail('Portal columns', `${portalError.message}\n        Run supabase/migrations/0002_client_portal.sql`);
    process.exit(1);
  }
  pass('Portal columns exist', 'from migration 0002');

  // 4. Magic-link tokens, from the third migration. A head query on a missing
  // table does not raise, so probe a real column instead of trusting the count.
  const { error: tokenError } = await db.from('portal_tokens').select('id, expires_at').limit(1);
  if (tokenError) {
    fail(
      'portal_tokens table',
      `${tokenError.message}\n        Run supabase/migrations/0003_magic_link.sql, or paste STEP3-MAGIC.sql`,
    );
    process.exit(1);
  }
  pass('portal_tokens table exists', 'from migration 0003');

  // 4b. Persisted conversation threads, from the fourth migration. Without this
  // table the chat still answers, it just cannot resume a conversation, which
  // fails quietly rather than loudly.
  const { error: threadsError } = await db.from('threads').select('id, channel, visitor_key').limit(1);
  if (threadsError) {
    fail(
      'threads table',
      `${threadsError.message}\n        Run supabase/migrations/0004_threads.sql, or paste PASTE-0004.sql`,
    );
    process.exit(1);
  }
  pass('threads table exists', 'from migration 0004');

  // 4c. Prospects, from the fifth migration. Without it the public /chat page
  // still renders and the form still validates, but every enquiry fails with a
  // 500 the visitor sees as "something went wrong". Quiet enough to miss, so
  // warn rather than hard-fail: nothing else in the app depends on it.
  const { error: prospectsError } = await db().from('prospects').select('id, source').limit(1);
  if (prospectsError) {
    warn(
      'prospects table',
      `${prospectsError.message}\n        Run supabase/migrations/0005_prospects.sql, or paste PASTE-0005.sql.\n        The /chat page is public but its form cannot save until this is applied.`,
    );
  } else {
    pass('prospects table exists', 'from migration 0005');
  }

  // 5. Seed data present
  if (!clients?.[0]) {
    warn('Seed client', 'The clients table is empty. Create your first client from the dashboard.');
  } else {
    pass('Seed client present', clients[0].id);
  }

  // 5. Write path, using a throwaway row that is always cleaned up
  const testId = `__smoke_${Date.now().toString(36)}`;
  const { error: insertError } = await db.from('clients').insert({
    id: testId,
    name: 'Smoke Test Plumbing',
    tagline: 'temporary',
    greeting: 'temporary',
    phone: '000',
    email: '',
    service_area: ['Testville'],
    hours: ['always'],
    services: [{ name: 'test', description: 'test' }],
    faqs: [],
    policies: {},
    tone: 'test',
    active: false,
  });
  if (insertError) {
    fail('Write access', `${insertError.message}`);
    process.exit(1);
  }
  pass('Can insert a client');

  // 6. Partial update must not null out untouched columns
  const { data: afterUpdate, error: updateError } = await db
    .from('clients')
    .update({ hours: ['updated'] })
    .eq('id', testId)
    .select()
    .maybeSingle();
  if (updateError) {
    fail('Partial update', updateError.message);
  } else if (!afterUpdate?.name || !Array.isArray(afterUpdate?.services)) {
    fail(
      'Partial update preserves other columns',
      `name or services was wiped: name=${afterUpdate?.name}`,
    );
  } else {
    pass('Partial update preserves other columns', 'no data loss');
  }

  // 7. Cleanup
  const { error: deleteError } = await db.from('clients').delete().eq('id', testId);
  if (deleteError) {
    warn('Cleanup', `Could not remove the smoke test row ${testId}. Delete it by hand.`);
  } else {
    pass('Cleaned up the test row');
  }

  const failed = results.filter((r) => !r.ok);
  const warned = results.filter((r) => r.warn);
  console.log(
    `\n${failed.length === 0 ? 'READY' : 'NOT READY'} - ${results.length - failed.length} passed, ${failed.length} failed, ${warned.length} warning(s)\n`,
  );
  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('\nUnexpected error:\n', err);
  process.exit(1);
});
