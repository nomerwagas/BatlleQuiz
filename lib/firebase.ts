import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDKNS2PiIl46lL3_B4KTlkCvXquF6kvM3I",
  authDomain: "battlequiz-132b8.firebaseapp.com",
  projectId: "battlequiz-132b8",
  storageBucket: "battlequiz-132b8.firebasestorage.app",
  messagingSenderId: "1048299167276",
  appId: "1:1048299167276:web:7fdf7e2600dceac2de7b89",
  databaseURL: "https://battlequiz-132b8-default-rtdb.asia-southeast1.firebasedatabase.app"
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.log('Firestore persistence failed: Multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.log('Firestore persistence not available in this browser');
  }
});