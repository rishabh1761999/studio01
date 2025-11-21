import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import type { User, Project, Vendor } from './types';

// This is a mock DB call
export const db = {
    // USER-related functions
    getAllUsers: async (): Promise<User[]> => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
    saveUser: async (user: User): Promise<void> => {
        const firestore = getFirestore();
        if (!user.id) throw new Error("User ID is required");
        const userRef = doc(firestore, 'users', user.id);
        await setDoc(userRef, user, { merge: true });
    },
    deleteUser: async (userId: string): Promise<void> => {
        const firestore = getFirestore();
        const userRef = doc(firestore, 'users', userId);
        await deleteDoc(userRef);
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
