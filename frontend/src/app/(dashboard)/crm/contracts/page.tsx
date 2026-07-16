"use client";

import React, { useState, useEffect } from "react";
import { crmService } from "@/services/crm-service";
import { Company, Contact, Quotation, Contract } from "@/types/crm";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import {
  FileText,
  Plus,
  Trash2,
  SlidersHorizontal,
  ChevronRight,
  User,
  Building,
  DollarSign,
  Calendar,
  Sparkles,
  X,
  Lock,
  Eye,
  CheckCircle,
  AlertTriangle,
  FileCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function QuotesAndContractsPage() {
  const [activeTab, setActiveTab] = useState<"quotes" | "contracts">("quotes");
  
  // Data States
  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");

  // Modal open states
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);

  // Form Fields - Quotation Builder
  const [quoteCompanyId, setQuoteCompanyId] = useState("");
  const [quoteContactId, setQuoteContactId] = useState("");
  const [quoteValidUntil, setQuoteValidUntil] = useState("");
  const [quoteDiscount, setQuoteDiscount] = useState(0);
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteProducts, setQuoteProducts] = useState<Array<{ name: string; quantity: number; unit_price: number; tax_rate: number }>>([
    { name: "Enterprise SaaS License", quantity: 1, unit_price: 25000, tax_rate: 0.12 }
  ]);

  // Form Fields - Contract Creator
  const [contractCompanyId, setContractCompanyId] = useState("");
  const [contractContactId, setContractContactId] = useState("");
  const [contractStart, setContractStart] = useState("");
  const [contractEnd, setContractEnd] = useState("");
  const [contractValue, setContractValue] = useState(50000);
  const [contractDesc, setContractDesc] = useState("");

  // Live Totals calculation state
  const [subtotal, setSubtotal] = useState(0);
  const [tax, setTax] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);

  useEffect(() => {
    fetchData();
    loadDirectoryData();
  }, [activeTab]);

  useEffect(() => {
    calculateLiveQuoteTotals();
  }, [quoteProducts, quoteDiscount]);

  async function fetchData() {
    setLoading(true);
    try {
      if (activeTab === "quotes") {
        const data = await crmService.listQuotations();
        setQuotes(data);
      } else {
        const data = await crmService.listContracts();
        setContracts(data);
      }
    } catch (err) {
      setError("Failed to fetch CRM records.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDirectoryData() {
    try {
      const compList = await crmService.listCompanies();
      setCompanies(compList);
      const contactList = await crmService.listContacts();
      setContacts(contactList);
    } catch (err) {
      console.error(err);
    }
  }

  const calculateLiveQuoteTotals = () => {
    const listSub = quoteProducts.reduce((acc, curr) => acc + (curr.quantity * curr.unit_price), 0);
    const listTax = quoteProducts.reduce((acc, curr) => acc + (curr.quantity * curr.unit_price * curr.tax_rate), 0);
    const totalTaxable = Math.max(0, listSub - quoteDiscount);
    const totalGrand = totalTaxable + listTax;

    setSubtotal(listSub);
    setTax(listTax);
    setGrandTotal(totalGrand);
  };

  const handleAddProductLine = () => {
    setQuoteProducts([
      ...quoteProducts,
      { name: "Additional Service Pack", quantity: 1, unit_price: 1500, tax_rate: 0.12 }
    ]);
  };

  const handleRemoveProductLine = (idx: number) => {
    if (quoteProducts.length === 1) return;
    setQuoteProducts(quoteProducts.filter((_, i) => i !== idx));
  };

  const handleProductChange = (index: number, key: string, val: any) => {
    const lines = [...quoteProducts];
    lines[index] = { ...lines[index], [key]: val };
    setQuoteProducts(lines);
  };

  // Submit quotation builder
  async function handleAddQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createQuotation({
        company_id: quoteCompanyId || undefined,
        customer_id: quoteContactId || undefined,
        products: quoteProducts,
        discount: quoteDiscount,
        valid_until: quoteValidUntil ? new Date(quoteValidUntil).toISOString() : undefined,
        notes: quoteNotes,
        status: "Draft",
      });
      setShowQuoteModal(false);
      resetQuoteForm();
      fetchData();
    } catch (err: any) {
      alert("Quotation validation failed.");
    } finally {
      setSubmitLoading(false);
    }
  }

  // Submit contract creator
  async function handleAddContractSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createContract({
        company_id: contractCompanyId || undefined,
        customer_id: contractContactId || undefined,
        start_date: contractStart ? new Date(contractStart).toISOString() : new Date().toISOString(),
        end_date: contractEnd ? new Date(contractEnd).toISOString() : new Date().toISOString(),
        value: contractValue,
        description: contractDesc,
        status: "Active",
      });
      setShowContractModal(false);
      resetContractForm();
      fetchData();
    } catch (err) {
      alert("Contract validation failed.");
    } finally {
      setSubmitLoading(false);
    }
  }

  function resetQuoteForm() {
    setQuoteCompanyId("");
    setQuoteContactId("");
    setQuoteValidUntil("");
    setQuoteDiscount(0);
    setQuoteNotes("");
    setQuoteProducts([{ name: "Enterprise SaaS License", quantity: 1, unit_price: 25000, tax_rate: 0.12 }]);
  }

  function resetContractForm() {
    setContractCompanyId("");
    setContractContactId("");
    setContractStart("");
    setContractEnd("");
    setContractValue(50000);
    setContractDesc("");
  }

  // Renewal Countdown Calculations
  const getRemainingDays = (endDateStr: string) => {
    const end = new Date(endDateStr);
    const today = new Date();
    const diff = end.getTime() - today.getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  const getRenewalBadge = (days: number) => {
    if (days <= 30) {
      return (
        <Badge className="bg-destructive/10 text-destructive border border-destructive/20 font-bold text-[10px] animate-pulse">
          Critical Renewal: {days} Days left
        </Badge>
      );
    }
    if (days <= 90) {
      return (
        <Badge className="bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold text-[10px]">
          Renewal: {days} Days left
        </Badge>
      );
    }
    return (
      <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold text-[10px]">
        Contract Stable: {days} Days left
      </Badge>
    );
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6 text-left py-2 select-none">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Quotes & Contracts
            <FileText className="h-6 w-6 text-primary shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Build formal agreements, line-item quotations, and track contract renewal countdowns.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "quotes" ? (
            <Button
              onClick={() => {
                resetQuoteForm();
                setShowQuoteModal(true);
              }}
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
            >
              <Plus className="h-4 w-4" /> Quote Builder
            </Button>
          ) : (
            <Button
              onClick={() => {
                resetContractForm();
                setShowContractModal(true);
              }}
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
            >
              <Plus className="h-4 w-4" /> New Contract
            </Button>
          )}
        </div>
      </div>

      {/* VIEW TABS BAR */}
      <div className="flex items-center bg-muted/65 p-1 rounded-lg border border-border shrink-0 max-w-[280px]">
        <button
          onClick={() => {
            setActiveTab("quotes");
            setLoading(true);
          }}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
            activeTab === "quotes" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Quotations
        </button>
        <button
          onClick={() => {
            setActiveTab("contracts");
            setLoading(true);
          }}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
            activeTab === "contracts" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileCheck className="h-3.5 w-3.5" /> Contracts Hub
        </button>
      </div>

      {/* DATA VIEW LISTS */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <Loader className="h-8 w-8 text-primary animate-spin" />
        </div>
      ) : activeTab === "quotes" ? (
        /* QUOTATIONS TABLE */
        quotes.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No active quotes created yet.</Card>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden bg-card">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-muted-foreground uppercase font-bold text-[10px] tracking-wider">
                  <th className="p-4">Quotation Number</th>
                  <th className="p-4">Client Company</th>
                  <th className="p-4">Valid Until</th>
                  <th className="p-4 font-black">Grand Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Linked Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {quotes.map((q) => (
                  <tr key={q.id} className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 font-bold text-primary">{q.quotation_number}</td>
                    <td className="p-4 font-semibold text-foreground">
                      <span className="flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        {q.company_name || "Self account"}
                      </span>
                    </td>
                    <td className="p-4 flex items-center gap-1 mt-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>{q.valid_until ? new Date(q.valid_until).toLocaleDateString() : "N/A"}</span>
                    </td>
                    <td className="p-4 font-bold text-emerald-600">
                      {formatCurrency(q.grand_total)}
                    </td>
                    <td className="p-4">
                      <Badge variant="secondary" className="font-bold text-[9px] uppercase px-2 py-0.5">{q.status}</Badge>
                    </td>
                    <td className="p-4 text-right">
                      <span className="text-xs font-semibold text-foreground flex items-center justify-end gap-1.5">
                        <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        {q.customer_name || "Account Sponsor"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* CONTRACT STATUS LISTING */
        contracts.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No active contracts found.</Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {contracts.map((ctr) => {
              const days = getRemainingDays(ctr.end_date);
              
              return (
                <Card key={ctr.id} className="hover:shadow-md border border-border p-4 text-left flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center">
                        <FileCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-foreground">{ctr.contract_number}</h4>
                        <span className="text-[10px] text-muted-foreground">Valued at {formatCurrency(ctr.value)}</span>
                      </div>
                    </div>
                    {getRenewalBadge(days)}
                  </div>

                  <div className="space-y-1.5 border-t border-border/80 pt-3">
                    {ctr.company_name && (
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Building className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="font-bold text-foreground truncate">{ctr.company_name}</span>
                      </div>
                    )}
                    <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        SLA Term: {new Date(ctr.start_date).toLocaleDateString()} &mdash; {new Date(ctr.end_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3 mt-1 text-[10px]">
                    <span className="text-muted-foreground text-[9px] font-bold">Status: {ctr.status}</span>
                    <span className="flex items-center gap-1 font-semibold text-foreground">
                      <User className="h-3 w-3" /> {ctr.customer_name || "Sponsor"}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* --- ADD NEW QUOTATION MODAL & BUILDER --- */}
      {showQuoteModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <Card className="bg-card w-full max-w-2xl p-6 shadow-2xl relative text-left overflow-y-auto max-h-[90vh]">
            <button onClick={() => setShowQuoteModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Create Client Quotation <Sparkles className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddQuoteSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Account / Company</label>
                  <select
                    required
                    value={quoteCompanyId}
                    onChange={(e) => setQuoteCompanyId(e.target.value)}
                    className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                  >
                    <option value="">Select Target Company</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Linked Contact Sponsor</label>
                  <select
                    required
                    value={quoteContactId}
                    onChange={(e) => setQuoteContactId(e.target.value)}
                    className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                  >
                    <option value="">Select Client Contact</option>
                    {contacts.map((con) => (
                      <option key={con.id} value={con.id}>
                        {con.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Expiration Date Time</label>
                  <Input type="date" required value={quoteValidUntil} onChange={(e) => setQuoteValidUntil(e.target.value)} className="text-xs h-9" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Discretionary Discount ($)</label>
                  <Input type="number" value={quoteDiscount} onChange={(e) => setQuoteDiscount(Number(e.target.value))} className="text-xs h-9" />
                </div>
              </div>

              {/* Dynamic Line-items Products List */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider">Line Items Products</h4>
                  <Button type="button" onClick={handleAddProductLine} variant="outline" size="sm" className="h-7 text-[10px] font-bold">
                    Add Product
                  </Button>
                </div>

                {quoteProducts.map((line, idx) => (
                  <div key={idx} className="flex gap-2 items-center bg-muted/30 p-2.5 rounded border border-border">
                    <Input
                      value={line.name}
                      onChange={(e) => handleProductChange(idx, "name", e.target.value)}
                      placeholder="Product / Service Title"
                      className="text-xs h-8 flex-1"
                      required
                    />
                    <Input
                      type="number"
                      value={line.quantity}
                      onChange={(e) => handleProductChange(idx, "quantity", Number(e.target.value))}
                      placeholder="Qty"
                      className="text-xs h-8 w-16"
                      required
                    />
                    <Input
                      type="number"
                      value={line.unit_price}
                      onChange={(e) => handleProductChange(idx, "unit_price", Number(e.target.value))}
                      placeholder="Price"
                      className="text-xs h-8 w-24"
                      required
                    />
                    <input
                      type="hidden"
                      value={line.tax_rate}
                    />
                    {quoteProducts.length > 1 && (
                      <Button type="button" onClick={() => handleRemoveProductLine(idx)} variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {/* Live Aggregate Summary Box */}
              <div className="bg-muted/40 p-4 rounded-lg border border-border flex justify-between text-xs font-bold leading-relaxed">
                <div className="text-left select-none text-muted-foreground space-y-1">
                  <div>Subtotal:</div>
                  <div>Taxes (12%):</div>
                  <div>Discounts:</div>
                  <div className="text-foreground pt-1.5 text-sm">Estimated Grand Total:</div>
                </div>
                <div className="text-right text-foreground space-y-1">
                  <div>{formatCurrency(subtotal)}</div>
                  <div>{formatCurrency(tax)}</div>
                  <div className="text-destructive">-{formatCurrency(quoteDiscount)}</div>
                  <div className="text-emerald-600 pt-1.5 text-sm font-black">{formatCurrency(grandTotal)}</div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Internal Memo Notes</label>
                <textarea
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Draft quotation subject to standard custom renewals parameters."
                  className="w-full text-xs bg-muted border border-border rounded-md p-2.5 h-16 resize-none font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <Button type="button" variant="outline" onClick={() => setShowQuoteModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Submitting..." : "Generate Quote Draft"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* --- ADD NEW CONTRACT MODAL --- */}
      {showContractModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <Card className="bg-card w-full max-w-lg p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowContractModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Establish Client Contract SLA <Plus className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddContractSubmit} className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Account / Company</label>
                <select
                  required
                  value={contractCompanyId}
                  onChange={(e) => setContractCompanyId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Target Company</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Linked Contact Sponsor</label>
                <select
                  required
                  value={contractContactId}
                  onChange={(e) => setContractContactId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Client Contact</option>
                  {contacts.map((con) => (
                    <option key={con.id} value={con.id}>
                      {con.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Start Date</label>
                <Input type="date" required value={contractStart} onChange={(e) => setContractStart(e.target.value)} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expiration End Date</label>
                <Input type="date" required value={contractEnd} onChange={(e) => setContractEnd(e.target.value)} className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Contract Term Value ($)</label>
                <Input type="number" required value={contractValue} onChange={(e) => setContractValue(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">SLA Terms / Description Description</label>
                <textarea
                  value={contractDesc}
                  onChange={(e) => setContractDesc(e.target.value)}
                  placeholder="Standard yearly terms SLA including 24/7 technical hotline access."
                  className="w-full text-xs bg-muted border border-border rounded-md p-2.5 h-20 resize-none font-sans"
                />
              </div>

              <div className="col-span-2 flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <Button type="button" variant="outline" onClick={() => setShowContractModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/95">
                  {submitLoading ? "Establishing CRM Contract..." : "Save Contract"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
