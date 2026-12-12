import { apiClient } from './client';
import type {
  DeleteImpact,
  Subcontracting,
  SubOrderRequest,
  SubReturnRequest,
  SubSendRequest,
  SubRejectionRequest,
  SubRejectionEntryRequest,
  SubRejectionHistory,
  PaginatedResult,
  SubcontractingBySubcontractInfo,
  SubcontractingBySubcontractList,
  Contractor,
  SubItem,
} from '../types';
import { SubcontractingStatus } from '../types';

export const subcontractingApi = {
  // Get all contractors
  getContractorList: async (): Promise<Contractor[]> => {
    const response = await apiClient.get<Contractor[]>('/api/v1/contractor');
    return response.data;
  },

  // Add new contractor
  addContractor: async (name: string): Promise<Contractor> => {
    const response = await apiClient.post<Contractor>('/api/v1/contractor', { name });
    return response.data;
  },

  // Get all subitems
  getSubItemList: async (): Promise<SubItem[]> => {
    const response = await apiClient.get<SubItem[]>('/api/v1/subitem');
    return response.data;
  },

  // Add new subitem
  addSubItem: async (name: string): Promise<SubItem> => {
    const response = await apiClient.post<SubItem>('/api/v1/subitem', { name });
    return response.data;
  },

  // Create new subcontracting order
  addSubcontracting: async (data: SubOrderRequest): Promise<Subcontracting> => {
    const response = await apiClient.post<Subcontracting>('/api/v1/subcontracting', data);
    return response.data;
  },

  // Get all subcontracting orders with pagination
  getSubcontractingList: async (params: {
    page?: number;
    size?: number;
    status?: SubcontractingStatus;
    search?: string;
  }): Promise<PaginatedResult<Subcontracting>> => {
    const response = await apiClient.get<PaginatedResult<Subcontracting>>('/api/v1/subcontracting', {
      params,
    });
    return response.data;
  },

  // Get subcontracting order by ID
  getSubcontractingById: async (id: number): Promise<Subcontracting> => {
    const response = await apiClient.get<Subcontracting>(`/api/v1/subcontracting/${id}`);
    return response.data;
  },

  // Update subcontracting order
  updateSubcontracting: async (id: number, data: SubOrderRequest): Promise<Subcontracting> => {
    const response = await apiClient.put<Subcontracting>(`/api/v1/subcontracting/${id}`, data);
    return response.data;
  },

  // Delete subcontracting order
  deleteSubcontracting: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/v1/subcontracting/${id}`);
  },

  // Preview what deleting a subcontracting order removes (crome records + stock)
  getDeleteImpact: async (id: number): Promise<DeleteImpact> => {
    const response = await apiClient.get<DeleteImpact>(`/api/v1/subcontracting/${id}/delete-impact`);
    return response.data;
  },

  // Return subcontracting record
  returnSubcontracting: async (id: number, data: SubReturnRequest): Promise<Subcontracting> => {
    const response = await apiClient.post<Subcontracting>(
      `/api/v1/subcontracting/${id}/return`,
      data
    );
    return response.data;
  },

  // Edit one return of a job work
  updateReturn: async (id: number, returnId: number, data: SubReturnRequest): Promise<Subcontracting> => {
    const response = await apiClient.put<Subcontracting>(`/api/v1/subcontracting/${id}/return/${returnId}`, data);
    return response.data;
  },

  // Delete one return of a job work (not allowed once sent to crome)
  deleteReturn: async (id: number, returnId: number): Promise<Subcontracting> => {
    const response = await apiClient.delete<Subcontracting>(`/api/v1/subcontracting/${id}/return/${returnId}`);
    return response.data;
  },

  // Edit one send (lot of stock sent) of a job work
  updateSend: async (id: number, sendId: number, data: SubSendRequest): Promise<Subcontracting> => {
    const response = await apiClient.put<Subcontracting>(`/api/v1/subcontracting/${id}/send/${sendId}`, data);
    return response.data;
  },

  // Delete one send of a job work (a job work keeps at least one)
  deleteSend: async (id: number, sendId: number): Promise<Subcontracting> => {
    const response = await apiClient.delete<Subcontracting>(`/api/v1/subcontracting/${id}/send/${sendId}`);
    return response.data;
  },

  // Set the job work's rejection rate by hand (null = back to the market price)
  updateRejection: async (id: number, data: SubRejectionRequest): Promise<Subcontracting> => {
    const response = await apiClient.put<Subcontracting>(`/api/v1/subcontracting/${id}/rejection`, data);
    return response.data;
  },

  // Add a dated rejection that is not part of a return
  addRejectionEntry: async (id: number, data: SubRejectionEntryRequest): Promise<Subcontracting> => {
    const response = await apiClient.post<Subcontracting>(`/api/v1/subcontracting/${id}/rejections`, data);
    return response.data;
  },

  updateRejectionEntry: async (id: number, rejectionId: number, data: SubRejectionEntryRequest): Promise<Subcontracting> => {
    const response = await apiClient.put<Subcontracting>(`/api/v1/subcontracting/${id}/rejections/${rejectionId}`, data);
    return response.data;
  },

  deleteRejectionEntry: async (id: number, rejectionId: number): Promise<Subcontracting> => {
    const response = await apiClient.delete<Subcontracting>(`/api/v1/subcontracting/${id}/rejections/${rejectionId}`);
    return response.data;
  },

  // Every change made to the job work's rejection, newest first
  getRejectionHistory: async (id: number): Promise<SubRejectionHistory[]> => {
    const response = await apiClient.get<SubRejectionHistory[]>(`/api/v1/subcontracting/${id}/rejection-history`);
    return response.data;
  },

  // Update subcontracting status
  updateSubcontractingStatus: async (id: number, status: SubcontractingStatus): Promise<void> => {
    await apiClient.patch(`/api/v1/subcontracting/${id}/status`, { status });
  },

  // Get all subcontractors list (for Subcontract page)
  getSubcontractingListBySubcontract: async (search?: string): Promise<SubcontractingBySubcontractInfo[]> => {
    const response = await apiClient.get<SubcontractingBySubcontractInfo[]>(
      '/api/v1/subcontracting/getBySubcontract',
      { params: search ? { search } : {} }
    );
    return response.data;
  },

  // Get subcontract details by contractor name with date range
  getSubcontractByCustomerName: async (
    contractorName: string,
    startDate: string,
    endDate: string
  ): Promise<SubcontractingBySubcontractList> => {
    const response = await apiClient.get<SubcontractingBySubcontractList>(
      `/api/v1/subcontracting/getBySubcontract/${encodeURIComponent(contractorName)}`,
      { params: { startDate, endDate } }
    );
    return response.data;
  },

  // Download subcontract PDF by contractor name
  getSubcontractByCustomerNamePdf: async (
    contractorName: string,
    startDate: string,
    endDate: string
  ): Promise<Blob> => {
    const response = await apiClient.get(
      `/api/v1/subcontracting/getBySubcontract/${encodeURIComponent(contractorName)}/pdf`,
      {
        params: { startDate, endDate },
        responseType: 'blob',
      }
    );
    return response.data;
  },
};
