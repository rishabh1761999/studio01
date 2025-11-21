
'use client';

import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuth, onAuthStateChanged, User as FirebaseUser, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDocs, collection } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import { User, UserPermissions, UserRole } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/db';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (fullName: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    initializeFirebase();
    const auth = getAuth();
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        let userData = await db.getUserById(firebaseUser.uid);
        // If the user document doesn't exist, this is their first login after signup.
        // We create their profile now.
        if (!userData) {
            const allUsers = await db.getAllUsers();
            const isFirstUser = allUsers.length === 0;
            const newUser: User = {
                id: firebaseUser.uid,
                username: firebaseUser.displayName || 'New User',
                email: firebaseUser.email!,
                role: isFirstUser ? 'Admin' : 'Member',
                permissions: isFirstUser 
                    ? {
                        canManageCustomers: true,
                        canManageProjects: true,
                        canManageUsers: true,
                        canViewFinancials: true,
                        canUpdateActivityProgress: true,
                        canManageActivities: true,
                        canManageProjectCore: true,
                    }
                    : {
                        canManageCustomers: false,
                        canManageProjects: true,
                        canManageUsers: false,
                        canViewFinancials: false,
                        canUpdateActivityProgress: true,
                        canManageActivities: true,
                        canManageProjectCore: false,
                    },
            };
            await db.saveUser(newUser);
            userData = newUser;
        }
        setUser(userData);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) return;

    const isAuthPage = pathname === '/login' || pathname === '/signup';

    if (!user && !isAuthPage) {
        router.push('/login');
    } else if (user && isAuthPage) {
        router.push('/');
    }
  }, [user, loading, pathname, router]);
  

  const login = async (email: string, password: string): Promise<boolean> => {
    const auth = getAuth();
    try {
        await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = auth.currentUser;
        if(firebaseUser) {
            const userData = await db.getUserById(firebaseUser.uid);
            setUser(userData); // This will trigger the useEffect above to redirect
            toast({ title: "Login Successful" });
            return true;
        }
        return false;
    } catch (error: any) {
        let description = "An unexpected error occurred. Please try again.";
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            description = "Invalid email or password. Please try again.";
        }
        toast({
            variant: "destructive",
            title: "Login Failed",
            description: description,
        });
        return false;
    }
  };

  const signup = async (fullName: string, email: string, password: string): Promise<boolean> => {
    const auth = getAuth();
    try {
        // Step 1: Create the user in Firebase Authentication.
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        await updateProfile(firebaseUser, { displayName: fullName });

        // Step 2: The onAuthStateChanged listener will now handle creating the Firestore document.
        // We no longer save the user here to avoid race conditions.
        
        toast({ title: 'Account Created! Redirecting...' });
        // The listener will pick up the new user and redirect to '/'
        return true;

    } catch (error: any) {
        let description = "Could not create account.";
        if (error.code === 'auth/email-already-in-use') {
            description = "This email is already in use. Please use a different email or log in.";
        }
        toast({
            variant: "destructive",
            title: "Signup Failed",
            description: description,
        });
        return false;
    }
  };


  const logout = async () => {
    const auth = getAuth();
    await signOut(auth);
    setUser(null);
    router.push('/login');
  };
  
  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  const isAuthPage = pathname === '/login' || pathname === '/signup';
  if (!user && !isAuthPage) {
    return <div className="flex h-screen items-center justify-center">Redirecting to login...</div>;
  }
   if (user && isAuthPage) {
    return <div className="flex h-screen items-center justify-center">Redirecting to dashboard...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
