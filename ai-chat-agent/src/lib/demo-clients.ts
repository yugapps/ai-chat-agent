import type { ClientConfig } from './types';

/**
 * Demo client used when Supabase is not configured. This is the account you
 * show prospects: a realistic electrical contractor with a knowledge base the
 * agent is allowed to answer from.
 */
export const DEMO_CLIENT: ClientConfig = {
  id: 'northline-electric',
  name: 'Northline Electric',
  tagline: 'Residential electrical, done clean and code-ready.',
  greeting:
    "Hi, I'm the Northline assistant. I can answer questions about our services, coverage, and hours. If you'd like a quote, I can grab your details and have someone call you back.",
  phone: '(555) 014-2277',
  email: 'hello@northline.example',
  serviceArea: ['Eastvale', 'Brookfield', 'Cedar Park', 'Maple Ridge', 'Old Mill District'],
  hours: [
    'Monday to Friday, 7:00am to 6:00pm',
    'Saturday, 8:00am to 2:00pm',
    'Sunday, emergency call-out only',
  ],
  services: [
    {
      name: 'Panel upgrades',
      description: '100A to 200A service upgrades, sub-panel installs, and rewiring for older homes.',
      priceNote: 'Most panel upgrades are quoted after a free remote assessment.',
    },
    {
      name: 'Lighting design and install',
      description: 'Recessed lighting, under-cabinet lighting, and fixture swaps. We handle dimmer and smart-switch setup.',
      priceNote: 'Flat-rate per room, confirmed before we start.',
    },
    {
      name: 'EV charger installation',
      description: 'Level 2 home charger installs with load balancing so you do not trip the main panel.',
      priceNote: 'Quoted on charger model and panel capacity.',
    },
    {
      name: 'Outlets, switches, and faults',
      description: 'Dead outlets, flickering switches, and fault finding. We call out the cause before fixing.',
      priceNote: 'Diagnostic fee applies and comes off the repair total if you proceed.',
    },
    {
      name: 'Emergency call-out',
      description: 'Burning smells, sparking, water near live equipment, or a panel that has tripped and will not reset.',
      priceNote: 'Emergency rate applies, quoted on the phone before we dispatch.',
    },
  ],
  faqs: [
    {
      q: 'Are you licensed and insured?',
      a: 'Yes. We carry full liability insurance and all electrical work is done by licensed, background-checked electricians. Licence details are on every estimate we hand out.',
    },
    {
      q: 'Do you give free quotes?',
      a: 'Remote assessments and panel upgrade quotes are free. Fault-finding calls carry a diagnostic fee, which comes off your repair total if you go ahead with the fix.',
    },
    {
      q: 'How quickly can you get to me?',
      a: 'Routine work is usually scheduled within three to five business days. Emergency call-outs go out as soon as a driver is free, including Sundays.',
    },
    {
      q: 'Do you cover my area?',
      a: 'We cover Eastvale, Brookfield, Cedar Park, Maple Ridge, and Old Mill District. If you are just outside that, ask and we will check.',
    },
    {
      q: 'Will you pull permits?',
      a: 'Yes. Anything that needs a permit, we pull it and schedule the inspection. You do not need to chase that yourself.',
    },
  ],
  policies: {
    emergency:
      'For burning smells, sparking, smoke, or water near live equipment, tell the visitor to leave the area and call emergency services first if there is any danger. Then offer to dispatch a call-out.',
    payment: 'A deposit is taken at booking for jobs over $500. The balance is due on completion. Card, ACH, and cash accepted.',
    licensing: 'All work is performed by licensed electricians under a state-approved contractor number.',
    guarantees: 'We guarantee our workmanship for two years. Manufacturer warranties on parts and fixtures apply separately.',
    cancellation: 'Free to reschedule with 24 hours notice. A $45 cancellation fee applies inside 24 hours.',
  },
  tone:
    'Warm, plainspoken, and calm. Short sentences. You are on a job site talking to a neighbour, not selling a car. Never pressure, never over-promise.',
  active: true,
};
