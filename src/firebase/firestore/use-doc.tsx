'use client';
import {
  onSnapshot,
  doc,
  type Firestore,
  type DocumentReference,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useFirestore } from '../provider';

export const useDoc = <T>(path: string, id: string) => {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<any>();
  const [loading, setLoading] = useState(true);
  const db = useFirestore() as Firestore;

  useEffect(() => {
    if (!db) {
      return;
    }
    const docRef = doc(db, path, id) as DocumentReference<T>;
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({
            ...(snapshot.data() as T),
            id,
          });
        }
        setLoading(false);
      },
      (err) => {
        setError(err);
      }
    );
    return () => unsubscribe();
  }, [path, id, db]);

  return { data, error, loading };
};
