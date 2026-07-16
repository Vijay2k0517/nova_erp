"use client";

import React, { useState, useEffect } from "react";
import { crmService } from "@/services/crm-service";
import { hrService } from "@/services/hr-service";
import { Lead } from "@/types/crm";
import { Employee } from "@/types/hr";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import {
  Search,
  Plus,
  SlidersHorizontal,
  Mail,
  Phone,
  Building,
  Target,
  Sparkles,
  ArrowRight,
  X,
  User,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { motion } from "framer-motion";

export default function LeadsLogPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filtering states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  // Lead CRUD & Convert parameters
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form Fields - Lead Create
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [source, setSource] = useState("Website");
  const [priority, setPriority] = useState("Medium");
  const [expectedRevenue, setExpectedRevenue] = useState(25000);
  const [ownerId, setOwnerId] = useState("");

  // Form Fields - Convert Deal
  const [oppName, setOppName] = useState("");
  const [oppValue, setOppValue] = useState(25000);
  const [oppClosing, setOppClosing] = useState("");

  useEffect(() => {
    fetchLeads();
  }, [statusFilter, priorityFilter]);

  async function fetchLeads() {
    setLoading(true);
    setError("");
    try {
      const data = await crmService.listLeads({
        search: searchQuery || undefined,
        status: statusFilter || undefined,
      });

      // Filter priority offline for quick response
      let filtered = data;
      if (priorityFilter) {
        filtered = filtered.filter((l) => l.priority === priorityFilter);
      }
      setLeads(filtered);

      const empData = await hrService.listEmployees();
      setEmployees(empData);
    } catch (err: any) {
      setError("Failed to fetch leads records from gateway");
    } finally {
      setLoading(false);
    }
  }

  // Create Lead Submit
  async function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createLead({
        first_name: firstName,
        last_name: lastName,
        email: email || undefined,
        phone: phone || undefined,
        company_name: companyName || undefined,
        source: source,
        status: "New",
        priority: priority,
        expected_revenue: expectedRevenue,
        owner_id: ownerId || undefined,
      });
      setShowAddLeadModal(false);
      resetLeadForm();
      fetchLeads();
    } catch (err: any) {
      alert("Registration failed: " + (err?.response?.data?.detail || "Gateway error."));
    } finally {
      setSubmitLoading(false);
    }
  }

  // Update Status quick toggles
  async function updateLeadStatus(id: string, nextStatus: string) {
    try {
      await crmService.updateLead(id, { status: nextStatus });
      fetchLeads();
    } catch (err) {
      alert("Could not update status");
    }
  }

  // Convert Lead to Deal submit
  async function handleConvertSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLead) return;
    setSubmitLoading(true);
    try {
      // 1. Create company based on Lead details
      const company = await crmService.createCompany({
        name: selectedLead.company_name || `${selectedLead.first_name} Org`,
        industry: "Technology",
        status: "Active",
      });

      // 2. Create contact profile linked to Company
      const contact = await crmService.createContact({
        full_name: `${selectedLead.first_name} ${selectedLead.last_name}`,
        email: selectedLead.email || undefined,
        phone: selectedLead.phone || undefined,
        company_id: company.id,
      });

      // 3. Create active Opportunity deal linked to company & contact
      await crmService.createOpportunity({
        name: oppName,
        company_id: company.id,
        customer_id: contact.id,
        value: oppValue,
        stage: "Qualified",
        expected_closing_date: oppClosing ? new Date(oppClosing).toISOString() : undefined,
        assigned_salesperson_id: selectedLead.owner_id || undefined,
      });

      // 4. Mark Lead status as Won
      await crmService.updateLead(selectedLead.id, { status: "Won" });

      setShowConvertModal(false);
      setSelectedLead(null);
      fetchLeads();
      alert("Lead converted successfully! Check Sales Pipeline board.");
    } catch (err) {
      alert("Conversion failed. Check fields parameters.");
    } finally {
      setSubmitLoading(false);
    }
  }

  function resetLeadForm() {
    setFirstName("");
    setLastName("");
    setEmail("");
    setPhone("");
    setCompanyName("");
    setSource("Website");
    setPriority("Medium");
    setExpectedRevenue(25000);
    setOwnerId("");
  }

  const getPriorityColor = (p: string) => {
    switch (p) {
      case "High":
        return "bg-destructive/10 text-destructive border-destructive/20";
      case "Medium":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500 bg-emerald-500/10";
    if (score >= 50) return "text-amber-500 bg-amber-500/10";
    return "text-destructive bg-destructive/10";
  };

  return (
    <div className="space-y-6 text-left py-2 relative">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4 select-none">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Leads Log Workspace
            <Target className="h-6 w-6 text-primary shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track business inquiries, qualification parameters, and telemetry AI scoring mechanisms.
          </p>
        </div>
        <Button
          onClick={() => {
            resetLeadForm();
            setShowAddLeadModal(true);
          }}
          size="sm"
          className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
        >
          <Plus className="h-4 w-4" /> Add Lead
        </Button>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="flex flex-col sm:flex-row md:items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-3 w-full sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads company or name..."
              className="pl-9 h-9 text-xs"
              onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
            />
          </div>
          <Button onClick={fetchLeads} variant="secondary" className="h-9 text-xs font-semibold shrink-0">
            Find
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs h-9 bg-muted border border-border rounded-md px-2.5"
          >
            <option value="">All Statuses</option>
            <option value="New">New</option>
            <option value="Qualified">Qualified</option>
            <option value="Contacted">Contacted</option>
            <option value="Proposal Sent">Proposal Sent</option>
            <option value="Negotiation">Negotiation</option>
            <option value="Won">Won</option>
            <option value="Lost">Lost</option>
            <option value="Cold">Cold</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs h-9 bg-muted border border-border rounded-md px-2.5"
          >
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      {/* DATA DISPLAY LOGS */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <Loader className="h-8 w-8 text-primary animate-spin" />
        </div>
      ) : leads.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground select-none">No active leads found.</Card>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden bg-card select-none">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-muted/50 border-b border-border text-muted-foreground uppercase font-bold text-[10px] tracking-wider">
                <th className="p-4">Lead Contacts</th>
                <th className="p-4">Organization Name</th>
                <th className="p-4">AI Score</th>
                <th className="p-4">Est. Revenue</th>
                <th className="p-4">Source</th>
                <th className="p-4">Priority & status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-muted/10 transition-colors">
                  <td className="p-4">
                    <div className="text-left font-bold text-foreground">
                      {l.first_name} {l.last_name}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground text-[10px] mt-0.5">
                      <span className="flex items-center gap-0.5 leading-none"><Mail className="h-2.5 w-2.5" /> {l.email || "N/A"}</span>
                    </div>
                  </td>
                  <td className="p-4 font-semibold">
                    <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5 text-primary" /> {l.company_name || "Self-employed"}</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${getScoreColor(l.ai_score)}`}>
                      {l.ai_score}/100
                    </span>
                  </td>
                  <td className="p-4 font-bold text-emerald-600">
                    {l.expected_revenue
                      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(l.expected_revenue)
                      : "$0"}
                  </td>
                  <td className="p-4">{l.source}</td>
                  <td className="p-4 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className={`font-semibold text-[9px] uppercase px-1.5 py-0.5 ${getPriorityColor(l.priority)}`}>
                        {l.priority}
                      </Badge>
                      <Badge variant="secondary" className="font-bold text-[9px]">{l.status}</Badge>
                    </div>
                  </td>
                  <td className="p-4 Actions text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <select
                        value={l.status}
                        onChange={(e) => updateLeadStatus(l.id, e.target.value)}
                        className="bg-muted text-[10px] font-semibold h-7 border border-border rounded px-1.5 max-w-[100px]"
                      >
                        <option value="New">New</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Proposal Sent">Proposal</option>
                        <option value="Won">Won</option>
                        <option value="Lost">Lost</option>
                        <option value="Cold">Cold</option>
                      </select>

                      {l.status !== "Won" && (
                        <Button
                          onClick={() => {
                            setSelectedLead(l);
                            setOppName(`Deal - ${l.company_name || l.last_name}`);
                            setOppValue(l.expected_revenue || 25000);
                            setShowConvertModal(true);
                          }}
                          size="sm"
                          className="h-7 text-[10px] font-bold gap-1 bg-primary text-white hover:bg-primary/95 px-2.5"
                        >
                          Convert <ArrowRight className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* --- ADD NEW LEAD MODAL --- */}
      {showAddLeadModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 select-none">
          <Card className="bg-card w-full max-w-lg p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowAddLeadModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Add Account Inquiry Lead <Plus className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddLead} className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g. Richard" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g. Hendricks" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Corporate Email</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. richard@piedpiper.com" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Number</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +1 555-019-204" className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Company / Organization name</label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Pied Piper Inc" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Lead Source Channel</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="Website">Website</option>
                  <option value="Referral">Referral</option>
                  <option value="Email">Email</option>
                  <option value="Phone">Phone</option>
                  <option value="Campaign">Campaign</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Deal Priority Level</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expected Deal Value ($)</label>
                <Input type="number" value={expectedRevenue} onChange={(e) => setExpectedRevenue(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Sales Owner Assigned</label>
                <select
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Account Owner</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddLeadModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Submitting..." : "Generate Lead"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* --- CONVERT LEAD TO OPPORTUNITY DIALOG --- */}
      {showConvertModal && selectedLead && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 select-none">
          <Card className="bg-card w-full max-w-md p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowConvertModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4 text-indigo-700">
              Convert Lead to Sales Pipeline Deal <Sparkles className="h-4.5 w-4.5 animate-pulse text-indigo-700" />
            </h3>

            <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg mb-4 text-[11px] text-indigo-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-indigo-700 mt-0.5" />
              <div>
                This action creates an Account profile for <b>{selectedLead.company_name || `${selectedLead.first_name} Org`}</b>,
                maps contact link details for <b>{selectedLead.first_name} {selectedLead.last_name}</b>, and generates a new opportunity in the pipeline stage.
              </div>
            </div>

            <form onSubmit={handleConvertSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Opportunity Deal Name</label>
                <Input required value={oppName} onChange={(e) => setOppName(e.target.value)} placeholder="e.g. Pied Piper ERP expansion" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Contract Deal Value ($)</label>
                <Input type="number" required value={oppValue} onChange={(e) => setOppValue(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expected Closing Date</label>
                <Input type="date" required value={oppClosing} onChange={(e) => setOppClosing(e.target.value)} className="text-xs h-9" />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => setShowConvertModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Converting..." : "Complete Conversion"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
