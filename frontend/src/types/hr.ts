export interface Experience {
  company: string;
  designation: string;
  duration_months: number;
}

export interface Education {
  institution: string;
  degree: string;
  year: number;
}

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface DocumentAttachment {
  name: string;
  url: string;
  uploaded_at: string;
}

export interface Employee {
  id: string; // Maps to Mongo _id string
  email: string;
  first_name: string;
  last_name: string;
  role: 'Admin' | 'HR' | 'Manager' | 'Employee';
  department: string;
  is_active: boolean;
  designation?: string;
  phone?: string;
  joining_date?: string;
  employee_status?: 'Full-Time' | 'Part-Time' | 'Contractor' | 'On-Leave' | 'Terminated';
  manager_id?: string;
  skills?: string[];
  experience?: Experience[];
  education?: Education[];
  emergency_contact?: EmergencyContact;
  documents?: DocumentAttachment[];
  salary?: number; // Guarded!
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  manager_id?: string;
  manager_name?: string;
  employee_count: number;
  attendance_rate: number;
  description?: string;
  status: 'Active' | 'Inactive';
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  user_id: string;
  employee_name?: string;
  department?: string;
  date: string; // YYYY-MM-DD
  clock_in: string;
  clock_out?: string;
  working_hours: number;
  break_time: number;
  status: 'Present' | 'Late' | 'Half-Day' | 'Absent' | 'On-Leave';
}

export interface AttendanceTodayStatus {
  is_clocked_in: boolean;
  clock_in_time?: string;
  clock_out_time?: string;
  working_hours: number;
  status: string;
}

export interface AttendanceStatsSummary {
  total_headcount: number;
  clocked_in_count: number;
  late_arrivals_count: number;
  on_leave_count: number;
  attendance_rate: number;
  weekly_chart_rates: Array<{ date: string; rate: number }>;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  employee_name?: string;
  department?: string;
  leave_type: 'Annual' | 'Casual' | 'Medical' | 'Work-From-Home' | 'Maternity' | 'Emergency';
  start_date: string;
  end_date: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  approved_by?: string;
  approved_at?: string;
  created_at: string;
}

export interface LeaveBalanceResponse {
  allotted: Record<string, number>;
  used: Record<string, number>;
  balances: Record<string, number>;
}

export interface OrgNode {
  id: string;
  name: string;
  role: string;
  designation: string;
  department: string;
  email: string;
  children: OrgNode[];
}
