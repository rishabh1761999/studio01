
'use client';

import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuth, onAuthStateChanged, User as FirebaseUser, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, getDocs, collection } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import { User, UserPermissions, UserRole } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (fullName: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);


const db = {
    getUserById: async (userId: string) => {
        const firestore = getFirestore();
        const userDocRef = doc(firestore, 'users', userId);
        const userDoc = await getDoc(userDocRef);
        return userDoc.exists() ? (userDoc.data() as User) : null;
    },
    getAllUsers: async () => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
    saveUser: (user: User) => {
        const firestore = getFirestore();
        const userRef = doc(firestore, 'users', user.id);
        setDocumentNonBlocking(userRef, user, { merge: true });
    },
    grantAdminRole: async (userId: string) => {
        const firestore = getFirestore();
        const adminRoleRef = doc(firestore, 'roles_admin', userId);
        // We can't use non-blocking here as we need to ensure it's done before proceeding.
        await setDoc(adminRoleRef, { isAdmin: true });
    }
}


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
        const userData = await db.getUserById(firebaseUser.uid);
        if (userData) {
            setUser(userData);
        } else {
            // This case might happen if user exists in Auth but not in Firestore DB.
            // For this app, we'll treat them as logged out.
            setUser(null);
        }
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
            setUser(userData);
            toast({ title: "Login Successful" });
            return true;
        }
        return false;
    } catch (error: any) {
        console.error("Login error:", error);
        toast({
            variant: "destructive",
            title: "Login Failed",
            description: error.message || "Invalid credentials",
        });
        return false;
    }
  };

  const signup = async (fullName: string, email: string, password: string): Promise<boolean> => {
    const auth = getAuth();
    const firestore = getFirestore();
    try {
      const allUsers = await db.getAllUsers();
      const isFirstUser = allUsers.length === 0;

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      await updateProfile(firebaseUser, { displayName: fullName });

      const newUser: User = {
        id: firebaseUser.uid,
        username: fullName,
        email: firebaseUser.email!,
        role: isFirstUser ? 'Admin' : 'Member',
        permissions: {
          canManageCustomers: isFirstUser,
          canManageProjects: true,
          canManageUsers: isFirstUser,
          canViewFinancials: isFirstUser,
          canUpdateActivityProgress: true,
          canManageActivities: true,
          canManageProjectCore: isFirstUser,
        },
      };

      const userDocRef = doc(firestore, 'users', newUser.id);
      
      // Use setDoc for single-document creation, with error handling
      setDoc(userDocRef, newUser).catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: userDocRef.path,
          operation: 'create',
          requestResourceData: newUser,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
      
      if (isFirstUser) {
        const adminRoleRef = doc(firestore, 'roles_admin', newUser.id);
        // Use setDoc for single-document creation, with error handling
        setDoc(adminRoleRef, { isAdmin: true }).catch((serverError) => {
          const permissionError = new FirestorePermissionError({
            path: adminRoleRef.path,
            operation: 'create',
            requestResourceData: { isAdmin: true },
          });
          errorEmitter.emit('permission-error', permissionError);
        });
      }

      setUser(newUser);
      toast({ title: 'Signup Successful' });
      return true;

    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        variant: "destructive",
        title: "Signup Failed",
        description: error.message || "Could not create account.",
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
