import { ref, onValue, off } from 'firebase/database';
import { collection, getDocs } from 'firebase/firestore';
import { rtdb, db } from './firebase';

export interface PlayerInfo {
  uid: string;
  username: string;
  rating: number;
  isOnline: boolean;
  avatar?: string;
}

export function subscribeToPlayerList(
  callback: (players: PlayerInfo[]) => void
): () => void {
  const presenceRef = ref(rtdb, 'presence');
  
  const unsubscribe = onValue(presenceRef, async (snapshot) => {
    try {
      const onlineData = snapshot.val() || {};
      const onlineUids = new Set<string>();
      
      Object.entries(onlineData).forEach(([uid, data]: [string, any]) => {
        if (data.status === 'online') {
          onlineUids.add(uid);
        }
      });
      
      console.log('📡 Online UIDs:', Array.from(onlineUids));
      
      const playersSnapshot = await getDocs(collection(db, 'players'));
      console.log('📡 Firestore docs:', playersSnapshot.size);
      
      const players: PlayerInfo[] = [];
      
      playersSnapshot.forEach((doc) => {
        const data = doc.data();
        const uid = doc.id;
        players.push({
          uid: uid,
          username: data.username || 'Unknown',
          rating: data.rating || 1000,
          isOnline: onlineUids.has(uid),
          avatar: data.avatar,
        });
      });
      
      console.log('✅ Players found:', players.length);
      callback(players);
    } catch (error: any) {
      console.log('❌ Error loading players:', error?.message || error);
      callback([]);
    }
  }, (error) => {
    console.log('❌ Subscribe error:', error);
    callback([]);
  });
  
  return () => off(presenceRef);
}