
import { User, AnalysisTemplate, RecentFile } from '../types';

const STORAGE_KEY = 'pma_users_db';
const ALLOWED_DOMAINS = ['pouchen.com', 'pouchen.com.mm', 'pyv.com.vn'];

const DEFAULT_USER: User = {
  employeeId: '000001',
  name: 'Test Administrator',
  email: 'admin@pouchen.com',
  password: '1234',
  recentFiles: [],
  savedTemplates: [],
  sharedTemplates: []
};

// Helper to get users from local storage
export const getUsers = (): User[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initialUsers = [DEFAULT_USER];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialUsers));
    return initialUsers;
  }
  const users = JSON.parse(stored);
  if (!users.find((u: User) => u.employeeId === DEFAULT_USER.employeeId)) {
    users.push(DEFAULT_USER);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  }
  return users;
};

const saveUsers = (users: User[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
};

export const updateUser = (updatedUser: User): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.employeeId === updatedUser.employeeId);
  if (index !== -1) {
    users[index] = updatedUser;
    saveUsers(users);
  }
};

export const getAllUsersList = (): {employeeId: string, name: string}[] => {
    return getUsers().map(u => ({ employeeId: u.employeeId, name: u.name }));
};

export const shareTemplateWithUser = (
    targetEmployeeId: string, 
    template: AnalysisTemplate, 
    senderName: string,
    linkedFile?: RecentFile
): boolean => {
    const users = getUsers();
    const targetIdx = users.findIndex(u => u.employeeId === targetEmployeeId);
    
    if (targetIdx === -1) return false;
    
    const targetUser = users[targetIdx];
    
    // Prepare Shared Template
    const sharedTemplate: AnalysisTemplate = {
        ...template,
        id: crypto.randomUUID(), // New ID for the copy
        name: `${template.name} (Shared)`,
        sharedBy: senderName,
        sharedDate: new Date().toISOString(),
        linkedFileId: linkedFile?.id
    };

    // 1. Add to sharedTemplates
    const existingShared = targetUser.sharedTemplates || [];
    targetUser.sharedTemplates = [sharedTemplate, ...existingShared];

    // 2. If data file is provided, add to recentFiles so it can be opened
    if (linkedFile) {
        const existingFiles = targetUser.recentFiles || [];
        // Check if file already exists to avoid duplication
        if (!existingFiles.find(f => f.name === linkedFile.name && f.size === linkedFile.size)) {
             // Create a copy of the file for the user
             targetUser.recentFiles = [{...linkedFile, id: crypto.randomUUID()}, ...existingFiles];
        }
    }

    users[targetIdx] = targetUser;
    saveUsers(users);
    return true;
};

export const validateEmailDomain = (email: string): boolean => {
  const domain = email.split('@')[1];
  return ALLOWED_DOMAINS.includes(domain);
};

export const maskEmail = (email: string): string => {
  const [local, domain] = email.split('@');
  if (local.length <= 3) return `${local}***@${domain}`;
  const firstPart = local.slice(0, 3);
  const lastPart = local.slice(-1);
  return `${firstPart}xxxxxx${lastPart}@${domain}`;
};

export const registerUser = (user: User): { success: boolean; message: string } => {
  if (!validateEmailDomain(user.email)) {
    return { success: false, message: `Email must belong to: ${ALLOWED_DOMAINS.join(', ')}` };
  }

  const users = getUsers();
  if (users.find(u => u.employeeId === user.employeeId)) {
    return { success: false, message: 'Employee ID already registered.' };
  }
  if (users.find(u => u.email === user.email)) {
    return { success: false, message: 'Email already registered.' };
  }

  const newUser = { ...user, recentFiles: [], savedTemplates: [] };
  users.push(newUser);
  saveUsers(users);
  return { success: true, message: 'Registration successful.' };
};

export const loginUser = (employeeId: string, password: string): { success: boolean; user?: User; message: string } => {
  const users = getUsers();
  const user = users.find(u => u.employeeId === employeeId && u.password === password);
  
  if (user) {
    return { success: true, user, message: 'Login successful' };
  }
  return { success: false, message: 'Invalid Employee ID or Password' };
};

export const findUserByEmployeeId = (employeeId: string): User | undefined => {
  const users = getUsers();
  return users.find(u => u.employeeId === employeeId);
};

export const resetPassword = (employeeId: string, newPassword: string): boolean => {
  const users = getUsers();
  const index = users.findIndex(u => u.employeeId === employeeId);
  if (index !== -1) {
    users[index].password = newPassword;
    saveUsers(users);
    return true;
  }
  return false;
};
