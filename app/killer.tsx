import { supabase } from '@/lib/supabase';
import type { PlayerRow, SessionRow } from '@/lib/types';
import { useSession } from '@/store/useSession';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';

const logo = require('../assets/images/winked-logo.png'); // <-- logo path

export default function Killer() {
  const { sessionId, meId } = useSession(); // no unused 'name'
  const [session, setSession] = useState<SessionRow | null>(null);
  const [me, setMe] = useState<PlayerRow | null>(null);

  useEffect(() => {
    if (!sessionId || !meId) return;

    const load = async () => {
      const [{ data: s }, { data: p }] = await Promise.all([
        supabase.from('sessions').select('*').eq('id', sessionId).single(),
        supabase.from('players').select('*').eq('id', meId).single(),
      ]);
      if (s) setSession(s as SessionRow);
      if (p) setMe(p as PlayerRow);
    };
    load();

    const chS = supabase
      .channel(`sessions:${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sessions', filter: `id=eq.${sessionId}` },
        (payload) => setSession(payload.new as SessionRow)
      )
      .subscribe();

    const chP = supabase
      .channel(`players:${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'players', filter: `id=eq.${meId}` },
        (payload) => setMe(payload.new as PlayerRow)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chS);
      supabase.removeChannel(chP);
    };
  }, [sessionId, meId]);

  const gameOver = session?.status === 'over';

  // Post-game: killer confirms outcome and reveals identity
  const killerAckDeath = async () => {
    if (!sessionId || !me) return;
    if (!gameOver) return Alert.alert('Not yet', 'You can only reveal after the game ends.');
    await supabase.from('events').insert({
      session_id: sessionId,
      type: 'killer_ack_death',
      actor_name: me.name,
      payload: { killer_id: me.id, killer_name: me.name },
    });
    Alert.alert('Revealed', 'You revealed you were the killer (dead).');
  };

  const killerSurvived = async () => {
    if (!sessionId || !me) return;
    if (!gameOver) return Alert.alert('Not yet', 'You can only reveal after the game ends.');
    await supabase.from('events').insert({
      session_id: sessionId,
      type: 'killer_survived',
      actor_name: me.name,
      payload: { killer_id: me.id, killer_name: me.name },
    });
    Alert.alert('Revealed', 'You revealed you were the killer (survived).');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000', padding: 20 }}>
      {/* Logo header */}
      <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 8 }}>
        <Image
          source={logo}
          resizeMode="contain"
          style={{ width: '60%', maxWidth: 460, height: undefined, aspectRatio: 4 / 3 }}
        />
      </View>

      <View style={{ flex: 1, gap: 16 }}>
        <Text style={{ color: '#ff6b6b', fontSize: 24, fontWeight: '800' }}>You are the Killer</Text>
        <Text style={{ color: 'white' }}>
          Wink at a victim in real life. Victims tap “I’m Dead”. You cannot reveal who the killer is until the game ends.
        </Text>

        {!gameOver ? (
          <View style={{ padding: 14, borderRadius: 12, borderColor: '#333', borderWidth: 1 }}>
            <Text style={{ color: '#9aa', fontStyle: 'italic' }}>
              Waiting for the game to end… (either victims catch you or you eliminate everyone)
            </Text>
          </View>
        ) : (
          <>
            <Pressable
              onPress={killerAckDeath}
              style={{ backgroundColor: '#ef4444', padding: 14, borderRadius: 12, alignItems: 'center' }}
            >
              <Text style={{ color: 'white', fontWeight: '700' }}>I’m Dead (Reveal Killer)</Text>
            </Pressable>

            <Pressable
              onPress={killerSurvived}
              style={{ backgroundColor: '#22c55e', padding: 14, borderRadius: 12, alignItems: 'center' }}
            >
              <Text style={{ color: 'white', fontWeight: '700' }}>I Survived (Reveal Killer)</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}
