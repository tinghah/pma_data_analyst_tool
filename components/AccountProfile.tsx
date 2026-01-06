import React, { useState } from 'react';
import { User, AnalysisTemplate } from '../types';
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from './ui';
import { User as UserIcon, Shield, FileSpreadsheet, KeyRound, Save } from 'lucide-react';
import { resetPassword } from '../utils/authService';

interface AccountProfileProps {
  user: User;
  onBack: () => void;
}

export const AccountProfile: React.FC<AccountProfileProps> = ({ user, onBack }) => {
  const [passForm, setPassForm] = useState({ current: '', new: '', confirm: '' });
  const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Mock saved templates if user doesn't have any (simulation)
  const savedTemplates: AnalysisTemplate[] = user.savedTemplates || [
    { id: '1', name: 'Monthly Production Report', createdAt: '2023-10-15T10:00:00Z', headerRowIndex: 0, mappings: [], filters: [] },
    { id: '2', name: 'Raw Material Usage', createdAt: '2023-11-02T14:30:00Z', headerRowIndex: 1, mappings: [], filters: [] },
  ];

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (passForm.new !== passForm.confirm) {
       setMsg({ type: 'error', text: 'New passwords do not match.' });
       return;
    }
    // In a real app we would check current password too.
    if (passForm.current !== user.password) {
       setMsg({ type: 'error', text: 'Current password is incorrect.' });
       return;
    }

    const success = resetPassword(user.employeeId, passForm.new);
    if (success) {
      setMsg({ type: 'success', text: 'Password updated successfully.' });
      setPassForm({ current: '', new: '', confirm: '' });
    } else {
      setMsg({ type: 'error', text: 'Failed to update password.' });
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 p-8 overflow-y-auto animate-in fade-in duration-300">
       
       <div className="max-w-5xl mx-auto w-full space-y-8">
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Account Settings</h1>
              <p className="text-slate-500 mt-1">Manage your profile, security, and preferences.</p>
            </div>
            <Button variant="outline" onClick={onBack}>Close & Return</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Left Column: Profile Card */}
            <div className="md:col-span-1 space-y-6">
               <Card className="border-t-4 border-t-indigo-600 shadow-lg">
                  <CardContent className="pt-8 flex flex-col items-center text-center">
                     <div className="w-24 h-24 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 mb-4 shadow-inner">
                        <UserIcon size={48} />
                     </div>
                     <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                     <p className="text-sm font-mono text-slate-500 mb-6">{user.employeeId}</p>
                     
                     <div className="w-full py-3 border-t border-slate-100 flex items-center justify-between text-sm">
                        <span className="text-slate-500">Email</span>
                        <span className="font-medium text-slate-800">{user.email}</span>
                     </div>
                     <div className="w-full py-3 border-t border-slate-100 flex items-center justify-between text-sm">
                        <span className="text-slate-500">Role</span>
                        <span className="inline-flex items-center px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold text-xs">
                           Analyst
                        </span>
                     </div>
                  </CardContent>
               </Card>
            </div>

            {/* Right Column: Settings & Data */}
            <div className="md:col-span-2 space-y-6">
               
               {/* Password Update */}
               <Card>
                 <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                       <Shield className="text-emerald-500" size={20} /> Security
                    </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-6">
                    <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
                       {msg && (
                         <div className={`p-3 rounded text-sm ${msg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                           {msg.text}
                         </div>
                       )}
                       <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500">Current Password</label>
                          <Input type="password" value={passForm.current} onChange={e => setPassForm({...passForm, current: e.target.value})} required />
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                             <label className="text-xs font-medium text-slate-500">New Password</label>
                             <Input type="password" value={passForm.new} onChange={e => setPassForm({...passForm, new: e.target.value})} required />
                          </div>
                          <div className="space-y-1">
                             <label className="text-xs font-medium text-slate-500">Confirm New</label>
                             <Input type="password" value={passForm.confirm} onChange={e => setPassForm({...passForm, confirm: e.target.value})} required />
                          </div>
                       </div>
                       <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                          <KeyRound size={16} className="mr-2" /> Update Password
                       </Button>
                    </form>
                 </CardContent>
               </Card>

               {/* Saved Templates */}
               <Card>
                 <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                       <FileSpreadsheet className="text-indigo-500" size={20} /> Saved Templates
                    </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-0">
                    <div className="divide-y divide-slate-100">
                       {savedTemplates.map((tmpl) => (
                         <div key={tmpl.id} className="py-4 flex items-center justify-between group">
                            <div>
                               <h4 className="font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">{tmpl.name}</h4>
                               <p className="text-xs text-slate-500">Created: {new Date(tmpl.createdAt).toLocaleDateString()}</p>
                            </div>
                            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-indigo-600">
                               Edit
                            </Button>
                         </div>
                       ))}
                       {savedTemplates.length === 0 && (
                          <p className="py-8 text-center text-slate-400 text-sm">No templates saved yet.</p>
                       )}
                    </div>
                 </CardContent>
               </Card>

            </div>

          </div>
       </div>
    </div>
  );
};
