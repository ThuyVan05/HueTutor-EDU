import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hue_tutor_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('hue_tutor_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await axiosClient.get('/auth/me');
      const nextUser = res.data.data;
      setUser(nextUser);
      localStorage.setItem('hue_tutor_user', JSON.stringify(nextUser));
      return nextUser;
    } catch {
      localStorage.removeItem('hue_tutor_token');
      localStorage.removeItem('hue_tutor_user');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await axiosClient.post('/auth/login', { email, password });
    const { token, user: loggedUser } = res.data.data;
    localStorage.setItem('hue_tutor_token', token);
    localStorage.setItem('hue_tutor_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    const { token, user: registeredUser } = res.data.data;
    localStorage.setItem('hue_tutor_token', token);
    localStorage.setItem('hue_tutor_user', JSON.stringify(registeredUser));
    setUser(registeredUser);
    return registeredUser;
  };

  const loginWithGoogle = async (credential, role) => {
    const res = await axiosClient.post('/auth/google', { credential, role });
    const { token, user: googleUser, is_new_user } = res.data.data;
    localStorage.setItem('hue_tutor_token', token);
    localStorage.setItem('hue_tutor_user', JSON.stringify(googleUser));
    setUser(googleUser);
    return {
      user: googleUser,
      is_new_user,
      message: res.data.message,
    };
  };

  const logout = () => {
    localStorage.removeItem('hue_tutor_token');
    localStorage.removeItem('hue_tutor_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, loginWithGoogle, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  return ctx;
}
