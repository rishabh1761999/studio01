
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc, writeBatch } from 'firebase/firestore';
import type { User, Project, Vendor } from './types';


function sanitizeDataForFirestore(data: any): any {
  if (data === undefined) {
    return null;
  }
  if (Array.isArray(data)) {
    return data.map(item => sanitizeDataForFirestore(item));
  }
  if (data !== null && typeof data === 'object' && !(data instanceof Date) && typeof data.toDate !== 'function') {
    const newData: { [key: string]: any } = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const value = data[key];
        // Keep the value if it's not undefined, otherwise it will be omitted.
        // Or convert undefined to null if you prefer
        if (value !== undefined) {
          newData[key] = sanitizeDataForFirestore(value);
        } else {
          newData[key] = null;
        }
      }
    }
    return newData;
  }
  return data;
}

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
        const cleanUser = sanitizeDataForFirestore(user);
        batch.set(userRef, cleanUser, { merge: true });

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
        const cleanProject = sanitizeDataForFirestore(project);
        await setDoc(doc(firestore, 'projects', project.id), cleanProject, { merge: true });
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
        const cleanVendor = sanitizeDataForFirestore(vendor);
        const vendorRef = doc(firestore, 'vendors', vendor.id);
        await setDoc(vendorRef, cleanVendor, { merge: true });
    },
    deleteVendor: async (vendorId: string) => {
        const firestore = getFirestore();
        await deleteDoc(doc(firestore, 'vendors', vendorId));
    }
};

    