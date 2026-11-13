import type { ClientConfig } from './types';

/**
 * Demo client used when Supabase is not configured. This is the account you
 * show prospects: a realistic local business with a knowledge base the
 * agent is allowed to answer from. It works for any trade — dentist, coach,
 * gym, tradesperson, or professional service — because everything below comes
 * from the client's own knowledge base.
 */
export const DEMO_CLIENT: ClientConfig = {
  id: 'main-street-local',
  name: 'Main Street Local',
  tagline: 'Friendly local service, booked and answered around the clock.',
  greeting:
    "Hi, I'm the Main Street Local assistant. I can answer questions about our services, availability, and hours. If you'd like to book, I can grab your details and have someone call you back.",
  phone: '(555) 014-2277',
  email: 'hello@mainstreet.example',
  serviceArea: ['Eastvale', 'Brookfield', 'Cedar Park', 'Maple Ridge', 'Old Mill District'],
  hours: [
    'Monday to Friday, 8:00am to 6:00pm',
    'Saturday, 9:00am to 2:00pm',
    'Sunday, closed',
  ],
  services: [
    {
      name: 'First consultation',
      description: 'An initial visit to talk through what you need and work out the next steps.',
      priceNote: 'Quoted after the first visit, confirmed before anything is booked.',
    },
    {
      name: 'Standard appointment',
      description: 'The regular service most clients book, scheduled at a time that works for you.',
      priceNote: 'Flat-rate per visit, confirmed before we start.',
    },
    {
      name: 'Returning client visit',
      description: 'Follow-up care for existing clients, booked around your schedule.',
      priceNote: 'Returning-client rate, confirmed before booking.',
    },
    {
      name: 'New client onboarding',
      description: 'Your first visit as a new client, including a full run-through of what we offer.',
      priceNote: 'Flat fee, confirmed before the appointment.',
    },
    {
      name: 'Urgent call-out',
      description: 'Same-day help when something cannot wait. We will triage and get someone out as soon as a slot is free.',
      priceNote: 'Urgent rate applies, quoted on the phone before we dispatch.',
    },
  ],
  faqs: [
    {
      q: 'Are you licensed and insured?',
      a: 'Yes. We carry full liability insurance and all work is done by qualified, background-checked professionals. Details are on every quote we hand out.',
    },
    {
      q: 'Do you give free quotes?',
      a: 'First consultations are free. Follow-up visits carry a fee, which comes off your total if you go ahead with the service.',
    },
    {
      q: 'How quickly can you get to me?',
      a: 'Routine visits are usually scheduled within three to five business days. Urgent call-outs go out as soon as a slot is free, including weekends.',
    },
    {
      q: 'Do you cover my area?',
      a: 'We cover Eastvale, Brookfield, Cedar Park, Maple Ridge, and Old Mill District. If you are just outside that, ask and we will check.',
    },
    {
      q: 'What do I need to bring?',
      a: 'Just yourself and any paperwork or details about what you need help with. We will handle the rest.',
    },
  ],
  policies: {
    emergency:
      'For anything involving active danger, injury, or a health emergency, tell the visitor to get to safety and contact emergency services first if there is any danger. Then offer to get someone out.',
    payment: 'A deposit is taken at booking for services over $500. The balance is due on completion. Card, ACH, and cash accepted.',
    licensing: 'All work is performed by qualified professionals under the appropriate registration for their field.',
    guarantees: 'We guarantee our work for two years. Manufacturer warranties on parts and products apply separately.',
    cancellation: 'Free to reschedule with 24 hours notice. A $45 cancellation fee applies inside 24 hours.',
  },
  tone:
    'Warm, plainspoken, and calm. Short sentences. You are talking to a neighbour, not selling a car. Never pressure, never over-promise.',
  active: true,
  theme: {
    primary: '#1d2924',
    accent: '#d7f25a',
    bg: '#f7f3ea',
    text: '#1d2924',
    surface: '#fff',
    surfaceText: '#3c4d46',
    border: '#d9d2c4',
    agentBg: '#eae4d7',
    focus: '#c4552a',
    muted: '#6c7d76',
    footText: '#8b9993',
  },
};

export const FARENIA_TRAVELS: ClientConfig = {
  id: 'farenia-travels',
  name: 'FareNia Travels',
  tagline: 'Bespoke luxury travel planning, curated for women.',
  greeting:
    'Hi there. I\'m the FareNia Travels assistant. I can help you explore curated destinations, private villas, and premium concierge services. If you\'d like a custom itinerary, I can take your details and have Jessenia call you back.',
  phone: '',
  email: 'jessenia@fareniatravels.com',
  serviceArea: ['Worldwide'],
  hours: [
    'Monday to Friday, 9:00am to 6:00pm',
    'Saturday, 10:00am to 4:00pm',
    'Sunday, by appointment',
  ],
  services: [
    {
      name: 'Custom itinerary planning',
      description: 'Bespoke travel plans built around your interests, pace, and budget.',
      priceNote: 'Quoted after your free planning session.',
    },
    {
      name: 'Private villa bookings',
      description: 'Hand-picked villas in Amalfi, Kyoto, Maldives, Marrakech, Santorini, Tulum, and more.',
      priceNote: 'Pricing varies by destination and dates.',
    },
    {
      name: 'Free planning session',
      description: 'A 30-minute consultation to discuss where you want to go and how we can get you there.',
      priceNote: 'Free.',
    },
  ],
  faqs: [
    {
      q: 'What destinations do you cover?',
      a: 'We curate trips to Amalfi, Kyoto, Maldives, Marrakech, Santorini, Tulum, and many more. If you have somewhere else in mind, ask and we will check.',
    },
    {
      q: 'Do you offer free consultations?',
      a: 'Yes. Book a free 30-minute planning session and we will talk through your trip ideas with no obligation.',
    },
    {
      q: 'Can you book private villas?',
      a: 'Yes. Private villas are a core part of what we do, from coastal retreats to mountain hideaways.',
    },
  ],
  policies: {
    payment: 'A deposit is taken at booking. The balance is due before departure. Card payments accepted.',
    cancellation: 'Cancellation terms vary by supplier. We will outline them clearly before you book.',
  },
  tone:
    'Warm, elegant, and calm. Short sentences. You are speaking with a travel advisor, not a booking engine. Never pressure, never over-promise.',
  active: true,
  portalEnabled: false,
  theme: {
    primary: '#1a2847',
    accent: '#c4788a',
    bg: '#faf6f6',
    text: '#1a2847',
    surface: '#ffffff',
    surfaceText: '#1a2847',
    border: '#e7dcdc',
    agentBg: '#eee2e2',
    focus: '#c4788a',
    muted: '#6b7280',
    footText: '#6b7280',
  },
};
