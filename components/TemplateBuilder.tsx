
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  AnalysisTemplate, 
  ColumnMapping, 
  FilterRule, 
  RowData, 
  FilterOperator, 
  ColumnType 
} from '../types';
import { Button, Input, Select, Badge } from './ui';
import { 
  Save, 
  Trash2, 
  Plus, 
  Play,
  AlertCircle,
  Table as TableIcon,
  ListFilter,
  Loader2,
  XCircle,
  GripHorizontal,
  Trash,
  Wand2,
  GripVertical,
  ArrowRight,
  EyeOff,
  CheckSquare
} from 'lucide-react';

interface TemplateBuilderProps {
  initialHeaders: string[];
  previewData: RowData[];
  onSaveTemplate: (template: AnalysisTemplate) => void;
  onGenerate: (template: AnalysisTemplate, previewData: RowData[]) => void;
}

type InitState = 'pending' | 'processing' | 'ready';

export const TemplateBuilder: React.FC<TemplateBuilderProps> = ({
  initialHeaders,
  previewData,
  onSaveTemplate,
  onGenerate
}) => {
  const [activeTab, setActiveTab] = useState<'mapping' | 'filters'>('mapping');
  const [templateName, setTemplateName] = useState("New Analysis Template");
  
  // Initialization State
  const [initState, setInitState] = useState<InitState>('pending');
  const [countdown, setCountdown] = useState(5);

  // Layout State
  const [sidebarWidth, setSidebarWidth] = useState(350);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const sidebarResizeRef = useRef<{ startX: number, startWidth: number } | null>(null);

  // Column Resizing State
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [resizingColKey, setResizingColKey] = useState<string | null>(null);
  const colResizeRef = useRef<{ startX: number, startWidth: number } | null>(null);

  // State for Mappings
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [filters, setFilters] = useState<FilterRule[]>([]);

  // State for Manual Mapping Selection
  const [selectedUnmapped, setSelectedUnmapped] = useState<string[]>([]);

  // Drag & Drop State
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  // --- Helpers ---
  const isColumnEmpty = (header: string) => {
    // Check if EVERY row has a null/undefined/empty value for this header
    return previewData.every(row => {
        const val = row[header];
        return val === null || val === undefined || String(val).trim() === '';
    });
  };

  // --- Auto-Initialize Logic ---
  const handleAutoMap = () => {
    setInitState('processing');
    setTimeout(() => {
      // Logic: Only map columns that have at least ONE value (not fully empty)
      const validHeaders = initialHeaders.filter(h => !isColumnEmpty(h));
      
      const newMappings = validHeaders.map(header => ({
        sourceColumn: header,
        targetField: header, 
        targetType: ColumnType.STRING
      }));
      setMappings(newMappings);
      setInitState('ready');
    }, 1000); 
  };

  const handleManualMap = () => {
    setInitState('ready');
    setMappings([]);
  };

  // Countdown Effect
  useEffect(() => {
    if (initState === 'pending') {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        handleAutoMap();
      }
    }
  }, [initState, countdown]);

  // --- Global Mouse Handlers for Resizing ---
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingSidebar && sidebarResizeRef.current) {
        const delta = e.clientX - sidebarResizeRef.current.startX;
        const newWidth = Math.max(300, Math.min(600, sidebarResizeRef.current.startWidth + delta));
        setSidebarWidth(newWidth);
      }
      if (resizingColKey && colResizeRef.current) {
        const delta = e.clientX - colResizeRef.current.startX;
        const newWidth = Math.max(80, colResizeRef.current.startWidth + delta);
        setColWidths(prev => ({ ...prev, [resizingColKey]: newWidth }));
      }
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
      sidebarResizeRef.current = null;
      setResizingColKey(null);
      colResizeRef.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    if (isResizingSidebar || resizingColKey) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none'; 
      document.body.style.cursor = 'col-resize';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar, resizingColKey]);


  // --- Logic: Mapping CRUD ---

  // Computed: Available (Unmapped) Headers
  const unmappedHeaders = useMemo(() => {
     const mappedSources = new Set(mappings.map(m => m.sourceColumn));
     return initialHeaders.filter(h => !mappedSources.has(h));
  }, [initialHeaders, mappings]);

  const toggleUnmappedSelection = (header: string) => {
    setSelectedUnmapped(prev => 
        prev.includes(header) ? prev.filter(h => h !== header) : [...prev, header]
    );
  };

  const addSelectedToMapping = () => {
    const newItems = selectedUnmapped.map(header => ({
        sourceColumn: header,
        targetField: header,
        targetType: ColumnType.STRING
    }));
    setMappings([...mappings, ...newItems]);
    setSelectedUnmapped([]);
  };

  const updateMapping = (index: number, field: keyof ColumnMapping, value: string) => {
    const updated = [...mappings];
    updated[index] = { ...updated[index], [field]: value };
    setMappings(updated);
  };

  const removeMapping = (index: number) => {
    const updated = mappings.filter((_, i) => i !== index);
    setMappings(updated);
  };

  // --- Logic: Filtering ---
  const addFilter = () => {
    const newFilter: FilterRule = {
      id: crypto.randomUUID(),
      column: initialHeaders[0] || '',
      operator: FilterOperator.CONTAINS,
      value: '',
      isActive: true,
      logicOperator: 'AND'
    };
    setFilters([...filters, newFilter]);
  };

  const removeFilter = (id: string) => {
    setFilters(filters.filter(f => f.id !== id));
  };

  const updateFilter = (id: string, field: keyof FilterRule, value: any) => {
    setFilters(filters.map(f => f.id === id ? { ...f, [field]: value } : f));
  };

  // --- Drag & Drop Logic ---
  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (resizingColKey) { e.preventDefault(); return; }
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === dropIndex) return;
    const updated = [...mappings];
    const [movedItem] = updated.splice(draggedIdx, 1);
    updated.splice(dropIndex, 0, movedItem);
    setMappings(updated);
    setDraggedIdx(null);
  };

  const handleTrashDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedIdx === null) return;
    removeMapping(draggedIdx);
    setDraggedIdx(null);
  };

  // --- Logic: Live Preview (All Data) ---
  const processedPreview = useMemo(() => {
    // Process ALL data, no slice
    let data = [...previewData];

    // 1. Apply Filters
    if (filters.length > 0) {
        data = data.filter(row => {
        return filters.every(filter => {
            if (!filter.isActive) return true;
            const val = String(row[filter.column] || '').toLowerCase();
            const filterVal = filter.value.toLowerCase();
            
            switch (filter.operator) {
            case FilterOperator.CONTAINS: return val.includes(filterVal);
            case FilterOperator.EQUALS: return val === filterVal;
            case FilterOperator.STARTS_WITH: return val.startsWith(filterVal);
            case FilterOperator.IS_EMPTY: return val === '' || val === 'null' || val === 'undefined';
            case FilterOperator.IS_NOT_EMPTY: return val !== '' && val !== 'null';
            default: return true;
            }
        });
        });
    }

    // 2. Apply Mapping
    return data.map(row => {
      const mappedRow: Record<string, any> = {};
      mappings.forEach(map => {
        if (map.targetField) {
          mappedRow[map.targetField] = row[map.sourceColumn];
        }
      });
      return mappedRow;
    });
  }, [previewData, mappings, filters]);

  const currentTemplate: AnalysisTemplate = {
    id: 'temp_1',
    name: templateName,
    headerRowIndex: 0,
    mappings,
    filters,
    createdAt: new Date().toISOString()
  };

  return (
    <div className="flex flex-col h-full gap-1 animate-in slide-in-from-right-2 duration-300 bg-slate-200 p-1 rounded-lg">
      
      {/* HEADER BAR */}
      <div className="flex items-center justify-between bg-white px-4 py-3 rounded-t-lg shadow-sm shrink-0">
        <Input 
          value={templateName} 
          onChange={(e) => setTemplateName(e.target.value)} 
          className="border-transparent hover:border-slate-200 focus:border-slate-900 h-9 w-[300px] text-lg font-bold text-slate-800 px-2 transition-all bg-transparent"
          placeholder="Template Name..."
        />
        <div className="flex items-center gap-2">
           <Button variant="outline" className="gap-2 border-slate-300 text-slate-600" onClick={() => onSaveTemplate(currentTemplate)}>
             <Save size={16} /> Save
           </Button>
           <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200" onClick={() => onGenerate(currentTemplate, processedPreview)}>
             <Play size={16} fill="currentColor" /> Run Report
           </Button>
        </div>
      </div>

      {/* MAIN CONTENT SPLIT */}
      <div className="flex-1 min-h-0 flex gap-0 relative overflow-hidden rounded-b-lg bg-white">
        
        {/* LEFT PANEL: CONTROLS */}
        <div 
            style={{ width: sidebarWidth }}
            className="flex flex-col bg-white flex-shrink-0 z-10 border-r border-slate-200"
        >
           {/* TABS */}
           <div className="flex p-2 gap-2 bg-slate-50 border-b border-slate-200 shrink-0">
              <button
                onClick={() => setActiveTab('mapping')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition-all border-2 ${activeTab === 'mapping' ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600'}`}
              >
                <TableIcon size={18} />
              </button>
              <button
                onClick={() => setActiveTab('filters')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition-all border-2 ${activeTab === 'filters' ? 'bg-violet-50 border-violet-500 text-violet-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-violet-300 hover:text-violet-600'}`}
              >
                <ListFilter size={18} />
              </button>
           </div>

           {/* CONTROL CONTENT */}
           <div className="flex-1 overflow-hidden flex flex-col">
             
             {initState !== 'ready' && activeTab === 'mapping' ? (
                // LOADING STATE
                <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
                   {initState === 'pending' ? (
                     <>
                        <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 text-2xl font-bold border-4 border-indigo-100">{countdown}</div>
                        <h3 className="font-semibold text-slate-900">Auto-Initializing</h3>
                        <p className="text-xs text-slate-500">Scanning columns & removing empty fields...</p>
                        <div className="flex flex-col gap-2 w-full pt-2">
                           <Button onClick={handleAutoMap} className="w-full bg-indigo-600"><Wand2 size={14} className="mr-2"/> Auto-Map Now</Button>
                           <Button onClick={handleManualMap} variant="outline" className="w-full">Manual Start</Button>
                        </div>
                     </>
                   ) : (
                     <>
                       <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-2" />
                       <p className="text-sm font-medium text-slate-700">Analyzing data...</p>
                     </>
                   )}
                </div>
             ) : activeTab === 'mapping' ? (
               // MANUAL MAPPING DUAL-LIST VIEW
                <div className="flex-1 flex flex-col h-full min-h-0">
                  
                  {/* Top: Available Columns */}
                  <div className="h-[40%] flex flex-col border-b border-slate-200 bg-slate-50/50">
                     <div className="px-3 py-2 flex items-center justify-between shrink-0">
                        <span className="text-xs font-bold text-slate-500 uppercase">Available Columns ({unmappedHeaders.length})</span>
                        {selectedUnmapped.length > 0 && (
                            <Button size="sm" onClick={addSelectedToMapping} className="h-6 text-xs bg-indigo-600 hover:bg-indigo-700 text-white gap-1">
                                Map {selectedUnmapped.length} <ArrowRight size={12}/>
                            </Button>
                        )}
                     </div>
                     <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {unmappedHeaders.map(h => {
                            const isEmpty = isColumnEmpty(h);
                            const isSelected = selectedUnmapped.includes(h);
                            return (
                                <div 
                                    key={h}
                                    onClick={() => toggleUnmappedSelection(h)}
                                    className={`
                                        flex items-center gap-2 px-3 py-2 rounded text-xs cursor-pointer border select-none transition-colors
                                        ${isSelected ? 'bg-indigo-100 border-indigo-300 text-indigo-900' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}
                                    `}
                                >
                                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300'}`}>
                                        {isSelected && <CheckSquare size={10} className="text-white"/>}
                                    </div>
                                    <span className={`truncate flex-1 ${isEmpty ? 'text-slate-400 italic line-through' : ''}`}>{h}</span>
                                    {isEmpty && <span title="Empty Column"><EyeOff size={12} className="text-slate-400" /></span>}
                                </div>
                            );
                        })}
                     </div>
                  </div>

                  {/* Bottom: Mapped Columns */}
                  <div className="flex-1 flex flex-col min-h-0 bg-white">
                     <div className="px-3 py-2 flex items-center justify-between shrink-0 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-500 uppercase">Mapped Fields ({mappings.length})</span>
                        <Button size="sm" variant="ghost" onClick={handleAutoMap} className="h-6 text-[10px] text-indigo-600">Reset</Button>
                     </div>
                     <div className="flex-1 overflow-y-auto p-2 space-y-2">
                        {mappings.map((map, idx) => (
                            <div key={idx} className="group p-2 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md transition-all relative">
                                <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500 mb-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="truncate font-mono flex-1" title={map.sourceColumn}>{map.sourceColumn}</span>
                                    <button 
                                        onClick={() => removeMapping(idx)}
                                        className="text-red-500 hover:bg-red-50 rounded-md p-1 transition-colors flex items-center justify-center"
                                        title="Remove"
                                    >
                                        <XCircle size={16} className="text-red-500" />
                                    </button>
                                </div>
                                <Input 
                                    placeholder="Target Field Name" 
                                    value={map.targetField}
                                    onChange={(e) => updateMapping(idx, 'targetField', e.target.value)}
                                    className="h-7 text-xs border-slate-200 focus:border-indigo-500 bg-slate-50 focus:bg-white px-2"
                                />
                            </div>
                        ))}
                        {mappings.length === 0 && (
                            <div className="p-4 text-center text-xs text-slate-400">
                                Select available columns above to map them here.
                            </div>
                        )}
                     </div>
                  </div>
                </div>
             ) : (
               // FILTER VIEW
                <div className="p-3 space-y-3 overflow-y-auto">
                   <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rules</h3>
                    <Button size="sm" variant="ghost" onClick={addFilter} className="h-6 text-xs text-violet-600 hover:bg-violet-50">
                       <Plus size={14} className="mr-1"/> Add Rule
                    </Button>
                  </div>
                  {/* Filter List ... (Same as previous) */}
                   {filters.map((filter) => (
                     <div key={filter.id} className="p-3 rounded-lg border border-slate-200 bg-white shadow-sm space-y-2 relative overflow-hidden">
                       <div className="absolute left-0 top-0 bottom-0 w-1 bg-violet-500" />
                       <div className="flex flex-col gap-2">
                         <Select 
                            value={filter.column} 
                            onChange={(e) => updateFilter(filter.id, 'column', e.target.value)}
                            className="w-full h-7 text-xs font-medium"
                          >
                           {initialHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                         </Select>
                         <div className="flex gap-1">
                            <Select 
                                value={filter.operator}
                                onChange={(e) => updateFilter(filter.id, 'operator', e.target.value)}
                                className="flex-1 h-7 text-[10px] bg-slate-50"
                            >
                            {Object.values(FilterOperator).map(op => (
                                <option key={op} value={op}>{op.replace('_', ' ')}</option>
                            ))}
                            </Select>
                         </div>
                       </div>
                       <div className="flex gap-2">
                         <Input 
                           placeholder="Value..." 
                           value={filter.value}
                           onChange={(e) => updateFilter(filter.id, 'value', e.target.value)}
                           className="flex-1 h-7 text-xs"
                           disabled={filter.operator === FilterOperator.IS_EMPTY || filter.operator === FilterOperator.IS_NOT_EMPTY}
                         />
                         <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => removeFilter(filter.id)}>
                           <Trash2 size={14} />
                         </Button>
                       </div>
                     </div>
                   ))}
                </div>
             )}
           </div>
        </div>

        {/* DRAG HANDLE */}
        <div 
          onMouseDown={(e) => {
            setIsResizingSidebar(true);
            sidebarResizeRef.current = { startX: e.clientX, startWidth: sidebarWidth };
          }}
          className={`w-1.5 cursor-col-resize z-30 flex items-center justify-center transition-all border-l border-r border-transparent hover:border-indigo-300 hover:bg-indigo-500 ${isResizingSidebar ? 'bg-indigo-600 scale-x-150' : 'bg-slate-200'}`}
        >
          <GripVertical size={8} className={`text-slate-400 ${isResizingSidebar ? 'text-white' : ''}`} />
        </div>

        {/* RIGHT PANEL: LIVE PREVIEW */}
        <div className="flex-1 flex flex-col min-w-0 relative h-full">
           <div className="p-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Real-time Preview</h3>
             </div>
             <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm">
                {processedPreview.length} Rows (Full Data)
             </Badge>
           </div>
           
           <div className="flex-1 overflow-auto bg-slate-50/30 relative">
              <table className="w-full text-xs text-left border-collapse table-fixed">
               <thead className="bg-white text-slate-600 sticky top-0 z-10 shadow-sm ring-1 ring-slate-200">
                 <tr>
                   {mappings.filter(m => m.targetField).map((map, i) => (
                     <th 
                        key={i} 
                        style={{ width: colWidths[map.targetField] || 200 }} 
                        draggable={!resizingColKey} 
                        onDragStart={(e) => handleDragStart(e, i)}
                        onDragOver={(e) => handleDragOver(e, i)}
                        onDrop={(e) => handleDrop(e, i)}
                        className={`px-3 py-3 border-b border-r border-slate-200 bg-slate-50 font-bold relative group select-none ${draggedIdx === i ? 'opacity-50 bg-indigo-50' : ''} hover:bg-slate-100 transition-colors`}
                     >
                         <div className="flex items-center gap-2 cursor-move">
                             <GripHorizontal size={12} className="text-slate-300 group-hover:text-slate-500 shrink-0" />
                             <span className="truncate" title={map.targetField}>{map.targetField}</span>
                         </div>
                         <div
                            onMouseDown={(e) => { e.stopPropagation(); setResizingColKey(map.targetField); colResizeRef.current = { startX: e.clientX, startWidth: colWidths[map.targetField] || 200 }; }}
                            className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400 z-20 opacity-0 group-hover:opacity-100 active:opacity-100 active:bg-indigo-600 transition-all"
                         />
                     </th>
                   ))}
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 bg-white">
                 {processedPreview.length === 0 ? (
                   <tr>
                     <td colSpan={mappings.length || 1} className="p-12 text-center text-slate-400">
                        <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                        {mappings.length === 0 ? "Map available columns to view data." : "No data matches your filters."}
                     </td>
                   </tr>
                 ) : (
                    processedPreview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-indigo-50/50 transition-colors group">
                        {mappings.filter(m => m.targetField).map((map, cellIdx) => (
                          <td 
                            key={cellIdx} 
                            className="px-3 py-2 border-r last:border-r-0 border-slate-100 text-slate-600 whitespace-nowrap overflow-hidden text-ellipsis"
                            title={String(row[map.targetField] ?? '')} 
                          >
                            {String(row[map.targetField] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))
                 )}
               </tbody>
             </table>
           </div>

           {/* Fixed Drop Zone Overlay */}
           {draggedIdx !== null && (
              <div 
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleTrashDrop}
                  className="absolute top-10 right-0 bottom-0 w-32 bg-red-900/90 border-l-4 border-red-500 flex flex-col items-center justify-center backdrop-blur-sm z-50 animate-in fade-in slide-in-from-right-10 duration-200 shadow-2xl"
              >
                  <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-3 shadow-lg animate-bounce ring-4 ring-red-500/30">
                    <Trash size={32} className="text-red-600" />
                  </div>
                  <span className="font-bold text-white uppercase tracking-widest text-sm drop-shadow-md text-center">Drop to<br/>Remove</span>
              </div>
           )}
        </div>

      </div>
    </div>
  );
};
