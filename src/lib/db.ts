
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc, writeBatch } from 'firebase/firestore';
import type { User, Project, Vendor } from './types';

export const db = {
    // USER-related functions
    getUserById: async (userId: string): Promise<User | null> => {
        const firestore = getFirestore();
        const userRef = doc(firestore, 'users', userId);
        const userDoc = await getDoc(userRef);
        if (userDoc.exists()) {
            // Also need to check if the user is an admin
            const adminRoleRef = doc(firestore, 'roles_admin', userId);
            const adminRoleDoc = await getDoc(adminRoleRef);
            const userData = userDoc.data() as User;
            if (adminRoleDoc.exists()) {
                userData.role = 'Admin';
                userData.permissions = {
                    canManageCustomers: true,
                    canManageProjects: true,
                    canManageUsers: true,
                    canViewFinancials: true,
                    canUpdateActivityProgress: true,
                    canManageActivities: true,
                    canManageProjectCore: true,
                };
            }
            return userData;
        }
        return null;
    },
    getAllUsers: async (): Promise<User[]> => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
    saveUser: async (user: User): Promise<void> => {
        const firestore = getFirestore();
        if (!user.id) throw new Error("User ID is required");

        const batch = writeBatch(firestore);
        const userRef = doc(firestore, 'users', user.id);
        batch.set(userRef, user, { merge: true });

        const adminRoleRef = doc(firestore, 'roles_admin', user.id);
        if (user.role === 'Admin') {
            batch.set(adminRoleRef, { isAdmin: true });
        } else {
            batch.delete(adminRoleRef);
        }
        await batch.commit();
    },
    deleteUser: async (userId: string): Promise<void> => {
        const firestore = getFirestore();
        const batch = writeBatch(firestore);
        
        const userRef = doc(firestore, 'users', userId);
        batch.delete(userRef);

        const adminRoleRef = doc(firestore, 'roles_admin', userId);
        batch.delete(adminRoleRef);
        
        await batch.commit();
    },

    // PROJECT-related functions (example)
    saveProject: async (project: Project) => {
        const firestore = getFirestore();
        await setDoc(doc(firestore, 'projects', project.id), project, { merge: true });
    },
    deleteProject: async (projectId: string) => {
        const firestore = getFirestore();
        await deleteDoc(doc(firestore, 'projects', projectId));
    },

    // VENDOR/CUSTOMER-related functions (example)
    getVendors: async (): Promise<Vendor[]> => {
        const firestore = getFirestore();
        const vendorsCol = collection(firestore, 'vendors');
        const vendorSnapshot = await getDocs(vendorsCol);
        return vendorSnapshot.docs.map(doc => doc.data() as Vendor);
    },
    saveVendor: async (vendor: Vendor) => {
        const firestore = getFirestore();
        const vendorRef = doc(firestore, 'vendors', vendor.id);
        await setDoc(vendorRef, vendor, { merge: true });
    },
    deleteVendor: async (vendorId: string) => {
        const firestore = getFirestore();
        await deleteDoc(doc(firestore, 'vendors', vendorId));
    }
};
