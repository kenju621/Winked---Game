import { supabase } from '@/lib/supabase';
import type { EventRow, PlayerRow } from '@/lib/types';
import { useSession } from '@/store/useSession';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';

export default function Victim() {
  const { sessionId, meId } = useSession();
  const [players, setPlayers] = useState<PlayerRow[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    const load = async () => {
      const { data } = await supabase.from('players').select('*').eq('session_id', sessionId).order('joined_at', { ascending: true });
      if (data) setPlayers(data as PlayerRow[]);
    };
    load();

    const ch = supabase
      .channel(`players:${sessionId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'players', filter: `session_id=eq.${sessionId}` }, load)
      .subscribe();

    const ch2 = supabase
      .channel(`events:${sessionId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events', filter: `session_id=eq.${sessionId}` }, (p) => {
        const e = p.new as EventRow;
        if (e.type === 'all_victims_dead') Alert.alert('Game Over', 'The killer eliminated everyone.');
      })
      .subscribe();

    return () => { supabase.removeChannel(ch); supabase.removeChannel(ch2); };
  }, [sessionId]);

  const imDead = async () => {
    if (!sessionId || !meId) return;
    await supabase.rpc('kill_player', { p_session: sessionId, p_player: meId, p_killer_name: 'killer' });
    router.replace('/dead');
  };

  return (
    <View style={{ flex: 1, padding: 20, gap: 16 }}>
      <Text style={{ color: 'white', fontSize: 24, fontWeight: '800' }}>Victim Screen</Text>
      <Text style={{ color: '#9fb3ff' }}>If you are winked at, tap below.</Text>

      <Pressable onPress={imDead} style={{ backgroundColor: '#ef4444', padding: 14, borderRadius: 12, alignItems: 'center' }}>
        <Text style={{ color: 'white', fontWeight: '700' }}>I&apos;m Dead 💀</Text>
      </Pressable>

      <Link href="/guess" asChild>
        <Pressable style={{ backgroundColor: '#6c5ce7', padding: 14, borderRadius: 12, alignItems: 'center' }}>
          <Text style={{ color: 'white', fontWeight: '700' }}>Guess the Killer</Text>
        </Pressable>
      </Link>

      <Text style={{ color: '#9fb3ff', marginTop: 12 }}>Players</Text>
      <FlatList
        data={players}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <Text style={{ color: item.is_alive ? 'white' : '#ef4444', paddingVertical: 6 }}>
            • {item.name} {item.is_alive ? '' : '— dead'}
          </Text>
        )}
      />
    </View>
  );
}
