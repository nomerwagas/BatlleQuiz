import { ref, set, onValue, off, onDisconnect, serverTimestamp } from 'firebase/database';
import { rtdb } from './firebase';
import { auth } from './auth';

export interface OnlinePlayer {
  uid: string;
  username: string;
  rating: number;
  status: 'online' | 'in_game' | 'away';
  lastSeen: number;
}

let presenceRef: ReturnType<typeof ref> | null = null;
let userStatusRef: ReturnType<typeof ref> | null = null;
let initialized = false;

export function setOnline(uid: string, username: string, rating: number): void {
  presenceRef = ref(rtdb, 'presence');
  
  userStatusRef = ref(rtdb, `presence/${uid}`);
  
  set(userStatusRef, {
    uid,
    username,
    rating,
    status: 'online',
    lastSeen: serverTimestamp(),
  });
  
  onDisconnect(userStatusRef).remove();
}

export function setInGame(uid: string): void {
  if (userStatusRef) {
    set(userStatusRef, {
      status: 'in_game',
      lastSeen: serverTimestamp(),
    });
  }
}

export function setAway(uid: string): void {
  if (userStatusRef) {
    set(userStatusRef, {
      status: 'away',
      lastSeen: serverTimestamp(),
    });
  }
}

export function goOffline(uid: string): void {
  if (userStatusRef) {
    set(userStatusRef, null);
  }
}

export function subscribeToOnlinePlayers(
  callback: (players: OnlinePlayer[]) => void
): () => void {
  if (!presenceRef || !initialized) {
    presenceRef = ref(rtdb, 'presence');
    initialized = true;
  }
  
  const unsubscribe = onValue(presenceRef, (snapshot) => {
    try {
      const data = snapshot.val();
      if (data) {
        const players: OnlinePlayer[] = Object.values(data)
          .filter((p: any) => p.status !== 'in_game')
          .map((p: any) => ({
            uid: p.uid,
            username: p.username,
            rating: p.rating,
            status: p.status,
            lastSeen: p.lastSeen,
          }));
        callback(players);
      } else {
        callback([]);
      }
    } catch (error) {
      console.log('Error fetching online players:', error);
      callback([]);
    }
  }, (error) => {
    console.log('Presence subscribe error:', error);
    callback([]);
  });
  
  return () => {
    if (presenceRef) {
      off(presenceRef);
    }
  };
}

export function subscribeToAllPlayers(
  onlinePlayers: OnlinePlayer[],
  callback: (players: { uid: string; username: string; rating: number; isOnline: boolean }[]) => void
): () => void {
  const onlineUids = new Set(onlinePlayers.map(p => p.uid));
  
  if (!presenceRef || !initialized) {
    presenceRef = ref(rtdb, 'presence');
    initialized = true;
  }
  
  const unsubscribe = onValue(presenceRef, (snapshot) => {
    try {
      const data = snapshot.val();
      const onlineSet = new Set<string>();
      
      if (data) {
        Object.values(data).forEach((p: any) => {
          if (p.status === 'online') {
            onlineSet.add(p.uid);
          }
        });
      }
      
      callback(
        onlinePlayers
          .filter(p => p.status === 'online')
          .map(p => ({
            uid: p.uid,
            username: p.username,
            rating: p.rating,
            isOnline: true,
          }))
      );
    } catch (error) {
      console.log('Error in subscribeToAllPlayers:', error);
      callback([]);
    }
  }, (error) => {
    console.log('SubscribeToAllPlayers error:', error);
    callback([]);
  });
  
  return () => {
    if (presenceRef) {
      off(presenceRef);
    }
  };
}