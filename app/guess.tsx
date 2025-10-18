import { supabase } from '@/lib/supabase';
import type { PlayerRow } from '@/lib/types';
import { useSession } from '@/store/useSession';
import { Picker } from '@react-native-picker/picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function Guess() {
  const { sessionId, name, meId } = useSession();
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    const load = async () => {
      const { data } = await supabase.from('players').select('*').eq('session_id', sessionId);
      if (data) setPlayers(data as PlayerRow[]);
    };
    load();
  }, [sessionId]);

  // UPDATED submit per your rules
  const submit = async () => {
    if (!sessionId || !targetId || !meId) return;

    const { data: target } = await supabase.from('players').select('*').eq('id', targetId).single();
    const correct = !!target?.is_killer;

    if (correct) {
      // mark killer dead
      await supabase.from('players').update({ is_alive: false }).eq('id', targetId);

      // announce killer found (killer will self-reveal post-game)
      await supabase.from('events').insert({
        session_id: sessionId,
        type: 'killer_found',
        actor_name: name,
        payload: { killer_id: targetId },
      });

      // end game
      await supabase.from('sessions').update({ status: 'over' }).eq('id', sessionId);

      router.replace('/victim');
    } else {
      // wrong guess → this player dies
      await supabase.from('events').insert({
        session_id: sessionId,
        type: 'guess_made',
        actor_name: name,
        payload: { correct: false, guess_target: targetId },
      });
      await supabase.rpc('kill_player', { p_session: sessionId, p_player: meId, p_killer_name: 'wrong-guess' });
      router.replace('/dead');
    }
  };

  return (
    <View style={{ flex: 1, padding: 20, gap: 16 }}>
      <Text style={{ color: 'white', fontSize: 24, fontWeight: '800' }}>Guess the Killer</Text>

      <View style={{ borderWidth: 1, borderColor: '#334', borderRadius: 12 }}>
        <Picker selectedValue={targetId} onValueChange={(v) => setTargetId(v)}>
          <Picker.Item label="Select a player" value={null} />
          {players.map((p) => (
            <Picker.Item key={p.id} label={`${p.name}${p.is_alive ? '' : ' (dead)'}`} value={p.id} />
          ))}
        </Picker>
      </View>

      <Pressable
        onPress={submit}
        disabled={!targetId}
        style={{
          backgroundColor: targetId ? '#6c5ce7' : '#444',
          padding: 14,
          borderRadius: 12,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: 'white', fontWeight: '700' }}>{targetId ? 'Submit Guess' : 'Select a player'}</Text>
      </Pressable>
    </View>
  );
}
