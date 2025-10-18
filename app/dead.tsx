import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export default function Dead() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Text style={{ color: '#ef4444', fontSize: 32, fontWeight: '900' }}>You are Dead</Text>
      <Text style={{ color: 'white' }}>Observe quietly. Wait for the game to end.</Text>
      <Link href="/" asChild>
        <Pressable style={{ padding: 12, borderRadius: 10, borderColor: '#444', borderWidth: 1 }}>
          <Text style={{ color: '#9fb3ff' }}>Back to Cover</Text>
        </Pressable>
      </Link>
    </View>
  );
}
