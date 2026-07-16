export interface Company {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  location?: string;
  employees?: number;
  annual_revenue?: number;
  primary_contact_id?: string;
  assigned_manager_id?: string;
  status: string;
  description?: string;
  business_category?: string;
  timezone?: string;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  full_name: string;
  designation?: string;
  department?: string;
  email?: string;
  phone?: string;
  company_id?: string;
  company_name?: string;
  linkedin?: string;
  notes?: string;
  birthday?: string;
  preferred_communication: string;
  relationship_strength: number;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  company_name?: string;
  source: string;
  status: string;
  priority: string;
  expected_revenue?: number;
  ai_score: number;
  owner_id?: string;
  owner_name?: string;
  probability: number;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  name: string;
  customer_id?: string;
  company_id?: string;
  company_name?: string;
  value: number;
  currency: string;
  probability: number;
  stage: string;
  expected_closing_date?: string;
  assigned_salesperson_id?: string;
  salesperson_name?: string;
  competitors: string[];
  notes?: string;
  attachments: string[];
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  entity_type: string;
  entity_id: string;
  activity_type: string;
  description: string;
  details?: Record<string, any>;
  created_by_name?: string;
  created_by_id: string;
  created_at: string;
}

export interface Meeting {
  id: string;
  title: string;
  start_time: string;
  duration_minutes: number;
  attendees: string[];
  notes?: string;
  outcome?: string;
  next_action?: string;
  lead_id?: string;
  opportunity_id?: string;
  company_id?: string;
  organizer_id: string;
  organizer_name: string;
  created_at: string;
}

export interface QuoteProduct {
  name: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
}

export interface Quotation {
  id: string;
  quotation_number: string;
  customer_id?: string;
  customer_name?: string;
  company_id?: string;
  company_name?: string;
  lead_id?: string;
  products: QuoteProduct[];
  discount: number;
  tax: number;
  grand_total: number;
  status: string;
  notes?: string;
  valid_until?: string;
  created_at: string;
  updated_at: string;
}

export interface Contract {
  id: string;
  contract_number: string;
  customer_id?: string;
  customer_name?: string;
  company_id?: string;
  company_name?: string;
  start_date: string;
  end_date: string;
  renewal_date?: string;
  value: number;
  status: string;
  description?: string;
  attachments: string[];
  created_at: string;
  updated_at: string;
}

export interface CRMDashboardData {
  total_customers: number;
  new_leads: number;
  pipeline_value: number;
  revenue: number;
  win_ratio: number;
  average_deal_size: number;
  meetings_count: number;
  calls_count: number;
  funnel: Array<{ stage: string; count: number; value: number }>;
  lead_sources: Array<{ source: string; count: number }>;
  revenue_trend: Array<{ month: string; revenue: number; deals: number }>;
  ai_insights: {
    health_score: number;
    next_best_actions: Array<{ title: string; description: string; associated_link: string }>;
    risk_alerts: Array<{ message: string }>;
  };
}
