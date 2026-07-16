'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { hrService } from '@/services/hr-service';
import { Employee } from '@/types/hr';
import { 
  User, Mail, Phone, Calendar, DollarSign, 
  Upload, Download, FileText, ChevronLeft 
 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { Badge } from '@/components/ui/badge';

export default function EmployeeProfilePage() {
  const params = useParams();
  const idStr = Array.isArray(params.id) ? params.id[0] : params.id || '';
  const router = useRouter();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'work' | 'documents'>('overview');
  const [userRole, setUserRole] = useState('');
  
  // Document uploading form
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function loadProfile() {
    if (!idStr) return;
    try {
      const data = await hrService.getEmployeeById(idStr);
      setEmployee(data);
      if (typeof window !== "undefined") {
        setUserRole(localStorage.getItem("nova_user_role") || "Employee");
      }
    } catch (err) {
      setError('Failed to load employee profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, [idStr]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !employee) return;

    setUploading(true);
    setError('');
    try {
      const attachment = await hrService.uploadEmployeeDocument(employee.id, uploadFile);
      setEmployee(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          documents: [...(prev.documents || []), attachment]
        };
      });
      setUploadFile(null);
    } catch (err) {
      const apiErr = err as { response?: { data?: { detail?: string } } };
      setError(apiErr.response?.data?.detail || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <p className="text-stone-400">Employee profile not found.</p>
        <Button onClick={() => router.push('/employees')} variant="outline">
          Back to Directory
        </Button>
      </div>
    );
  }

  const initials = `${employee.first_name[0]}${employee.last_name[0]}`.toUpperCase();
  const formatSalary = (val?: number) => {
    if (val === undefined || val === null) return 'Restricted Access';
    return `$${val.toLocaleString()} / Month`;
  };

  return (
    <div className="space-y-6">
      
      {/* Back link */}
      <button 
        onClick={() => router.push('/employees')}
        className="flex items-center gap-1.5 text-stone-450 hover:text-stone-200 text-xs font-bold transition-colors"
      >
        <ChevronLeft size={14} />
        Back to Directory
      </button>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Header Container */}
      <Card className="border-stone-800 bg-stone-900/40 p-6 flex flex-col md:flex-row gap-6 items-center md:items-start text-center md:text-left relative overflow-hidden">
        <Avatar fallback={initials} className="h-20 w-20 border-2 border-stone-805 bg-stone-950 text-stone-300 text-xl font-bold" />

        <div className="space-y-3 flex-1">
          <div>
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <h2 className="text-xl font-bold text-stone-100">{employee.first_name} {employee.last_name}</h2>
              <Badge variant="outline" className="border-stone-800 text-stone-400 text-[10px] uppercase font-bold self-center">
                {employee.role}
              </Badge>
            </div>
            <p className="text-sm text-stone-405 font-medium mt-1">{employee.designation || 'Staff Associate'}</p>
          </div>

          <div className="flex flex-wrap gap-2 justify-center md:justify-start">
            <Badge variant="outline" className="border-violet-900/40 bg-violet-955/20 text-violet-400 text-[10px] font-semibold">
              {employee.department} Division
            </Badge>
            <Badge variant="outline" className="border-stone-805 text-stone-400 text-[10px]">
              {employee.employee_status || 'Full-Time'}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Profile Sections tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Sidebar Tabs selectors */}
        <div className="lg:col-span-1 flex flex-col space-y-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-3 rounded-lg text-left text-xs font-bold transition-all border ${activeTab === 'overview' ? 'bg-stone-850/50 text-stone-100 border-stone-800' : 'text-stone-405 hover:bg-stone-890/30 hover:text-stone-200 border-transparent'}`}
          >
            Overview & Background
          </button>
          <button
            onClick={() => setActiveTab('work')}
            className={`px-4 py-3 rounded-lg text-left text-xs font-bold transition-all border ${activeTab === 'work' ? 'bg-stone-850/50 text-stone-100 border-stone-800' : 'text-stone-405 hover:bg-stone-890/30 hover:text-stone-200 border-transparent'}`}
          >
            Employment Details
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-3 rounded-lg text-left text-xs font-bold transition-all border ${activeTab === 'documents' ? 'bg-stone-850/50 text-stone-100 border-stone-800' : 'text-stone-405 hover:bg-stone-890/30 hover:text-stone-200 border-transparent'}`}
          >
            Documents Attachments
          </button>
        </div>

        {/* Dynamic Display Panel */}
        <Card className="lg:col-span-3 border-stone-800 bg-stone-900/10 p-6">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Skills */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">Expertise Skills</h3>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(employee.skills || []).map((skill) => (
                    <span 
                      key={skill} 
                      className="px-2 py-1 rounded bg-stone-850 text-stone-300 text-[10px] font-bold border border-stone-800"
                    >
                      {skill}
                    </span>
                  ))}
                  {(employee.skills || []).length === 0 && (
                    <span className="text-stone-500 text-xs italic">No skills updated.</span>
                  )}
                </div>
              </div>

              {/* Education */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">Educational History</h3>
                <div className="space-y-2.5">
                  {(employee.education || []).map((edu, idx) => (
                    <div key={idx} className="flex justify-between items-start text-xs border-b border-stone-850/40 pb-2">
                      <div>
                        <div className="font-bold text-stone-305">{edu.degree}</div>
                        <div className="text-stone-405 font-medium">{edu.institution}</div>
                      </div>
                      <span className="text-stone-500 font-bold">Grad: {edu.year}</span>
                    </div>
                  ))}
                  {(employee.education || []).length === 0 && (
                    <span className="text-stone-500 text-xs italic block">No educational details specified.</span>
                  )}
                </div>
              </div>

              {/* Experience */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">Previous Employment Experience</h3>
                <div className="space-y-2.5">
                  {(employee.experience || []).map((exp, idx) => (
                    <div key={idx} className="flex justify-between items-start text-xs border-b border-stone-850/40 pb-2">
                      <div>
                        <div className="font-bold text-stone-305">{exp.designation}</div>
                        <div className="text-stone-405 font-medium">{exp.company}</div>
                      </div>
                      <span className="text-stone-500 font-bold">{exp.duration_months} Months</span>
                    </div>
                  ))}
                  {(employee.experience || []).length === 0 && (
                    <span className="text-stone-500 text-xs italic block">No past career logs listed.</span>
                  )}
                </div>
              </div>

              {/* Emergency Contact */}
              {employee.emergency_contact && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">Emergency Contact</h3>
                  <div className="grid grid-cols-2 gap-4 text-xs font-semibold pt-1">
                    <div>
                      <span className="text-stone-500 block">Name / Relation:</span>
                      <span className="text-stone-350">{employee.emergency_contact.name} ({employee.emergency_contact.relation})</span>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Phone:</span>
                      <span className="text-stone-350">{employee.emergency_contact.phone}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: WORK DETAILS */}
          {activeTab === 'work' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-4 border-b border-stone-850">
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block mb-1">Corporate Email</span>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                      <Mail size={14} className="text-violet-500" />
                      <span>{employee.email}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block mb-1">Phone Contact</span>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                      <Phone size={14} className="text-violet-500" />
                      <span>{employee.phone || 'Not provided'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block mb-1">Joining Date</span>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                      <Calendar size={14} className="text-violet-500" />
                      <span>
                        {employee.joining_date 
                          ? new Date(employee.joining_date).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })
                          : 'Not recorded'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block mb-1">Reporting Officer (Manager)</span>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                      <User size={14} className="text-violet-500" />
                      <span className="text-stone-400">ID: {employee.manager_id || 'Top Level Executive'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guared Salary Section */}
              <div className="pt-2">
                <span className="text-[10px] text-stone-500 uppercase font-bold block mb-1">Compensation Salary</span>
                <div className="flex items-center gap-2 text-sm font-bold text-stone-200">
                  <DollarSign size={16} className="text-emerald-500" />
                  <span>{formatSalary(employee.salary)}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-6">
              
              {/* File Attachment Uploader widget */}
              <form onSubmit={handleUpload} className="bg-stone-950/20 border border-stone-850 p-4 rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Upload size={18} className="text-stone-500" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-stone-300">Attach Document</span>
                    <input 
                      type="file" 
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUploadFile(e.target.files?.[0] || null)}
                      className="text-[10px] text-stone-500 font-semibold mt-1" 
                    />
                  </div>
                </div>
                <Button 
                  type="submit"
                  disabled={!uploadFile || uploading}
                  className="bg-violet-600 hover:bg-violet-500 text-stone-100 text-[10px] font-bold px-3 py-1.5 h-auto"
                >
                  {uploading ? 'Uploading...' : 'Save File'}
                </Button>
              </form>

              {/* List of files uploads */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">Uploaded Audit Documents</h3>
                <div className="space-y-2">
                  {(employee.documents || []).map((doc, idx) => (
                    <div 
                      key={idx} 
                      className="p-3 border border-stone-855 rounded-xl bg-stone-950/20 flex items-center justify-between text-xs font-semibold"
                    >
                      <div className="flex items-center gap-2 text-stone-350">
                        <FileText size={15} className="text-violet-400" />
                        <span className="max-w-[180px] truncate" title={doc.name}>
                          {doc.name}
                        </span>
                      </div>
                      <a 
                        href={`http://localhost:8000${doc.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-stone-400 hover:text-stone-200 hover:bg-stone-850 rounded"
                        title="Download file"
                      >
                        <Download size={14} />
                      </a>
                    </div>
                  ))}
                  {(employee.documents || []).length === 0 && (
                    <div className="py-8 text-center text-stone-500 font-semibold italic text-xs">
                      No uploaded document files are attached to this profile directory.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

        </Card>
      </div>

    </div>
  );
}
