import { useCallback, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, TextInput, Keyboard, KeyboardAvoidingView, TouchableWithoutFeedback, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { SlideInRight, SlideOutLeft, FadeOut } from 'react-native-reanimated';
import { Ionicons, Feather } from '@expo/vector-icons';

import Orb from '@/components/Orb';
import StaticLiveWaveform from '@/components/StaticLiveWaveform';
import EncryptionAnimation from '@/components/EncryptionAnimation';
import { Matrix, pulse } from '@/components/Matrix';
import { AnimatedButton } from '@/components/AnimatedButton';
import { GoalSelector } from '@/components/GoalSelector';
import { PersonalitySelector } from '@/components/PersonalitySelector';
import { useOnboardingStatus } from '@/contexts/OnboardingContext';
import { Brand, Typography, Spacing, Colors, BorderRadius } from '@/constants/theme';

interface OnboardingStep {
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  showOrb?: boolean;
  showWaveform?: boolean;
  showEncryption?: boolean;
  showNameInput?: boolean;
  showFocusInput?: boolean;
  showPersonalitySelection?: boolean;
  showGoalSelection?: boolean;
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
  // Accountability setup steps
  {
    title: 'What should I call you?',
    description:
      'I\'ll use this to make our conversations feel more personal.',
    showNameInput: true,
  },
  {
    title: 'What\'s one area you want to work on?',
    description:
      'This helps me understand what matters most to you right now.',
    showFocusInput: true,
  },
  {
    title: 'Choose your accountability style',
    description:
      'How do you want me to check in on your commitments?',
    showPersonalitySelection: true,
  },
  {
    title: 'Set your journaling goal',
    description:
      'Choose a pace that fits your life. You can always change this later.',
    showGoalSelection: true,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const {
    markOnboardingComplete,
    selectedGoal,
    setSelectedGoal,
    saveGoalToSupabase,
    userName,
    setUserName,
    focusArea,
    setFocusArea,
    personality,
    setPersonality,
    saveProfileToSupabase,
  } = useOnboardingStatus();
  const [currentStep, setCurrentStep] = useState(0);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [showResearchModal, setShowResearchModal] = useState(false);

  // Refs for text inputs
  const nameInputRef = useRef<TextInput>(null);
  const focusInputRef = useRef<TextInput>(null);

  // Skip entering animation on initial mount to avoid conflict with screen fade transition
  useEffect(() => {
    const timer = setTimeout(() => setHasInitialized(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const isWelcomeStep = currentStep === 0;
  const step = ONBOARDING_STEPS[currentStep];
  const isGoalStep = step?.showGoalSelection ?? false;
  const isNameStep = step?.showNameInput ?? false;
  const isFocusStep = step?.showFocusInput ?? false;
  const isPersonalityStep = step?.showPersonalitySelection ?? false;
  const isInputStep = isNameStep || isFocusStep;

  const handleBack = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [isFirstStep]);

  const handleNext = useCallback(async () => {
    // Save profile to Supabase when leaving the personality step
    if (isPersonalityStep) {
      await saveProfileToSupabase();
    }
    if (isGoalStep) {
      // Save goal to Supabase before proceeding
      await saveGoalToSupabase();
    }
    if (isLastStep) {
      // Brief delay to show loading state on final step
      await new Promise((resolve) => setTimeout(resolve, 200));
      await markOnboardingComplete();
    }
  }, [isLastStep, isGoalStep, isPersonalityStep, markOnboardingComplete, saveGoalToSupabase, saveProfileToSupabase]);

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
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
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
        <View style={[styles.contentArea, (isGoalStep || isPersonalityStep) && styles.contentAreaGoal]}>
          <Animated.View
            key={currentStep}
            entering={hasInitialized ? SlideInRight.duration(300) : undefined}
            exiting={SlideOutLeft.duration(300)}
            style={styles.stepContent}
          >
            {/* Visual Element - only show for intro steps */}
            {!step.showGoalSelection && !isInputStep && !isPersonalityStep && (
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
            )}

            {/* Text Content */}
            <View style={[styles.textContainer, (step.showGoalSelection || isPersonalityStep) && styles.textContainerGoal]}>
              <Text style={styles.title}>{step.title}</Text>
              {step.description && (
                <Text style={styles.description}>{step.description}</Text>
              )}
              {step.showGoalSelection && (
                <TouchableOpacity
                  style={styles.infoButton}
                  onPress={() => setShowResearchModal(true)}
                >
                  <Feather name="info" size={14} color={Colors.gray[500]} />
                  <Text style={styles.infoButtonText}>Why these times?</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Name Input */}
            {isNameStep && (
              <View style={styles.inputContainer}>
                <TextInput
                  ref={nameInputRef}
                  style={styles.textInput}
                  placeholder="Your name or nickname"
                  placeholderTextColor={Colors.gray[400]}
                  value={userName}
                  onChangeText={setUserName}
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                />
              </View>
            )}

            {/* Focus Area Input */}
            {isFocusStep && (
              <View style={styles.inputContainer}>
                <TextInput
                  ref={focusInputRef}
                  style={[styles.textInput, styles.textInputMultiline]}
                  placeholder="e.g., Managing stress, Building confidence, Career growth..."
                  placeholderTextColor={Colors.gray[400]}
                  value={focusArea}
                  onChangeText={setFocusArea}
                  autoFocus
                  autoCapitalize="sentences"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  onSubmitEditing={Keyboard.dismiss}
                />
              </View>
            )}

            {/* Personality Selection */}
            {isPersonalityStep && (
              <PersonalitySelector
                selected={personality}
                onSelect={setPersonality}
              />
            )}

            {/* Goal Selection */}
            {step.showGoalSelection && (
              <GoalSelector
                selectedGoal={selectedGoal}
                onSelectGoal={setSelectedGoal}
              />
            )}
          </Animated.View>
        </View>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <AnimatedButton
            idleText={
              isLastStep ? 'Get Started' :
              isGoalStep ? 'Set Goal' :
              isPersonalityStep ? 'Save Profile' :
              isWelcomeStep ? 'Continue' : 'Next'
            }
            loadingText={isLastStep ? 'Starting' : (isGoalStep || isPersonalityStep) ? 'Saving' : 'Loading'}
            successText={isLastStep ? "Let's go" : 'Done'}
            icon={isLastStep ? 'check' : 'arrow-right'}
            onPress={handleNext}
            onSuccess={handleSuccess}
            instant={!isLastStep && !isGoalStep && !isPersonalityStep}
            disabled={isGoalStep && !selectedGoal}
          />
        </View>
        </View>
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Research Modal */}
      <Modal
        visible={showResearchModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowResearchModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>The Science Behind Your Goals</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowResearchModal(false)}
            >
              <Feather name="x" size={24} color={Colors.gray[800]} />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* 5 Minutes */}
            <View style={styles.researchItem}>
              <View style={styles.researchHeader}>
                <Text style={styles.researchTime}>5 min</Text>
                <Text style={styles.researchLabel}>Quick</Text>
              </View>
              <Text style={styles.researchText}>
                One study found 5-minute sessions produced greater improvements than 20-minute sessions for beginners—shorter is easier to maintain and builds lasting habits.
              </Text>
            </View>

            {/* 10 Minutes */}
            <View style={styles.researchItem}>
              <View style={styles.researchHeader}>
                <Text style={styles.researchTime}>10 min</Text>
                <Text style={styles.researchLabel}>Focused</Text>
              </View>
              <Text style={styles.researchText}>
                Harvard Health found 10 minutes daily for one month produced 20% fewer depression symptoms. Studies show no significant difference between 10 and 20 minute sessions.
              </Text>
            </View>

            {/* 15 Minutes */}
            <View style={styles.researchItem}>
              <View style={styles.researchHeader}>
                <Text style={styles.researchTime}>15 min</Text>
                <Text style={styles.researchLabel}>Deep</Text>
              </View>
              <Text style={styles.researchText}>
                The Pennebaker expressive writing protocol (15-20 min) has been validated across 146+ studies with the strongest effect sizes for emotional processing.
              </Text>
            </View>
          </ScrollView>

          {/* Dismiss Button */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.modalDismissButton}
              onPress={() => setShowResearchModal(false)}
            >
              <Text style={styles.modalDismissText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  keyboardAvoid: {
    flex: 1,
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
    paddingTop: Spacing.sm,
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
  contentAreaGoal: {
    justifyContent: 'flex-start',
    paddingTop: Spacing.md,
  },
  stepContent: {
    alignItems: 'center',
    width: '100%',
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
  textContainerGoal: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontFamily: Typography.header.bold,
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

  // Input Styles
  inputContainer: {
    width: '100%',
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.lg,
  },
  textInput: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.lg,
    color: Brand.text,
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    textAlign: 'center',
  },
  textInputMultiline: {
    textAlign: 'left',
    minHeight: 100,
    paddingTop: Spacing.md,
  },

  bottomNav: {
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.md,
    alignItems: 'center',
  },

  // Info Button
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  infoButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  modalTitle: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    flex: 1,
  },
  modalCloseButton: {
    padding: Spacing.xs,
    marginRight: -Spacing.xs,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  researchItem: {
    marginBottom: Spacing.xl,
  },
  researchHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  researchTime: {
    fontFamily: Typography.mono.bold,
    fontSize: Typography.size.xl,
    color: Brand.text,
  },
  researchLabel: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Colors.gray[500],
  },
  researchText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Colors.gray[400],
    lineHeight: 24,
  },
  modalFooter: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
  },
  modalDismissButton: {
    backgroundColor: Colors.gray[100],
    paddingVertical: Spacing.md,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalDismissText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
});
