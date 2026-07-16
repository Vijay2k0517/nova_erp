import apiClient from "./api-client";
import {
  Company,
  Contact,
  Lead,
  Opportunity,
  Activity,
  Meeting,
  Quotation,
  Contract,
  CRMDashboardData,
} from "../types/crm";

export const crmService = {
  // === DASHBOARD STATS ===
  async getDashboardStats(): Promise<CRMDashboardData> {
    const res = await apiClient.get<CRMDashboardData>("/crm/dashboard");
    return res.data;
  },

  // === COMPANIES & CUSTOMERS ===
  async listCompanies(search?: string): Promise<Company[]> {
    const res = await apiClient.get<Company[]>("/companies", { params: { search } });
    return res.data;
  },

  async listCustomers(search?: string): Promise<Company[]> {
    const res = await apiClient.get<Company[]>("/customers", { params: { search } });
    return res.data;
  },

  async getCompanyById(id: string): Promise<Company> {
    const res = await apiClient.get<Company>(`/companies/${id}`);
    return res.data;
  },

  async createCompany(data: Partial<Company>): Promise<Company> {
    const res = await apiClient.post<Company>("/companies", data);
    return res.data;
  },

  async updateCompany(id: string, data: Partial<Company>): Promise<Company> {
    const res = await apiClient.put<Company>(`/companies/${id}`, data);
    return res.data;
  },

  async deleteCompany(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/companies/${id}`);
    return res.data;
  },

  // === CONTACTS ===
  async listContacts(params?: { company_id?: string; search?: string }): Promise<Contact[]> {
    const res = await apiClient.get<Contact[]>("/contacts", { params });
    return res.data;
  },

  async getContactById(id: string): Promise<Contact> {
    const res = await apiClient.get<Contact>(`/contacts/${id}`);
    return res.data;
  },

  async createContact(data: Partial<Contact>): Promise<Contact> {
    const res = await apiClient.post<Contact>("/contacts", data);
    return res.data;
  },

  async updateContact(id: string, data: Partial<Contact>): Promise<Contact> {
    const res = await apiClient.put<Contact>(`/contacts/${id}`, data);
    return res.data;
  },

  async deleteContact(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/contacts/${id}`);
    return res.data;
  },

  // === LEADS ===
  async listLeads(params?: { search?: string; status?: string }): Promise<Lead[]> {
    const res = await apiClient.get<Lead[]>("/leads", { params });
    return res.data;
  },

  async getLeadById(id: string): Promise<Lead> {
    const res = await apiClient.get<Lead>(`/leads/${id}`);
    return res.data;
  },

  async createLead(data: Partial<Lead>): Promise<Lead> {
    const res = await apiClient.post<Lead>("/leads", data);
    return res.data;
  },

  async updateLead(id: string, data: Partial<Lead>): Promise<Lead> {
    const res = await apiClient.put<Lead>(`/leads/${id}`, data);
    return res.data;
  },

  async deleteLead(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/leads/${id}`);
    return res.data;
  },

  // === OPPORTUNITIES ===
  async listOpportunities(params?: { search?: string; stage?: string }): Promise<Opportunity[]> {
    const res = await apiClient.get<Opportunity[]>("/opportunities", { params });
    return res.data;
  },

  async getOpportunityById(id: string): Promise<Opportunity> {
    const res = await apiClient.get<Opportunity>(`/opportunities/${id}`);
    return res.data;
  },

  async createOpportunity(data: Partial<Opportunity>): Promise<Opportunity> {
    const res = await apiClient.post<Opportunity>("/opportunities", data);
    return res.data;
  },

  async updateOpportunity(id: string, data: Partial<Opportunity>): Promise<Opportunity> {
    const res = await apiClient.put<Opportunity>(`/opportunities/${id}`, data);
    return res.data;
  },

  async deleteOpportunity(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/opportunities/${id}`);
    return res.data;
  },

  // === KANBAN PIPELINE ===
  async getPipelineKanban(): Promise<Record<string, Opportunity[]>> {
    const res = await apiClient.get<Record<string, Opportunity[]>>("/pipeline");
    return res.data;
  },

  // === ACTIVITIES ===
  async listActivities(entityType: string, entityId: string): Promise<Activity[]> {
    const res = await apiClient.get<Activity[]>("/activities", {
      params: { entity_type: entityType, entity_id: entityId },
    });
    return res.data;
  },

  async createActivity(data: Partial<Activity>): Promise<Activity> {
    const res = await apiClient.post<Activity>("/activities", data);
    return res.data;
  },

  // === MEETINGS ===
  async listMeetings(params?: { lead_id?: string; opportunity_id?: string }): Promise<Meeting[]> {
    const res = await apiClient.get<Meeting[]>("/meetings", { params });
    return res.data;
  },

  async createMeeting(data: Partial<Meeting>): Promise<Meeting> {
    const res = await apiClient.post<Meeting>("/meetings", data);
    return res.data;
  },

  async updateMeeting(id: string, data: Partial<Meeting>): Promise<Meeting> {
    const res = await apiClient.put<Meeting>(`/meetings/${id}`, data);
    return res.data;
  },

  // === QUOTATIONS ===
  async listQuotations(search?: string): Promise<Quotation[]> {
    const res = await apiClient.get<Quotation[]>("/quotations", { params: { search } });
    return res.data;
  },

  async getQuotationById(id: string): Promise<Quotation> {
    const res = await apiClient.get<Quotation>(`/quotations/${id}`);
    return res.data;
  },

  async createQuotation(data: Partial<Quotation>): Promise<Quotation> {
    const res = await apiClient.post<Quotation>("/quotations", data);
    return res.data;
  },

  async updateQuotation(id: string, data: Partial<Quotation>): Promise<Quotation> {
    const res = await apiClient.put<Quotation>(`/quotations/${id}`, data);
    return res.data;
  },

  // === CONTRACTS ===
  async listContracts(search?: string): Promise<Contract[]> {
    const res = await apiClient.get<Contract[]>("/contracts", { params: { search } });
    return res.data;
  },

  async getContractById(id: string): Promise<Contract> {
    const res = await apiClient.get<Contract>(`/contracts/${id}`);
    return res.data;
  },

  async createContract(data: Partial<Contract>): Promise<Contract> {
    const res = await apiClient.post<Contract>("/contracts", data);
    return res.data;
  },

  async updateContract(id: string, data: Partial<Contract>): Promise<Contract> {
    const res = await apiClient.put<Contract>(`/contracts/${id}`, data);
    return res.data;
  },
};
