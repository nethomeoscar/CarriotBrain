import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize services with custom Firestore Database ID configured
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export { signInWithPopup, signOut };

// Connection diagnostics test
import { doc, getDocFromServer } from 'firebase/firestore';

export async function testConnectionObj() {
  try {
    await getDocFromServer(doc(db, 'test_conn', 'init'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Firebase configuration diagnostics notice: client is offline or database access restricted.");
    }
  }
}

testConnectionObj();
