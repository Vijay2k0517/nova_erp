"use client";

import React, { useState, useEffect } from "react";
import { crmService } from "@/services/crm-service";
import { Company, Contact, Opportunity } from "@/types/crm";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import {
  Plus,
  SlidersHorizontal,
  ChevronRight,
  User,
  Building,
  Target,
  DollarSign,
  Calendar,
  Sparkles,
  X,
  Lock,
  Eye,
  BarChart,
  Grid,
} from "lucide-react";
import { motion } from "framer-motion";

const PIPELINE_STAGES = [
  "New",
  "Qualified",
  "Discovery",
  "Proposal",
  "Negotiation",
  "Contract",
  "Won",
  "Lost",
];

export default function PipelineKanbanPage() {
  const [kanbanData, setKanbanData] = useState<Record<string, Opportunity[]>>({});
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");

  // Details drawer & Edit states
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form Fields - Opportunity
  const [oppName, setOppName] = useState("");
  const [oppCompanyId, setOppCompanyId] = useState("");
  const [oppContactId, setOppContactId] = useState("");
  const [oppValue, setOppValue] = useState(15000);
  const [oppProbability, setOppProbability] = useState(50);
  const [oppStage, setOppStage] = useState("Qualified");
  const [oppClosing, setOppClosing] = useState("");
  const [oppCompetitor, setOppCompetitor] = useState("");
  const [oppNotes, setOppNotes] = useState("");

  useEffect(() => {
    fetchPipeline();
    loadSelectionData();
  }, []);

  async function fetchPipeline() {
    setLoading(true);
    try {
      const data = await crmService.getPipelineKanban();
      // Ensure all keys are populated
      const fullBoard: Record<string, Opportunity[]> = {};
      PIPELINE_STAGES.forEach((stage) => {
        fullBoard[stage] = data[stage] || [];
      });
      setKanbanData(fullBoard);
    } catch (err) {
      setError("Failed to reload sales pipeline structure.");
    } finally {
      setLoading(false);
    }
  }

  async function loadSelectionData() {
    try {
      const compList = await crmService.listCompanies();
      setCompanies(compList);
      const contactList = await crmService.listContacts();
      setContacts(contactList);
    } catch (err) {
      console.error(err);
    }
  }

  // Handle Drag Start
  const handleDragStart = (e: React.DragEvent, opportunityId: string) => {
    e.dataTransfer.setData("text/plain", opportunityId);
    e.dataTransfer.effectAllowed = "move";
  };

  // Handle Drag Over
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Handle Drop
  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const opportunityId = e.dataTransfer.getData("text/plain");
    if (!opportunityId) return;

    // Find card current stage local state
    let foundOpp: Opportunity | null = null;
    let originalStage = "";

    Object.entries(kanbanData).forEach(([stage, list]) => {
      const match = list.find((o) => o.id === opportunityId);
      if (match) {
        foundOpp = match;
        originalStage = stage;
      }
    });

    if (!foundOpp || originalStage === targetStage) return;

    // Optimistic Local State Updates
    const updatedBoard = { ...kanbanData };
    updatedBoard[originalStage] = updatedBoard[originalStage].filter((o) => o.id !== opportunityId);
    const updatedOpportunity = { ...(foundOpp as Opportunity), stage: targetStage };
    updatedBoard[targetStage] = [...updatedBoard[targetStage], updatedOpportunity];
    setKanbanData(updatedBoard);

    try {
      // Backend updates
      await crmService.updateOpportunity(opportunityId, { stage: targetStage });
    } catch (err) {
      // Rollback on fail
      alert("Pipeline sync error. Reverting change.");
      fetchPipeline();
    }
  };

  // Create Opportunity Submit
  async function handleAddOpp(e: React.FormEvent) {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await crmService.createOpportunity({
        name: oppName,
        company_id: oppCompanyId || undefined,
        customer_id: oppContactId || undefined,
        value: oppValue,
        probability: oppProbability,
        stage: oppStage,
        expected_closing_date: oppClosing ? new Date(oppClosing).toISOString() : undefined,
        competitors: oppCompetitor ? [oppCompetitor] : [],
        notes: oppNotes,
      });
      setShowAddModal(false);
      resetOppForm();
      fetchPipeline();
    } catch (err: any) {
      alert("Submission failed: " + (err?.response?.data?.detail || "Check input parameters."));
    } finally {
      setSubmitLoading(false);
    }
  }

  function resetOppForm() {
    setOppName("");
    setOppCompanyId("");
    setOppContactId("");
    setOppValue(25000);
    setOppProbability(55);
    setOppStage("Qualified");
    setOppClosing("");
    setOppCompetitor("");
    setOppNotes("");
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getStageHeaderColor = (stage: string) => {
    switch (stage) {
      case "Won":
        return "border-t-2 border-t-emerald-500 bg-emerald-500/5";
      case "Lost":
        return "border-t-2 border-t-destructive bg-destructive/5";
      case "Negotiation":
      case "Contract":
        return "border-t-2 border-t-indigo-500 bg-indigo-500/5";
      default:
        return "border-t-2 border-t-border bg-muted/40";
    }
  };

  return (
    <div className="space-y-6 text-left py-2 select-none h-[82vh] flex flex-col justify-between">
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Sales Pipeline
            <Grid className="h-6 w-6 text-primary shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visual kanban board. Drag and drop deal cards to transition status stages.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={fetchPipeline} className="h-9 text-xs font-semibold">
            Reload Board
          </Button>
          <Button
            onClick={() => {
              resetOppForm();
              setShowAddModal(true);
            }}
            size="sm"
            className="h-9 gap-1.5 text-xs font-semibold bg-primary text-white hover:bg-primary/95"
          >
            <Plus className="h-4 w-4" /> New Opportunity
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader className="h-8 w-8 text-primary animate-spin" />
        </div>
      ) : (
        /* KANBAN GRID COLUMNS */
        <div className="flex-1 flex gap-4 overflow-x-auto pb-4 items-stretch mt-4 select-none">
          {PIPELINE_STAGES.map((stage) => {
            const list = kanbanData[stage] || [];
            const colTotalValue = list.reduce((acc, curr) => acc + (curr.value || 0), 0);

            return (
              <div
                key={stage}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, stage)}
                className={`w-72 min-w-[288px] rounded-lg border border-border flex flex-col justify-between transition-colors bg-card ${getStageHeaderColor(
                  stage
                )}`}
              >
                {/* Column header metrics */}
                <div className="p-3 border-b border-border text-left flex flex-col gap-1 shrink-0">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-foreground tracking-wide uppercase flex items-center gap-1.5">
                      {stage}
                      <Badge variant="secondary" className="px-1.5 py-0 h-4 font-bold text-[9px]">
                        {list.length}
                      </Badge>
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-emerald-600 leading-tight">
                    {formatCurrency(colTotalValue)}
                  </span>
                </div>

                {/* Cards List container */}
                <div className="flex-1 p-2 gap-3 flex flex-col overflow-y-auto max-h-[500px]">
                  {list.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center border-2 border-dashed border-border/60 rounded-md p-6 min-h-[90px]">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Drop target</span>
                    </div>
                  ) : (
                    list.map((opp) => (
                      <div
                        key={opp.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, opp.id)}
                        className="bg-card border border-border p-3.5 rounded-lg shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing hover:border-primary/40 transition-all text-left flex flex-col gap-3 group relative"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="text-xs font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                            {opp.name}
                          </h4>
                          <button
                            onClick={() => setSelectedOpp(opp)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded shrink-0"
                          >
                            <Eye className="h-3 w-3" />
                          </button>
                        </div>

                        {opp.company_name && (
                          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Building className="h-3 w-3 shrink-0 text-primary" />
                            <span className="truncate max-w-[170px]">{opp.company_name}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-border/60 pt-2.5 mt-0.5">
                          <span className="text-[11px] font-extrabold text-foreground">
                            {formatCurrency(opp.value)}
                          </span>
                          <div className="flex items-center gap-1">
                            <Badge variant="outline" className="text-[9px] font-bold px-1.5 py-0">
                              {opp.probability}%
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- ADD NEW DIRECT OPPORTUNITY MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <Card className="bg-card w-full max-w-lg p-6 shadow-2xl relative text-left">
            <button onClick={() => setShowAddModal(false)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black flex items-center gap-1.5 border-b border-border pb-3 mb-4">
              Add Sales Pipeline Opportunity <Plus className="h-4.5 w-4.5 text-primary" />
            </h3>

            <form onSubmit={handleAddOpp} className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Opportunity Deal Title</label>
                <Input required value={oppName} onChange={(e) => setOppName(e.target.value)} placeholder="e.g. Enterprise ERP Setup Deal" className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Linked Account / Company</label>
                <select
                  value={oppCompanyId}
                  onChange={(e) => setOppCompanyId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Company Account</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Primary Contact</label>
                <select
                  value={oppContactId}
                  onChange={(e) => setOppContactId(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  <option value="">Select Linked Contact</option>
                  {contacts.map((con) => (
                    <option key={con.id} value={con.id}>
                      {con.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Deal Value ($)</label>
                <Input type="number" required value={oppValue} onChange={(e) => setOppValue(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Closure Probability (%)</label>
                <Input type="number" min="0" max="100" required value={oppProbability} onChange={(e) => setOppProbability(Number(e.target.value))} className="text-xs h-9" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Active Stage</label>
                <select
                  value={oppStage}
                  onChange={(e) => setOppStage(e.target.value)}
                  className="w-full text-xs h-9 bg-muted border border-border rounded-md px-2.5 font-sans"
                >
                  {PIPELINE_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expected Closing Date</label>
                <Input type="date" required value={oppClosing} onChange={(e) => setOppClosing(e.target.value)} className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Principal Industry Competitor</label>
                <Input value={oppCompetitor} onChange={(e) => setOppCompetitor(e.target.value)} placeholder="e.g. Salesforce SaaS" className="text-xs h-9" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Executive Internal Memo</label>
                <textarea
                  value={oppNotes}
                  onChange={(e) => setOppNotes(e.target.value)}
                  placeholder="Notes regarding strategic parameters, blockers, integrations, etc."
                  className="w-full text-xs bg-muted border border-border rounded-md p-2.5 h-16 resize-none font-sans"
                />
              </div>

              <div className="col-span-2 flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddModal(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="text-xs font-bold bg-primary text-white hover:bg-primary/90">
                  {submitLoading ? "Saving..." : "Save Opportunity"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* --- DETAIL SCREEN PROFILE OVERLAY & DRAWER --- */}
      {selectedOpp && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <Card className="bg-card w-full max-w-md p-6 shadow-2xl relative text-left">
            <button onClick={() => setSelectedOpp(null)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-extrabold border-b border-border pb-3 mb-4 flex items-center gap-1.5">
              Opportunity Intelligence Profile <Target className="h-4.5 w-4.5 text-primary" />
            </h3>

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-black uppercase text-muted-foreground">Deal Title</h4>
                <p className="text-sm font-bold text-foreground mt-0.5">{selectedOpp.name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground">Deal Value</h4>
                  <p className="text-sm font-bold text-emerald-600 mt-0.5">{formatCurrency(selectedOpp.value)}</p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground">Closure Probability</h4>
                  <p className="text-sm font-bold text-foreground mt-0.5">{selectedOpp.probability}%</p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground">Closing Target</h4>
                  <p className="text-xs font-semibold text-foreground mt-0.5">
                    {selectedOpp.expected_closing_date ? new Date(selectedOpp.expected_closing_date).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground">Competitors</h4>
                  <p className="text-xs font-semibold text-destructive mt-0.5">
                    {selectedOpp.competitors && selectedOpp.competitors.length > 0
                      ? selectedOpp.competitors.join(", ")
                      : "None Registered"}
                  </p>
                </div>
              </div>

              {selectedOpp.company_name && (
                <div className="bg-muted/40 p-3 rounded-lg border border-border">
                  <h4 className="text-xs font-black text-muted-foreground uppercase flex items-center gap-1">
                    Linked Organization Account <Building className="h-3.5 w-3.5" />
                  </h4>
                  <p className="text-xs font-bold text-foreground mt-1">{selectedOpp.company_name}</p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-black uppercase text-muted-foreground">Internal Memo Details</h4>
                <p className="text-xs text-muted-foreground leading-relaxed mt-1 bg-muted/30 p-2.5 rounded border border-border/80">
                  {selectedOpp.notes || "No internal memos logged for this deal profile."}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button variant="outline" size="sm" onClick={() => setSelectedOpp(null)} className="text-xs font-bold">
                Close Detail
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
