import { buildPleadingPdf, todayLongForm, type CaseCaption, type FactEntry } from './pleading';

/**
 * Renders the WATERMARKED preview only.
 *
 * The clean, filable PDF is produced by the server at /api/packet/pdf against a
 * signed entitlement token. Keeping the un-watermarked path out of the bundle is
 * the whole point: a paywall the browser can flip is not a paywall.
 */
export async function generateDraftPleading(
  caption: CaseCaption,
  facts: FactEntry[],
): Promise<Uint8Array> {
  return buildPleadingPdf(caption, facts, {
    watermark: true,
    signedOn: todayLongForm(),
  });
}

/** Fetches the clean packet from the server. Throws if the token is not valid. */
export async function fetchPaidPacket(
  token: string,
  caption: CaseCaption,
  facts: FactEntry[],
): Promise<Blob> {
  const res = await fetch('/api/packet/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, caption, facts }),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.error || 'Could not download the packet.');
  }
  return res.blob();
}
