import { Resend } from 'resend';
import type { ClientConfig, Lead } from './types';

const URGENCY_LABEL: Record<Lead['urgency'], string> = {
  emergency: 'EMERGENCY - call them now',
  soon: 'Wants service within days',
  planning: 'Researching / planning ahead',
};

/**
 * Sends the owner an email the moment a lead is captured. This is the handoff,
 * so failure here must never break the visitor-facing flow: the route handler
 * treats email as best-effort and still returns a successful chat response.
 */
export async function sendLeadNotification(lead: Lead, client: ClientConfig): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEADS_TO_EMAIL || client.email;

  if (!apiKey) {
    console.info(
      `[lead:${lead.id}] ${lead.urgency.toUpperCase()} ${lead.name} (${lead.phone ?? lead.email}) - ${lead.serviceNeeded}`,
    );
    return;
  }

  const resend = new Resend(apiKey);
  const from = process.env.LEADS_FROM_EMAIL || 'leads@goodinfluence.com';
  const transcriptHtml = lead.transcript
    .map(
      (m) =>
        `<p style="margin:0 0 8px"><strong style="text-transform:capitalize">${m.role === 'user' ? 'Visitor' : 'Agent'}:</strong> ${escapeHtml(m.content)}</p>`,
    )
    .join('');

  await resend.emails.send({
    from,
    to,
    subject: `${URGENCY_LABEL[lead.urgency]} | ${lead.name} | ${client.name}`,
    html: `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:620px;margin:0 auto;color:#1d2924">
        <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#c4552a">New lead for ${escapeHtml(client.name)}</p>
        <h1 style="font-size:26px;margin:8px 0 4px">${escapeHtml(lead.name)}</h1>
        <p style="margin:0 0 20px;color:#4a5b54">${escapeHtml(lead.serviceNeeded)}</p>

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Urgency</td><td style="padding:8px 0;border-top:1px solid #e3ded3;font-weight:700">${URGENCY_LABEL[lead.urgency]}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Phone</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${lead.phone ? `<a href="tel:${lead.phone.replace(/[^\d+]/g, '')}">${escapeHtml(lead.phone)}</a>` : 'not given'}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Email</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${lead.email ? `<a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a>` : 'not given'}</td></tr>
          ${lead.notes ? `<tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Notes</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${escapeHtml(lead.notes)}</td></tr>` : ''}
        </table>

        <h2 style="font-size:15px;margin:0 0 10px">Conversation</h2>
        <div style="background:#f6f2e9;border-radius:10px;padding:16px;font-size:14px;line-height:1.6">${transcriptHtml}</div>

        <p style="margin-top:28px"><a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" style="display:inline-block;background:#1d2924;color:#f6f2e9;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:700">Open dashboard</a></p>
      </div>
    `,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
