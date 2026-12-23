// app/(tabs)/countdown.tsx
import { Image, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { CountdownTimer } from '../../components/CountdownTimer';
import { colors, spacing } from '../../utils/theme';

export default function CountdownScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image
            source={require('../../assets/overtimer_logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="OverTimer"
          />
        </View>
        <CountdownTimer />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  logo: {
    width: 240,
    height: 80,
  },
});
