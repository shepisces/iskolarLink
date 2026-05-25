import React, {
  useEffect,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from 'react';
import { User } from '../types';
import { useData } from './DataContext';
import { toast } from 'sonner';
import {
  apiGetUser,
  apiLogin,
  apiLogout,
  apiMe,
  apiRegister,
  clearApiSession,
  getApiToken,
  USER_ID_KEY,
} from '../lib/api';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { users } = useData();

  useEffect(() => {
    const token = getApiToken();
    const storedUserId = localStorage.getItem(USER_ID_KEY);

    (async () => {
      try {
        if (token) {
          const fresh = storedUserId
            ? await apiGetUser(storedUserId).catch(() => apiMe())
            : await apiMe();
          setUser(fresh as User);
        }
      } catch {
        clearApiSession();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (user) {
      const fresh = users.find((u) => u.id === user.id);
      if (fresh && fresh !== user) setUser(fresh);
    }
  }, [users, user]);

  const login = async (email: string, password: string): Promise<User> => {
    setIsLoading(true);
    try {
      const foundUser = await apiLogin(email, password);
      setUser(foundUser as User);
      toast.success(`Welcome back, ${foundUser.name}!`);
      return foundUser as User;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<User> => {
    setIsLoading(true);
    try {
      const newUser = await apiRegister(name, email, password);
      setUser(newUser as User);
      toast.success(`Welcome to IskolarLink, ${newUser.name}!`);
      return newUser as User;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    void apiLogout();
    setUser(null);
    toast.info('Logged out successfully');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
