import type { Metadata } from 'next';
import Link from 'next/link';
import EnquiryForm from '@/components/EnquiryForm';

export const metadata: Metadata = {
  title: 'AI Chat Agent That Answers and Books | Good Influence AI',
  description:
    'A chat agent for your website that answers questions from your own information and captures enquiries at 2am. Set up in a day, maintained by you.',
  openGraph: {
    title: 'AI Chat Agent That Answers and Books | Good Influence AI',
    description:
      'Answer enquiries at 2am, capture the details, hand over a qualified lead. Set up in a day, and you edit it yourself.',
    type: 'website',
  },
};

const PROBLEMS = [
  {
    title: 'Enquiries that arrive at 9pm go to voicemail',
    body: 'Someone has a burst pipe at ten at night. They ring, you are under a sink, and the call goes unanswered. By morning they have found someone else. That enquiry cost nothing to win and everything to lose.',
  },
  {
    title: 'You pay for clicks you cannot answer',
    body: 'Advertising sends someone to your site, they ask a basic question, and there is nobody to reply until tomorrow. They leave. You still paid for the click.',
  },
  {
    title: 'You are the first responder, not the expert',
    body: 'Most enquiries are the same twelve questions: do you cover my area, what does it cost, are you insured. Answering them does not need you, and doing it badly makes you look smaller than you are.',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'You tell it about your business',
    body: 'Your services, the areas you cover, your hours, how you quote, what to say when someone has a gas leak. You edit this yourself, whenever it changes. No developer, no waiting.',
  },
  {
    n: '02',
    title: 'It goes on your website',
    body: 'One line of code, or we add it for you. It looks like part of your site rather than a bolt-on, because it is built to match.',
  },
  {
    n: '03',
    title: 'It answers, and it never guesses',
    body: 'If the answer is not in your information, it says so and offers to call you back. It will not invent a price, a licence number, or a guarantee. That is the difference between a helpfully honest agent and a liability.',
  },
  {
    n: '04',
    title: 'You get the enquiry, not just the message',
    body: 'When someone is ready, it captures their name, what they need, how urgent it is, and how to reach them. You see it in your own dashboard, with the full conversation, and you follow up.',
  },
];

const FAQS = [
  {
    q: 'Will it make up prices or pretend to be me?',
    a: 'No, and that is enforced rather than hoped for. The agent only has access to the information you give it. Anything else and it says it does not know, then offers a callback. It cannot book you in, promise a discount, or claim a qualification you have not listed.',
  },
  {
    q: 'What happens at 2am?',
    a: 'Exactly what happens at 2pm. It answers immediately, day or night, including bank holidays. If someone describes an active hazard it tells them to get to safety and contact emergency services first, then offers to get someone out.',
  },
  {
    q: 'Do I need to change my website?',
    a: 'No. It is one line of code added to any page, or we add it for you. If you would rather not touch the site at all, it can run from a separate page linked from your menu instead.',
  },
  {
    q: 'Who owns the conversations?',
    a: 'You do. Every enquiry lands in your dashboard with the full transcript, exportable as a spreadsheet. If you ever leave, you take your history with you. There is no lock-in beyond the month you are in.',
  },
  {
    q: 'What if it gets something wrong?',
    a: 'It is deliberately conservative: it only states what is in your knowledge base, and it routes anything urgent to a human. You review what it says in the dashboard, so you find out quickly if something needs tightening.',
  },
  {
    q: 'How long does it take to set up?',
    a: 'Normally a day. We need your services, your areas, your prices if you publish them, and your policy for emergencies. After that it is live, and you can edit everything yourself.',
  },
];

export default function ChatProductPage() {
  return (
    <div className="lp">
      <header className="lp-topbar">
        <Link className="brand" href="/chat">
          <span className="brand-mark" aria-hidden="true">
            GI
          </span>
          <span>
            Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
          </span>
        </Link>
        <a className="btn btn-primary" href="#enquiry">
          Get a quote
        </a>
      </header>

      <main className="lp-main">
        {/* ---------------------------------------------------------- hero */}
        <section className="lp-hero">
          <p className="lp-eyebrow">For trades, clinics and professional services</p>
          <h1>
            The enquiries you lose while you are <em>doing the job</em>
          </h1>
          <p className="lp-lede">
            A chat agent on your website that answers from your own information, captures the
            details, and hands you a proper lead. Working at 2am, bank holidays included.
          </p>
          <div className="lp-actions">
            <a className="btn btn-primary btn-lg" href="#enquiry">
              Get a quote
            </a>
            <a className="btn btn-lg" href="#how">
              See how it works
            </a>
          </div>
          <p className="lp-fineprint">
            Live in a day. You maintain it yourself. Cancel any month.
          </p>

          <div className="lp-transcript" aria-label="Example conversation">
            <div className="lp-bubble is-agent">
              Hi, I can help with that. Is it water coming from the boiler itself or a pipe
              nearby?
            </div>
            <div className="lp-bubble is-user">Pipe under the kitchen sink. It is soaking the floor.</div>
            <div className="lp-bubble is-agent">
              Shut the stopcock under the sink if you can reach it safely. I will get someone
              out. Can I take your name and a number to call you on?
            </div>
            <div className="lp-bubble is-user">Sam Okafor, (347) 555-0148.</div>
            <div className="lp-bubble is-agent">
              That is saved and someone will call you. If it is still spreading, call the office
              directly on (201) 555-0184 and say it is urgent.
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ problem */}
        <section className="lp-section" id="why">
          <h2>Where the money actually goes</h2>
          <div className="lp-cards">
            {PROBLEMS.map((p) => (
              <article className="lp-card" key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------- how */}
        <section className="lp-section lp-section-alt" id="how">
          <h2>How it works</h2>
          <ol className="lp-steps">
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="lp-step-n">{s.n}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* --------------------------------------------------- honesty */}
        <section className="lp-section">
          <div className="lp-callout">
            <h2>The bit most demos leave out</h2>
            <p>
              An assistant that guesses is worse than no assistant. If someone asks for a price
              you have not published and it invents one, you have quoted yourself into a job you
              did not agree to. So this one is built to refuse.
            </p>
            <p>
              It tells people it does not know, offers a callback, and routes anything urgent
              straight to you. Every conversation is visible to you, so nothing happens in the
              dark.
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- faq */}
        <section className="lp-section" id="faq">
          <h2>Reasonable questions</h2>
          <div className="lp-faqs">
            {FAQS.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------ enquiry */}
        <section className="lp-section lp-section-alt" id="enquiry">
          <div className="lp-enquiry-wrap">
            <div className="lp-enquiry-copy">
              <h2>Ask us what it would cost</h2>
              <p>
                Tell us what you do and where you work. We will come back with what it takes, what
                it costs, and an honest answer about whether it is worth it for you.
              </p>
              <ul className="lp-ticks">
                <li>Reply within one working day</li>
                <li>No call centres, you talk to us</li>
                <li>No card details to get a price</li>
              </ul>
            </div>
            <EnquiryForm />
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <p>
          Good Influence AI · <a href="https://goodinfluencemarketing.com">Good Influence Marketing</a>
        </p>
      </footer>
    </div>
  );
}