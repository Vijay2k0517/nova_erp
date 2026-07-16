'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { LeaveRequest, LeaveBalanceResponse } from '@/types/hr';
import { Calendar, FileText, Plus, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Badge } from '@/components/ui/badge';

export default function LeavesControlPage() {
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceResponse | null>(null);
  const [allLeaves, setAllLeaves] = useState<LeaveRequest[]>([]);
  const [userRole, setUserRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Apply leave form modal states
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [leaveType, setLeaveType] = useState('Annual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  async function loadData() {
    try {
      const [myList, balanceData, userPerm] = await Promise.all([
        hrService.getMyLeaves(),
        hrService.getMyBalances(),
        Promise.resolve(typeof window !== "undefined" ? localStorage.getItem("nova_user_role") || "Employee" : "Employee")
      ]);
      setMyLeaves(myList);
      setBalances(balanceData);
      setUserRole(userPerm);

      // If manager or Admin/HR, pull entire queue
      if (userPerm === 'Admin' || userPerm === 'HR' || userPerm === 'Manager') {
        const queue = await hrService.listAllLeaves();
        setAllLeaves(queue);
      }
    } catch (err) {
      setError('Failed to load leave logs records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !reason) return;

    setActionLoading(true);
    setError('');
    try {
      await hrService.requestLeave({
        leave_type: leaveType,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        reason
      });
      setShowApplyModal(false);
      setStartDate('');
      setEndDate('');
      setReason('');
      await loadData();
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Application failed to submit.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (requestId: string, approve: boolean) => {
    setError('');
    try {
      if (approve) {
        await hrService.approveLeave(requestId);
      } else {
        await hrService.rejectLeave(requestId);
      }
      await loadData();
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Failed to review request.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const isReviewer = userRole === 'Admin' || userRole === 'HR' || userRole === 'Manager';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-100">Leaves Control</h1>
          <p className="text-stone-405 text-sm mt-1">
            Track remaining vacation balances, submit new requests, and review employee leave queues.
          </p>
        </div>

        <Button 
          onClick={() => setShowApplyModal(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 border-none font-semibold text-stone-100"
        >
          <Plus size={16} />
          Apply for Leave
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Balance summaries */}
      {balances && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Object.keys(balances.balances).map((type) => {
            const rem = balances.balances[type];
            const max = balances.allotted[type];
            return (
              <Card key={type} className="bg-stone-900/20 border-stone-850 p-4 relative overflow-hidden flex flex-col justify-between min-h-[100px]">
                <div className="text-[10px] text-stone-500 font-bold uppercase truncate">{type}</div>
                <div className="mt-2.5 flex items-baseline space-x-1">
                  <span className="text-2xl font-bold text-stone-200">{rem}</span>
                  <span className="text-stone-500 font-medium text-xs">/ {max} Days left</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Review Board list (management only) */}
        {isReviewer && (
          <Card className="lg:col-span-2 border-stone-800 bg-stone-900/10 p-5 space-y-4">
            <h3 className="font-semibold text-stone-200 flex items-center gap-2 pb-3 border-b border-stone-850">
              <Calendar size={16} className="text-violet-500" />
              Pending Vacation Approvals
            </h3>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-stone-500 border-b border-stone-850 pb-2 font-bold uppercase text-[9px] tracking-wider">
                    <th className="py-2.5">Staff</th>
                    <th>Dept</th>
                    <th>Type</th>
                    <th>Dates Range</th>
                    <th>Reason</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allLeaves.filter(r => r.status === 'Pending').map((req) => (
                    <tr key={req.id} className="border-b border-stone-850/50 hover:bg-stone-850/20 transition-colors">
                      <td className="py-3 font-semibold text-stone-300">{req.employee_name}</td>
                      <td className="text-stone-400 font-medium">{req.department}</td>
                      <td className="font-semibold text-violet-400">{req.leave_type}</td>
                      <td className="text-stone-400 font-medium">
                        {new Date(req.start_date).toLocaleDateString([], { month: 'short', day: 'numeric' })} - {new Date(req.end_date).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="text-stone-500 max-w-[120px] truncate" title={req.reason}>
                        {req.reason}
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleStatusChange(req.id, true)}
                            className="px-2 py-1 rounded bg-emerald-950 border border-emerald-900 text-emerald-400 text-[10px] font-bold hover:bg-emerald-900 hover:text-emerald-300 transition-all"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleStatusChange(req.id, false)}
                            className="px-2 py-1 rounded bg-red-950 border border-red-900 text-red-400 text-[10px] font-bold hover:bg-red-900 hover:text-red-300 transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {allLeaves.filter(r => r.status === 'Pending').length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-stone-500 font-semibold">
                        No pending vacation requests to review.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Right: Personal History List */}
        <Card className={`lg:col-span-1 border-stone-800 bg-stone-900/10 p-5 space-y-4 ${!isReviewer && 'lg:col-span-3'}`}>
          <h3 className="font-semibold text-stone-200 flex items-center gap-2 pb-3 border-b border-stone-850">
            <FileText size={16} className="text-violet-500" />
            My Requests History
          </h3>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {myLeaves.map((req) => (
              <div 
                key={req.id} 
                className="p-3 border border-stone-855 rounded-xl bg-stone-950/40 space-y-2 text-xs font-semibold"
              >
                <div className="flex justify-between items-start">
                  <span className="text-violet-400 font-bold">{req.leave_type} Leave</span>
                  <Badge 
                    variant="outline" 
                    className={
                      req.status === 'Approved' ? 'border-emerald-905 bg-emerald-950/20 text-emerald-400 text-[9px]' :
                      req.status === 'Pending' ? 'border-amber-905 bg-amber-950/20 text-amber-400 text-[9px]' :
                      'border-red-905 bg-red-950/20 text-red-400 text-[9px]'
                    }
                  >
                    {req.status}
                  </Badge>
                </div>
                <div className="text-stone-400 font-medium">
                  {new Date(req.start_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} - {new Date(req.end_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
                <p className="text-[11px] text-stone-500 font-medium italic line-clamp-1">&quot;{req.reason}&quot;</p>
              </div>
            ))}
            {myLeaves.length === 0 && (
              <div className="py-12 text-center text-stone-500 font-semibold">
                No leave applications registered.
              </div>
            )}
          </div>
        </Card>

      </div>

      {/* Apply Leave Modal Form */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setShowApplyModal(false)}
              className="absolute top-4 right-4 text-stone-500 hover:text-stone-300 p-1 hover:bg-stone-800 rounded-full"
            >
              <X size={16} />
            </button>

            <h3 className="text-lg font-bold text-stone-100 mb-1">Apply for Leave</h3>
            <p className="text-xs text-stone-400 mb-6">File a paid time-off or vacation request.</p>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-500 focus:outline-none transition-colors font-semibold"
                >
                  <option value="Annual">Annual Paid Leave</option>
                  <option value="Casual">Casual Personal Time</option>
                  <option value="Medical">Sick/Medical Leave</option>
                  <option value="Work-From-Home">Remote Work-From-Home (WFH)</option>
                  <option value="Emergency">Emergency Paid Off</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Reason details</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder="Explain vacation rationale briefly for audit reviews..."
                  required
                  className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-500 focus:outline-none transition-colors font-semibold"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-850 pt-5 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowApplyModal(false)}
                  className="border-stone-805 text-stone-400 hover:bg-stone-850 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={actionLoading}
                  className="bg-violet-605 hover:bg-violet-500 text-stone-101 text-xs font-semibold"
                >
                  {actionLoading ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
