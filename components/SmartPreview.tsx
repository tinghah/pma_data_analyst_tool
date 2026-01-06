import React, { useState, useEffect } from 'react';
import { RawSheetData } from '../types';
import { Button, Card, Badge } from './ui';
import { Check, AlertCircle } from 'lucide-react';

interface SmartPreviewProps {
  rawData: RawSheetData;
  onConfirmHeader: (rowIndex: number) => void;
  fileName: string;
}

export const SmartPreview: React.FC<SmartPreviewProps> = ({ rawData, onConfirmHeader, fileName }) => {
  const [selectedRow, setSelectedRow] = useState<number | null>(null);

  // Auto-detect: Default to the first row (index 0) on mount
  useEffect(() => {
    if (rawData && rawData.length > 0) {
      setSelectedRow(0);
    }
  }, [rawData]);

  // We show more rows now since we can scroll
  const previewRows = rawData.slice(0, 50);

  const handleRowClick = (index: number) => {
    setSelectedRow(index);
  };

  const handleConfirm = () => {
    if (selectedRow !== null) {
      onConfirmHeader(selectedRow);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4 animate-in fade-in zoom-in duration-300">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Parsing: {fileName}</h2>
          <p className="text-slate-500">
            System auto-detected Row <span className="font-mono font-bold text-slate-900">{selectedRow !== null ? selectedRow + 1 : '?'}</span> as Header. 
            Confirm or select a different row.
          </p>
        </div>
        <Button 
          disabled={selectedRow === null} 
          onClick={handleConfirm}
          className="gap-2 bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-100"
        >
          <Check className="w-4 h-4" />
          Confirm Header Row
        </Button>
      </div>

      <Card className="flex-1 overflow-hidden border-slate-300 shadow-md flex flex-col min-h-0">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm text-left border-collapse relative">
            <thead className="text-xs text-slate-700 bg-slate-50 uppercase sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-4 py-3 border-b w-16 text-center bg-slate-50">#</th>
                {Array.from({ length: previewRows[0]?.length || 5 }).map((_, i) => (
                  <th key={i} className="px-4 py-3 border-b text-slate-400 font-normal bg-slate-50">
                    {String.fromCharCode(65 + i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, rowIndex) => {
                const isSelected = selectedRow === rowIndex;
                return (
                  <tr 
                    key={rowIndex} 
                    onClick={() => handleRowClick(rowIndex)}
                    className={`
                      cursor-pointer transition-colors border-b last:border-0
                      ${isSelected ? 'bg-indigo-50 hover:bg-indigo-100 border-l-4 border-l-indigo-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'}
                    `}
                  >
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs text-center select-none">
                      {rowIndex + 1}
                    </td>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className={`px-4 py-3 whitespace-nowrap max-w-[200px] truncate ${isSelected ? 'font-bold text-indigo-900' : 'text-slate-700'}`}>
                         {cell !== null && cell !== undefined ? String(cell) : <span className="text-slate-300 italic">null</span>}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="p-3 bg-slate-50 border-t text-xs text-slate-500 flex items-center justify-between flex-shrink-0">
           <span>Showing first 50 rows. Scroll to see more.</span>
           {selectedRow !== null ? (
             <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200">
               Row {selectedRow + 1} Selected
             </Badge>
           ) : (
             <span className="flex items-center text-amber-600 gap-2">
                <AlertCircle size={14} /> Please select a header row
             </span>
           )}
        </div>
      </Card>
    </div>
  );
};