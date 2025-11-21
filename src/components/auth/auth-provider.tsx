
'use client';

import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuth, onAuthStateChanged, User as FirebaseUser, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, getDocs, collection } from 'firebase/firestore';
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
        const userData = await db.getUserById(firebaseUser.uid);
        if (userData) {
            setUser(userData);
        } else {
            // This can happen if the Firestore doc isn't created yet, or if it's a new signup.
            // We'll handle this case in the signup function. For now, if no doc, no user.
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
    const firestore = getFirestore();
    try {
        const allUsers = await db.getAllUsers();
        const isFirstUser = allUsers.length === 0;

        // Create the user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        await updateProfile(firebaseUser, { displayName: fullName });

        // Check if an admin already created a profile for this email
        const userProfileSnapshot = await getDocs(collection(firestore, 'users'));
        const existingProfile = userProfileSnapshot.docs.find(doc => doc.data().email === email);

        if (existingProfile) {
            // The profile exists, but has a different ID. We need to move it.
            const oldData = existingProfile.data() as User;
            const oldId = existingProfile.id;

            // Create new doc with correct ID and delete old one
            const batch = writeBatch(firestore);
            const newUserRef = doc(firestore, 'users', firebaseUser.uid);
            batch.set(newUserRef, { ...oldData, id: firebaseUser.uid }); // Update the ID in the data
            batch.delete(doc(firestore, 'users', oldId));

            // Also check and move the admin role if it exists
            const oldAdminRoleRef = doc(firestore, 'roles_admin', oldId);
            const oldAdminRoleDoc = await getDoc(oldAdminRoleRef);
            if (oldAdminRoleDoc.exists()) {
                const newAdminRoleRef = doc(firestore, 'roles_admin', firebaseUser.uid);
                batch.set(newAdminRoleRef, { isAdmin: true });
                batch.delete(oldAdminRoleRef);
            }
            
            await batch.commit();
            setUser({ ...oldData, id: firebaseUser.uid });
            toast({ title: 'Account Activated!', description: "Your profile is now linked." });

        } else if (isFirstUser) {
            // This is the very first user signing up. They become an admin.
            const newUser: User = {
                id: firebaseUser.uid,
                username: fullName,
                email: firebaseUser.email!,
                role: 'Admin',
                permissions: {
                    canManageCustomers: true,
                    canManageProjects: true,
                    canManageUsers: true,
                    canViewFinancials: true,
                    canUpdateActivityProgress: true,
                    canManageActivities: true,
                    canManageProjectCore: true,
                },
            };
            await db.saveUser(newUser);
            const adminRoleRef = doc(firestore, 'roles_admin', newUser.id);
            await setDoc(adminRoleRef, { isAdmin: true });
            setUser(newUser);
            toast({ title: 'Admin Account Created!' });
        } else {
             // A user is signing up who was NOT pre-created by an admin.
             // Depending on app logic, this could be disallowed.
             // For now, we'll log an error and prevent login.
             await signOut(auth);
             toast({
                variant: 'destructive',
                title: "Signup Not Allowed",
                description: "Your email has not been pre-registered by an administrator. Please contact support.",
                duration: 5000,
             });
             return false;
        }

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
