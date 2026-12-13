import { apiClient } from './client';

// One trial WhatsApp message to a number the user types, so a template can be checked before the
// automatic sending is switched on. It never goes to the party itself.
export type WhatsAppTestKind = 'INVOICE' | 'JOBWORK_STATEMENT' | 'FORGING_STATEMENT';

const LAST_NUMBER_KEY = 'whatsappTestNumber';

/** Asks for the number, sends the test and tells the user what happened. */
export const sendWhatsAppTest = async (
  kind: WhatsAppTestKind,
  target: { invoiceId?: number; name?: string },
): Promise<void> => {
  const toNumber = window.prompt(
    'Send a test WhatsApp message to which number? It goes only to this number, not to the party.',
    localStorage.getItem(LAST_NUMBER_KEY) || '',
  );
  if (!toNumber || !toNumber.trim()) return;
  localStorage.setItem(LAST_NUMBER_KEY, toNumber.trim());
  try {
    const { data } = await apiClient.post<{ sent: boolean; message: string }>('/api/v1/whatsapp/test', {
      kind,
      ...target,
      toNumber: toNumber.trim(),
    });
    alert(data.sent ? `Test sent to ${toNumber.trim()}. Check WhatsApp on that phone.` : `Test not sent: ${data.message}`);
  } catch {
    alert('Test not sent. Only an admin or owner can send a test.');
  }
};
