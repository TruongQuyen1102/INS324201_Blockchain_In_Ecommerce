export interface ParsedChatMessage {
  orderCode: string | null;
  body: string;
}

const LEADING_ORDER_TAG_RE = /^\s*\[Order\s+#?(ORD-\d{8}-\d{3})\]\s*/i;

/**
 * Extracts a leading `[Order #ORD-YYYYMMDD-NNN]` tag from a chat message
 * so both Customer and Sales UIs can display a clean clickable Order pill.
 */
export function parseOrderTag(content: string): ParsedChatMessage {
  if (!content) return { orderCode: null, body: '' };
  const match = content.match(LEADING_ORDER_TAG_RE);
  if (!match) return { orderCode: null, body: content };
  return {
    orderCode: match[1].toUpperCase(),
    body: content.slice(match[0].length),
  };
}

/**
 * Finds the most recent order code tagged or mentioned in a list of chat messages.
 */
export function extractLatestOrderCodeFromMessages(
  messages: { content?: string | null }[]
): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const raw = messages[i]?.content || '';
    const match = raw.match(/ORD-\d{8}-\d{3}/i);
    if (match) return match[0].toUpperCase();
  }
  return null;
}

export function prependOrderTag(orderCode: string, body: string): string {
  const cleanCode = orderCode.trim().toUpperCase();
  const cleanBody = body.trim();
  if (!cleanCode) return cleanBody;
  if (LEADING_ORDER_TAG_RE.test(cleanBody)) return cleanBody;
  return cleanBody ? `[Order #${cleanCode}] ${cleanBody}` : `[Order #${cleanCode}]`;
}
