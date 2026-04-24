import { ref, set, push, onValue, off, remove, serverTimestamp, equalTo, query, orderByChild, update, onDisconnect } from 'firebase/database';
import { rtdb } from './firebase';
import { auth } from './auth';

export interface DuelInvite {
  id?: string;
  fromUid: string;
  fromUsername: string;
  fromRating: number;
  toUid: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  roomId?: string;
  createdAt: number;
  expiresAt: number;
}

export interface DuelRoom {
  id: string;
  player1Uid: string;
  player1Username: string;
  player1Rating: number;
  player2Uid: string;
  player2Username: string;
  player2Rating: number;
  status: 'waiting' | 'ready' | 'playing' | 'finished';
  currentRound: number;
  totalRounds: number;
  questions: any[];
  player1Score: number;
  player2Score: number;
  player1Answer: number | null;
  player2Answer: number | null;
  roundAnswers: {
    player1: number | null;
    player2: number | null;
    player1Correct: boolean | null;
    player2Correct: boolean | null;
    roundOver: boolean;
  };
  winner: string | null;
  createdAt: number;
}

export interface ActiveDuel {
  roomId: string;
  inviteId: string;
  opponentUid: string;
  opponentUsername: string;
  opponentRating: number;
  yourUid: string;
  yourUsername: string;
  yourRating: number;
  isChallenger: boolean;
}

let invitesRef: ReturnType<typeof ref> | null = null;
let duelRoomsRef: ReturnType<typeof ref> | null = null;

export async function sendDuelInvite(
  fromUid: string,
  fromUsername: string,
  fromRating: number,
  toUid: string,
  toUsername: string
): Promise<{ inviteId: string; roomId: string }> {
  const invitesRef_local = ref(rtdb, 'duel_invites');
  duelRoomsRef = ref(rtdb, 'duel_rooms');
  
  const newInviteRef = push(invitesRef_local);
  const inviteId = newInviteRef.key!;
  
  const newRoomRef = push(duelRoomsRef);
  const roomId = newRoomRef.key!;
  
  const inviteData = {
    id: inviteId,
    fromUid,
    fromUsername,
    fromRating,
    toUid,
    toUsername,
    status: 'pending',
    roomId,
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
  };
  
  await set(newInviteRef, inviteData);
  
  const room: Partial<DuelRoom> = {
    id: roomId,
    player1Uid: fromUid,
    player1Username: fromUsername,
    player1Rating: fromRating,
    player2Uid: toUid,
    player2Username: toUsername,
    player2Rating: fromRating,
    status: 'waiting',
    currentRound: 0,
    totalRounds: 10,
    player1Score: 0,
    player2Score: 0,
    player1Answer: null,
    player2Answer: null,
    roundAnswers: {
      player1: null,
      player2: null,
      player1Correct: null,
      player2Correct: null,
      roundOver: false,
    },
    winner: null,
    createdAt: Date.now(),
  };
  
  await set(newRoomRef, room);
  
  await set(ref(rtdb, `duel_invites/${inviteId}/roomId`), roomId);
  await set(ref(rtdb, `duel_rooms/${roomId}/inviteId`), inviteId);
  
  setTimeout(async () => {
    await expireInvite(inviteId);
  }, 60000);
  
  return { inviteId, roomId };
}

export async function acceptDuelInvite(inviteId: string): Promise<{ roomId: string } | null> {
  try {
    const inviteSnapshot = await new Promise<any>((resolve) => {
      onValue(ref(rtdb, `duel_invites/${inviteId}`), resolve, { onlyOnce: true });
    });
    
    const invite = inviteSnapshot.val();
    if (!invite || invite.status !== 'pending') {
      return null;
    }
    
    const roomId = invite.roomId;
    
    await update(ref(rtdb, `duel_invites/${inviteId}`), {
      status: 'accepted',
      acceptedAt: serverTimestamp(),
    });
    
    if (roomId) {
      await update(ref(rtdb, `duel_rooms/${roomId}`), {
        status: 'ready',
      });
    }
    
    return { roomId };
  } catch (error) {
    console.error('Error accepting duel:', error);
    return null;
  }
}

export async function declineDuelInvite(inviteId: string): Promise<void> {
  if (invitesRef) {
    const inviteRef = ref(rtdb, `duel_invites/${inviteId}`);
    await update(inviteRef, {
      status: 'declined',
      declinedAt: serverTimestamp(),
    });
  }
}

async function expireInvite(inviteId: string): Promise<void> {
  const inviteRef = ref(rtdb, `duel_invites/${inviteId}`);
  const snapshot = await new Promise<any>((resolve) => {
    onValue(inviteRef, resolve, { onlyOnce: true });
  });
  const invite = snapshot.val();
  if (invite && invite.status === 'pending' && invite.roomId) {
    await remove(ref(rtdb, `duel_rooms/${invite.roomId}`));
  }
  await update(inviteRef, {
    status: 'expired',
    expiredAt: serverTimestamp(),
  });
}

export function subscribeToInvites(
  uid: string,
  callback: (invites: DuelInvite[]) => void
): () => void {
  const invitesRef_local = ref(rtdb, 'duel_invites');
  
  const userInvitesRef = query(
    invitesRef_local,
    orderByChild('toUid'),
    equalTo(uid)
  );

  const unsubscribe = onValue(userInvitesRef, (snapshot) => {
    try {
      const data = snapshot.val();
      if (data) {
        const invites: DuelInvite[] = [];
        Object.entries(data).forEach(([id, invite]: [string, any]) => {
          if (invite.status === 'pending') {
            invites.push({
              id,
              fromUid: invite.fromUid,
              fromUsername: invite.fromUsername,
              fromRating: invite.fromRating,
              toUid: invite.toUid,
              toUsername: invite.toUsername,
              status: invite.status,
              createdAt: invite.createdAt,
              expiresAt: invite.expiresAt,
              roomId: invite.roomId,
            });
          }
        });
        callback(invites);
      } else {
        callback([]);
      }
    } catch (error) {
      console.log('Error fetching invites:', error);
      callback([]);
    }
  }, (error) => {
    console.log('Subscribe error:', error);
    callback([]);
  });

  return () => off(userInvitesRef);
}

export function subscribeToMySentInvites(
  uid: string,
  callback: (invites: DuelInvite[]) => void
): () => void {
  invitesRef = ref(rtdb, 'duel_invites');

  const userInvitesRef = query(
    invitesRef,
    orderByChild('fromUid'),
    equalTo(uid)
  );

  const unsubscribe = onValue(userInvitesRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const invites: DuelInvite[] = [];
      Object.entries(data).forEach(([id, invite]: [string, any]) => {
        if (invite.status === 'pending' || invite.status === 'accepted') {
          invites.push({
            id,
            fromUid: invite.fromUid,
            fromUsername: invite.fromUsername,
            fromRating: invite.fromRating,
            toUid: invite.toUid,
            toUsername: invite.toUsername,
            status: invite.status,
            createdAt: invite.createdAt,
            expiresAt: invite.expiresAt,
          });
        }
      });
      callback(invites);
    } else {
      callback([]);
    }
  });

  return () => off(userInvitesRef);
}

export function subscribeToRoom(
  roomId: string,
  callback: (room: DuelRoom | null) => void
): () => void {
  const roomRef = ref(rtdb, `duel_rooms/${roomId}`);

  const unsubscribe = onValue(roomRef, (snapshot) => {
    try {
      const data = snapshot.val();
      if (data) {
        callback(data as DuelRoom);
      } else {
        callback(null);
      }
    } catch (error) {
      console.log('Error fetching room:', error);
      callback(null);
    }
  }, (error) => {
    console.log('Room subscribe error:', error);
    callback(null);
  });

  return () => off(roomRef);
}

export function subscribeToActiveDuel(
  uid: string,
  callback: (duel: ActiveDuel | null) => void
): () => void {
  const roomsRef = ref(rtdb, 'duel_rooms');

  const unsubscribe = onValue(roomsRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      Object.entries(data).forEach(([roomId, room]: [string, any]) => {
        if (room.player1Uid === uid || room.player2Uid === uid) {
          if (room.status === 'ready' || room.status === 'waiting') {
            const isChallenger = room.player1Uid === uid;
            const opponent = isChallenger
              ? { uid: room.player2Uid, username: room.player2Username, rating: room.player2Rating }
              : { uid: room.player1Uid, username: room.player1Username, rating: room.player1Rating };

            callback({
              roomId,
              inviteId: room.inviteId || '',
              opponentUid: opponent.uid,
              opponentUsername: opponent.username,
              opponentRating: opponent.rating,
              yourUid: uid,
              yourUsername: isChallenger ? room.player1Username : room.player2Username,
              yourRating: isChallenger ? room.player1Rating : room.player2Rating,
              isChallenger,
            });
            return;
          }
        }
      });
      callback(null);
    } else {
      callback(null);
    }
  });

  return () => off(roomsRef);
}

export async function joinDuelRoom(roomId: string): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    status: 'ready',
  });
}

export async function leaveDuelRoom(roomId: string, uid: string): Promise<void> {
  const snapshot = await new Promise<any>((resolve) => {
    onValue(ref(rtdb, `duel_rooms/${roomId}`), resolve, { onlyOnce: true });
  });
  const room = snapshot.val();

  if (room) {
    if (room.player1Uid === uid) {
      await remove(ref(rtdb, `duel_rooms/${roomId}`));
    } else if (room.player2Uid === uid) {
      await update(ref(rtdb, `duel_rooms/${roomId}`), {
        player2Uid: '',
        player2Username: '',
        player2Rating: 0,
        status: 'waiting',
      });
    }
  }
}

export async function updateRoomAnswer(
  roomId: string,
  answerIndex: number,
  isCorrect: boolean,
  currentScore: number
): Promise<void> {
  const roomSnapshot = await new Promise<any>((resolve) => {
    onValue(ref(rtdb, `duel_rooms/${roomId}`), resolve, { onlyOnce: true });
  });
  const room = roomSnapshot.val();
  
  if (!room) return;
  
  const isPlayer1 = auth.currentUser?.uid === room.player1Uid;
  
  if (isPlayer1) {
    await update(ref(rtdb, `duel_rooms/${roomId}`), {
      player1Answer: answerIndex,
      player1Score: currentScore,
      'roundAnswers/player1': answerIndex,
      'roundAnswers/player1Correct': isCorrect,
    });
  } else {
    await update(ref(rtdb, `duel_rooms/${roomId}`), {
      player2Answer: answerIndex,
      player2Score: currentScore,
      'roundAnswers/player2': answerIndex,
      'roundAnswers/player2Correct': isCorrect,
    });
  }
  
  checkRoundComplete(roomId);
}

async function checkRoundComplete(roomId: string): Promise<void> {
  const roomSnapshot = await new Promise<any>((resolve) => {
    onValue(ref(rtdb, `duel_rooms/${roomId}`), resolve, { onlyOnce: true });
  });
  const room = roomSnapshot.val();
  
  if (!room) return;
  
  if (room.player1Answer !== null && room.player2Answer !== null) {
    const roundOver = true;
    await update(ref(rtdb, `duel_rooms/${roomId}/roundAnswers`), {
      roundOver,
    });
  }
}

export async function setRoomStatus(roomId: string, status: 'waiting' | 'ready' | 'playing' | 'finished'): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    status,
  });
}

export async function startDuelMatch(roomId: string, questions: any[]): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    status: 'playing',
    currentRound: 1,
    questions,
    player1Answer: null,
    player2Answer: null,
    player1Score: 0,
    player2Score: 0,
    'roundAnswers/player1': null,
    'roundAnswers/player2': null,
    'roundAnswers/player1Correct': null,
    'roundAnswers/player2Correct': null,
    'roundAnswers/roundOver': false,
  });
}

export async function nextDuelRound(roomId: string, round: number): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    currentRound: round,
    player1Answer: null,
    player2Answer: null,
    'roundAnswers/player1': null,
    'roundAnswers/player2': null,
    'roundAnswers/player1Correct': null,
    'roundAnswers/player2Correct': null,
    'roundAnswers/roundOver': false,
  });
}

export async function finishDuel(roomId: string, winnerUid: string | null): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    status: 'finished',
    winner: winnerUid,
  });
}

export async function forfeitDuel(roomId: string, forfeitUid: string): Promise<void> {
  await update(ref(rtdb, `duel_rooms/${roomId}`), {
    status: 'finished',
    winner: forfeitUid === 'player1' ? 'player2' : 'player1',
    forfeitedBy: forfeitUid,
  });
}