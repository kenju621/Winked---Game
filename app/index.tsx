import { Link } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

const logo = require('../assets/images/winked-logo.png'); // keep your file here

export default function Cover() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#fcf8f8ff', // white with a soft red tint
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      {/* Bigger logo */}
      <Image
        source={logo}
        resizeMode="contain"
        style={{
          width: '92%',           // was ~100% of a smaller card; this is larger on screen
          maxWidth: 720,          // keep it nice on tablets/desktop web
          height: undefined,
          aspectRatio: 4 / 3,     // adjust if your PNG is a different shape
        }}
      />

      {/* Tagline (hide if baked into the PNG) */}
      <Text
        style={{
          marginTop: 14,
          color: '#D10000',
          fontWeight: '800',
          letterSpacing: 0.5,
        }}
      >
        DON’T GET CAUGHT LOOKING
      </Text>

      <Link href="/join" asChild>
        <Pressable
          style={{
            marginTop: 28,
            backgroundColor: '#FF1A1A',
            paddingHorizontal: 28,
            paddingVertical: 14,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: '#00000010',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.5 }}>
            ENTER
          </Text>
        </Pressable>
      </Link>

      {/* tiny footer */}
      <Text style={{ position: 'absolute', bottom: 16, color: '#00000040', fontSize: 12 }}>
        Winked • A KMD game
      </Text>
    </View>
  );
}
