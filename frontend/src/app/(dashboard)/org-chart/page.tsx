'use client';

import React, { useState, useEffect } from 'react';
import { hrService } from '@/services/hr-service';
import { OrgNode } from '@/types/hr';
import { ChevronDown, ChevronRight, Users, Mail, Compass, Briefcase, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Loader } from '@/components/ui/loader';

export default function OrgChartPage() {
  const [treeData, setTreeData] = useState<OrgNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scale, setScale] = useState(1);
  const [selectedNode, setSelectedNode] = useState<OrgNode | null>(null);

  useEffect(() => {
    async function loadTree() {
      try {
        const data = await hrService.getOrgChart();
        setTreeData(data);
      } catch (err) {
        setError('Failed to load corporate organizational diagram.');
      } finally {
        setLoading(false);
      }
    }
    loadTree();
  }, []);

  const handleZoom = (zoomIn: boolean) => {
    setScale((prev) => {
      const next = zoomIn ? prev + 0.1 : prev - 0.1;
      return Math.min(Math.max(next, 0.5), 1.5);
    });
  };

  const handleResetZoom = () => setScale(1);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  // Recursive Tree Node Component
  const TreeNodeComponent = ({ node, isLast = false }: { node: OrgNode; isLast?: boolean }) => {
    const [expanded, setExpanded] = useState(true);

    const hasChildren = node.children && node.children.length > 0;
    const initials = node.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    return (
      <div className="flex flex-col items-center relative">
        {/* Node Card */}
        <div 
          onClick={() => setSelectedNode(node)}
          className={`flex flex-col items-center bg-stone-900/60 dark:bg-stone-950/80 backdrop-blur-md border ${selectedNode?.id === node.id ? 'border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.15)]' : 'border-stone-800'} dark:border-stone-800/80 rounded-xl p-4 w-60 hover:border-violet-500/50 hover:shadow-lg transition-all duration-300 cursor-pointer group z-10`}
        >
          <div className="relative mb-3">
            <Avatar fallback={node.name} className="h-14 w-14 border-2 border-stone-800 group-hover:border-violet-500/50 transition-colors" />
            <div className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-stone-900 ${node.role === 'Admin' ? 'bg-indigo-500' : node.role === 'HR' ? 'bg-pink-500' : node.role === 'Manager' ? 'bg-cyan-500' : 'bg-emerald-500'}`} title={node.role} />
          </div>

          <h4 className="font-semibold text-stone-100 text-center text-sm truncate w-full">{node.name}</h4>
          <p className="text-xs text-stone-400 text-center font-medium mt-1 truncate w-full">{node.designation}</p>
          
          <div className="mt-2.5 px-2 py-0.5 rounded bg-stone-800 text-[10px] text-stone-400 font-bold group-hover:text-stone-300 transition-colors">
            {node.department}
          </div>

          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              className="mt-3 p-1 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-stone-200 transition-all border border-stone-700"
            >
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          )}
        </div>

        {/* Tree Links: CSS Connection Line Grid */}
        {hasChildren && expanded && (
          <div className="flex flex-col items-center w-full">
            {/* Vertical Line below card */}
            <div className="w-[1.5px] h-8 bg-stone-800 dark:bg-stone-800/60" />
            
            {/* Horizontal connectors Wrapper */}
            <div className="flex relative pt-6 gap-6">
              {/* Connector line overlay */}
              <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-stone-850 dark:bg-stone-800/40" style={{ left: '120px', right: '120px' }} />
              
              {node.children.map((child, idx) => {
                const isChildLast = idx === node.children.length - 1;
                const isChildFirst = idx === 0;
                
                return (
                  <div key={child.id} className="relative flex flex-col items-center">
                    {/* Vertical Connector matching parent horizontal line */}
                    <div className="absolute -top-6 w-[1.5px] h-6 bg-stone-800 dark:bg-stone-800/40" />
                    
                    {/* Lateral extension line connectors */}
                    {node.children.length > 1 && (
                      <div className={`absolute -top-6 h-[1.5px] bg-stone-800 dark:bg-stone-800/40`} 
                        style={{
                          left: isChildFirst ? '50%' : '0',
                          right: isChildLast ? '50%' : '0',
                          width: '50%'
                        }}
                      />
                    )}
                    
                    <TreeNodeComponent node={child} isLast={isChildLast} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative flex flex-col space-y-6">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-100">Reporting Structure</h1>
          <p className="text-stone-400 text-sm mt-1">
            Visual hierarchy structure of reporting lines and operational roles.
          </p>
        </div>

        {/* Canvas Toolbar Controls */}
        <div className="flex items-center space-x-2 bg-stone-900 border border-stone-800 rounded-lg p-1.5 shadow-sm self-start">
          <button 
            onClick={() => handleZoom(false)}
            className="p-1.5 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-250 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-bold text-stone-400 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button 
            onClick={() => handleZoom(true)}
            className="p-1.5 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-250 transition-colors"
            title="Zoom In"
          >
            <ZoomIn size={16} />
          </button>
          <div className="h-4 w-[1px] bg-stone-850" />
          <button 
            onClick={handleResetZoom}
            className="p-1.5 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-250 transition-colors"
            title="Reset Fit"
          >
            <Maximize size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-900/50 bg-red-950/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Corporate Tree Graphic Container */}
      <div className="flex-1 min-h-[70vh] border border-stone-800 bg-stone-950/30 dark:bg-stone-950/50 rounded-2xl overflow-auto relative p-12 transition-all shadow-inner">
        <div 
          className="flex justify-center transition-all duration-200 origin-top"
          style={{ transform: `scale(${scale})` }}
        >
          {treeData.length > 0 ? (
            <div className="flex gap-16 justify-center">
              {treeData.map(root => (
                <TreeNodeComponent key={root.id} node={root} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-3 py-20 text-stone-500">
              <Users size={48} className="stroke-[1.5]" />
              <p className="text-sm">No reporting hierarchy loaded.</p>
            </div>
          )}
        </div>
      </div>

      {/* Slide-out details drawer profile */}
      {selectedNode && (
        <div className="fixed inset-y-0 right-0 w-80 bg-stone-900 border-l border-stone-800 shadow-2xl z-50 p-6 flex flex-col justify-between transition-transform animate-in slide-in-from-right duration-350">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-stone-805 pb-4">
              <h3 className="font-bold text-stone-100">Employee Details</h3>
              <button 
                onClick={() => setSelectedNode(null)}
                className="text-stone-400 hover:text-stone-200 text-sm font-medium"
              >
                Close
              </button>
            </div>

            <div className="flex flex-col items-center py-4 bg-stone-950/40 rounded-xl border border-stone-850 p-4">
              <Avatar fallback={selectedNode.name} className="h-20 w-20 border-2 border-stone-800 mb-4" />
              <h4 className="font-bold text-stone-105">{selectedNode.name}</h4>
              <p className="text-xs text-stone-405 mt-1 font-semibold">{selectedNode.designation}</p>
            </div>

            <div className="space-y-4 text-xs font-semibold">
              <div className="flex items-center space-x-3 text-stone-300">
                <Compass size={15} className="text-violet-500" />
                <span className="text-stone-400">Department:</span>
                <span>{selectedNode.department}</span>
              </div>
              <div className="flex items-center space-x-3 text-stone-300">
                <Briefcase size={15} className="text-violet-500" />
                <span className="text-stone-400">Authority Role:</span>
                <span className="px-2 py-0.5 rounded bg-stone-800 text-[10px] text-stone-300 font-bold">{selectedNode.role}</span>
              </div>
              <div className="flex items-center space-x-3 text-stone-300">
                <Mail size={15} className="text-violet-500" />
                <span className="text-stone-400">Email Address:</span>
                <span className="truncate max-w-[150px]">{selectedNode.email}</span>
              </div>
            </div>
          </div>

          <a 
            href={`/employees/${selectedNode.id}`}
            className="w-full py-2.5 rounded-lg border border-stone-800 hover:bg-stone-800 text-stone-102 hover:text-stone-100 text-xs font-semibold text-center mt-6 transition-all"
          >
            Open Full Profile
          </a>
        </div>
      )}
    </div>
  );
}
