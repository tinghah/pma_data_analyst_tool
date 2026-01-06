
import React from 'react';
import { User, AppState } from '../types';
import { 
  Database, 
  Settings2, 
  Filter, 
  BarChart4, 
  Menu,
  ChevronLeft,
  User as UserIcon,
  LogOut
} from 'lucide-react';
import { Button } from './ui';

interface SidebarProps {
  currentUser: User;
  currentStep: AppState['currentStep'];
  viewMode: AppState['viewMode'];
  isCollapsed: boolean;
  toggleSidebar: () => void;
  onLogout: () => void;
  onNavigate: (step: AppState['currentStep']) => void;
  onProfileClick: () => void;
  onWorkflowClick: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentUser, 
  currentStep, 
  viewMode,
  isCollapsed, 
  toggleSidebar, 
  onLogout,
  onNavigate,
  onProfileClick,
  onWorkflowClick
}) => {
  
  // Updated Steps and Icons based on new workflow
  const steps = [
    { id: 'upload', label: 'Data', icon: Database, stepVal: 1 },
    { id: 'preview', label: 'Data Configuration', icon: Settings2, stepVal: 2 }, 
    { id: 'template', label: 'Analyst_Filter', icon: Filter, stepVal: 3 }, 
    { id: 'result', label: 'Report Result', icon: BarChart4, stepVal: 4 },
  ];

  const currentStepVal = steps.find(s => s.id === currentStep)?.stepVal || 1;

  const handleStepClick = (stepId: string, stepVal: number) => {
    if (viewMode === 'account') {
      onWorkflowClick();
      if (stepVal <= currentStepVal) {
        onNavigate(stepId as AppState['currentStep']);
      }
      return;
    }

    if (stepVal <= currentStepVal) {
      onNavigate(stepId as AppState['currentStep']);
    }
  };

  return (
    <aside 
      className={`
        bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 ease-in-out border-r border-slate-800 z-50
        ${isCollapsed ? 'w-20' : 'w-72'}
      `}
    >
      {/* Header / Logo / Toggle */}
      <div className={`h-16 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-4'} border-b border-slate-800 shrink-0`}>
        {!isCollapsed && (
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-indigo-600 p-2 rounded-lg text-white shrink-0">
              <BarChart4 size={24} />
            </div>
            <div className="whitespace-nowrap overflow-hidden">
              <h1 className="text-sm font-bold text-white leading-tight">POUCHEN<br/>Analyst Tool</h1>
            </div>
          </div>
        )}
        
        <button 
          onClick={toggleSidebar}
          className={`text-indigo-400 hover:text-white transition-colors p-2 rounded-md hover:bg-slate-800 ${isCollapsed ? 'bg-indigo-600 text-white' : ''}`}
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <Menu size={24} /> : <ChevronLeft size={24} />}
        </button>
      </div>
      
      {!isCollapsed && (
        <div className="px-4 py-2 bg-slate-800/50 text-[10px] text-slate-400 font-mono text-center border-b border-slate-800">
           Version: 1.0.0
        </div>
      )}

      {/* Navigation / Progress */}
      <nav className="flex-1 py-6 space-y-2 px-3 overflow-y-auto flex flex-col items-center">
        {!isCollapsed && <div className="w-full px-3 mb-2 text-xs font-bold text-slate-600 uppercase tracking-wider text-left">Workflow Steps</div>}
        
        {steps.map((step) => {
          const isWorkflowActive = viewMode === 'workflow';
          const isActive = isWorkflowActive && currentStep === step.id;
          const isCompleted = currentStepVal > step.stepVal;
          const isClickable = step.stepVal <= currentStepVal;

          return (
            <div 
              key={step.id}
              onClick={() => isClickable && handleStepClick(step.id, step.stepVal)}
              className={`
                flex items-center rounded-lg transition-all relative group cursor-pointer
                ${isCollapsed ? 'justify-center p-3' : 'w-full px-3 py-3'}
                ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' : ''}
                ${!isActive && isClickable ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : ''}
                ${!isClickable ? 'opacity-50 cursor-not-allowed text-slate-600' : ''}
              `}
            >
              <step.icon size={24} className={`shrink-0 ${isActive ? 'text-white' : ''}`} />
              
              {!isCollapsed && (
                <div className="ml-4 flex flex-col">
                   <span className={`text-sm font-medium ${isActive ? 'text-white' : ''}`}>{step.label}</span>
                   {isActive && <span className="text-[10px] text-indigo-200">Active</span>}
                </div>
              )}

              {/* Status Indicator Dot */}
              {!isCollapsed && isCompleted && !isActive && (
                 <div className="ml-auto w-2 h-2 rounded-full bg-emerald-500/80 shadow-sm shadow-emerald-500/50" />
              )}
              
              {/* Tooltip for Collapsed State */}
              {isCollapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-slate-800 text-white text-xs font-medium rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 shadow-xl border border-slate-700">
                  {step.label}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer / User Profile */}
      <div className="border-t border-slate-800 p-4 shrink-0">
        <div 
          onClick={onProfileClick}
          className={`
            flex rounded-xl bg-slate-800/40 border border-slate-700/50 hover:bg-slate-800 hover:border-slate-600 transition-all cursor-pointer group
            ${isCollapsed ? 'flex-col items-center gap-3 p-2' : 'flex-row items-center justify-between p-3'}
            ${viewMode === 'account' ? 'ring-2 ring-indigo-500 bg-slate-800' : ''}
          `}
        >
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 overflow-hidden'}`}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shrink-0">
               <UserIcon size={18} />
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-200 truncate group-hover:text-white transition-colors">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500 truncate font-mono">ID: {currentUser.employeeId}</p>
              </div>
            )}
          </div>
          
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={(e) => { e.stopPropagation(); onLogout(); }} 
            className={`text-slate-500 hover:text-red-400 hover:bg-red-950/20 h-8 w-8 ${!isCollapsed ? 'ml-2' : ''}`}
            title="Logout"
          >
            <LogOut size={16} />
          </Button>
        </div>
      </div>
    </aside>
  );
};
