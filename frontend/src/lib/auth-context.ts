import { createContext, useContext } from 'react';
import type { Person } from '../types';

export interface AuthValue { user: Person | null; signIn: (email: string, name?: string) => void; signOut: () => void; openSignIn: () => void }
export const AuthContext = createContext<AuthValue | null>(null);
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be inside AuthProvider'); return value; }
