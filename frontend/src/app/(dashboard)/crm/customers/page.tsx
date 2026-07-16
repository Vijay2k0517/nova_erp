"use client";

import React, { useState, useEffect } from "react";
import { crmService } from "@/services/crm-service";
import { hrService } from "@/services/hr-service";
import { Company, Contact, Activity } from "@/types/crm";
import { Employee } from "@/types/hr";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Loader } from "@/components/ui/loader";
import {
  Search,
  Plus,
  Download,
  Building,
  User,
  Phone,
  Mail,
  Grid,
  List as ListIcon,
  X,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Calendar,
  Compass,
  Star,
  Activity as ActivityIcon,
  Globe,
  MapPin,
  Clock,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const INDUSTRIES = ["Technology", "Logistics", "Manufacturing", "Finance", "Healthcare", "Aerospace", "Energy", "Retail", "Pharmaceuticals", "Automotive"];
const CATEGORIES = ["Enterprise", "Mid-Market", "SME", "Government", "Strategic"];
const DEPARTMENTS = ["Executive", "Engineering", "Purchasing", "Operations", "Product Management", "Legal", "Finance"];

export default function CustomerBookPage() {
  const [activeTab, setActiveTab] = useState<"companies" | "contacts">("companies");
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");

  // Companies / contacts list state
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Selected Detail Drawer state
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyContacts, setCompanyContacts] = useState<Contact[]>([]);
  const [companyActivities, setCompanyActivities] = useState<Activity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);

  // Modal Actions states
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form Fields - Company
  const [companyName, setCompanyName] = useState("");
  const [companyIndustry, setCompanyIndustry] = useState("Technology");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [companyLocation, setCompanyLocation] = useState("");
  const [companyEmployees, setCompanyEmployees] = useState(50);
  const [companyRevenue, setCompanyRevenue] = useState(1000000);
  const [companyCategory, setCompanyCategory] = useState("Enterprise");
  const [companyManager, setCompanyManager] = useState("");

  // Form Fields - Contact
  const [contactName, setContactName] = useState("");
  const [contactDesignation, setContactDesignation] = useState("");
  const [contactDepartment, setContactDepartment] = useState("Engineering");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactCompanyId, setContactCompanyId] = useState("");
  const [contactComm, setContactComm] = useState("Email");
  const [contactStrength, setContactStrength] = useState(3);
  const [contactNotes, setContactNotes] = useState("");

  // Quick activity log form
  const [activityType, setActivityType] = useState("Call");
  const [activityDesc, setActivityDesc] = useState("");

  useEffect(() => {
    fetchData();
  }, [activeTab, page, industryFilter, locationFilter]);

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "companies") {
        const data = await crmService.listCompanies(searchQuery || undefined);
        // Apply offline location/industry filters for flexibility
        let filtered = data;
        if (industryFilter) {
          filtered = filtered.filter((c) => c.industry?.toLowerCase() === industryFilter.toLowerCase());
        }
        if (locationFilter) {
          filtered = filtered.filter((c) => c.location?.toLowerCase().includes(locationFilter.toLowerCase()));
        }
        setCompanies(filtered);
      } else {
        const params = { search: searchQuery || undefined };
        const data = await crmService.listContacts(params);
        setContacts(data);
      }

      // Load employees list to assign Account managers
      const empData = await hrService.listEmployees();
      setEmployees(empData);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not retrieve records from Gateway.");
    } finally {
      setLoading(false);
    }
  }

  // Load details drawer activities
  async function loadDetailsDrawerData(company: Company) {
    setSelectedCompany(company);
    setActivitiesLoading(true);
    try {
      // Get contacts linked to this company
      const linkedContacts = await crmService.listContacts({ company_id: company.id });
      setCompanyContacts(linkedContacts);

      // Get activities timeline (log mapped to the primary contact or company ID)
      const linkedActs = await crmService.listActivities("Company", company.id);
      setCompanyActivities(linkedActs);
    } catch (err) {
      console.error("Could not fetch detailed activities details", err);
    } finally {
      setActivitiesLoading(false);
    }
  }

  // Handle Log quick activity
  async function handleLogActivity() {
    if (!selectedCompany || !activityDesc) return;
    setActivitiesLoading(true);
    try {
      await crmService.createActivity({
        entity_type: "Company",
        entity_id: selectedCompany.id,
        activity_type: activityType,
        description: activityDesc,
      });
      setActivityDesc("");
      // Reload activities
      const linkedActs = await crmService.listActivities("Company", selectedCompany.id);
      setCompanyActivities(linkedActs);
    } catch (err) {
      console.error(err);
    } finally {
      setActivitiesLoading(false);
    }
  }

  // Submit Company Create
  async function handleAddCompany(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createCompany({
        name: companyName,
        industry: companyIndustry,
        website: companyWebsite,
        location: companyLocation,
        employees: companyEmployees,
        annual_revenue: companyRevenue,
        business_category: companyCategory,
        assigned_manager_id: companyManager || undefined,
        status: "Active",
      });
      setShowCompanyModal(false);
      resetCompanyForm();
      fetchData();
    } catch (err: any) {
      alert("Submission failed: " + (err?.response?.data?.detail || "Query error."));
    } finally {
      setSubmitLoading(false);
    }
  }

  // Submit Contact Create
  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createContact({
        full_name: contactName,
        designation: contactDesignation,
        department: contactDepartment,
        email: contactEmail || undefined,
        phone: contactPhone || undefined,
        company_id: contactCompanyId || undefined,
        preferred_communication: contactComm,
        relationship_strength: contactStrength,
        notes: contactNotes,
      });
      setShowContactModal(false);
      resetContactForm();
      fetchData();
    } catch (err: any) {
      alert("Submission failed: " + (err?.response?.data?.detail || "Query error."));
    } finally {
      setSubmitLoading(false);
    }
  }

  function resetCompanyForm() {
    setCompanyName("");
    setCompanyIndustry("Technology");
    setCompanyWebsite("");
    setCompanyLocation("");
    setCompanyEmployees(50);
    setCompanyRevenue(1000000);
    setCompanyCategory("Enterprise");
    setCompanyManager("");
  }

  function resetContactForm() {
    setContactName("");
    setContactDesignation("");
    setContactEmail("");
    setContactPhone("");
    setContactCompanyId("");
    setContactComm("Email");
    setContactStrength(3);
    setContactNotes("");
  }

  // Run Export CSV helper
  const triggerExport = () => {
    if (activeTab === "companies") {
      const headers = ["name", "industry", "location", "employees", "annual_revenue", "status", "business_category"];
      const csvData = [
        headers.join(","),
        ...companies.map((row) =>
          [
            `"${row.name}"`,
            `"${row.industry || ""}"`,
            `"${row.location || ""}"`,
            row.employees || 0,
            row.annual_revenue || 0,
            `"${row.status}"`,
            `"${row.business_category || ""}"`,
          ].join(",")
        ),
      ].join("\n");
      const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "companies_export.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = ["full_name", "designation", "department", "email", "phone", "company_name", "relationship_strength"];
      const csvData = [
        headers.join(","),
        ...contacts.map((row) =>
          [
            `"${row.full_name}"`,
            `"${row.designation || ""}"`,
            `"${row.department || ""}"`,
            `"${row.email || ""}"`,
            `"${row.phone || ""}"`,
            `"${row.company_name || ""}"`,
            row.relationship_strength,
          ].join(",")
        ),
      ].join("\n");
      const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "contacts_export.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Pagination filters slice
  const paginatedCompanies = companies.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil((activeTab === "companies" ? companies.length : contacts.length) / pageSize) || 1;

  return (
    <div className="space-y-6 text-left py-2 relative">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4 select-none">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Customer Directory
            <Building className="h-6 w-6 text-primary shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Accounts billing directories, strategic business entities, and contact databases.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={triggerExport} className="h-9 gap-1.5 text-xs font-semibold">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>

          {activeTab === "companies" ? (
            <Button
              onClick={() => {
                resetCompanyForm();
                setShowCompanyModal(true);
              }}
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
            >
              <Plus className="h-4 w-4" /> Add Company
            </Button>
          ) : (
            <Button
              onClick={() => {
                resetContactForm();
                setShowContactModal(true);
              }}
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
            >
              <Plus className="h-4 w-4" /> Add Contact
            </Button>
          )}
        </div>
      </div>

      {/* TABS & SEARCH FILTERS CONTAINER */}
      <div className="flex flex-col sm:flex-row md:items-center justify-between gap-4 select-none">
        {/* Toggle tabs */}
        <div className="flex items-center bg-muted/65 p-1 rounded-lg border border-border shrink-0 max-w-[280px]">
          <button
            onClick={() => {
              setActiveTab("companies");
              setPage(1);
            }}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
              activeTab === "companies" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building className="h-3.5 w-3.5" /> Accounts
          </button>
          <button
            onClick={() => {
              setActiveTab("contacts");
              setPage(1);
            }}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
              activeTab === "contacts" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="h-3.5 w-3.5" /> Contacts
          </button>
        </div>

        {/* Searching block */}
        <div className="flex items-center gap-2 w-full sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              onKeyDown={(e) => e.key === "Enter" && fetchData()}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <Button onClick={() => setShowFiltersDrawer(true)} variant="outline" size="sm" className="h-9 gap-1 text-xs shrink-0 select-none">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </Button>
          <Button onClick={fetchData} variant="secondary" size="sm" className="h-9 text-xs shrink-0 font-semibold select-none">
            Find
          </Button>
        </div>
      </div>

      {/* FILTER DRAWER SLIDE-OUT OVERLAY */}
      {showFiltersDrawer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex justify-end select-none">
          <div className="h-full w-80 bg-card border-l border-border p-6 text-left flex flex-col gap-6 shadow-2xl relative">
            <button onClick={() => setShowFiltersDrawer(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-bold text-base mt-2 flex items-center gap-1.5">
              Filters Parameters <SlidersHorizontal className="h-4 w-4 text-primary" />
            </h3>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">Industry Category</label>
                <select
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5"
                >
                  <option value="">All Industries</option>
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">Location Query</label>
                <Input
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="e.g. London"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="mt-8 flex gap-2">
              <Button
                variant="outline"
                className="w-full text-xs font-bold"
                onClick={() => {
                  setIndustryFilter("");
                  setLocationFilter("");
                  setShowFiltersDrawer(false);
                }}
              >
                Clear All
              </Button>
              <Button
                className="w-full text-xs font-bold bg-primary text-white hover:bg-primary/95"
                onClick={() => {
                  setShowFiltersDrawer(false);
                  fetchData();
                }}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CORE DATA DISPLAY PANEL */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <Loader className="h-8 w-8 text-primary animate-spin" />
        </div>
      ) : activeTab === "companies" ? (
        /* COMPANIES VIEW TAB */
        companies.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No companies found matching search filters.</Card>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden bg-card select-none">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-muted-foreground uppercase font-bold text-[10px] tracking-wider">
                  <th className="p-4">Name</th>
                  <th className="p-4">Industry</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Size (Staff)</th>
                  <th className="p-4">Revenue</th>
                  <th className="p-4">Class</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedCompanies.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                    <td className="p-4 font-bold text-foreground flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-primary/10 text-primary flex items-center justify-center font-black">
                        {c.name.slice(0, 1)}
                      </div>
                      <span>{c.name}</span>
                    </td>
                    <td className="p-4">{c.industry || "N/A"}</td>
                    <td className="p-4 flex items-center gap-1 mt-1.5">
                      <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span>{c.location || "N/A"}</span>
                    </td>
                    <td className="p-4 font-semibold">{c.employees ? c.employees.toLocaleString() : "N/A"}</td>
                    <td className="p-4 font-bold text-emerald-600">
                      {c.annual_revenue
                        ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(c.annual_revenue)
                        : "$0"}
                    </td>
                    <td className="p-4">
                      <Badge variant="outline" className="font-semibold text-[10px] uppercase">
                        {c.business_category || "Strategic"}
                      </Badge>
                    </td>
                    <td className="p-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => loadDetailsDrawerData(c)} className="h-8 px-2.5 hover:text-primary">
                        <Eye className="h-3.5 w-3.5" /> View Profile
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* CONTACTS VIEW TAB */
        contacts.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No contacts found.</Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 select-none">
            {contacts.slice((page - 1) * pageSize, page * pageSize).map((con) => (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={con.id}>
                <Card className="hover:shadow-md transition-all border border-border p-4 text-left flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase cursor-default">
                        {con.full_name.slice(0, 1)}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-foreground leading-tight">{con.full_name}</h4>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                          <Briefcase className="h-3 w-3 shrink-0" />
                          {con.designation || "Executive"} &bull; {con.department || "Operations"}
                        </span>
                      </div>
                    </div>
                    {/* Relationship indicator stars */}
                    <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                      {Array.from({ length: con.relationship_strength || 3 }).map((_, i) => (
                        <Star key={i} className="h-2.5 w-2.5 fill-current" />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-border/80 pt-3">
                    {con.company_name && (
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Building className="h-3.5 w-3.5 text-primary shrink-0" style={{ strokeWidth: 2 }} />
                        <span className="font-bold text-foreground truncate">{con.company_name}</span>
                      </div>
                    )}
                    {con.email && (
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{con.email}</span>
                      </div>
                    )}
                    {con.phone && (
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{con.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3 mt-1">
                    <span className="text-[9px] text-muted-foreground font-semibold">Comm: {con.preferred_communication}</span>
                    <Badge variant="outline" className="text-[9px] font-bold">Joined {new Date(con.created_at).toLocaleDateString()}</Badge>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )
      )}

      {/* PAGINATION WRAP COMPONENTS */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center select-none pt-4 border-t border-border/60">
          <span className="text-xs text-muted-foreground">
            Page <b>{page}</b> of <b>{totalPages}</b>
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-8 w-8 p-0">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-8 w-8 p-0">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ACCOUNT DETAILS DRAWER SHEET */}
      <AnimatePresence>
        {selectedCompany && (
          <div className="fixed inset-0 bg-black/30 z-50 flex justify-end select-none">
            <motion.div
              initial={{ x: 600 }}
              animate={{ x: 0 }}
              exit={{ x: 600 }}
              transition={{ type: "spring", damping: 25 }}
              className="h-full w-[460px] bg-card border-l border-border p-6 shadow-2xl overflow-y-auto text-left flex flex-col justify-between"
            >
              <div className="space-y-6">
                {/* Header Profile */}
                <div className="flex items-start justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded bg-primary text-white flex items-center justify-center font-black text-lg">
                      {selectedCompany.name.slice(0, 1)}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base leading-tight">{selectedCompany.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className="text-[9px] font-bold py-0.5">{selectedCompany.business_category || "Enterprise"}</Badge>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 leading-none">
                          <Globe className="h-3 w-3 shrink-0" /> {selectedCompany.website || "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedCompany(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Company details list Cards */}
                <div className="grid grid-cols-2 gap-3 bg-muted/40 p-3 rounded-lg border border-border">
                  <div className="text-left">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Industry</span>
                    <p className="text-xs font-semibold text-foreground mt-0.5">{selectedCompany.industry || "N/A"}</p>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Staff Count</span>
                    <p className="text-xs font-semibold text-foreground mt-0.5">{selectedCompany.employees?.toLocaleString() || "N/A"}</p>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Annual Volume</span>
                    <p className="text-xs font-semibold text-foreground mt-0.5">
                      {selectedCompany.annual_revenue ? `$${(selectedCompany.annual_revenue / 1000000).toFixed(1)}M` : "$0"}
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Location</span>
                    <p className="text-xs font-semibold text-foreground mt-0.5 truncate">{selectedCompany.location || "N/A"}</p>
                  </div>
                </div>

                {/* Linked Contacts Staff Section */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
                    Linked Contacts <User className="h-3.5 w-3.5" />
                  </h4>
                  {companyContacts.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground italic pl-1">No contacts registered for this account.</p>
                  ) : (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                      {companyContacts.map((c) => (
                        <div key={c.id} className="flex items-center justify-between border border-border/80 bg-card p-2 rounded-md">
                          <div className="text-left">
                            <div className="text-[11px] font-bold text-foreground">{c.full_name}</div>
                            <span className="text-[9px] text-muted-foreground">
                              {c.designation || "Exec"} &bull; {c.email || "N/A"}
                            </span>
                          </div>
                          <Badge variant="secondary" className="text-[9px] font-bold">{c.preferred_communication}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timeline activity log feeds */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
                    Touchpoint Activity Logs <ActivityIcon className="h-3.5 w-3.5" />
                  </h4>

                  {/* Add action log inline */}
                  <div className="flex gap-1.5 border border-border p-2 bg-card rounded-lg">
                    <select
                      value={activityType}
                      onChange={(e) => setActivityType(e.target.value)}
                      className="bg-muted text-[10px] font-bold h-8 border border-border rounded px-1 shrink-0"
                    >
                      <option value="Call">Call</option>
                      <option value="Email">Email</option>
                      <option value="Meeting">Meet</option>
                      <option value="Note">Note</option>
                    </select>
                    <Input
                      value={activityDesc}
                      onChange={(e) => setActivityDesc(e.target.value)}
                      placeholder="Log action details..."
                      className="h-8 text-[11px] flex-1"
                    />
                    <Button onClick={handleLogActivity} size="sm" className="h-8 text-[10px] font-bold px-3">
                      Add
                    </Button>
                  </div>

                  {activitiesLoading ? (
                    <div className="h-16 flex items-center justify-center">
                      <Loader className="h-5 w-5 text-primary animate-spin" />
                    </div>
                  ) : companyActivities.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground italic pl-1">No activities logged yet.</p>
                  ) : (
                    <div className="space-y-4 border-l-2 border-border/80 pl-3 max-h-[160px] overflow-y-auto pr-1">
                      {companyActivities.map((act) => (
                        <div key={act.id} className="relative text-left">
                          <span className="absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full bg-primary border-2 border-card" />
                          <div className="text-[10px] font-bold text-foreground">
                            {act.activity_type} &bull;{" "}
                            <span className="text-[9px] text-muted-foreground font-normal">
                              {new Date(act.created_at).toLocaleDateString()} by {act.created_by_name || "Sales Rep"}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-relaxed mt-0.5">{act.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-border pt-4 mt-6 flex justify-end">
                <Button variant="outline" size="sm" className="text-xs font-bold" onClick={() => setSelectedCompany(null)}>
                  Close Profile
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ADD NEW COMPANY MODAL --- */}
      {showCompanyModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 select-none">
          <Card className="bg-card w-full max-w-lg p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowCompanyModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Register New Organization <Plus className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddCompany} className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Company / Account Name</label>
                <Input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Apollo Systems Core" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Industry</label>
                <select
                  value={companyIndustry}
                  onChange={(e) => setCompanyIndustry(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Business Category</label>
                <select
                  value={companyCategory}
                  onChange={(e) => setCompanyCategory(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Website URL</label>
                <Input value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="e.g. www.apollosystems.com" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Location Headquarters</label>
                <Input value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)} placeholder="e.g. London, UK" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Staff Count (Employees)</label>
                <Input type="number" value={companyEmployees} onChange={(e) => setCompanyEmployees(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Annual Revenue Expected ($)</label>
                <Input type="number" value={companyRevenue} onChange={(e) => setCompanyRevenue(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Assigned Account Manager</label>
                <select
                  value={companyManager}
                  onChange={(e) => setCompanyManager(e.target.value)}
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
                <Button type="button" variant="outline" onClick={() => setShowCompanyModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Submitting..." : "Save Account"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* --- ADD NEW CONTACT MODAL --- */}
      {showContactModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 select-none">
          <Card className="bg-card w-full max-w-lg p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowContactModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Add New Contact Profile <User className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddContact} className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Full Name</label>
                <Input required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g. Richard Hendricks" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Designation / Role Title</label>
                <Input value={contactDesignation} onChange={(e) => setContactDesignation(e.target.value)} placeholder="e.g. Purchasing Manager" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                <select
                  value={contactDepartment}
                  onChange={(e) => setContactDepartment(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Primary Corporate Email</label>
                <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="e.g. richard@piedpiper.com" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Number</label>
                <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="e.g. +1 555-019-204" className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Linked Account / Company</label>
                <select
                  value={contactCompanyId}
                  onChange={(e) => setContactCompanyId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Linked Organization</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Preferred Outbound Comm</label>
                <select
                  value={contactComm}
                  onChange={(e) => setContactComm(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="Email">Email</option>
                  <option value="Phone">Phone</option>
                  <option value="SMS">SMS</option>
                  <option value="LinkedIn">LinkedIn</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Relationship Strength (1-5)</label>
                <Input type="number" min="1" max="5" value={contactStrength} onChange={(e) => setContactStrength(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Internal Memo Notes</label>
                <textarea
                  value={contactNotes}
                  onChange={(e) => setContactNotes(e.target.value)}
                  placeholder="Primary contact. Direct client decision promoter."
                  className="w-full text-xs bg-muted border border-border rounded-md p-2.5 h-16 resize-none font-sans"
                />
              </div>

              <div className="col-span-2 flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <Button type="button" variant="outline" onClick={() => setShowContactModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Saving..." : "Save Contact"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
