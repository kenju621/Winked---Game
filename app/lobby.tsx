import { supabase } from '@/lib/supabase';
import type { PlayerRow, SessionRow } from '@/lib/types';
import { useSession } from '@/store/useSession';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Image, Pressable, Text, View } from 'react-native';

const logo = require('../assets/images/winked-logo.png'); // <-- logo path

export default function Lobby() {
  const { sessionId, sessionCode, name, isKiller, meId } = useSession();
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [session, setSession] = useState<SessionRow | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const load = async () => {
      const [{ data: ppl }, { data: sess }] = await Promise.all([
        supabase
          .from('players')
          .select('*')
          .eq('session_id', sessionId)
          .order('joined_at', { ascending: true }),
        supabase.from('sessions').select('*').eq('id', sessionId).single(),
      ]);
      if (ppl) setPlayers(ppl as PlayerRow[]);
      if (sess) setSession(sess as SessionRow);
    };
    load();

    const chPlayers = supabase
      .channel(`players:${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `session_id=eq.${sessionId}` },
        load
      )
      .subscribe();

    const chSession = supabase
      .channel(`sessions:${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sessions', filter: `id=eq.${sessionId}` },
        (p) => setSession(p.new as SessionRow)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chPlayers);
      supabase.removeChannel(chSession);
    };
  }, [sessionId]);

  useEffect(() => {
    if (session?.status === 'active') {
      router.replace(isKiller ? '/killer' : '/victim');
    }
  }, [session?.status, isKiller]);

  // Determine host = first player in the joined list
  const host = useMemo(() => (players.length > 0 ? players[0] : null), [players]);
  const isHost = !!(meId && host && host.id === meId);

  const startGame = async () => {
    if (!sessionId) return;
    // Extra guard (client-side): verify current user is host
    if (!isHost) {
      return Alert.alert('Only the host can start', 'Ask the first player who joined to start the game.');
    }
    await supabase.from('sessions').update({ status: 'active' }).eq('id', sessionId);
    await supabase
      .from('events')
      .insert({ session_id: sessionId, type: 'game_started', actor_name: name });
  };

  const copyCode = async () => {
    if (!sessionCode) return;
    await Clipboard.setStringAsync(sessionCode);
    Alert.alert('Copied', `Session code "${sessionCode}" copied to clipboard.`);
  };

  const playerCount = players.length;
  const aliveCount = players.filter((p) => p.is_alive).length;

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF5F5', padding: 20 }}>
      {/* Logo header */}
      <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 8 }}>
        <Image
          source={logo}
          resizeMode="contain"
          style={{ width: '70%', maxWidth: 520, height: undefined, aspectRatio: 4 / 3 }}
        />
      </View>

      <View style={{ flex: 1, gap: 12 }}>
        <Text style={{ color: '#000', fontSize: 26, fontWeight: '900', textAlign: 'center' }}>
          Lobby
        </Text>

        {/* Host badge */}
        <Text style={{ color: isHost ? '#D10000' : '#222', textAlign: 'center', marginBottom: 6 }}>
          {isHost ? 'You are the host (first to join).' : host ? `Host: ${host.name}` : 'Determining host…'}
        </Text>

        {/* Session code row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            alignSelf: 'center',
            backgroundColor: '#fff',
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 14,
            borderWidth: 1,
            borderColor: '#00000010',
          }}
        >
          <Text style={{ color: '#000', fontWeight: '900', letterSpacing: 1 }}>
            Code:
          </Text>
          <Text style={{ color: '#D10000', fontWeight: '900', letterSpacing: 1.2 }}>
            {sessionCode ?? '—'}
          </Text>

          <Pressable
            onPress={copyCode}
            disabled={!sessionCode}
            style={{
              marginLeft: 8,
              backgroundColor: sessionCode ? '#FF1A1A' : '#F0F0F0',
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#00000010',
            }}
          >
            <Text style={{ color: sessionCode ? '#fff' : '#777', fontWeight: '800' }}>
              Copy
            </Text>
          </Pressable>
        </View>

        {/* Counts */}
        <Text style={{ color: '#000', textAlign: 'center' }}>
          Players: <Text style={{ fontWeight: '900' }}>{playerCount}</Text> • Alive:{' '}
          <Text style={{ fontWeight: '900' }}>{aliveCount}</Text>
        </Text>

        {/* Players list */}
        <Text style={{ color: '#000', fontWeight: '700', marginTop: 4, marginBottom: 4 }}>
          Players
        </Text>
        <FlatList
          data={players}
          keyExtractor={(p) => p.id}
          renderItem={({ item, index }) => (
            <View
              style={{
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: '#0000000F',
                flexDirection: 'row',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ color: '#000', fontSize: 16 }}>
                • {item.name} {item.is_alive ? '' : '(dead)'}
              </Text>
              {host?.id === item.id ? (
                <Text style={{ color: '#D10000', fontSize: 12, fontWeight: '900' }}>HOST</Text>
              ) : null}
            </View>
          )}
          ListEmptyComponent={<Text style={{ color: '#444' }}>No players yet.</Text>}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingTop: 4,
          }}
        />

        {/* Start Game */}
        <Pressable
          onPress={startGame}
          disabled={!isHost}
          style={{
            marginTop: 14,
            backgroundColor: isHost ? '#FF1A1A' : '#E0E0E0',
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
            borderWidth: 2,
            borderColor: '#00000010',
          }}
        >
          <Text
            style={{ color: isHost ? '#fff' : '#777', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 }}
          >
            {isHost ? 'Start Game' : 'Waiting for Host'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
