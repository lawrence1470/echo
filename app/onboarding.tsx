import { useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { SlideInRight, SlideOutLeft, FadeOut } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import Orb from '@/components/Orb';
import StaticLiveWaveform from '@/components/StaticLiveWaveform';
import EncryptionAnimation from '@/components/EncryptionAnimation';
import { Matrix, pulse } from '@/components/Matrix';
import { AnimatedButton } from '@/components/AnimatedButton';
import { useOnboardingStatus } from '@/contexts/OnboardingContext';
import { Brand, Typography, Spacing, Colors } from '@/constants/theme';

interface OnboardingStep {
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  showOrb?: boolean;
  showWaveform?: boolean;
  showEncryption?: boolean;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    title: 'Welcome to Echo',
  },
  {
    title: 'Journal with your voice',
    description:
      'Speaking your thoughts is more natural than typing. Let your words flow freely and watch them transform into lasting memories.',
    showWaveform: true,
  },
  {
    title: 'Your AI companion',
    description:
      'Echo listens and gently prompts you to explore your thoughts deeper. Like a thoughtful friend who helps you reflect.',
    showOrb: true,
  },
  {
    title: 'Your thoughts stay private',
    description:
      'Your conversations are encrypted and secure. This is your safe space to express yourself freely.',
    showEncryption: true,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { markOnboardingComplete } = useOnboardingStatus();
  const [currentStep, setCurrentStep] = useState(0);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  // Skip entering animation on initial mount to avoid conflict with screen fade transition
  useEffect(() => {
    const timer = setTimeout(() => setHasInitialized(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const isWelcomeStep = currentStep === 0;
  const step = ONBOARDING_STEPS[currentStep];

  const handleBack = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [isFirstStep]);

  const handleNext = useCallback(async () => {
    if (isLastStep) {
      // Brief delay to show loading state on final step
      await new Promise((resolve) => setTimeout(resolve, 200));
      await markOnboardingComplete();
    }
  }, [isLastStep, markOnboardingComplete]);

  const handleSuccess = useCallback(() => {
    if (isLastStep) {
      // Start fade-out animation, navigate after it completes
      setIsExiting(true);
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 300); // Match FadeOut duration
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }, [isLastStep, router]);

  return (
    <Animated.View
      style={{ flex: 1 }}
      exiting={isExiting ? FadeOut.duration(300) : undefined}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
        {/* Header with Back Button */}
        <View style={styles.header}>
          {!isFirstStep ? (
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={Colors.gray[800]} />
            </TouchableOpacity>
          ) : (
            <View style={styles.backButtonPlaceholder} />
          )}
        </View>

        {/* Step Indicator */}
        <View style={styles.stepIndicator}>
          {ONBOARDING_STEPS.map((_, index) => (
            <View
              key={index}
              style={[
                styles.stepDot,
                index === currentStep && styles.stepDotActive,
                index < currentStep && styles.stepDotCompleted,
              ]}
            />
          ))}
        </View>

        {/* Content Area */}
        <View style={styles.contentArea}>
          <Animated.View
            key={currentStep}
            entering={hasInitialized ? SlideInRight.duration(300) : undefined}
            exiting={SlideOutLeft.duration(300)}
            style={styles.stepContent}
          >
            {/* Visual Element - all elements normalized to 140px height */}
            <View style={styles.visualContainer}>
              {isWelcomeStep ? (
                <View style={styles.visualElement}>
                  <Matrix
                    rows={7}
                    cols={7}
                    frames={pulse}
                    fps={6}
                    loop
                    autoplay
                    size={12}
                    gap={8}
                    enableHaptics
                    palette={{
                      on: Colors.gray[800],
                      off: Colors.gray[200],
                    }}
                  />
                </View>
              ) : step.showWaveform ? (
                <View style={styles.visualElement}>
                  <StaticLiveWaveform
                    width={240}
                    height={140}
                    barWidth={4}
                    barGap={3}
                    barRadius={2}
                    barColor={Colors.gray[800]}
                  />
                </View>
              ) : step.showOrb ? (
                <View style={styles.visualElement}>
                  <Orb
                    size={140}
                    isRecording={false}
                  />
                </View>
              ) : step.showEncryption ? (
                <View style={styles.visualElement}>
                  <EncryptionAnimation
                    size={140}
                    color={Colors.gray[800]}
                  />
                </View>
              ) : step.icon ? (
                <View style={[styles.iconContainer, styles.visualElement]}>
                  <Ionicons name={step.icon} size={64} color={Colors.gray[800]} />
                </View>
              ) : null}
            </View>

            {/* Text Content */}
            <View style={styles.textContainer}>
              <Text style={styles.title}>{step.title}</Text>
              {step.description && (
                <Text style={styles.description}>{step.description}</Text>
              )}
            </View>
          </Animated.View>
        </View>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <AnimatedButton
            idleText={isLastStep ? 'Get Started' : isWelcomeStep ? 'Continue' : 'Next'}
            loadingText={isLastStep ? 'Starting' : 'Loading'}
            successText={isLastStep ? "Let's go" : 'Done'}
            icon={isLastStep ? 'check' : 'arrow-right'}
            onPress={handleNext}
            onSuccess={handleSuccess}
            instant={!isLastStep}
          />
        </View>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  backButton: {
    padding: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  backButtonPlaceholder: {
    width: 40,
    height: 40,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.lg,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray[300],
  },
  stepDotActive: {
    backgroundColor: Colors.gray[800],
    width: 24,
  },
  stepDotCompleted: {
    backgroundColor: Colors.gray[600],
  },
  contentArea: {
    flex: 1,
    justifyContent: 'center',
  },
  stepContent: {
    alignItems: 'center',
  },
  visualContainer: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  visualElement: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.gray[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    paddingHorizontal: Spacing.md,
  },
  title: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[800],
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Colors.gray[500],
    textAlign: 'center',
    lineHeight: 24,
  },
  bottomNav: {
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
});
