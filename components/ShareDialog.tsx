
import React, { useState, useEffect } from 'react';
import { Card, Button, Input } from './ui';
import { X, Search, User, Check, Send } from 'lucide-react';
import { getAllUsersList } from '../utils/authService';

interface ShareDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onShare: (targetEmployeeId: string) => void;
    templateName: string;
}

export const ShareDialog: React.FC<ShareDialogProps> = ({ isOpen, onClose, onShare, templateName }) => {
    const [users, setUsers] = useState<{employeeId: string, name: string}[]>([]);
    const [search, setSearch] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);

    useEffect(() => {
        if(isOpen) {
            setUsers(getAllUsersList());
            setSearch('');
            setSelectedId(null);
            setIsSending(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const filteredUsers = users.filter(u => 
        u.name.toLowerCase().includes(search.toLowerCase()) || 
        u.employeeId.includes(search)
    );

    const handleShare = () => {
        if (selectedId) {
            setIsSending(true);
            // Simulate network delay
            setTimeout(() => {
                onShare(selectedId);
                setIsSending(false);
                onClose();
            }, 800);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Share Template</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-4 space-y-4">
                    <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                        <p className="text-xs text-indigo-700 font-medium">Sharing: <span className="font-bold">{templateName}</span></p>
                        <p className="text-[10px] text-indigo-500 mt-1">This will also share the current data file.</p>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 text-slate-400 h-4 w-4" />
                        <Input 
                            placeholder="Search by name or ID..." 
                            className="pl-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div className="border rounded-md max-h-[200px] overflow-y-auto">
                        {filteredUsers.length > 0 ? filteredUsers.map(user => (
                            <div 
                                key={user.employeeId} 
                                onClick={() => setSelectedId(user.employeeId)}
                                className={`
                                    p-3 flex items-center justify-between cursor-pointer transition-colors
                                    ${selectedId === user.employeeId ? 'bg-indigo-50' : 'hover:bg-slate-50'}
                                `}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
                                        <User size={16} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-700">{user.name}</p>
                                        <p className="text-xs text-slate-400">{user.employeeId}</p>
                                    </div>
                                </div>
                                {selectedId === user.employeeId && (
                                    <Check size={18} className="text-indigo-600" />
                                )}
                            </div>
                        )) : (
                            <div className="p-4 text-center text-slate-400 text-sm">No users found.</div>
                        )}
                    </div>
                </div>
                <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50 rounded-b-xl">
                    <Button variant="outline" onClick={onClose} disabled={isSending}>Cancel</Button>
                    <Button 
                        onClick={handleShare} 
                        disabled={!selectedId || isSending}
                        className="bg-indigo-600 hover:bg-indigo-700 w-32"
                    >
                        {isSending ? 'Sending...' : <><Send size={16} className="mr-2"/> Share</>}
                    </Button>
                </div>
            </Card>
        </div>
    );
};
