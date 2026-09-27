import { NextResponse, type NextRequest } from 'next/server';
import { Resend } from 'resend';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Sends the client their sign-in link.
 *
 * Returns a boolean rather than throwing, because a mail failure must never
 * surface as an error the visitor can act on. A failed send means they simply
 * never receive the link, and can try the password route instead.
 */
export async function sendMagicLinkEmail({
  to,
  clientName,
  link,
  ttlMinutes,
}: {
  to: string;
  clientName: string;
  link: string;
  ttlMinutes: number;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.LEADS_FROM_EMAIL;

  if (!apiKey || !from) {
    console.info(
      `[magic-link] email not configured. Link for ${to} (${clientName}):\n${link}`,
    );
    return false;
  }

  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      from,
      to,
      subject: `Your sign-in link for ${clientName}`,
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;color:#1d2924">
          <h1 style="font-size:22px;letter-spacing:-.02em">Your leads are waiting</h1>
          <p style="font-size:15px;line-height:1.6;color:#4a5b54;margin:0 0 24px">
            Use the button below to sign in and see what your website assistant has captured.
            No password needed.
          </p>
          <p style="margin:0 0 24px">
            <a href="${escapeHtml(link)}"
               style="display:inline-block;background:#1d2924;color:#f6f2e9;padding:14px 22px;border-radius:6px;text-decoration:none;font-weight:700">
              Sign in to my leads
            </a>
          </p>
          <p style="font-size:13px;color:#6b7a74;margin:0 0 6px">
            This link works once and expires in ${ttlMinutes} minutes.
          </p>
          <p style="font-size:13px;color:#6b7a74;margin:0 0 24px">
            If the button does not work, paste this into your browser:
            <br />
            <span style="color:#8b9993;word-break:break-all">${escapeHtml(link)}</span>
          </p>
          <p style="font-size:12px;color:#8b9993;border-top:1px solid #e3ded3;padding-top:16px">
            Sent by Good Influence Marketing on behalf of ${escapeHtml(clientName)}.
            If you were not expecting this, you can ignore it.
          </p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error('[magic-link] send failed', err);
    return false;
  }
}
