import { apiClient } from './client';

// Who the monthly WhatsApp statements go to: job work contractors and forging parties.
// A blank number means no statement is sent to that one.
export type WhatsAppNumberKind = 'contractor' | 'forging';

export interface WhatsAppNumberRow {
  id: number;
  name: string;
  whatsappNo: string;
}

export const whatsappNumbersApi = {
  list: async (kind: WhatsAppNumberKind): Promise<WhatsAppNumberRow[]> => {
    if (kind === 'contractor') {
      const { data } = await apiClient.get<Array<{ contractorId: number; name: string; whatsappNo?: string | null }>>(
        '/api/v1/contractor',
      );
      return (data || []).map((c) => ({ id: c.contractorId, name: c.name, whatsappNo: c.whatsappNo || '' }));
    }
    const { data } = await apiClient.get<Array<{ partyId: number; partyName: string; whatsappNo?: string | null }>>(
      '/api/v1/forging-parties',
    );
    return (data || []).map((p) => ({ id: p.partyId, name: p.partyName, whatsappNo: p.whatsappNo || '' }));
  },

  save: async (kind: WhatsAppNumberKind, row: WhatsAppNumberRow): Promise<void> => {
    const whatsappNo = row.whatsappNo.trim() || null;
    if (kind === 'contractor') {
      await apiClient.put(`/api/v1/contractor/${row.id}`, { name: row.name, whatsappNo });
    } else {
      await apiClient.put(`/api/v1/forging-parties/${row.id}`, { partyName: row.name, whatsappNo });
    }
  },
};
