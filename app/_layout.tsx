import { Stack } from 'expo-router';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, backgroundColor: '#0a0f1f' }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0a0f1f' } }} />
      </View>
    </SafeAreaProvider>
  );
}
