
// Data Types
export type CellValue = string | number | boolean | null | undefined;
export type RowData = Record<string, CellValue>;
export type RawSheetData = CellValue[][];

// Enum for Filtering
export enum FilterOperator {
  CONTAINS = 'contains',
  EQUALS = 'equals',
  STARTS_WITH = 'starts_with',
  ENDS_WITH = 'ends_with',
  GREATER_THAN = 'gt',
  LESS_THAN = 'lt',
  IS_EMPTY = 'is_empty',
  IS_NOT_EMPTY = 'is_not_empty'
}

export enum ColumnType {
  STRING = 'string',
  NUMBER = 'number',
  DATE = 'date',
  BOOLEAN = 'boolean'
}

// Visual Dashboard Types
export type ChartType = 'bar' | 'pie' | 'line' | 'kpi';
export type AggregationType = 'count' | 'sum' | 'avg' | 'min' | 'max';

export interface DashboardWidget {
  id: string;
  type: ChartType;
  title: string;
  dimensionColumn: string; // The category/label column (X-Axis)
  measureColumn: string;   // The value column (Y-Axis)
  aggregation: AggregationType;
  limit?: number; // Top N
  
  // Visual Display Props
  width?: '1' | '2'; // 1 = Half Width (Grid Col Span 1), 2 = Full Width
  height?: number;   // Height in pixels
  
  // Customization
  showLegend?: boolean;
  showDataLabels?: boolean;
  yAxisRange?: {
    min?: number;
    max?: number;
  };
}

// Template Logic Definitions
export interface ColumnMapping {
  sourceColumn: string; // The header in the uploaded file
  targetField: string; // The standardized system field name
  targetType: ColumnType;
}

export interface FilterRule {
  id: string;
  column: string; // Source column name
  operator: FilterOperator;
  value: string;
  isActive: boolean;
  logicOperator: 'AND' | 'OR'; // Added for persistence
}

export interface AnalysisTemplate {
  id: string;
  name: string;
  description?: string;
  headerRowIndex: number; // Stored preference for where headers usually are
  mappings: ColumnMapping[];
  filters: FilterRule[];
  visuals?: DashboardWidget[]; // Added visuals to template
  createdAt: string;
  updatedAt?: string;
  
  // Sharing metadata
  sharedBy?: string; // Name of user who shared it
  sharedDate?: string;
  linkedFileId?: string; // ID of the file associated with this template if shared
}

export interface RecentFile {
  id: string;
  name: string;
  size: string;
  uploadedAt: string;
  rowCount: number;
  data?: RawSheetData; // Added to store the actual data for re-opening
}

// User & Auth Types
export interface User {
  employeeId: string;
  name: string;
  email: string;
  password: string; // In a real app, this would be hashed
  savedTemplates?: AnalysisTemplate[]; // User's own templates
  sharedTemplates?: AnalysisTemplate[]; // Templates shared with this user
  recentFiles?: RecentFile[];
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
}

// Application State Interfaces
export interface AppState {
  viewMode: 'workflow' | 'account'; // Main toggle between Work and Profile
  currentStep: 'upload' | 'preview' | 'template' | 'result'; // Added 'result'
  rawFileName: string | null;
  rawSheetData: RawSheetData;
  headerRowIndex: number | null;
  parsedData: RowData[];
  headers: string[];
  activeTemplate: AnalysisTemplate | null; // Changed to nullable for better checking
  generatedData?: RowData[]; // Store result for the report page
}
