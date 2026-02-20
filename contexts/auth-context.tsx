import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, hashPassword } from '../lib/supabase';
import { User } from '../types/user';

const AUTH_KEY = 'flashcards:auth_user';

type AuthError = {
  message: string;
};

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const stored = await AsyncStorage.getItem(AUTH_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as User;
        console.log('auth-restored-session', parsed.email);
        const { data, error } = await supabase
          .from('users')
          .select('id, email, username, created_at')
          .eq('id', parsed.id)
          .single();

        if (data && !error) {
          setUser(data as User);
        } else {
          console.log('auth-stored-user-not-found', error?.message);
          await AsyncStorage.removeItem(AUTH_KEY);
        }
      }
    } catch (e) {
      console.error('auth-load-error', e);
      await AsyncStorage.removeItem(AUTH_KEY);
    } finally {
      setLoading(false);
    }
  };

  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setAuthError(null);
      const trimmedEmail = email.trim().toLowerCase();
      const pwHash = await hashPassword(password);

      const { data, error } = await supabase
        .from('users')
        .select('id, email, username, created_at, password_hash')
        .eq('email', trimmedEmail)
        .single();

      if (error || !data) {
        const msg = 'No account found with this email';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      if (data.password_hash !== pwHash) {
        const msg = 'Incorrect password';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const userData: User = {
        id: data.id,
        email: data.email,
        username: data.username,
        created_at: data.created_at,
      };

      setUser(userData);
      await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(userData));
      console.log('auth-login-success', userData.email);
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Login failed';
      console.error('auth-login-error', e);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }, []);

  const register = useCallback(async (
    email: string,
    username: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setAuthError(null);
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedUsername = username.trim();

      if (!trimmedEmail || !trimmedUsername || !password) {
        const msg = 'All fields are required';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      if (password.length < 6) {
        const msg = 'Password must be at least 6 characters';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const { data: existing } = await supabase
        .from('users')
        .select('id')
        .eq('email', trimmedEmail)
        .single();

      if (existing) {
        const msg = 'An account with this email already exists';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const pwHash = await hashPassword(password);

      const { data, error } = await supabase
        .from('users')
        .insert({
          email: trimmedEmail,
          username: trimmedUsername,
          password_hash: pwHash,
        })
        .select('id, email, username, created_at')
        .single();

      if (error || !data) {
        const msg = error?.message || 'Registration failed';
        console.error('auth-register-error', error);
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const userData: User = {
        id: data.id,
        email: data.email,
        username: data.username,
        created_at: data.created_at,
      };

      setUser(userData);
      await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(userData));

      const defaultSettings = {
        user_id: userData.id,
        settings: {
          newCardsPerDay: 20,
          reviewsPerDay: 100,
          algorithm: 'sm2',
          showAnswerTimer: true,
          vibrationEnabled: true,
          darkMode: false,
          fontSize: 16,
          rtlEnabled: false,
        },
      };
      await supabase.from('user_settings').insert(defaultSettings);

      console.log('auth-register-success', userData.email);
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Registration failed';
      console.error('auth-register-error', e);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    await AsyncStorage.removeItem(AUTH_KEY);
    console.log('auth-logout');
  }, []);

  const updateUsername = useCallback(async (newUsername: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const { error } = await supabase
        .from('users')
        .update({ username: newUsername.trim() })
        .eq('id', user.id);

      if (error) {
        console.error('auth-update-username-error', error);
        return false;
      }

      const updated = { ...user, username: newUsername.trim() };
      setUser(updated);
      await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(updated));
      return true;
    } catch (e) {
      console.error('auth-update-username-error', e);
      return false;
    }
  }, [user]);

  return {
    user,
    loading,
    authError,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateUsername,
  };
});
