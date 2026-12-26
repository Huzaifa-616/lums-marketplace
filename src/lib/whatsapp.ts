export interface PhoneValidationResult {
  normalized: string | null;
  display: string | null;
  error: string | null;
}

/**
 * Normalizes Pakistani mobile numbers into `923XXXXXXXXX` for wa.me links.
 * Accepts: 0300-1234567, 03001234567, +92 300 1234567, 00923001234567, 923001234567, 3001234567.
 */
export function validatePakistaniWhatsApp(raw: string): PhoneValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { normalized: null, display: null, error: null };
  }

  const digits = trimmed.replace(/\D/g, '');

  let normalized: string | null = null;

  if (digits.startsWith('0092') && digits.length === 14 && digits[4] === '3') {
    normalized = digits.slice(2);
  } else if (digits.startsWith('92') && digits.length === 12 && digits[2] === '3') {
    normalized = digits;
  } else if (digits.startsWith('03') && digits.length === 11) {
    normalized = `92${digits.slice(1)}`;
  } else if (digits.startsWith('3') && digits.length === 10) {
    normalized = `92${digits}`;
  } else if (trimmed.startsWith('+') && digits.length >= 10 && digits.length <= 15) {
    // Allow valid international WhatsApp numbers if explicitly prefixed with +
    normalized = digits;
  }

  if (!normalized) {
    return {
      normalized: null,
      display: null,
      error: 'Enter a valid Pakistani WhatsApp number (e.g. 0300-1234567 or +923001234567).',
    };
  }

  const display =
    normalized.startsWith('923') && normalized.length === 12
      ? `+92 ${normalized.slice(2, 5)} ${normalized.slice(5)}`
      : `+${normalized}`;

  return { normalized, display, error: null };
}

export function buildWhatsAppUrl(
  rawNumber: string | null | undefined,
  businessName: string,
  item?: { name: string; price?: string },
): string | null {
  if (!rawNumber) return null;
  const { normalized } = validatePakistaniWhatsApp(rawNumber);
  if (!normalized) return null;

  const message = item
    ? `Salam! I found ${businessName} on the LUMS Marketplace and wanted to ask about "${item.name}"${
        item.price ? ` (${item.price})` : ''
      }. Is it available?`
    : `Salam! I found ${businessName} on the LUMS Marketplace and wanted to ask about your offerings.`;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function normalizeInstagramInput(raw: string | null | undefined): {
  url: string | null;
  handle: string | null;
} {
  if (!raw) return { url: null, handle: null };
  const trimmed = raw.trim();
  if (!trimmed) return { url: null, handle: null };

  // Extract handle from full URL or @handle
  const urlMatch = trimmed.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (urlMatch && urlMatch[1]) {
    const cleanHandle = urlMatch[1].replace(/\/$/, '');
    return {
      url: `https://instagram.com/${cleanHandle}`,
      handle: `@${cleanHandle}`,
    };
  }

  const bareHandle = trimmed.replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '');
  if (!bareHandle) return { url: null, handle: null };

  return {
    url: `https://instagram.com/${bareHandle}`,
    handle: `@${bareHandle}`,
  };
}
