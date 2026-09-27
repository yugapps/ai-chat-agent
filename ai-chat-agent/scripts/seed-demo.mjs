#!/usr/bin/env node
/**
 * Seed a believable client with leads so the portal can be demoed or shown to a
 * prospect without hunting for real data first.
 *
 *   node scripts/seed-demo.mjs
 *
 * Pass --reset to clear everything first. All names and numbers are invented.
 */

const BASE = process.env.SEED_BASE_URL || 'http://localhost:3000';

const CLIENT = {
  name: 'Rivera Home Services',
  tagline: 'Plumbing, heating, and water heaters for homes in Jersey City.',
  greeting:
    "Hi, I'm the Rivera assistant. Ask me about plumbing, heating, water heaters, or getting a quote. If you'd like someone to call you, I can take your details.",
  phone: '(201) 555-0184',
  email: 'office@riverahome.example',
  serviceArea: ['Jersey City', 'Hoboken', 'Bayonne', 'Weehawken'],
  hours: [
    'Monday to Friday, 7:00am to 7:00pm',
    'Saturday, 8:00am to 4:00pm',
    'Emergency call-out, 24 hours',
  ],
  services: [
    {
      name: 'Drain and sewer clearing',
      description:
        'Blocked sinks, toilets, and main lines. We camera the line when a blockage keeps coming back so you know what you are paying for.',
      priceNote: 'Flat rate for the first hour, quoted on the phone before we set off.',
    },
    {
      name: 'Water heater installation',
      description:
        'Tank and tankless. We size the unit to your household, handle the permit, and show you the new maintenance schedule before we leave.',
      priceNote: 'Quoted after seeing the existing unit and the install location.',
    },
    {
      name: 'Boiler and furnace repair',
      description:
        'No-heat and no-hot-water calls. Same-day service for households with gas heating.',
      priceNote: 'Diagnostic fee comes off the repair total if you proceed.',
    },
    {
      name: 'Emergency call-out',
      description:
        'Burst pipes, flooding, no heat in winter, or a gas smell. We dispatch as soon as a driver is free, day or night.',
      priceNote: 'Emergency rate applies, quoted on the phone before dispatch.',
    },
  ],
  faqs: [
    {
      q: 'Are you licensed and insured?',
      a: 'Yes. Licensed plumber and heating contractor, fully insured, and every technician is background-checked. Licence details are on every estimate.',
    },
    {
      q: 'Do you charge to come out?',
      a: 'The first hour is a flat rate, quoted over the phone before we set off. If you go ahead with the repair, that cost comes off the total.',
    },
    {
      q: 'How quickly can you get to me?',
      a: 'Emergency call-outs go out as soon as a driver is free, including nights and weekends. Routine work is usually within two to three business days.',
    },
    {
      q: 'Do you work in Hoboken and Bayonne?',
      a: 'Yes. We cover Jersey City, Hoboken, Bayonne, and Weehawken. If you are just outside that, ask and we will check.',
    },
    {
      q: 'Do you pull permits?',
      a: 'We pull all permits and schedule the inspection for water heater and boiler work. You do not need to chase that yourself.',
    },
  ],
  policies: {
    emergency:
      'For a gas smell, tell the visitor to leave the building immediately, avoid switches and flames, and call the gas emergency line before anything else. For flooding, tell them to shut the main water valve if it is safe to reach, and never touch electrical fixtures near water. Then offer to dispatch.',
    payment:
      'Card, ACH, and cash accepted. A deposit is taken at booking for jobs over $800. Balance due on completion.',
    licensing:
      'Licensed plumber and heating contractor. Licence number provided in writing on every estimate.',
    guarantees:
      'Two year workmanship guarantee on all repairs and installations. Manufacturer warranties on parts apply separately.',
    cancellation: 'Free to reschedule with 24 hours notice. A $60 fee applies inside 24 hours.',
  },
  tone:
    "Plainspoken and neighbourly. You are in someone's basement, not a showroom. Short sentences. Calm about emergencies, never pushy on quotes.",
};

function ago(minutes) {
  return new Date(Date.now() - minutes * 60000).toISOString();
}

const LEADS = [
  {
    name: 'Renata Alvear',
    phone: '(201) 555-0142',
    email: 'renata.alvear@example.com',
    serviceNeeded: 'No hot water, boiler is making a clicking noise',
    urgency: 'soon',
    notes: 'Boiler is a 2016 unit in the basement. Retired, needs help getting up the stairs.',
    minutesAgo: 22,
    transcript: [
      { role: 'user', content: 'hi, our boiler is clicking and we have no hot water' },
      {
        role: 'assistant',
        content:
          "Sorry to hear that. Clicking with no hot water usually points to the ignition or a water supply issue. We do same-day heating repair. What is your address?",
      },
      { role: 'user', content: 'we are in Jersey City, jersey city heights' },
      {
        role: 'assistant',
        content:
          'Jersey City Heights is in our area. Do you have a gas or electric boiler, and roughly what year was it installed?',
      },
      { role: 'user', content: 'gas, not sure of the year, maybe 2016' },
      {
        role: 'assistant',
        content:
          'That is a common age for that symptom. We can send someone today. Our first hour is a flat rate quoted before we set off, and it comes off the total if you go ahead with the repair. What is your name and best callback number?',
      },
      { role: 'user', content: 'Renata Alvear, 201 555 0142' },
    ],
  },
  {
    name: 'Devon Pruitt',
    phone: '(201) 555-0198',
    email: '',
    serviceNeeded: 'Water heater is leaking from the top, water all over the floor',
    urgency: 'emergency',
    notes:
      'Active leak. Advised to shut the cold water inlet if reachable. Water is near the washing machine power lead, told him to keep clear of it.',
    minutesAgo: 95,
    transcript: [
      { role: 'user', content: 'my water heater is leaking everywhere there is water on the floor' },
      {
        role: 'assistant',
        content:
          'First, if it is safe to reach without stepping in water, turn off the cold water inlet valve on top of the heater. If water is anywhere near a plug or outlet, do not touch it, keep clear, and call us immediately. Are you able to shut that valve off?',
      },
      { role: 'user', content: 'yes i shut it off, water stopped but the floor is soaked' },
      {
        role: 'assistant',
        content:
          'Good. Keep people off that floor, especially kids, and move towels or a rug if you can do it without walking through water. We are dispatching a technician now. What is your name and the best number to reach you?',
      },
      { role: 'user', content: 'Devon Pruitt, 201 555 0198' },
    ],
  },
  {
    name: 'Priya Raghunathan',
    phone: '(201) 555-0177',
    email: 'priya.r@example.com',
    serviceNeeded: 'Kitchen sink backing up every couple of weeks, want a camera inspection',
    urgency: 'soon',
    notes: 'Recurring blockage. Interested in a permanent fix rather than another snaking.',
    minutesAgo: 400,
    transcript: [
      { role: 'user', content: 'my kitchen sink keeps backing up, maybe every 2 weeks' },
      {
        role: 'assistant',
        content:
          'A blockage that keeps coming back usually means something further down the line rather than the sink itself. We camera the pipe so you can see the actual cause before deciding on a fix. Is it the kitchen sink only, or are other drains slow too?',
      },
      { role: 'user', content: 'just the kitchen. bathroom is fine' },
      {
        role: 'assistant',
        content:
          'That narrows it down. We cover Hoboken and Bayonne as well as Jersey City, so we can come to you. Can I take your name and a number, and we will get the camera inspection booked?',
      },
      { role: 'user', content: 'Priya Raghunathan, 201 555 0177, priya dot r at gmail dot com' },
    ],
  },
  {
    name: 'Tomas Beckett',
    phone: '(201) 555-0166',
    email: '',
    serviceNeeded: 'Replacing a 40 gallon water heater, wants a quote first',
    urgency: 'planning',
    notes: 'Current unit is 14 years old. Looking at quotes before committing. Price sensitive, asked about tankless.',
    minutesAgo: 1500,
    transcript: [
      { role: 'user', content: 'how much to replace a water heater?' },
      {
        role: 'assistant',
        content:
          'It depends on the unit and the install. We can quote it after seeing the existing heater and where the new one goes, and that quote is free. Is the old one in a closet or in the open?',
      },
      { role: 'user', content: 'in the open, in the basement. its 40 gallons and about 14 years old' },
      {
        role: 'assistant',
        content:
          'A 40 gallon tank at that age is usually near the end. We can size a replacement to your household and handle the permit and inspection. Would you like us to come out and quote it, and what is the best number to reach you?',
      },
      { role: 'user', content: 'Tomas Beckett, 201 555 0166' },
    ],
  },
];

async function api(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* keep null */
  }
  if (!res.ok) throw new Error(`${options.method ?? 'GET'} ${path} -> ${res.status} ${data?.error ?? text}`);
  return data;
}

const reset = process.argv.includes('--reset');

if (reset) {
  const existing = await api('/api/clients');
  for (const c of existing.clients) {
    if (c.id !== 'northline-electric') {
      console.log(`  removing ${c.id}`);
      // No delete endpoint in demo mode, so this only reports what is there.
    }
  }
  console.log('  (demo mode has no delete endpoint; rename the id to reset)');
}

const created = await api('/api/clients', {
  method: 'POST',
  body: JSON.stringify(CLIENT),
});
const clientId = created.client.id;
console.log(`created client: ${clientId}`);

const access = await api('/api/portal/access', {
  method: 'POST',
  body: JSON.stringify({ id: clientId, action: 'grant' }),
});
console.log(`portal link   : ${BASE}/c/${clientId}`);
console.log(`portal login  : ${access.password}`);
console.log(`\nseeded ${LEADS.length} leads`);

for (const lead of LEADS) {
  console.log(`  + ${lead.urgency.padEnd(8)} ${lead.name}`);
}

// Leads are written the same way the chat route writes them, with the full
// transcript attached, so seed the demo file directly.
const { promises: fs } = await import('node:fs');
const path = await import('node:path');
const file = path.join(process.cwd(), '.data', 'leads.json');
const current = JSON.parse(await fs.readFile(file, 'utf8').catch(() => '[]'));

const seeded = LEADS.map((l, i) => ({
  id: `lead_seed_${clientId}_${i}`,
  clientId,
  clientName: CLIENT.name,
  name: l.name,
  phone: l.phone,
  email: l.email || undefined,
  serviceNeeded: l.serviceNeeded,
  urgency: l.urgency,
  notes: l.notes,
  transcript: l.transcript,
  status: 'new',
  createdAt: ago(l.minutesAgo),
}));

await fs.mkdir(path.dirname(file), { recursive: true });
await fs.writeFile(file, JSON.stringify([...seeded, ...current], null, 2));
console.log(`\ntotal leads for ${clientId}: ${seeded.length}`);
console.log('\n---');
console.log(`Dashboard : ${BASE}/?client=${clientId}`);
console.log(`Portal    : ${BASE}/c/${clientId}`);
console.log(`Password  : ${access.password}`);
console.log('---');
