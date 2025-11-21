'use client';
import {
  onSnapshot,
  collection,
  query,
  where,
  type Firestore,
  type CollectionReference,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useFirestore } from '../provider';

export const useCollection = <T>(path: string) => {
  const [data, setData] = useState<T[]>();
  const [error, setError] = useState<any>();
  const [loading, setLoading] = useState(true);
  const db = useFirestore() as Firestore;

  useEffect(() => {
    if (!db) {
      return;
    }
    const collectionRef = collection(db, path) as CollectionReference<T>;

    const unsubscribe = onSnapshot(
      collectionRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }));
        setData(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
      }
    );
    return () => unsubscribe();
  }, [path, db]);
  return { data, error, loading };
};
