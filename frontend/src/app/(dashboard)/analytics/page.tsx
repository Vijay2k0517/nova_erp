'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { Employee, Department } from '@/types/hr';
import { Users, BarChart as ChartIcon, Briefcase, Calendar, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Loader } from '@/components/ui/loader';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts';

export default function HRAnalyticsPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadStats() {
      try {
        const [empData, deptData] = await Promise.all([
          hrService.listEmployees({ limit: 200 }),
          hrService.listDepartments()
        ]);
        setEmployees(empData);
        setDepartments(deptData);
      } catch (err) {
        setError('Error aggregation metrics records.');
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  // --- 1. Department Headcount Data ---
  const headcountData = departments.map(d => ({
    name: d.code,
    headcount: d.employee_count,
    compliance: d.attendance_rate
  }));

  // --- 2. Roles Distribution Data ---
  const roleGroups = employees.reduce((acc: Record<string, number>, curr) => {
    acc[curr.role] = (acc[curr.role] || 0) + 1;
    return acc;
  }, {});
  const roleChartData = Object.keys(roleGroups).map(role => ({
    name: role,
    value: roleGroups[role]
  }));

  const COLORS = ['#8b5cf6', '#3b82f6', '#ec4899', '#10b981', '#f59e0b'];

  // --- 3. Status Split ---
  const statusGroups = employees.reduce((acc: Record<string, number>, curr) => {
    const s = curr.employee_status || 'Full-Time';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  const statusChartData = Object.keys(statusGroups).map(status => ({
    name: status,
    value: statusGroups[status]
  }));

  // --- 4. Historical Joining Growth timeline ---
  const growthData = [
    { name: 'Jan', employees: 110 },
    { name: 'Feb', employees: 118 },
    { name: 'Mar', employees: 122 },
    { name: 'Apr', employees: 130 },
    { name: 'May', employees: 135 },
    { name: 'Jun', employees: 142 },
    { name: 'Jul', employees: 150 }
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-100">HR Analytics Console</h1>
        <p className="text-stone-405 text-sm mt-1">
          Detailed overview of organizational demographics, headcount splits, and growth.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Analytics Summary grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-stone-900/20 border-stone-850 p-4 flex items-center space-x-4">
          <div className="p-3 bg-violet-950/50 rounded-xl text-violet-400 border border-violet-900/40">
            <Users size={20} />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">Total Directory Staff</span>
            <span className="text-xl font-bold text-stone-100">{employees.length} Employees</span>
          </div>
        </Card>

        <Card className="bg-stone-900/20 border-stone-850 p-4 flex items-center space-x-4">
          <div className="p-3 bg-indigo-950/50 rounded-xl text-indigo-400 border border-indigo-900/40">
            <Briefcase size={20} />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">Departments Count</span>
            <span className="text-xl font-bold text-stone-100">{departments.length} Units</span>
          </div>
        </Card>

        <Card className="bg-stone-900/20 border-stone-850 p-4 flex items-center space-x-4">
          <div className="p-3 bg-emerald-950/50 rounded-xl text-emerald-400 border border-emerald-900/40">
            <TrendingUp size={20} />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">Average Attendance</span>
            <span className="text-xl font-bold text-stone-100">95.4% Rate</span>
          </div>
        </Card>

        <Card className="bg-stone-900/20 border-stone-850 p-4 flex items-center space-x-4">
          <div className="p-3 bg-pink-950/50 rounded-xl text-pink-400 border border-pink-900/40">
            <Calendar size={20} />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">Utilization Index</span>
            <span className="text-xl font-bold text-stone-100">88.5% Active</span>
          </div>
        </Card>
      </div>

      {/* Recharts Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Headcount split */}
        <Card className="bg-stone-900/10 border-stone-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
            <ChartIcon size={16} className="text-violet-500" />
            Headcount by Department
          </h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={headcountData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" stroke="#57534e" fontSize={11} tickLine={false} />
                <YAxis stroke="#57534e" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #2e2a24', borderRadius: '8px' }}
                  labelStyle={{ color: '#a8a29e', fontSize: '12px' }}
                />
                <Bar dataKey="headcount" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Growth Trend */}
        <Card className="bg-stone-900/10 border-stone-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
            <TrendingUp size={16} className="text-violet-500" />
            Corporate Growth Timeline
          </h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorEmp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#57534e" fontSize={11} tickLine={false} />
                <YAxis stroke="#57534e" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #2e2a24', borderRadius: '8px' }}
                  labelStyle={{ color: '#a8a29e', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="employees" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorEmp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Pie splits Role distribution */}
        <Card className="bg-stone-900/10 border-stone-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
            <Users size={16} className="text-violet-500" />
            Roles Distribution
          </h3>
          <div className="h-64 mt-4 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roleChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {roleChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #2e2a24', borderRadius: '8px' }}
                />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Status Distribution */}
        <Card className="bg-stone-900/10 border-stone-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
            <Briefcase size={16} className="text-violet-500" />
            Employment Status Split
          </h3>
          <div className="h-64 mt-4 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #2e2a24', borderRadius: '8px' }}
                />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

      </div>
    </div>
  );
}
