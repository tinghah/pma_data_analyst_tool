
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { RawSheetData, RowData, ColumnMapping, ColumnType } from '../types';
import { extractHeadersAndData } from '../utils/excelService';
import { Button, Input, Badge } from './ui';
import { 
  ArrowRight, 
  LayoutList, 
  EyeOff, 
  CheckSquare, 
  ArrowRightLeft,
  X,
  GripHorizontal,
  ArrowLeft,
  MousePointer2,
  Square,
  GripVertical,
  Unlock
} from 'lucide-react';

interface DataConfigurationProps {
  rawSheetData: RawSheetData;
  fileName: string;
  initialMappings?: ColumnMapping[]; // New Prop
  onConfigurationComplete: (headers: string[], data: RowData[], mappings: ColumnMapping[], headerRowIndex: number) => void;
}

type Mode = 'header_selection' | 'column_mapping';

// --- ISOLATED PREVIEW TABLE COMPONENT ---
interface DataPreviewTableProps {
  data: RowData[];
  mappings: ColumnMapping[];
  height: number;
  onRename: (index: number, newName: string) => void;
  onReorder: (fromIdx: number, toIdx: number) => void;
  setDraggedColIdx: (idx: number | null) => void; 
}

const DataPreviewTable: React.FC<DataPreviewTableProps> = ({ 
  data, 
  mappings, 
  height,
  onRename, 
  onReorder,
  setDraggedColIdx
}) => {
  const [colWidths, setColWidths] = useState<Record<number, number>>({});
  const headerRefs = useRef<Record<number, HTMLTableCellElement | null>>({});
  
  const [renamingColIdx, setRenamingColIdx] = useState<number | null>(null);
  const [tempColName, setTempColName] = useState("");
  const [internalDragIdx, setInternalDragIdx] = useState<number | null>(null);

  const resizingColumn = useRef<{ idx: number, startX: number, startWidth: number } | null>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        const currentResize = resizingColumn.current;
        if (currentResize) {
            e.preventDefault();
            if (e.buttons !== 1) {
                resizingColumn.current = null;
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
                return;
            }
            const delta = e.clientX - currentResize.startX;
            const newWidth = Math.max(100, currentResize.startWidth + delta);
            
            const idx = currentResize.idx;
            const th = headerRefs.current[idx];
            if (th) th.style.width = `${newWidth}px`;
        }
    };

    const handleMouseUp = (e: MouseEvent) => {
        const currentResize = resizingColumn.current;
        if (currentResize) {
            const delta = e.clientX - currentResize.startX;
            const newWidth = Math.max(100, currentResize.startWidth + delta);
            const idx = currentResize.idx; 
            setColWidths(prev => ({ ...prev, [idx]: newWidth }));
            resizingColumn.current = null;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Handlers
  const handleColDragStart = (e: React.DragEvent, index: number) => {
      if (resizingColumn.current || renamingColIdx !== null) {
          e.preventDefault();
          return;
      }
      setInternalDragIdx(index);
      setDraggedColIdx(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData('text/plain', String(index));
  };

  const handleColDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
  };

  const handleColDrop = (e: React.DragEvent, dropIndex: number) => {
      e.preventDefault();
      setDraggedColIdx(null);
      if (internalDragIdx === null || internalDragIdx === dropIndex) return;
      onReorder(internalDragIdx, dropIndex);
      setInternalDragIdx(null);
  };

  const startRenaming = (index: number, currentName: string) => {
      setRenamingColIdx(index);
      setTempColName(currentName);
  };

  const finishRenaming = () => {
      if (renamingColIdx !== null) {
          if (tempColName.trim() !== "") {
              onRename(renamingColIdx, tempColName);
          }
          setRenamingColIdx(null);
          setTempColName("");
      }
  };

  return (
    <div style={{ height }} className="bg-white border-t border-slate-200 flex flex-col shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 transition-none">
       <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
          <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-2">
             <LayoutList size={14}/> Data Check (Preview 2 Rows)
          </h3>
          <div className="text-[10px] text-slate-500 flex gap-4">
              <span><span className="font-bold text-indigo-600">Click Header</span> to Rename</span>
              <span><span className="font-bold text-indigo-600">Drag Header</span> to Reorder or Hide</span>
          </div>
       </div>
       <div className="flex-1 overflow-auto">
          <table className="w-full text-xs text-left border-collapse table-fixed">
             <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 shadow-sm">
                <tr>
                   <th className="px-3 py-2 border-b border-r border-slate-200 w-12 text-center bg-slate-100">#</th>
                   {mappings.map((m, i) => (
                      <th 
                        key={i}
                        ref={(el) => { headerRefs.current[i] = el; }}
                        style={{ width: colWidths[i] || 200 }}
                        draggable={renamingColIdx === null}
                        onDragStart={(e) => handleColDragStart(e, i)}
                        onDragEnd={() => { setInternalDragIdx(null); setDraggedColIdx(null); }}
                        onDragOver={handleColDragOver}
                        onDrop={(e) => handleColDrop(e, i)}
                        className={`
                            px-3 py-2 border-b border-r border-slate-200 bg-slate-100 relative group
                            ${internalDragIdx === i ? 'opacity-50 bg-indigo-50' : 'hover:bg-white'}
                            transition-colors
                        `}
                      >
                         {renamingColIdx === i ? (
                             <Input 
                                autoFocus
                                value={tempColName}
                                onChange={(e) => setTempColName(e.target.value)}
                                onBlur={finishRenaming}
                                onKeyDown={(e) => e.key === 'Enter' && finishRenaming()}
                                className="h-6 text-xs w-full bg-white border-indigo-400 focus:ring-0"
                             />
                         ) : (
                             <div 
                                className="flex flex-col cursor-pointer"
                                onClick={() => startRenaming(i, m.targetField)}
                             >
                                <div className="flex items-center gap-2 mb-0.5">
                                    <span className="font-bold text-indigo-700 truncate" title="Target Field Name">{m.targetField}</span>
                                    <GripVertical size={10} className="text-slate-300 opacity-0 group-hover:opacity-100 cursor-grab" />
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono font-normal truncate" title={`Source: ${m.sourceColumn}`}>{m.sourceColumn}</span>
                             </div>
                         )}
                         <div 
                            className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 z-20 group-hover:bg-slate-300/50"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                resizingColumn.current = { idx: i, startX: e.clientX, startWidth: colWidths[i] || 200 };
                                document.body.style.cursor = 'col-resize';
                                document.body.style.userSelect = 'none';
                            }}
                         />
                      </th>
                   ))}
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-100">
                {data.slice(0, 2).map((row, rIdx) => (
                   <tr key={rIdx} className="hover:bg-slate-50">
                      <td className="px-3 py-2 border-r border-slate-100 text-center font-mono text-slate-400">{rIdx + 1}</td>
                      {mappings.map((m, mIdx) => (
                         <td key={mIdx} className="px-3 py-2 border-r border-slate-100 whitespace-nowrap text-slate-700 truncate overflow-hidden" title={String(row[m.sourceColumn])}>
                            {String(row[m.sourceColumn] ?? '-')}
                         </td>
                      ))}
                   </tr>
                ))}
             </tbody>
          </table>
          {mappings.length === 0 && (
             <div className="flex items-center justify-center h-full text-slate-400 text-sm italic">
                No columns mapped. Add columns from the left panel to preview data.
             </div>
          )}
       </div>
    </div>
  );
};

export const DataConfiguration: React.FC<DataConfigurationProps> = ({ 
  rawSheetData, 
  fileName, 
  initialMappings,
  onConfigurationComplete 
}) => {
  const [mode, setMode] = useState<Mode>('header_selection');
  
  // -- Header Selection State --
  const [headerRowIndex, setHeaderRowIndex] = useState<number>(0);
  
  // -- Mapping State --
  const [extractedData, setExtractedData] = useState<RowData[]>([]);
  const [extractedHeaders, setExtractedHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  
  // Selection State
  const [selectedUnmapped, setSelectedUnmapped] = useState<string[]>([]);
  const [selectedMappedIndices, setSelectedMappedIndices] = useState<number[]>([]);

  // Drag State
  const [draggedCardIdx, setDraggedCardIdx] = useState<number | null>(null);

  // -- Layout State --
  const [leftPanelWidthPercent, setLeftPanelWidthPercent] = useState(20); 
  const [bottomPanelHeight, setBottomPanelHeight] = useState(180); 
  const containerRef = useRef<HTMLDivElement>(null);
  const [unlockedHandle, setUnlockedHandle] = useState<'width' | 'height' | null>(null);
  const isResizingWidth = useRef(false); 
  const isResizingHeight = useRef(false); 

  // Initialize from props
  useEffect(() => {
    if (rawSheetData && rawSheetData.length > 0) {
      setHeaderRowIndex(0);
      // If we have initial mappings, we can potentially skip header selection or pre-fill
      // For now, we wait for user to confirm header, but if initialMappings exists, we could try to infer header row?
      // Simpler approach: If initialMappings passed, user likely coming BACK from step 3.
      if (initialMappings && initialMappings.length > 0) {
          handleConfirmHeader(initialMappings);
      }
    }
  }, [rawSheetData]);

  // Global Mouse Events for Resizing
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (e.buttons !== 1) {
             if (isResizingWidth.current || isResizingHeight.current) {
                 isResizingWidth.current = false;
                 isResizingHeight.current = false;
                 document.body.style.cursor = '';
                 document.body.style.userSelect = '';
             }
             return;
        }
        if (isResizingWidth.current && containerRef.current) {
            const containerRect = containerRef.current.getBoundingClientRect();
            const newPercentage = ((e.clientX - containerRect.left) / containerRect.width) * 100;
            setLeftPanelWidthPercent(Math.max(15, Math.min(50, newPercentage)));
        }
        if (isResizingHeight.current) {
            const newHeight = window.innerHeight - e.clientY;
            setBottomPanelHeight(Math.max(100, Math.min(600, newHeight)));
        }
    };
    const handleMouseUp = () => {
        isResizingWidth.current = false;
        isResizingHeight.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest('[data-resize-handle]')) setUnlockedHandle(null);
    };
    window.addEventListener('mousedown', handleGlobalClick);
    return () => window.removeEventListener('mousedown', handleGlobalClick);
  }, []);

  const handleConfirmHeader = (existingMappings?: ColumnMapping[]) => {
    const { headers, data } = extractHeadersAndData(rawSheetData, headerRowIndex);
    setExtractedHeaders(headers);
    setExtractedData(data);
    
    if (existingMappings) {
        setMappings(existingMappings);
    } else {
        const initial = headers.map(h => ({
            sourceColumn: h,
            targetField: h,
            targetType: ColumnType.STRING
        }));
        setMappings(initial);
    }
    setMode('column_mapping');
  };

  const isColumnEmpty = (header: string) => {
    return extractedData.slice(0, 50).every(row => {
        const val = row[header];
        return val === null || val === undefined || String(val).trim() === '';
    });
  };

  const unmappedHeaders = useMemo(() => {
    const mappedSources = new Set(mappings.map(m => m.sourceColumn));
    return extractedHeaders.filter(h => !mappedSources.has(h));
  }, [extractedHeaders, mappings]);

  const toggleUnmappedSelection = (header: string, multiSelect: boolean) => {
    setSelectedUnmapped(prev => prev.includes(header) ? prev.filter(h => h !== header) : [...prev, header]);
  };

  const toggleMappedSelection = (index: number) => {
      setSelectedMappedIndices(prev => prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]);
  };

  const handleSelectAllActive = () => {
      if (selectedMappedIndices.length === mappings.length) setSelectedMappedIndices([]);
      else setSelectedMappedIndices(mappings.map((_, idx) => idx));
  };

  const handleMoveRight = () => {
    if (selectedUnmapped.length === 0) return;
    const newItems = selectedUnmapped.map(header => ({
        sourceColumn: header,
        targetField: header,
        targetType: ColumnType.STRING
    }));
    setMappings([...mappings, ...newItems]);
    setSelectedUnmapped([]);
  };

  const handleMoveLeft = () => {
    if (selectedMappedIndices.length === 0) return;
    const newMappings = mappings.filter((_, idx) => !selectedMappedIndices.includes(idx));
    setMappings(newMappings);
    setSelectedMappedIndices([]);
  };

  const updateMapping = (index: number, value: string) => {
    const updated = [...mappings];
    updated[index].targetField = value;
    setMappings(updated);
  };

  const removeMapping = (index: number) => {
    const updated = mappings.filter((_, i) => i !== index);
    setMappings(updated);
    setSelectedMappedIndices(prev => prev.filter(i => i !== index));
  };

  const handleDropOnHidden = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedCardIdx !== null) {
        removeMapping(draggedCardIdx);
        setDraggedCardIdx(null);
        setSelectedMappedIndices([]);
    }
  };

  const handleRename = (index: number, val: string) => updateMapping(index, val);
  const handleReorder = (fromIndex: number, toIndex: number) => {
    const updated = [...mappings];
    const [movedItem] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, movedItem);
    setMappings(updated);
    setSelectedMappedIndices([]);
  };

  const handleFinishConfiguration = () => {
    onConfigurationComplete(extractedHeaders, extractedData, mappings, headerRowIndex);
  };

  if (mode === 'header_selection') {
    const previewRows = rawSheetData.slice(0, 20);
    return (
        <div className="flex flex-col h-full gap-4 p-4 animate-in fade-in duration-300">
           <div className="flex items-center justify-between">
              <div>
                 <h2 className="text-xl font-bold text-slate-900">Step 1: Detect Headers</h2>
                 <p className="text-sm text-slate-500">System detected Row <span className="font-bold">{headerRowIndex + 1}</span> as header. Click a different row to change.</p>
              </div>
              <Button onClick={() => handleConfirmHeader()} className="bg-indigo-600 hover:bg-indigo-700">
                 Confirm Header <ArrowRight size={16} className="ml-2"/>
              </Button>
           </div>
           
           <div className="flex-1 overflow-auto border rounded-lg shadow-inner bg-white">
              <table className="w-full text-sm text-left border-collapse relative">
                 <tbody className="divide-y divide-slate-100">
                    {previewRows.map((row, idx) => (
                       <tr 
                         key={idx} 
                         onClick={() => setHeaderRowIndex(idx)}
                         className={`cursor-pointer transition-colors ${headerRowIndex === idx ? 'bg-indigo-100 ring-2 ring-inset ring-indigo-500 font-medium' : 'hover:bg-slate-50'}`}
                       >
                          <td className="w-12 text-center p-2 text-xs text-slate-400 border-r">{idx + 1}</td>
                          {row.map((cell, cIdx) => (
                             <td key={cIdx} className="p-2 border-r last:border-0 max-w-[150px] truncate text-slate-700">
                                {cell !== null ? String(cell) : ''}
                             </td>
                          ))}
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm shrink-0">
           <div>
              <h2 className="text-xl font-bold text-slate-900">Step 2: Column Mapping</h2>
              <p className="text-sm text-slate-500">Select columns to include and rename them.</p>
           </div>
           <div className="flex gap-2">
             <Button variant="outline" onClick={() => setMode('header_selection')}>Back</Button>
             <Button onClick={handleFinishConfiguration} className="bg-emerald-600 hover:bg-emerald-700 shadow-sm">
                Next: Filter Data <ArrowRight size={16} className="ml-2"/>
             </Button>
           </div>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
             {/* ... (Existing Layout) ... */}
            <div ref={containerRef} className="flex-1 flex gap-0 overflow-hidden min-h-0 bg-slate-100/50 relative group/container">
               <div 
                   style={{ width: `${leftPanelWidthPercent}%` }} 
                   className={`flex flex-col border-r border-slate-200 transition-all duration-75 relative ${draggedCardIdx !== null ? 'bg-slate-50 ring-2 ring-inset ring-indigo-400/50' : 'bg-white'}`}
                   onDragOver={(e) => {
                      if (draggedCardIdx !== null) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                      }
                   }}
                   onDrop={handleDropOnHidden}
               >
                   {/* Drop Zone Overlay */}
                   {draggedCardIdx !== null && (
                        <div className="absolute inset-0 bg-slate-50/90 z-50 flex flex-col items-center justify-center text-slate-500 animate-in fade-in duration-200 border-2 border-dashed border-indigo-300 m-2 rounded-lg pointer-events-none">
                            <div className="p-4 rounded-full bg-white shadow-sm mb-3">
                                <ArrowLeft className="w-8 h-8 text-indigo-500" />
                            </div>
                            <p className="font-bold text-indigo-700">Drop to Hide</p>
                            <p className="text-xs">Remove from active mappings</p>
                        </div>
                   )}
                   <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                         <LayoutList size={14}/> Hidden ({unmappedHeaders.length})
                      </span>
                      {selectedUnmapped.length > 0 && <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100">{selectedUnmapped.length}</Badge>}
                   </div>
                   <div className="flex-1 overflow-y-auto p-2 space-y-1">
                      {unmappedHeaders.map(h => {
                          const isEmpty = isColumnEmpty(h);
                          const isSelected = selectedUnmapped.includes(h);
                          return (
                              <div 
                                  key={h}
                                  onClick={(e) => toggleUnmappedSelection(h, e.ctrlKey || e.metaKey)}
                                  className={`
                                      flex items-center gap-2 px-2 py-2 rounded text-xs cursor-pointer border select-none transition-all
                                      ${isSelected ? 'bg-indigo-50 border-indigo-400 text-indigo-700 shadow-sm' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-300'}
                                  `}
                              >
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300'}`}>
                                      {isSelected && <CheckSquare size={10} className="text-white"/>}
                                  </div>
                                  <span className={`truncate flex-1 ${isEmpty ? 'line-through opacity-50' : ''}`} title={h}>{h}</span>
                                  {isEmpty && (<div title="Empty Column"><EyeOff size={12} className="text-slate-400 shrink-0" /></div>)}
                              </div>
                          );
                      })}
                      {unmappedHeaders.length === 0 && <div className="text-center py-8 text-slate-400 text-xs italic">Empty.</div>}
                   </div>
               </div>

               <div 
                  data-resize-handle="width"
                  style={{ left: `${leftPanelWidthPercent}%` }}
                  title={unlockedHandle === 'width' ? "Drag to Resize" : "Double-click to Unlock Resize"}
                  onDoubleClick={(e) => { e.stopPropagation(); setUnlockedHandle('width'); }}
                  onMouseDown={(e) => {
                      if (unlockedHandle !== 'width') return;
                      e.preventDefault();
                      isResizingWidth.current = true;
                      document.body.style.cursor = 'col-resize';
                      document.body.style.userSelect = 'none';
                  }}
                  className={`
                    absolute top-0 bottom-0 w-2 -ml-1 z-40 transition-colors group flex flex-col justify-center items-center
                    ${unlockedHandle === 'width' ? 'cursor-col-resize hover:bg-indigo-500/10' : 'cursor-default'}
                  `}
               >
                 <div className={`h-8 w-1 rounded-full transition-colors ${unlockedHandle === 'width' ? 'bg-indigo-500' : 'bg-slate-300 group-hover:bg-slate-400'}`} />
                 {unlockedHandle === 'width' && (<div className="absolute top-1/2 -mt-6 bg-indigo-600 rounded-full p-1 shadow-md animate-in fade-in zoom-in duration-200"><Unlock size={10} className="text-white"/></div>)}
               </div>

               <div style={{ left: `${leftPanelWidthPercent}%` }} className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center">
                  <Button variant="outline" onClick={handleMoveRight} disabled={selectedUnmapped.length === 0} className={`h-9 w-12 p-0 rounded border-2 font-black shadow-lg transition-all flex items-center justify-center ${selectedUnmapped.length > 0 ? 'bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-700 hover:scale-105' : 'bg-slate-50 border-slate-200 text-slate-300'}`} title="Move Selected to Active Mappings"><ArrowRight size={20} strokeWidth={3} /></Button>
                  <Button variant="outline" onClick={handleMoveLeft} disabled={selectedMappedIndices.length === 0} className={`h-9 w-12 p-0 rounded border-2 font-black shadow-lg transition-all flex items-center justify-center ${selectedMappedIndices.length > 0 ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 hover:scale-105' : 'bg-slate-50 border-slate-200 text-slate-300'}`} title="Remove Selected from Active Mappings"><ArrowLeft size={20} strokeWidth={3} /></Button>
               </div>

               <div className="flex-1 bg-white flex flex-col min-w-0 border-l border-slate-200">
                   <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
                      <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-700 uppercase">Active Mappings ({mappings.length})</span>
                          <Button variant="outline" size="sm" onClick={handleSelectAllActive} className="h-6 text-xs px-2 bg-white border-slate-300 hover:bg-slate-100">
                             {selectedMappedIndices.length === mappings.length && mappings.length > 0 ? (<><CheckSquare size={12} className="mr-1 text-indigo-600"/> Deselect All</>) : (<><Square size={12} className="mr-1"/> Select All</>)}
                          </Button>
                      </div>
                      <div className="flex items-center gap-2">
                        {selectedMappedIndices.length > 0 && <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100">{selectedMappedIndices.length} Selected</Badge>}
                        <Badge className="bg-slate-200 text-slate-600 hover:bg-slate-200 border-0">{extractedHeaders.length} Detected</Badge>
                      </div>
                   </div>
                   <div className="flex-1 overflow-y-auto p-4 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-1">
                         {mappings.map((map, idx) => {
                            const isSelected = selectedMappedIndices.includes(idx);
                            return (
                                <div 
                                    key={idx} 
                                    draggable
                                    onDragStart={(e) => {
                                        const target = e.target as HTMLElement;
                                        if (target.tagName === 'INPUT' || target.closest('button')) { e.preventDefault(); return; }
                                        setDraggedCardIdx(idx);
                                        e.dataTransfer.setData('text/plain', String(idx));
                                        e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragEnd={() => setDraggedCardIdx(null)}
                                    onClick={() => toggleMappedSelection(idx)}
                                    className={`flex flex-col gap-1 p-1.5 rounded-lg border bg-white transition-all group relative cursor-grab active:cursor-grabbing ${isSelected ? 'border-indigo-500 ring-2 ring-indigo-500/20 z-10' : 'border-slate-200 hover:border-indigo-400 hover:shadow-sm'}`}
                                >
                                   <div className="flex items-center justify-between text-xs text-slate-500 mb-0.5">
                                      <div className="flex items-center gap-1.5 truncate max-w-[85%]">
                                         <div className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300'}`}>{isSelected && <CheckSquare size={10} className="text-white"/>}</div>
                                         <span className={`font-mono truncate font-semibold select-none ${isSelected ? 'text-indigo-700' : ''}`} title={map.sourceColumn}>{map.sourceColumn}</span>
                                      </div>
                                      <button onClick={(e) => { e.stopPropagation(); removeMapping(idx); }} className="text-slate-300 hover:text-red-500 hover:bg-red-50 rounded p-0.5 transition-colors" title="Remove Mapping"><X size={14} className="group-hover:text-red-500" /></button>
                                   </div>
                                   <div className="relative">
                                      <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none"><ArrowRightLeft size={10} className="text-slate-400" /></div>
                                      <Input value={map.targetField} onClick={(e) => e.stopPropagation()} onChange={(e) => updateMapping(idx, e.target.value)} className={`h-7 pl-6 text-xs font-medium border-slate-200 focus:border-indigo-500 focus:bg-white ${isSelected ? 'bg-indigo-50/30' : 'bg-slate-50'}`} placeholder="Target Name" />
                                   </div>
                                </div>
                            );
                         })}
                      </div>
                      {mappings.length === 0 && (<div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2"><MousePointer2 size={32} className="opacity-20" /><p>Select hidden columns on the left and move them here.</p></div>)}
                   </div>
               </div>
            </div>

            <div 
               data-resize-handle="height"
               title={unlockedHandle === 'height' ? "Drag to Resize" : "Double-click to Unlock Resize"}
               onDoubleClick={(e) => { e.stopPropagation(); setUnlockedHandle('height'); }}
               onMouseDown={(e) => {
                   if (unlockedHandle !== 'height') return;
                   e.preventDefault();
                   isResizingHeight.current = true;
                   document.body.style.cursor = 'row-resize';
                   document.body.style.userSelect = 'none';
               }}
               className={`h-1 z-20 flex items-center justify-center transition-all shrink-0 group relative ${unlockedHandle === 'height' ? 'hover:h-2 bg-indigo-500 cursor-row-resize' : 'bg-slate-200 hover:bg-slate-300 cursor-default'}`}
            >
               <GripHorizontal size={12} className={`${unlockedHandle === 'height' ? 'text-white' : 'text-slate-400'}`} />
               {unlockedHandle === 'height' && (<div className="absolute left-1/2 -ml-3 -top-3 bg-indigo-600 rounded-full p-1 shadow-md animate-in fade-in zoom-in duration-200"><Unlock size={10} className="text-white"/></div>)}
            </div>

            <DataPreviewTable 
               data={extractedData} 
               mappings={mappings} 
               height={bottomPanelHeight}
               onRename={handleRename}
               onReorder={handleReorder}
               setDraggedColIdx={setDraggedCardIdx}
            />
        </div>
    </div>
  );
};
