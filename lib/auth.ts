import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface PlayerProfile {
  uid: string;
  email: string;
  username: string;
  rating: number;
  wins: number;
  losses: number;
  totalGames: number;
  currentStreak: number;
  bestStreak: number;
  createdAt: string;
  lastActive: string;
  avatar?: string;
}

export async function registerPlayer(
  email: string, 
  password: string, 
  username: string
): Promise<PlayerProfile> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const uid = userCredential.user.uid;
  
  const profile: PlayerProfile = {
    uid,
    email,
    username,
    rating: 1000,
    wins: 0,
    losses: 0,
    totalGames: 0,
    currentStreak: 0,
    bestStreak: 0,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    avatar: 'boy1',
  };
  
  await setDoc(doc(db, 'players', uid), profile);
  return profile;
}

export async function loginPlayer(email: string, password: string): Promise<User | null> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function logoutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function getPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const snapshot = await getDoc(doc(db, 'players', uid));
  if (snapshot.exists()) {
    return snapshot.data() as PlayerProfile;
  }
  return null;
}

export async function updatePlayerStats(
  uid: string, 
  isWinner: boolean, 
  earnedRating: number
): Promise<void> {
  const playerRef = doc(db, 'players', uid);
  const snapshot = await getDoc(playerRef);
  
  if (snapshot.exists()) {
    const currentData = snapshot.data() as PlayerProfile;
    
    await setDoc(playerRef, {
      ...currentData,
      rating: currentData.rating + earnedRating,
      wins: isWinner ? currentData.wins + 1 : currentData.wins,
      losses: isWinner ? currentData.losses : currentData.losses + 1,
      totalGames: currentData.totalGames + 1,
      currentStreak: isWinner ? currentData.currentStreak + 1 : 0,
      bestStreak: isWinner ? Math.max(currentData.bestStreak, currentData.currentStreak + 1) : currentData.bestStreak,
      lastActive: new Date().toISOString(),
    }, { merge: true });
  }
}

export async function updatePlayerAvatar(uid: string, avatar: string): Promise<void> {
  const playerRef = doc(db, 'players', uid);
  await setDoc(playerRef, { avatar }, { merge: true });
}

export { auth, onAuthStateChanged };