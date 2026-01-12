import { useCallback, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeOut, SlideOutUp } from 'react-native-reanimated';

import { Matrix, pulse } from '@/components/Matrix';
import { useOnboardingStatus } from '@/contexts/OnboardingContext';
import { Brand, Typography, Spacing, Colors } from '@/constants/theme';

export default function OnboardingScreen() {
  const router = useRouter();
  const { markOnboardingComplete } = useOnboardingStatus();
  const [animationComplete, setAnimationComplete] = useState(false);

  const handleAnimationComplete = useCallback(async () => {
    setAnimationComplete(true);
    await markOnboardingComplete();

    // Short delay for exit animation, then navigate
    setTimeout(() => {
      router.replace('/(tabs)');
    }, 600);
  }, [markOnboardingComplete, router]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Matrix Animation */}
        {!animationComplete && (
          <Animated.View style={styles.matrixContainer} exiting={SlideOutUp.duration(400)}>
            <Matrix
              rows={7}
              cols={7}
              frames={pulse}
              fps={6}
              size={12}
              gap={8}
              loop={false}
              autoplay={true}
              enableHaptics={true}
              onComplete={handleAnimationComplete}
              palette={{
                on: Colors.gray[800],
                off: Colors.gray[200],
              }}
            />
          </Animated.View>
        )}

        {/* Welcome Text */}
        <Animated.View
          entering={FadeIn.delay(300).duration(600)}
          exiting={FadeOut.duration(300)}
          style={styles.textContainer}
        >
          <Text style={styles.welcomeText}>Welcome to Echo</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matrixContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  textContainer: {
    marginTop: Spacing.lg,
  },
  welcomeText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[800],
    textAlign: 'center',
  },
});
