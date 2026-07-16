'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { Department, Employee } from '@/types/hr';
import { Plus, Users, CheckCircle2, Bookmark } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Badge } from '@/components/ui/badge';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [userRole, setUserRole] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [managerId, setManagerId] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function initPage() {
      try {
        const [depts, emps] = await Promise.all([
          hrService.listDepartments(),
          hrService.listEmployees()
        ]);
        setDepartments(depts);
        setEmployees(emps);
        
        if (typeof window !== "undefined") {
          setUserRole(localStorage.getItem("nova_user_role") || "Employee");
        }
      } catch (err) {
        setError('Failed to load department dashboard details.');
      } finally {
        setLoading(false);
      }
    }
    initPage();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;
    
    setSubmitting(true);
    setError('');
    try {
      const created = await hrService.createDepartment({
        name,
        code: code.toUpperCase(),
        manager_id: managerId || undefined,
        description,
        status: 'Active'
      });
      setDepartments((prev) => [...prev, created]);
      setShowAddModal(false);
      setName('');
      setCode('');
      setManagerId('');
      setDescription('');
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Failed to submit department.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const canManage = userRole === 'Admin' || userRole === 'HR';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-100">Department Dashboard</h1>
          <p className="text-stone-405 text-sm mt-1">
            Overview of company subdivisions, metrics aggregates, and managers assignments.
          </p>
        </div>

        {canManage && (
          <Button 
            onClick={() => setShowAddModal(true)} 
            className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border-none font-semibold text-stone-100"
          >
            <Plus size={16} />
            Create Department
          </Button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departments.map((dept) => {
          const initials = dept.manager_name
            ? dept.manager_name.split(' ').map(n => n[0]).join('').toUpperCase()
            : 'M';
            
          return (
            <Card key={dept.id} className="relative overflow-hidden border-stone-800 bg-stone-900/30 backdrop-blur-sm p-6 space-y-4 hover:border-stone-700 transition-all duration-300">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg text-stone-100 w-48 truncate">{dept.name}</h3>
                  <Badge variant="outline" className="border-stone-800 text-stone-400 text-[10px] uppercase font-bold tracking-wider">
                    {dept.code}
                  </Badge>
                </div>
                <Badge variant={dept.status === 'Active' ? 'success' : 'secondary'} className={dept.status === 'Active' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/50 text-[10px]' : 'bg-stone-800 text-stone-400 text-[10px]'}>
                  {dept.status}
                </Badge>
              </div>

              <p className="text-xs text-stone-400 font-medium leading-relaxed min-h-[40px] line-clamp-2">
                {dept.description || 'No description provided.'}
              </p>

              <div className="border-t border-stone-850 pt-4 grid grid-cols-2 gap-4">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-stone-500 font-bold uppercase">Staff Headcount</span>
                  <div className="flex items-center space-x-1.5 text-stone-200">
                    <Users size={14} className="text-violet-500" />
                    <span className="text-sm font-semibold">{dept.employee_count} Persons</span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] text-stone-500 font-bold uppercase">Attendance Compliance</span>
                  <div className="flex items-center space-x-1.5 text-stone-200">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                    <span className="text-sm font-semibold">{dept.attendance_rate}%</span>
                  </div>
                </div>
              </div>

              {/* Manager assignment line */}
              <div className="border-t border-stone-850 pt-4 flex items-center space-x-3">
                <Avatar fallback={dept.manager_name || 'M'} className="h-8 w-8 border border-stone-800 bg-stone-950 text-[10px]" />
                <div className="flex flex-col">
                  <span className="text-[9px] text-stone-500 font-bold uppercase">Department Supervisor</span>
                  <span className="text-xs font-semibold text-stone-300 w-44 truncate">
                    {dept.manager_name || 'Unassigned'}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {departments.length === 0 && (
        <div className="flex flex-col items-center justify-center p-20 border border-stone-800 rounded-2xl bg-stone-900/10 text-stone-500">
          <Bookmark size={40} className="stroke-[1.5] mb-3" />
          <p className="text-sm">No departments registered yet.</p>
        </div>
      )}

      {/* Add Department Overlay Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-stone-100 mb-1">Create Department</h3>
            <p className="text-xs text-stone-400 mb-6">Create a corporate division unit with assigned manager.</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Division Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sales Operations Group"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Department Code</label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. DEPT-SALES"
                  maxLength={15}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Department Leader (Manager)</label>
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-500 focus:outline-none transition-colors"
                >
                  <option value="">Select Supervisor...</option>
                  {employees
                    .filter((e) => e.role === 'Manager')
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name} ({emp.department})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-stone-400 font-bold uppercase mb-1 block">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Brief explanation of division operations..."
                  className="w-full bg-stone-950 border border-stone-800 text-stone-200 rounded-lg p-2.5 text-sm focus:border-violet-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-850 pt-5 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-stone-800 text-stone-400 hover:bg-stone-850 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-violet-600 hover:bg-violet-505 text-stone-100 text-xs font-semibold"
                >
                  {submitting ? 'Creating...' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
