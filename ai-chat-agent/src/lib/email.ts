import { Resend } from 'resend';
import type { ClientConfig, Lead, Prospect } from './types';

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
export async function sendLeadNotification(lead: Lead, client: ClientConfig): Promise<string | undefined> {
  const apiKey = process.env.RESEND_API_KEY;
  // The client's own notification email wins; LEADS_TO_EMAIL is the agency fallback.
  const to = client.email?.trim() || process.env.LEADS_TO_EMAIL;

  if (!apiKey || !to) {
    console.info(
      `[lead:${lead.id}] not emailed (${!apiKey ? 'no RESEND_API_KEY' : 'no recipient'}): ${lead.urgency.toUpperCase()} ${lead.name} (${lead.phone ?? lead.email}) - ${lead.serviceNeeded}`,
    );
    return undefined;
  }

  const resend = new Resend(apiKey);
  const from = process.env.LEADS_FROM_EMAIL || 'leads@goodinfluence.com';
  // Emails to the client open their own portal; agency copies open the console on this client.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const toClient = Boolean(client.email?.trim()) && client.portalEnabled;
  const openUrl = toClient
    ? `${appUrl}/c/${encodeURIComponent(client.id)}`
    : `${appUrl}/?client=${encodeURIComponent(client.id)}`;
  const openLabel = toClient ? 'Open your leads' : 'Open dashboard';
  const transcriptHtml = lead.transcript
    .map(
      (m) =>
        `<p style="margin:0 0 8px"><strong style="text-transform:capitalize">${m.role === 'user' ? 'Visitor' : 'Agent'}:</strong> ${escapeHtml(m.content)}</p>`,
    )
    .join('');

  // Resend reports failures (unverified sender domain, bad address) in the
  // result instead of throwing, so surface them or they vanish silently.
  const { error } = await resend.emails.send({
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

        ${transcriptHtml ? `<h2 style="font-size:15px;margin:0 0 10px">Conversation</h2>
        <div style="background:#f6f2e9;border-radius:10px;padding:16px;font-size:14px;line-height:1.6">${transcriptHtml}</div>` : ''}

        <p style="margin-top:28px"><a href="${openUrl}" style="display:inline-block;background:#1d2924;color:#f6f2e9;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:700">${openLabel}</a></p>
      </div>
    `,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
  return to;
}

/**
 * Emails a sales enquiry from a public page.
 *
 * Separate from sendLeadNotification because a prospect has no client yet, so
 * there is no client to send to and no dashboard to link. Goes to
 * LEADS_TO_EMAIL, falling back to the agency address.
 */
export async function notifyProspect(prospect: Prospect): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEADS_TO_EMAIL || 'info@goodinfluencemarketing.com';

  if (!apiKey) {
    console.info(
      `[prospect:${prospect.id}] ${prospect.name}${prospect.business ? ` (${prospect.business})` : ''} - ${prospect.phone ?? prospect.email} - ${prospect.area ?? 'area not given'}`,
    );
    return;
  }

  const resend = new Resend(apiKey);
  const from = process.env.LEADS_FROM_EMAIL || 'leads@goodinfluence.com';

  const { error } = await resend.emails.send({
    from,
    to,
    subject: `Website enquiry | ${prospect.name}${prospect.business ? ` | ${prospect.business}` : ''}`,
    html: `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:620px;margin:0 auto;color:#1d2924">
        <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#c4552a">New enquiry from ${escapeHtml(prospect.source)}</p>
        <h1 style="font-size:26px;margin:8px 0 4px">${escapeHtml(prospect.name)}</h1>
        ${prospect.business ? `<p style="margin:0 0 20px;color:#4a5b54">${escapeHtml(prospect.business)}</p>` : '<div style="height:20px"></div>'}

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Phone</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${prospect.phone ? `<a href="tel:${prospect.phone.replace(/[^\d+]/g, '')}">${escapeHtml(prospect.phone)}</a>` : 'not given'}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Email</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${prospect.email ? `<a href="mailto:${escapeHtml(prospect.email)}">${escapeHtml(prospect.email)}</a>` : 'not given'}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e3ded3;color:#6b7a74">Area</td><td style="padding:8px 0;border-top:1px solid #e3ded3">${escapeHtml(prospect.area ?? 'not given')}</td></tr>
        </table>

        ${prospect.message ? `<h2 style="font-size:15px;margin:0 0 10px">What they said</h2><div style="background:#f6f2e9;border-radius:10px;padding:16px;font-size:14px;line-height:1.6">${escapeHtml(prospect.message)}</div>` : ''}
      </div>
    `,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
