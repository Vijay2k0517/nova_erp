'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { AttendanceRecord, AttendanceTodayStatus, AttendanceStatsSummary } from '@/types/hr';
import { Clock, UserCheck, AlertTriangle, CheckCircle2, History, LogIn, LogOut } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { Badge } from '@/components/ui/badge';

export default function AttendanceTrackerPage() {
  const [todayStatus, setTodayStatus] = useState<AttendanceTodayStatus | null>(null);
  const [stats, setStats] = useState<AttendanceStatsSummary | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeStr, setTimeStr] = useState('');

  // Clock ticks
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  async function loadData() {
    try {
      const [statusData, statsData, historyData] = await Promise.all([
        hrService.checkTodayStatus(),
        hrService.getAttendanceStats().catch(() => null), // If employee, stats 403s safely
        hrService.getAttendanceHistory({ limit: 10 })
      ]);
      setTodayStatus(statusData);
      setStats(statsData);
      setHistory(historyData);
    } catch (err) {
      setError('Failed to fetch attendance logs.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleClockIn = async () => {
    setActionLoading(true);
    setError('');
    try {
      await hrService.clockIn();
      await loadData();
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Clock-in failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleClockOut = async () => {
    setActionLoading(true);
    setError('');
    try {
      await hrService.clockOut(15); // Deduced 15 minutes break
      await loadData();
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Clock-out failed.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-100">Attendance Console</h1>
        <p className="text-stone-405 text-sm mt-1">
          Perform your clock-ins and keep track of daily shift attendance logging.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Main Console section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Punch Card Controller */}
        <Card className="lg:col-span-1 border-stone-880 bg-stone-900/40 p-6 flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 bg-stone-850 rounded-bl-xl text-[10px] text-stone-400 font-bold uppercase tracking-wider">
            Today Shift
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest">Active Server Time</h3>
            <div className="text-3xl font-mono font-semibold text-stone-100 tracking-wider">
              {timeStr || '00:00:00 AM'}
            </div>
          </div>

          <div className="w-24 h-24 rounded-full border border-stone-800 flex items-center justify-center bg-stone-950/40 relative shadow-inner">
            <Clock size={36} className={`${todayStatus?.is_clocked_in ? 'text-violet-500 stroke-[1.8] animate-pulse' : 'text-stone-500'}`} />
          </div>

          {/* Current Punch log summary */}
          <div className="w-full bg-stone-950/40 border border-stone-855 rounded-xl p-3 space-y-2 text-xs font-semibold text-stone-300">
            <div className="flex justify-between">
              <span className="text-stone-500">Punch In:</span>
              <span>
                {todayStatus?.clock_in_time 
                  ? new Date(todayStatus.clock_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '--:--'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Punch Out:</span>
              <span>
                {todayStatus?.clock_out_time 
                  ? new Date(todayStatus.clock_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '--:--'}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-850 pt-2 text-stone-100">
              <span className="text-stone-500">Working shifts hours:</span>
              <span>{todayStatus?.working_hours?.toFixed(2) || '0.00'} Hrs</span>
            </div>
          </div>

          {/* Clock triggers buttons */}
          <div className="w-full">
            {!todayStatus?.is_clocked_in && !todayStatus?.clock_out_time ? (
              <Button
                onClick={handleClockIn}
                disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-605 text-stone-100 font-semibold"
              >
                <LogIn size={16} />
                {actionLoading ? 'Loading...' : 'Clock In Today'}
              </Button>
            ) : todayStatus?.is_clocked_in ? (
              <Button
                onClick={handleClockOut}
                disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 bg-stone-900 border border-stone-800 hover:bg-stone-850 text-stone-200 font-semibold"
              >
                <LogOut size={16} />
                {actionLoading ? 'Loading...' : 'Clock Out (Checkout)'}
              </Button>
            ) : (
              <div className="w-full py-2.5 rounded-lg border border-emerald-900/50 bg-emerald-950/20 text-emerald-400 text-xs font-semibold">
                Daily Shift Successfully Logged
              </div>
            )}
          </div>
        </Card>

        {/* Right: Team Statistics list (management only) */}
        <div className="lg:col-span-2 space-y-6">
          {stats ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Card className="bg-stone-900/20 border-stone-800 p-4 space-y-2">
                <span className="text-[10px] text-stone-500 font-bold uppercase">Staff Headcount</span>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-stone-200">{stats.total_headcount}</span>
                  <UserCheck size={18} className="text-violet-500" />
                </div>
              </Card>

              <Card className="bg-stone-900/20 border-stone-800 p-4 space-y-2">
                <span className="text-[10px] text-stone-500 font-bold uppercase">Active Clocked-In</span>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-stone-200">{stats.clocked_in_count}</span>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>
              </Card>

              <Card className="bg-stone-900/20 border-stone-800 p-4 space-y-2 col-span-2 md:col-span-1">
                <span className="text-[10px] text-stone-500 font-bold uppercase">Late Clock-Ins</span>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-stone-200">{stats.late_arrivals_count}</span>
                  <AlertTriangle size={18} className="text-amber-500" />
                </div>
              </Card>
            </div>
          ) : (
            <div className="p-5 border border-stone-800 rounded-2xl bg-stone-950/40 text-stone-400 text-xs leading-relaxed font-semibold">
              Management and compliance stats widgets are reserved for Admin, HR, and Managers roles.
            </div>
          )}

          {/* History Lists */}
          <Card className="border-stone-800 bg-stone-900/10 p-5 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-stone-850">
              <h3 className="font-semibold text-stone-200 flex items-center gap-2">
                <History size={16} className="text-violet-500" />
                Personal Clock Records
              </h3>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-stone-500 border-b border-stone-850 pb-2 font-bold uppercase text-[9px] tracking-wider">
                    <th className="py-2.5">Date</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Working Hours</th>
                    <th>Break Duration</th>
                    <th className="text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((rec) => (
                    <tr key={rec.id} className="border-b border-stone-850/50 hover:bg-stone-850/20 transition-colors">
                      <td className="py-2.5 font-semibold text-stone-300">{rec.date}</td>
                      <td className="font-mono text-stone-404">
                        {new Date(rec.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="font-mono text-stone-404">
                        {rec.clock_out 
                          ? new Date(rec.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="font-bold text-stone-300">{rec.working_hours.toFixed(2)} hrs</td>
                      <td className="text-stone-500">{rec.break_time} min</td>
                      <td className="text-right">
                        <Badge 
                          variant="outline" 
                          className={
                            rec.status === 'Present' ? 'border-emerald-900/50 bg-emerald-950/20 text-emerald-400 text-[10px]' :
                            rec.status === 'Late' ? 'border-amber-900/50 bg-amber-950/20 text-amber-400 text-[10px]' :
                            'border-stone-800 bg-stone-900 text-stone-400 text-[10px]'
                          }
                        >
                          {rec.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-stone-500 font-semibold">
                        No attendance records logged.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
