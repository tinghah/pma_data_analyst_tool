
import React, { useState, useMemo } from 'react';
import { RowData, AnalysisTemplate, DashboardWidget } from '../types';
import { Button, Card, Input } from './ui';
import { Download, ArrowLeft, CheckCircle2, GripHorizontal, Search, Edit2, LayoutDashboard, Table as TableIcon, FileText } from 'lucide-react';
import { downloadExcel } from '../utils/excelService';

interface ReportResultProps {
  data: RowData[];
  template: AnalysisTemplate;
  onBack: () => void;
}

export const ReportResult: React.FC<ReportResultProps> = ({ data, template, onBack }) => {
  const initialHeaders = data.length > 0 ? Object.keys(data[0]) : [];
  const [columns, setColumns] = useState(initialHeaders);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'table'>('table');
  
  // -- Export Logic --
  const handleExportData = () => {
    downloadExcel(data, `${template.name}_Report`);
  };

  const handleExportPPT = () => {
      alert("PowerPoint export requires 'pptxgenjs' library. \n\nFor now, you can download the data and charts individually.");
  };

  // -- Widget Renderer for Read-Only Dashboard --
  const renderWidget = (widget: DashboardWidget) => {
      // Re-calculate data locally for display
      const groups: Record<string, number[]> = {};
      data.forEach(row => {
          // Note: In ReportResult, keys are already "TargetFields" (system names) if generated correctly.
          // However, if we just mapped keys, we assume data keys match widget column names.
          const key = String(row[widget.dimensionColumn] || 'Unknown');
          let rawVal = 0;
          if(row[widget.measureColumn] !== null) {
                const num = parseFloat(String(row[widget.measureColumn]));
                rawVal = isNaN(num) ? 0 : num;
          }
          if (!groups[key]) groups[key] = [];
          groups[key].push(rawVal);
      });

      const chartData = Object.entries(groups).map(([label, values]) => {
            let finalVal = 0;
            switch(widget.aggregation) {
                case 'sum': finalVal = values.reduce((a, b) => a + b, 0); break;
                case 'avg': finalVal = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0; break;
                case 'min': finalVal = Math.min(...values); break;
                case 'max': finalVal = Math.max(...values); break;
                case 'count': finalVal = values.length; break;
                default: finalVal = values.length;
            }
            return { label, value: finalVal };
      }).sort((a, b) => b.value - a.value).slice(0, widget.limit || 10);

      const maxVal = Math.max(...chartData.map(d => d.value), 1);
      const total = chartData.reduce((acc, curr) => acc + curr.value, 0);

      return (
          <Card key={widget.id} className={`p-4 flex flex-col shadow-sm border-slate-200 h-[300px] ${widget.width === '2' ? 'md:col-span-2' : ''}`}>
               <div className="flex justify-between items-center mb-4">
                   <h3 className="font-bold text-slate-700 text-sm">{widget.title}</h3>
               </div>
               <div className="flex-1 relative flex items-end justify-center gap-2 px-2 pb-2">
                   {widget.type === 'bar' && chartData.map((d, i) => (
                       <div key={i} className="flex-1 bg-indigo-500 rounded-t opacity-90 relative group" style={{ height: `${Math.max((d.value/maxVal)*100, 5)}%` }}>
                           <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] bg-slate-800 text-white px-1 rounded opacity-0 group-hover:opacity-100">{d.value}</span>
                       </div>
                   ))}
                   {widget.type === 'kpi' && (
                       <div className="self-center text-center">
                           <div className="text-4xl font-black text-slate-900">{total.toLocaleString()}</div>
                           <div className="text-xs text-slate-400 uppercase mt-1">{widget.aggregation}</div>
                       </div>
                   )}
                   {/* Simplified Line/Pie fallbacks for read-only view */}
                   {(widget.type === 'line' || widget.type === 'pie') && (
                       <div className="self-center text-slate-400 text-xs italic">Visualization available in Analyst Mode</div>
                   )}
               </div>
               <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>{widget.dimensionColumn}</span>
                    <span>{widget.measureColumn}</span>
               </div>
          </Card>
      );
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 animate-in slide-in-from-bottom-4 duration-500">
      
      {/* Result Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack} className="text-slate-500 hover:text-slate-900">
            <ArrowLeft className="mr-2" size={18} /> Edit Filter
          </Button>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="text-emerald-500" size={24} />
              Report Generated
            </h1>
            <p className="text-sm text-slate-500">
               {data.length} Rows • {template.visuals?.length || 0} Visuals
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
           <Button onClick={handleExportPPT} variant="outline" className="text-amber-600 border-amber-200 hover:bg-amber-50 gap-2">
             <FileText size={18} /> Export PPT
           </Button>
           <Button onClick={handleExportData} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6 h-10 shadow-lg shadow-emerald-200">
             <Download size={18} /> Export Excel
           </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-6 py-2 bg-white border-b border-slate-200 flex gap-4">
          <button 
             onClick={() => setActiveTab('table')}
             className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'table' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
             <TableIcon size={16}/> Data Table
          </button>
          <button 
             onClick={() => setActiveTab('dashboard')}
             className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
             <LayoutDashboard size={16}/> Visual Dashboard
          </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-6 overflow-hidden">
        
        {activeTab === 'table' ? (
            <Card className="h-full flex flex-col border-slate-200 shadow-md overflow-hidden bg-white">
            <div className="flex-1 overflow-auto bg-slate-50/30">
                <table className="w-full text-sm text-left border-collapse">
                <thead className="text-xs text-slate-600 bg-white sticky top-0 shadow-sm z-10 border-b border-slate-200">
                    <tr>
                        <th className="w-12 px-2 py-3 text-center bg-slate-50 border-r border-slate-200">#</th>
                        {columns.map((header, i) => (
                        <th key={i} className="px-3 py-3 border-r border-slate-200 font-bold bg-slate-50 whitespace-nowrap">{header}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {data.slice(0, 500).map((row, idx) => (
                        <tr key={idx} className="hover:bg-indigo-50/30 transition-colors">
                        <td className="px-2 py-2 text-center text-xs text-slate-400 border-r border-slate-100 bg-slate-50/50">{idx + 1}</td>
                        {Object.values(row).map((val, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 border-r border-slate-100 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis max-w-[200px]">
                            {String(val ?? '-')}
                            </td>
                        ))}
                        </tr>
                    ))}
                </tbody>
                </table>
            </div>
            </Card>
        ) : (
            <div className="h-full overflow-y-auto pb-20">
                {template.visuals && template.visuals.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {template.visuals.map(renderWidget)}
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                        <LayoutDashboard size={48} className="mb-4 opacity-20"/>
                        <p>No visuals were created in the Analysis step.</p>
                    </div>
                )}
            </div>
        )}

      </div>

    </div>
  );
};
