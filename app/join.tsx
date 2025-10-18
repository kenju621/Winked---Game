import { supabase } from '@/lib/supabase';
import { useSession } from '@/store/useSession';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXZ23456789'; // no I/L/O/0/1 for readability
const logo = require('../assets/images/winked-logo.png'); // <-- your logo

const toCode = (s: string) =>
  s.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);

async function codeExists(code: string) {
  const { data, error } = await supabase
    .from('sessions')
    .select('id')
    .eq('code', code)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

async function generateUniqueCode(length = 6, maxTries = 6): Promise<string> {
  for (let t = 0; t < maxTries; t++) {
    let c = '';
    for (let i = 0; i < length; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const candidate = `WKD-${c}`; // e.g., WKD-7X9QZ2
    if (!(await codeExists(candidate))) return candidate;
  }
  // fallback (extremely unlikely)
  return `WKD-${Date.now().toString().slice(-6)}`;
}

export default function Join() {
  const { set } = useSession();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isKiller, setIsKiller] = useState(false);
  const [joining, setJoining] = useState(false);
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced availability check when user types a code
  useEffect(() => {
    setAvailable(null);
    if (checkTimer.current) clearTimeout(checkTimer.current);
    const clean = toCode(code);
    if (clean.length >= 4) {
      checkTimer.current = setTimeout(async () => {
        try {
          setChecking(true);
          const exists = await codeExists(clean);
          setAvailable(!exists);
        } catch {
          setAvailable(null);
        } finally {
          setChecking(false);
        }
      }, 350);
    }
    return () => {
      if (checkTimer.current) clearTimeout(checkTimer.current);
    };
  }, [code]);

  const handleGenerate = async () => {
    try {
      setChecking(true);
      const unique = await generateUniqueCode();
      setCode(unique);
      setAvailable(true);
    } catch (e: any) {
      Alert.alert('Code error', e?.message ?? 'Could not generate code.');
    } finally {
      setChecking(false);
    }
  };

  const handleCopy = async () => {
    const clean = toCode(code);
    if (!clean) return;
    await Clipboard.setStringAsync(clean);
    Alert.alert('Copied', `Session code "${clean}" copied to clipboard.`);
  };

  const createOrJoin = async () => {
    const cleanName = name.trim();
    const cleanCode = toCode(code);

    if (!cleanName) return Alert.alert('Name required', 'Please enter your player name.');
    if (!cleanCode || cleanCode.length < 4)
      return Alert.alert('Session code required', 'Use at least 4 characters (A–Z, 0–9).');

    setJoining(true);

    // Ensure session exists by this (required) code
    const { data: existing, error: sErr } = await supabase
      .from('sessions')
      .select('*')
      .eq('code', cleanCode)
      .maybeSingle();

    if (sErr) {
      setJoining(false);
      return Alert.alert('Session error', sErr.message);
    }

    let sessionId = existing?.id as string | undefined;

    if (!sessionId) {
      const taken = await codeExists(cleanCode);
      if (taken) {
        setJoining(false);
        return Alert.alert('Code in use', 'Please generate a new code.');
      }
      const { data, error } = await supabase
        .from('sessions')
        .insert({ code: cleanCode, status: 'lobby' })
        .select('*')
        .single();
      if (error) {
        setJoining(false);
        return Alert.alert('Create session failed', error.message);
      }
      sessionId = data!.id;
    }

    // Insert player
    const { data: player, error: pErr } = await supabase
      .from('players')
      .insert({ session_id: sessionId, name: cleanName, is_killer: isKiller })
      .select('*')
      .single();

    if (pErr) {
      setJoining(false);
      return Alert.alert('Join failed', pErr.message);
    }

    // Event
    await supabase.from('events').insert({
      session_id: sessionId,
      type: 'player_joined',
      actor_name: cleanName,
      payload: { code: cleanCode },
    });

    // Local + route
    set({ name: cleanName, sessionId, sessionCode: cleanCode, meId: player!.id, isKiller, isAlive: true });
    router.replace(isKiller ? '/killer' : '/lobby');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000', padding: 20 }}>
      {/* Logo header */}
      <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 8 }}>
        <Image
          source={logo}
          resizeMode="contain"
          style={{ width: '70%', maxWidth: 520, height: undefined, aspectRatio: 4 / 3 }}
        />
      </View>

      <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center', marginBottom: 6 }}>
          Join / Create Session
        </Text>
        <Text style={{ color: '#ffffff88', textAlign: 'center', marginBottom: 10 }}>
          Enter your name and a session code to keep your group separate worldwide.
        </Text>

        {/* Name */}
        <View>
          <Text style={{ color: '#fff', marginBottom: 8, fontWeight: '700' }}>Your Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Kenny"
            placeholderTextColor="#888"
            style={{
              borderWidth: 1,
              borderColor: '#ff1a1a55',
              borderRadius: 12,
              padding: 14,
              color: '#fff',
            }}
            cursorColor="#ff1a1a"
            selectionColor="#ff1a1a66"
            returnKeyType="done"
          />
        </View>

        {/* Session Code (REQUIRED) with Generate + Copy */}
        <View>
          <Text style={{ color: '#fff', marginBottom: 8, fontWeight: '700' }}>Session Code (required)</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(toCode(t))}
              placeholder="e.g., WKD-7X9QZ2"
              placeholderTextColor="#888"
              autoCapitalize="characters"
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#ff1a1a',
                borderRadius: 12,
                padding: 14,
                color: '#fff',
                letterSpacing: 1.2,
              }}
              cursorColor="#ff1a1a"
              selectionColor="#ff1a1a66"
              returnKeyType="done"
            />

            <Pressable
              onPress={handleGenerate}
              disabled={checking}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderRadius: 12,
                backgroundColor: checking ? '#550000' : '#ff1a1a',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#ffffff22',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '800' }}>{checking ? '...' : 'Generate'}</Text>
            </Pressable>

            <Pressable
              onPress={handleCopy}
              disabled={!code}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderRadius: 12,
                backgroundColor: code ? '#222' : '#111',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#ffffff22',
              }}
            >
              <Text style={{ color: code ? '#fff' : '#666', fontWeight: '800' }}>Copy</Text>
            </Pressable>
          </View>

          {/* Availability pill */}
          {code ? (
            <Text
              style={{
                marginTop: 8,
                fontSize: 12,
                color:
                  available === null ? '#ffffff66' : available ? '#16a34a' : '#ef4444',
              }}
            >
              {checking
                ? 'Checking availability…'
                : available === null
                ? 'Enter at least 4 characters (A–Z, 0–9).'
                : available
                ? 'Code available.'
                : 'Code in use. Generate or try another.'}
            </Text>
          ) : null}
        </View>

        {/* Killer toggle */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Are you the killer?</Text>
          <Switch
            value={isKiller}
            onValueChange={setIsKiller}
            thumbColor={isKiller ? '#ff1a1a' : (Platform.OS === 'android' ? '#ccc' : undefined)}
            trackColor={{ false: '#333', true: '#ff1a1a66' }}
          />
        </View>

        {/* Enter */}
        <Pressable
          disabled={joining}
          onPress={createOrJoin}
          style={{
            marginTop: 14,
            backgroundColor: joining ? '#550000' : '#ff1a1a',
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#ffffff22',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 }}>
            {joining ? 'Joining…' : 'Enter Game'}
          </Text>
        </Pressable>

        <Text style={{ color: '#ffffff40', fontSize: 12, textAlign: 'center', marginTop: 8 }}>
          Tip: Share the code with your room so everyone joins the same session.
        </Text>
      </View>
    </View>
  );
}
