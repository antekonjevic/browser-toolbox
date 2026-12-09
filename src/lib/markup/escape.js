// Escaping text for the markup that tools write.

/** Escapes text for HTML content and for double-quoted attribute values. */
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Escapes text for XML content and for attributes in either kind of quotes. */
export const escapeXml = (text) => escapeHtml(text).replace(/'/g, '&#39;')
