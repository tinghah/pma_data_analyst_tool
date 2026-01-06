
import React, { useState, useEffect } from 'react';
import { AppState, AnalysisTemplate, User, RowData, RecentFile, ColumnMapping } from './types';
import { parseExcelFile } from './utils/excelService';
import { updateUser, shareTemplateWithUser } from './utils/authService';

// Components
import { DataConfiguration } from './components/DataConfiguration';
import { AnalystFilter } from './components/AnalystFilter';
import { ReportResult } from './components/ReportResult';
import { AccountProfile } from './components/AccountProfile';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar'; 
import { ShareDialog } from './components/ShareDialog';
import { Button, Card } from './components/ui';
import { UploadCloud, Loader2, FileText, Grid, List, Clock, FileSpreadsheet, Share2, Users } from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  // Library View State
  const [libraryView, setLibraryView] = useState<'grid' | 'list'>('grid');
  const [libraryTab, setLibraryTab] = useState<'files' | 'templates' | 'shared'>('files');

  // Sharing State
  const [shareDialogTemplate, setShareDialogTemplate] = useState<AnalysisTemplate | null>(null);

  // App Workflow State
  const [state, setState] = useState<AppState>({
    viewMode: 'workflow',
    currentStep: 'upload', 
    rawFileName: null,
    rawSheetData: [],
    headerRowIndex: null,
    parsedData: [],
    headers: [],
    activeTemplate: null,
    generatedData: []
  });

  const [activeMappings, setActiveMappings] = useState<ColumnMapping[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Auth check would go here
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    setState({ viewMode: 'workflow', currentStep: 'upload', rawFileName: null, rawSheetData: [], headerRowIndex: null, parsedData: [], headers: [], activeTemplate: null });
  };

  const toggleSidebar = () => setSidebarCollapsed(!isSidebarCollapsed);

  const handleNavigateStep = (step: AppState['currentStep']) => {
    setState(prev => ({ ...prev, currentStep: step, viewMode: 'workflow' }));
  };

  const handleProfileClick = () => setState(prev => ({ ...prev, viewMode: 'account' }));
  const handleWorkflowClick = () => setState(prev => ({ ...prev, viewMode: 'workflow' }));

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Step 1: Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsLoading(true);
      try {
        const rawData = await parseExcelFile(file);
        if (currentUser) {
            const newFile: RecentFile = { id: crypto.randomUUID(), name: file.name, size: formatFileSize(file.size), uploadedAt: new Date().toISOString().split('T')[0], rowCount: rawData.length, data: rawData };
            const updatedUser = { ...currentUser, recentFiles: [newFile, ...(currentUser.recentFiles || [])] };
            setCurrentUser(updatedUser);
            updateUser(updatedUser);
        }
        setTimeout(() => {
          setState(prev => ({ ...prev, currentStep: 'preview', rawFileName: file.name, rawSheetData: rawData, activeTemplate: null, headerRowIndex: null }));
          setActiveMappings([]);
          setIsLoading(false);
        }, 800);
      } catch (error) {
        console.error("Failed to parse", error);
        alert("Failed to parse Excel file");
        setIsLoading(false);
      }
    }
  };

  const handleOpenRecent = (file: RecentFile) => {
    if (!file.data) { alert("File data not found."); return; }
    setIsLoading(true);
    setTimeout(() => {
        setState(prev => ({ ...prev, currentStep: 'preview', rawFileName: file.name, rawSheetData: file.data!, activeTemplate: null, headerRowIndex: null }));
        setActiveMappings([]);
        setIsLoading(false);
    }, 500);
  };

  const handleOpenTemplate = (template: AnalysisTemplate, isShared: boolean = false) => {
      // Logic: To open a template, we ideally need the data.
      // If shared, check if linkedFileId exists in recent files
      let linkedFile: RecentFile | undefined;
      
      if (template.linkedFileId) {
          linkedFile = currentUser?.recentFiles?.find(f => f.id === template.linkedFileId);
      }
      
      if (linkedFile && linkedFile.data) {
          setIsLoading(true);
          setTimeout(() => {
            setState(prev => ({
                ...prev,
                currentStep: 'preview', // Go to Step 2, mappings will be applied
                rawFileName: linkedFile!.name,
                rawSheetData: linkedFile!.data!,
                activeTemplate: template, // This will trigger pre-fill in Step 2 and 3
                headerRowIndex: template.headerRowIndex
            }));
            setActiveMappings(template.mappings);
            setIsLoading(false);
          }, 500);
      } else {
          // If no linked data found, just set template active and ask for file upload
          alert("Data file for this template not found in your library. Please upload the matching Excel file.");
          setState(prev => ({ ...prev, activeTemplate: template }));
      }
  };

  const handleShareClick = (e: React.MouseEvent, template: AnalysisTemplate) => {
      e.stopPropagation();
      setShareDialogTemplate(template);
  };

  const performShare = (targetId: string) => {
      if (currentUser && shareDialogTemplate) {
          // Find linked file if any
          const linkedFile = currentUser.recentFiles?.find(f => f.id === shareDialogTemplate.linkedFileId);
          
          const success = shareTemplateWithUser(targetId, shareDialogTemplate, currentUser.name, linkedFile);
          if (success) {
              alert("Template shared successfully!");
          } else {
              alert("Failed to share template.");
          }
      }
  };

  const handleConfigurationComplete = (headers: string[], data: RowData[], mappings: ColumnMapping[], headerRowIndex: number) => {
     setActiveMappings(mappings);
     setState(prev => ({ ...prev, headers, parsedData: data, headerRowIndex, currentStep: 'template' }));
  };

  const handleAutoSaveTemplate = (template: AnalysisTemplate) => {
    if (!currentUser) return;
    const existingIndex = currentUser.savedTemplates?.findIndex(t => t.id === template.id);
    let updatedTemplates = [...(currentUser.savedTemplates || [])];

    // Ensure we link the current file ID
    // Find current file in recent files by name/size matching active session? 
    // Simplified: Just take the first matching recent file or the one opened.
    // For robust implementation, we'd track openedFileId in state. 
    // Here we'll try to match by name.
    const currentFile = currentUser.recentFiles?.find(f => f.name === state.rawFileName);
    const templateWithLink = { ...template, linkedFileId: currentFile?.id };

    if (existingIndex !== undefined && existingIndex !== -1) {
        updatedTemplates[existingIndex] = { ...templateWithLink, updatedAt: new Date().toISOString() };
    } else {
        updatedTemplates.push({ ...templateWithLink, createdAt: new Date().toISOString() });
    }

    const updatedUser = { ...currentUser, savedTemplates: updatedTemplates };
    setCurrentUser(updatedUser);
    updateUser(updatedUser);
    setState(prev => ({ ...prev, activeTemplate: templateWithLink }));
  };

  const handleRunReport = (template: AnalysisTemplate, resultData: RowData[]) => {
    setState(prev => ({ ...prev, activeTemplate: template, generatedData: resultData, currentStep: 'result' }));
  };

  if (!currentUser) return <AuthScreen onLoginSuccess={setCurrentUser} />;

  const recentFiles = currentUser.recentFiles || [];
  const savedTemplates = currentUser.savedTemplates || [];
  const sharedTemplates = currentUser.sharedTemplates || [];

  return (
    <div className="h-screen w-screen bg-slate-50 flex overflow-hidden font-sans">
      <Sidebar currentUser={currentUser} currentStep={state.currentStep} viewMode={state.viewMode} isCollapsed={isSidebarCollapsed} toggleSidebar={toggleSidebar} onLogout={handleLogout} onNavigate={handleNavigateStep} onProfileClick={handleProfileClick} onWorkflowClick={handleWorkflowClick} />
      
      <main className="flex-1 flex flex-col h-full overflow-hidden relative transition-all duration-300 bg-slate-100" onClick={() => { if (window.innerWidth < 1024 && !isSidebarCollapsed) setSidebarCollapsed(true); }}>
        {state.viewMode === 'account' ? <AccountProfile user={currentUser} onBack={handleWorkflowClick} /> : (
           <div className="flex-1 p-0 overflow-hidden flex flex-col h-full">
            {state.currentStep === 'upload' && (
              <div className="h-full w-full flex animate-in fade-in duration-500">
                <div className="w-[400px] xl:w-[450px] bg-white border-r border-slate-200 flex flex-col z-10 shadow-sm">
                   <div className="p-4 border-b border-slate-100">
                      <h2 className="text-lg font-bold text-slate-900">My Workspace</h2>
                      <div className="flex bg-slate-100 p-1 rounded-lg mt-4">
                         <button onClick={() => setLibraryTab('files')} className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-all ${libraryTab === 'files' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>Recent Files</button>
                         <button onClick={() => setLibraryTab('templates')} className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-all ${libraryTab === 'templates' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>My Templates</button>
                         <button onClick={() => setLibraryTab('shared')} className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-all ${libraryTab === 'shared' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>Shared</button>
                      </div>
                   </div>
                   <div className="px-4 py-2 flex items-center justify-between border-b border-slate-50">
                      <span className="text-xs font-bold text-slate-400 uppercase">
                        {libraryTab === 'files' ? `${recentFiles.length} Files` : libraryTab === 'templates' ? `${savedTemplates.length} Templates` : `${sharedTemplates.length} Shared`}
                      </span>
                      <div className="flex gap-1 bg-slate-50 rounded p-0.5">
                        <button onClick={() => setLibraryView('grid')} className={`p-1 rounded ${libraryView === 'grid' ? 'bg-white shadow text-slate-800' : 'text-slate-400'}`}><Grid size={14} /></button>
                        <button onClick={() => setLibraryView('list')} className={`p-1 rounded ${libraryView === 'list' ? 'bg-white shadow text-slate-800' : 'text-slate-400'}`}><List size={14} /></button>
                      </div>
                   </div>
                   <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
                      {libraryTab === 'files' && (
                        <div className={libraryView === 'grid' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2'}>
                           {recentFiles.map(file => (
                             <div key={file.id} onClick={() => handleOpenRecent(file)} className={`bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md p-3 rounded-lg cursor-pointer ${libraryView === 'list' ? 'flex items-center justify-between' : ''}`}>
                                <div className="flex items-start gap-3"><div className="w-8 h-8 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><FileText size={16} /></div><div className="min-w-0"><h4 className="text-sm font-medium text-slate-700 truncate">{file.name}</h4><div className="text-[10px] text-slate-400 mt-1">{file.size} • {file.rowCount} Rows</div></div></div>
                             </div>
                           ))}
                        </div>
                      )}
                      {libraryTab === 'templates' && (
                        <div className="flex flex-col gap-2">
                           {savedTemplates.map(tmpl => (
                             <div key={tmpl.id} onClick={() => handleOpenTemplate(tmpl)} className="bg-white border border-slate-200 p-3 rounded-lg hover:border-indigo-300 cursor-pointer flex items-center gap-3 group">
                                <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"><FileSpreadsheet size={16} /></div>
                                <div className="flex-1 min-w-0"><h4 className="text-sm font-medium text-slate-700 truncate">{tmpl.name}</h4><p className="text-[10px] text-slate-400">Created: {new Date(tmpl.createdAt).toLocaleDateString()}</p></div>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-300 hover:text-indigo-600" onClick={(e) => handleShareClick(e, tmpl)}><Share2 size={14} /></Button>
                             </div>
                           ))}
                        </div>
                      )}
                      {libraryTab === 'shared' && (
                        <div className="flex flex-col gap-2">
                           {sharedTemplates.map(tmpl => (
                             <div key={tmpl.id} onClick={() => handleOpenTemplate(tmpl, true)} className="bg-white border border-l-4 border-l-purple-500 p-3 rounded-lg hover:shadow-md cursor-pointer flex items-center gap-3">
                                <div className="w-8 h-8 rounded bg-purple-50 text-purple-600 flex items-center justify-center shrink-0"><Users size={16} /></div>
                                <div className="flex-1 min-w-0"><h4 className="text-sm font-medium text-slate-700 truncate">{tmpl.name}</h4><p className="text-[10px] text-slate-400">Shared by: {tmpl.sharedBy}</p></div>
                             </div>
                           ))}
                           {sharedTemplates.length === 0 && <div className="text-center py-12 text-slate-400 text-xs italic">No shared templates.</div>}
                        </div>
                      )}
                   </div>
                </div>
                <div className="flex-1 bg-slate-50 flex items-center justify-center p-8">
                   <Card className="w-full max-w-lg h-[400px] border-dashed border-2 border-slate-300 shadow-sm bg-white hover:border-indigo-400 hover:bg-indigo-50/10 transition-all cursor-pointer relative group rounded-xl">
                      <input type="file" accept=".xlsx, .csv" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                      <div className="h-full flex flex-col items-center justify-center text-center space-y-4 p-8 pointer-events-none">
                        {isLoading ? <><Loader2 className="w-16 h-16 text-indigo-600 animate-spin" /><h3 className="text-xl font-semibold">Parsing...</h3></> : <><div className="w-24 h-24 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-4"><UploadCloud size={48} /></div><div><h3 className="text-2xl font-bold text-slate-900">Upload Dataset</h3><p className="text-slate-500 mt-2">Drag & drop .xlsx or .csv</p></div><Button variant="secondary" className="mt-6">Browse Files</Button></>}
                      </div>
                  </Card>
                </div>
              </div>
            )}
            {state.currentStep === 'preview' && <DataConfiguration rawSheetData={state.rawSheetData} fileName={state.rawFileName || 'Unknown'} initialMappings={activeMappings} onConfigurationComplete={handleConfigurationComplete} />}
            {state.currentStep === 'template' && <AnalystFilter mappings={activeMappings} data={state.parsedData} initialFileName={state.rawFileName || 'New Template'} initialTemplate={state.activeTemplate} onSaveTemplate={handleAutoSaveTemplate} onRunReport={handleRunReport} />}
            {state.currentStep === 'result' && state.generatedData && state.activeTemplate && <ReportResult data={state.generatedData} template={state.activeTemplate} onBack={() => handleNavigateStep('template')} />}
           </div>
        )}
        <footer className="bg-slate-900 text-slate-400 p-2 text-center text-[10px] border-t border-slate-800">Powered by PMA | PCM PCAG IT Team • v1.0 • Internal Use Only</footer>
      </main>
      
      <ShareDialog 
          isOpen={!!shareDialogTemplate} 
          onClose={() => setShareDialogTemplate(null)} 
          onShare={performShare} 
          templateName={shareDialogTemplate?.name || ''} 
      />
    </div>
  );
};

export default App;
