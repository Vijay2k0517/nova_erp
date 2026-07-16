'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { Employee } from '@/types/hr';
import { 
  Search, Grid, List as ListIcon, Download, Plus, 
  X, Eye, ChevronLeft, ChevronRight 
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

export default function EmployeeDirectoryPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [userRole, setUserRole] = useState('');
  
  // Filtering & Pagination states
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Form Fields for new employee
  const [showAddModal, setShowAddModal] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Employee');
  const [department, setDepartment] = useState('Technical');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [salary, setSalary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      if (typeof window !== "undefined") {
        setUserRole(localStorage.getItem("nova_user_role") || "Employee");
      }
    }
    loadConfig();
  }, []);

  async function fetchEmployees() {
    setLoading(true);
    setError('');
    try {
      const data = await hrService.listEmployees({
        search: search || undefined,
        department: deptFilter || undefined,
        status_filter: statusFilter || undefined,
        role: roleFilter || undefined,
        page,
        limit: 12
      });
      setEmployees(data);
      // Mock total count calculation
      setTotalCount(data.length === 12 ? 150 : data.length);
    } catch (err) {
      setError('Failed to fetch employee directories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEmployees();
  }, [search, deptFilter, statusFilter, roleFilter, page]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !email || !password) return;

    setSubmitting(true);
    setError('');
    try {
      await hrService.createEmployee({
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        role: role as Employee['role'],
        department,
        designation,
        phone,
        employee_status: 'Full-Time',
        salary: salary ? parseFloat(salary) : undefined
      });
      setShowAddModal(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      setDesignation('');
      setPhone('');
      setSalary('');
      fetchEmployees();
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ['id', 'email', 'first_name', 'last_name', 'role', 'department', 'designation', 'status'];
    const rows = employees.map(emp => [
      emp.id,
      emp.email,
      emp.first_name,
      emp.last_name,
      emp.role,
      emp.department,
      emp.designation || 'Specialist',
      emp.employee_status || 'Full-Time'
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `nova_employee_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const canManage = userRole === 'Admin' || userRole === 'HR';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-100">Employee Directory</h1>
          <p className="text-stone-405 text-sm mt-1">
            Browse corporate employees registers, perform filtered searches, and export logs.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Switcher layouts */}
          <div className="flex border border-stone-800 bg-stone-900 rounded-lg p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded transition-all ${viewMode === 'table' ? 'bg-stone-800 text-stone-100' : 'text-stone-450 hover:text-stone-200'}`}
              title="Table view"
            >
              <ListIcon size={16} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition-all ${viewMode === 'grid' ? 'bg-stone-800 text-stone-100' : 'text-stone-450 hover:text-stone-200'}`}
              title="Gid cards"
            >
              <Grid size={16} />
            </button>
          </div>

          <Button
            onClick={handleExportCSV}
            variant="outline"
            className="flex items-center gap-2 border-stone-800 text-stone-300 font-semibold"
          >
            <Download size={15} />
            Export CSV
          </Button>

          {canManage && (
            <Button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-violet-605 to-indigo-605 text-stone-100 border-none font-semibold"
            >
              <Plus size={16} />
              Add Employee
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Filter Toolbar */}
      <Card className="bg-stone-900/10 border-stone-800 p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-3 text-stone-500 h-4 w-4" />
          <Input
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            placeholder="Search by name, email, or designation..."
            className="pl-9 bg-stone-950/40 border-stone-800"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <select
            value={deptFilter}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setDeptFilter(e.target.value); setPage(1); }}
            className="bg-stone-950/40 border border-stone-850 text-stone-200 text-xs rounded-lg p-2.5 focus:border-violet-500 focus:outline-none font-semibold"
          >
            <option value="">All Departments</option>
            <option value="Technical">Technical</option>
            <option value="Sales">Sales</option>
            <option value="HR">HR</option>
            <option value="Procurement">Procurement</option>
            <option value="Finance">Finance</option>
            <option value="QA">QA</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setStatusFilter(e.target.value); setPage(1); }}
            className="bg-stone-950/40 border border-stone-850 text-stone-200 text-xs rounded-lg p-2.5 focus:border-violet-500 focus:outline-none font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="Full-Time">Full-Time</option>
            <option value="Part-Time">Part-Time</option>
            <option value="Contractor">Contractor</option>
            <option value="On-Leave">On-Leave</option>
            <option value="Terminated">Terminated</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setRoleFilter(e.target.value); setPage(1); }}
            className="bg-stone-950/40 border border-stone-850 text-stone-200 text-xs rounded-lg p-2.5 focus:border-violet-500 focus:outline-none font-semibold"
          >
            <option value="">All Rules</option>
            <option value="Admin">Admin</option>
            <option value="HR">HR</option>
            <option value="Manager">Manager</option>
            <option value="Employee">Employee</option>
          </select>
        </div>
      </Card>

      {/* Primary listings */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader size="lg" />
        </div>
      ) : viewMode === 'table' ? (
        <Card className="border-stone-800 bg-stone-900/10 p-5">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="text-stone-500 border-b border-stone-855 pb-2 font-bold uppercase text-[9px] tracking-wider">
                  <th className="py-3">Name</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Email</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => {
                  const initials = `${emp.first_name[0]}${emp.last_name[0]}`.toUpperCase();
                  return (
                    <tr key={emp.id} className="border-b border-stone-850/50 hover:bg-stone-850/20 transition-colors">
                      <td className="py-3 flex items-center space-x-3">
                        <Avatar fallback={initials} className="h-8 w-8 border border-stone-800 bg-stone-955 text-stone-400 text-[10px] font-bold" />
                        <div>
                          <Link href={`/employees/${emp.id}`} className="font-bold text-stone-200 hover:text-violet-405 block">
                            {emp.first_name} {emp.last_name}
                          </Link>
                          <span className="text-[9px] text-stone-500 py-0.5 px-1.5 rounded bg-stone-880/40 inline-block font-extrabold">{emp.role}</span>
                        </div>
                      </td>
                      <td className="font-semibold text-stone-400">{emp.department}</td>
                      <td className="font-semibold text-stone-400">{emp.designation || 'Specialist'}</td>
                      <td className="font-mono text-stone-500">{emp.email}</td>
                      <td className="text-stone-400">
                        {emp.joining_date 
                          ? new Date(emp.joining_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
                          : 'No Date'}
                      </td>
                      <td>
                        <Badge 
                          variant="outline"
                          className={
                            emp.employee_status === 'Full-Time' ? 'border-emerald-900/50 bg-emerald-950/20 text-emerald-450 text-[9px]' :
                            emp.employee_status === 'On-Leave' ? 'border-amber-900/50 bg-amber-955/20 text-amber-450 text-[9px]' :
                            'border-stone-800 bg-stone-900 text-stone-500 text-[9px]'
                          }
                        >
                          {emp.employee_status || 'Full-Time'}
                        </Badge>
                      </td>
                      <td className="text-right">
                        <Link 
                          href={`/employees/${emp.id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-800 text-[10px] font-bold text-stone-300 transition-colors"
                        >
                          <Eye size={12} />
                          Profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* Grid Mode Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {employees.map((emp) => {
            const initials = `${emp.first_name[0]}${emp.last_name[0]}`.toUpperCase();
            return (
              <Card key={emp.id} className="border-stone-800 bg-stone-900/20 p-5 flex flex-col items-center text-center space-y-3 relative overflow-hidden group hover:border-stone-700 transition-all duration-300">
                <Avatar fallback={initials} className="h-16 w-16 border-2 border-stone-850 bg-stone-950 text-sm font-bold text-stone-400" />

                <div>
                  <Link href={`/employees/${emp.id}`} className="font-bold text-stone-200 hover:text-violet-400 text-sm block">
                    {emp.first_name} {emp.last_name}
                  </Link>
                  <span className="text-[10px] text-stone-405 font-medium">{emp.designation || 'Specialist'}</span>
                </div>

                <Badge variant="outline" className="border-stone-850 text-stone-400 text-[9.5px] font-semibold uppercase">
                  {emp.department} • {emp.employee_status || 'Full-Time'}
                </Badge>

                <div className="w-full border-t border-stone-850 pt-3 flex justify-center">
                  <Link 
                    href={`/employees/${emp.id}`}
                    className="w-full py-1.5 rounded border border-stone-805 hover:bg-stone-800 text-[10px] text-stone-300 font-bold tracking-wider"
                  >
                    View Details
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination wrapper */}
      <div className="flex justify-between items-center border-t border-stone-850 pt-4 mt-6">
        <span className="text-xs text-stone-500 font-bold">
          Showing {employees.length} of {totalCount} records
        </span>
        <div className="flex gap-2">
          <Button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            variant="outline"
            className="flex items-center gap-1 border-stone-800 text-xs font-semibold px-3"
          >
            <ChevronLeft size={14} />
            Prev
          </Button>
          <Button
            onClick={() => setPage(p => p + 1)}
            disabled={employees.length < 12}
            variant="outline"
            className="flex items-center gap-1 border-stone-800 text-xs font-semibold px-3"
          >
            Next
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>

      {/* Add Employee Modal Form Overlay */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-stone-500 hover:text-stone-300 p-1 hover:bg-stone-800 rounded-full"
            >
              <X size={16} />
            </button>

            <h3 className="text-lg font-bold text-stone-100 mb-1">Add Employee</h3>
            <p className="text-xs text-stone-400 mb-6">Create a new corporate workforce profile directory.</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">First Name</label>
                  <Input
                    value={firstName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFirstName(e.target.value)}
                    placeholder="e.g. Rahul"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Last Name</label>
                  <Input
                    value={lastName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLastName(e.target.value)}
                    placeholder="e.g. Verma"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Email Address</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                  placeholder="name@novaerp.com"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Phone</label>
                  <Input
                    value={phone}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                    placeholder="e.g. +91-9876543210"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Designation</label>
                  <Input
                    value={designation}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDesignation(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                  />
                </div>
              </div>              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Department</label>
                  <select
                    value={department}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDepartment(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-500 focus:outline-none transition-colors font-semibold"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Sales">Sales</option>
                    <option value="HR">HR</option>
                    <option value="Procurement">Procurement</option>
                    <option value="Finance">Finance</option>
                    <option value="QA">QA</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Authorization Role</label>
                  <select
                    value={role}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-505 focus:outline-none transition-colors font-semibold"
                  >
                    <option value="Employee">Employee</option>
                    <option value="Manager">Manager</option>
                    <option value="HR">HR</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Initial Password</label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Monthly Salary ($)</label>
                  <Input
                    type="number"
                    value={salary}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSalary(e.target.value)}
                    placeholder="e.g. 7500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-850 pt-5 mt-6 animate-out">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-stone-805 text-stone-400 hover:bg-stone-850 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-violet-600 hover:bg-violet-500 text-stone-101 border-none text-xs font-semibold"
                >
                  {submitting ? 'Registering...' : 'Enroll Employee'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
