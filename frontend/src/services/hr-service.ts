import apiClient from './api-client';
import { 
  Employee, 
  Department, 
  AttendanceRecord, 
  AttendanceTodayStatus, 
  AttendanceStatsSummary,
  LeaveRequest, 
  LeaveBalanceResponse, 
  OrgNode 
} from '../types/hr';

export const hrService = {
  // === EMPLOYEES CRUD ===
  async listEmployees(params?: {
    search?: string;
    department?: string;
    status_filter?: string;
    role?: string;
    page?: number;
    limit?: number;
  }): Promise<Employee[]> {
    const res = await apiClient.get<Employee[]>('/employees', { params });
    return res.data;
  },

  async getEmployeeById(id: string): Promise<Employee> {
    const res = await apiClient.get<Employee>(`/employees/${id}`);
    return res.data;
  },

  async createEmployee(data: Partial<Employee> & { password?: string }): Promise<Employee> {
    const res = await apiClient.post<Employee>('/employees', data);
    return res.data;
  },

  async updateEmployee(id: string, data: Partial<Employee>): Promise<Employee> {
    const res = await apiClient.put<Employee>(`/employees/${id}`, data);
    return res.data;
  },

  async deleteEmployee(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/employees/${id}`);
    return res.data;
  },

  async uploadEmployeeDocument(id: string, file: File): Promise<{ name: string; url: string; uploaded_at: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<{ name: string; url: string; uploaded_at: string }>(
      `/employees/${id}/upload`, 
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      }
    );
    return res.data;
  },

  // === DEPARTMENTS ===
  async listDepartments(): Promise<Department[]> {
    const res = await apiClient.get<Department[]>('/departments');
    return res.data;
  },

  async createDepartment(data: Partial<Department>): Promise<Department> {
    const res = await apiClient.post<Department>('/departments', data);
    return res.data;
  },

  async updateDepartment(id: string, data: Partial<Department>): Promise<Department> {
    const res = await apiClient.put<Department>(`/departments/${id}`, data);
    return res.data;
  },

  // === ATTENDANCE ===
  async checkTodayStatus(): Promise<AttendanceTodayStatus> {
    const res = await apiClient.get<AttendanceTodayStatus>('/attendance/me/status');
    return res.data;
  },

  async clockIn(): Promise<AttendanceRecord> {
    const res = await apiClient.post<AttendanceRecord>('/attendance/clock-in');
    return res.data;
  },

  async clockOut(breakTime: number = 15): Promise<AttendanceRecord> {
    const res = await apiClient.post<AttendanceRecord>('/attendance/clock-out', null, {
      params: { break_time: breakTime }
    });
    return res.data;
  },

  async getAttendanceStats(): Promise<AttendanceStatsSummary> {
    const res = await apiClient.get<AttendanceStatsSummary>('/attendance/stats');
    return res.data;
  },

  async getAttendanceHistory(params?: {
    employee_id?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<AttendanceRecord[]> {
    const res = await apiClient.get<AttendanceRecord[]>('/attendance/history', { params });
    return res.data;
  },

  // === LEAVES ===
  async getMyLeaves(): Promise<LeaveRequest[]> {
    const res = await apiClient.get<LeaveRequest[]>('/leaves/me');
    return res.data;
  },

  async getMyBalances(): Promise<LeaveBalanceResponse> {
    const res = await apiClient.get<LeaveBalanceResponse>('/leaves/me/balances');
    return res.data;
  },

  async requestLeave(data: {
    leave_type: string;
    start_date: string;
    end_date: string;
    reason: string;
  }): Promise<LeaveRequest> {
    const res = await apiClient.post<LeaveRequest>('/leaves', data);
    return res.data;
  },

  async listAllLeaves(params?: { status_filter?: string; department?: string }): Promise<LeaveRequest[]> {
    const res = await apiClient.get<LeaveRequest[]>('/leaves', { params });
    return res.data;
  },

  async approveLeave(request_id: string): Promise<LeaveRequest> {
    const res = await apiClient.post<LeaveRequest>(`/leaves/${request_id}/approve`);
    return res.data;
  },

  async rejectLeave(request_id: string): Promise<LeaveRequest> {
    const res = await apiClient.post<LeaveRequest>(`/leaves/${request_id}/reject`);
    return res.data;
  },

  // === ORG CHART ===
  async getOrgChart(): Promise<OrgNode[]> {
    const res = await apiClient.get<OrgNode[]>('/org-chart');
    return res.data;
  }
};
