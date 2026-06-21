'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export interface UserType {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string;
  bio: string;
  role: 'user' | 'admin';
  readingStreak: {
    current: number;
    lastReadDate: string | null;
  };
  socialLinks?: {
    twitter?: string;
    github?: string;
    website?: string;
    linkedin?: string;
  };
}

interface AuthContextType {
  user: UserType | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (data: { username: string; email: string; password: string; displayName: string; bio?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Error checking user session:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (identifier: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Login failed. Please try again.');
        return false;
      }

      setUser(data.user);
      toast.success(data.message || 'Logged in successfully!');
      return true;
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Connection error. Please try again.');
      return false;
    }
  };

  const register = async (data: {
    username: string;
    email: string;
    password: string;
    displayName: string;
    bio?: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const resData = await res.json();
      if (!res.ok) {
        toast.error(resData.error || 'Registration failed.');
        return false;
      }

      setUser(resData.user);
      toast.success(resData.message || 'Registered successfully!');
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      toast.error('Connection error. Please try again.');
      return false;
    }
  };

  const logout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        setUser(null);
        toast.success('Logged out successfully.');
      } else {
        toast.error('Logout failed.');
      }
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Connection error.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
