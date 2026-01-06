import React, { useState } from 'react';
import { User } from '../types';
import { loginUser, registerUser, findUserByEmployeeId, resetPassword, maskEmail } from '../utils/authService';
import { Button, Input, Card, CardContent, CardHeader, CardTitle } from './ui';
import { Lock, User as UserIcon, Mail, Building2, ArrowRight, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
}

type AuthMode = 'login' | 'register' | 'forgot_find' | 'forgot_verify' | 'forgot_reset';

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    employeeId: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  // Recovery State
  const [recoveryUser, setRecoveryUser] = useState<User | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const result = loginUser(formData.employeeId, formData.password);
    if (result.success && result.user) {
      onLoginSuccess(result.user);
    } else {
      setError(result.message);
    }
  };

  const handleDemoLogin = () => {
    const result = loginUser('000001', '1234');
    if (result.success && result.user) {
      onLoginSuccess(result.user);
    } else {
      setError("Demo account unavailable. Please ensure default data is loaded.");
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    const result = registerUser({
      employeeId: formData.employeeId,
      name: formData.name,
      email: formData.email,
      password: formData.password
    });

    if (result.success) {
      setSuccessMsg("Registration successful! Please log in.");
      setMode('login');
      setFormData({ ...formData, password: '' }); // Clear password
    } else {
      setError(result.message);
    }
  };

  const handleForgotFindUser = (e: React.FormEvent) => {
    e.preventDefault();
    const user = findUserByEmployeeId(formData.employeeId);
    if (user) {
      setRecoveryUser(user);
      setMode('forgot_verify');
      setError(null);
    } else {
      setError("Employee ID not found.");
    }
  };

  const handleForgotVerifyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (recoveryUser && formData.email.trim().toLowerCase() === recoveryUser.email.toLowerCase()) {
      setMode('forgot_reset');
      setError(null);
    } else {
      setError("Email does not match our records.");
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (recoveryUser) {
      resetPassword(recoveryUser.employeeId, formData.password);
      setSuccessMsg("Password reset successfully. Please log in.");
      setMode('login');
      setError(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl border-slate-200 bg-white">
        <CardHeader className="text-center space-y-2 border-b border-slate-100 bg-slate-50/50 rounded-t-xl pb-6">
          <div className="mx-auto w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center text-white mb-2 shadow-lg shadow-indigo-200">
            <Building2 size={24} />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">PMA Data Analyst</CardTitle>
          <p className="text-sm text-slate-500">Factory Automation Suite</p>
        </CardHeader>
        <CardContent className="p-8">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-md flex items-center gap-2 border border-red-100">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 bg-green-50 text-green-600 text-sm rounded-md flex items-center gap-2 border border-green-100">
              <CheckCircle2 size={16} /> {successMsg}
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <div className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Employee ID</label>
                  <div className="relative group/input">
                    <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input 
                      name="employeeId"
                      placeholder="Enter ID (e.g. 000001)" 
                      title="Try default ID: 000001"
                      className="pl-9" 
                      value={formData.employeeId}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-700">Password</label>
                    <button type="button" onClick={() => { setMode('forgot_find'); setError(null); }} className="text-xs text-indigo-600 hover:underline">Forgot password?</button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input 
                      name="password"
                      type="password" 
                      placeholder="Enter Password" 
                      className="pl-9" 
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700">
                  Sign In
                </Button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink-0 mx-4 text-slate-400 text-xs">OR QUICK ACCESS</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <Button 
                type="button" 
                variant="outline" 
                onClick={handleDemoLogin} 
                className="w-full border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-400 transition-all"
              >
                <Sparkles size={16} className="mr-2" /> DEMO TEST Login
              </Button>

              <div className="text-center text-sm text-slate-500 mt-4">
                New user? <button type="button" onClick={() => { setMode('register'); setError(null); }} className="text-indigo-600 font-medium hover:underline">Create account</button>
              </div>
            </div>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                   <label className="text-xs font-medium text-slate-700">Employee ID</label>
                   <Input name="employeeId" value={formData.employeeId} onChange={handleInputChange} required placeholder="ID" />
                </div>
                <div className="space-y-1">
                   <label className="text-xs font-medium text-slate-700">English Name</label>
                   <Input name="name" value={formData.name} onChange={handleInputChange} required placeholder="Full Name" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Internal Email</label>
                <Input name="email" value={formData.email} onChange={handleInputChange} required placeholder="name@pouchen.com.mm" />
                <p className="text-[10px] text-slate-400">Allowed: pouchen.com, pouchen.com.mm, pyv.com.vn</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Password</label>
                <Input name="password" type="password" value={formData.password} onChange={handleInputChange} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Confirm Password</label>
                <Input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleInputChange} required />
              </div>
              <Button type="submit" className="w-full">Create Account</Button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-center text-sm text-slate-500 hover:text-slate-800">Cancel</button>
            </form>
          )}

          {/* FORGOT PASSWORD: STEP 1 (FIND USER) */}
          {mode === 'forgot_find' && (
             <form onSubmit={handleForgotFindUser} className="space-y-4 animate-in slide-in-from-right-4 duration-300">
               <h3 className="text-lg font-semibold text-slate-900">Recovery</h3>
               <p className="text-sm text-slate-500">Enter your Employee ID to find your account.</p>
               <Input name="employeeId" value={formData.employeeId} onChange={handleInputChange} placeholder="Employee ID" required />
               <Button type="submit" className="w-full">Next <ArrowRight size={16} className="ml-2" /></Button>
               <button type="button" onClick={() => setMode('login')} className="w-full text-center text-sm text-slate-500">Back to Login</button>
             </form>
          )}

          {/* FORGOT PASSWORD: STEP 2 (VERIFY EMAIL) */}
          {mode === 'forgot_verify' && recoveryUser && (
             <form onSubmit={handleForgotVerifyEmail} className="space-y-4 animate-in slide-in-from-right-4 duration-300">
               <h3 className="text-lg font-semibold text-slate-900">Verify Identity</h3>
               <div className="p-3 bg-slate-50 rounded border text-sm text-slate-600">
                  Is this your email? <br />
                  <span className="font-mono font-bold text-slate-800">{maskEmail(recoveryUser.email)}</span>
               </div>
               <p className="text-xs text-slate-500">Please enter your full email address to confirm.</p>
               <Input name="email" value={formData.email} onChange={handleInputChange} placeholder="Enter full email address" required />
               <Button type="submit" className="w-full">Verify Identity</Button>
               <button type="button" onClick={() => setMode('login')} className="w-full text-center text-sm text-slate-500">Cancel</button>
             </form>
          )}

          {/* FORGOT PASSWORD: STEP 3 (RESET) */}
          {mode === 'forgot_reset' && (
             <form onSubmit={handleResetPassword} className="space-y-4 animate-in slide-in-from-right-4 duration-300">
               <h3 className="text-lg font-semibold text-slate-900">Reset Password</h3>
               <div className="space-y-1">
                 <label className="text-xs font-medium">New Password</label>
                 <Input name="password" type="password" value={formData.password} onChange={handleInputChange} required />
               </div>
               <div className="space-y-1">
                 <label className="text-xs font-medium">Confirm New Password</label>
                 <Input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleInputChange} required />
               </div>
               <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">Update Password</Button>
             </form>
          )}

        </CardContent>
      </Card>
    </div>
  );
};