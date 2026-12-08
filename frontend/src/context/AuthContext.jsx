import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('accessToken');
      const savedOrg = localStorage.getItem('organization');

      if (!token) {
        setLoading(false);
        return;
      }

      if (savedOrg) {
        try {
          setOrganization(JSON.parse(savedOrg));
        } catch {
          localStorage.removeItem('organization');
        }
      }

      try {
        const res = await api.get('/auth/me');
        setOrganization(res.data.organization);
        localStorage.setItem('organization', JSON.stringify(res.data.organization));
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('organization');
        setOrganization(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('organization', JSON.stringify(res.data.organization));
    setOrganization(res.data.organization);
    return res.data;
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('organization', JSON.stringify(res.data.organization));
    setOrganization(res.data.organization);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('organization');
    setOrganization(null);
  };

  return (
    <AuthContext.Provider value={{ organization, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
