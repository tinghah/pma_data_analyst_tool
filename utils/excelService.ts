import { read, utils, writeFile } from 'xlsx';
import { RawSheetData, RowData, CellValue } from '../types';

export const parseExcelFile = async (file: File): Promise<RawSheetData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Parse as array of arrays to preserve structure before header selection
        const jsonData = utils.sheet_to_json<CellValue[]>(worksheet, { 
          header: 1,
          defval: null // Default value for empty cells
        });
        
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

export const extractHeadersAndData = (
  rawData: RawSheetData, 
  headerIndex: number
): { headers: string[], data: RowData[] } => {
  if (headerIndex < 0 || headerIndex >= rawData.length) {
    return { headers: [], data: [] };
  }

  const headerRow = rawData[headerIndex];
  const headers = headerRow.map((cell, idx) => 
    cell ? String(cell).trim() : `Column_${idx + 1}`
  );

  // Slice from the row AFTER the header
  const dataRows = rawData.slice(headerIndex + 1);
  
  const processedData = dataRows.map((row) => {
    const rowObj: RowData = {};
    headers.forEach((header, index) => {
      rowObj[header] = row[index];
    });
    return rowObj;
  });

  return { headers, data: processedData };
};

export const downloadExcel = (data: RowData[], fileName: string) => {
  const ws = utils.json_to_sheet(data);
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, "Report");
  writeFile(wb, `${fileName}.xlsx`);
};
