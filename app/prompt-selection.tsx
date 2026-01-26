import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import { PromptCard, FreeFlowCard } from '@/components/PromptCard';
import ShimmeringText from '@/components/ShimmeringText';
import { GuidedPrompt, ProgressionInfo } from '@/lib/prompts';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

// Tier names for display
const TIER_NAMES = ['', 'Surface', 'Deeper', 'Profound'];

// Calculate entries/streak needed for next tier
function getNextTierRequirements(currentTier: number): { entries: number; streak: number } | null {
  if (currentTier >= 3) return null;
  if (currentTier === 1) return { entries: 5, streak: 3 };
  if (currentTier === 2) return { entries: 15, streak: 7 };
  return null;
}

export default function PromptSelectionScreen() {
  const router = useRouter();
  const [prompts, setPrompts] = useState<GuidedPrompt[]>([]);
  const [progression, setProgression] = useState<ProgressionInfo | null>(null);
  const [topicGaps, setTopicGaps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasNewlyUnlocked, setHasNewlyUnlocked] = useState(false);

  // Animation for unlock celebration
  const celebrationGlow = useSharedValue(0);
  const celebrationScale = useSharedValue(1);

  const celebrationStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(255, 215, 0, ${celebrationGlow.value * 0.5})`,
    borderWidth: 1 + celebrationGlow.value,
    transform: [{ scale: celebrationScale.value }],
  }));

  const loadPromptOptions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/auth');
        return;
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/get-prompt-options`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load prompts');
      }

      if (data.success && Array.isArray(data.prompts)) {
        setPrompts(data.prompts);
        setProgression(data.progression || null);
        setTopicGaps(data.topic_gaps || []);

        // Check for newly unlocked prompts
        const newlyUnlocked = data.prompts.some((p: GuidedPrompt) => p.is_newly_unlocked);
        setHasNewlyUnlocked(newlyUnlocked);

        // Trigger celebration animation if there are newly unlocked prompts
        if (newlyUnlocked) {
          celebrationGlow.value = withDelay(
            200,
            withRepeat(
              withSequence(
                withTiming(1, { duration: 800 }),
                withTiming(0, { duration: 800 })
              ),
              3,
              false
            )
          );
          celebrationScale.value = withDelay(
            200,
            withSequence(
              withTiming(1.02, { duration: 300 }),
              withTiming(1, { duration: 300 })
            )
          );
        }

        console.log(`Loaded ${data.prompts.length} prompts (AI selected: ${data.ai_selected})`);
        if (data.progression) {
          console.log(`User tier: ${data.progression.userTier}, entries: ${data.progression.totalEntries}, streak: ${data.progression.currentStreak}`);
        }
      } else {
        setPrompts([]);
      }
    } catch (err) {
      console.error('Error loading prompt options:', err);
      Sentry.captureException(err, {
        tags: { screen: 'prompt-selection', action: 'load_prompts' },
      });
      setError('Failed to load prompts. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [router, celebrationGlow, celebrationScale]);

  useEffect(() => {
    loadPromptOptions();
  }, [loadPromptOptions]);

  const handleSelectPrompt = (prompt: GuidedPrompt) => {
    console.log('Selected prompt:', prompt.id);
    router.push({
      pathname: '/guided-record',
      params: { promptId: prompt.id },
    });
  };

  const handleFreeFlow = () => {
    console.log('Selected free flow');
    router.push('/record');
  };

  const handleClose = () => {
    router.back();
  };

  // Calculate progress towards next tier
  const nextTierReqs = progression ? getNextTierRequirements(progression.userTier) : null;
  const progressToNextTier = progression && nextTierReqs ? {
    entriesProgress: Math.min(progression.totalEntries / nextTierReqs.entries, 1),
    streakProgress: Math.min(progression.currentStreak / nextTierReqs.streak, 1),
    entriesNeeded: Math.max(nextTierReqs.entries - progression.totalEntries, 0),
    streakNeeded: Math.max(nextTierReqs.streak - progression.currentStreak, 0),
  } : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleClose} style={styles.closeButton}>
          <Ionicons name="close" size={28} color={Brand.text} />
        </Pressable>
        <Text style={styles.headerTitle}>What's on your mind?</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Progression Indicator */}
        {!loading && progression && (
          <Animated.View
            entering={FadeIn.delay(50)}
            style={[
              styles.progressionCard,
              hasNewlyUnlocked && celebrationStyle
            ]}
          >
            {/* Unlock celebration banner */}
            {hasNewlyUnlocked && (
              <Animated.View
                entering={FadeInDown.delay(100).springify()}
                style={styles.unlockBanner}
              >
                <Ionicons name="sparkles" size={14} color={Colors.gray[100]} />
                <Text style={styles.unlockBannerText}>New prompts unlocked!</Text>
              </Animated.View>
            )}
            <View style={styles.progressionHeader}>
              <View style={styles.tierBadge}>
                <Ionicons
                  name={progression.userTier === 3 ? 'diamond' : progression.userTier === 2 ? 'layers' : 'shapes'}
                  size={14}
                  color={Colors.gray[600]}
                />
                <Text style={styles.tierText}>
                  {TIER_NAMES[progression.userTier]} Depth
                </Text>
              </View>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Ionicons name="document-text-outline" size={12} color={Colors.gray[500]} />
                  <Text style={styles.statText}>{progression.totalEntries}</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="flame-outline" size={12} color={Colors.gray[500]} />
                  <Text style={styles.statText}>{progression.currentStreak}d</Text>
                </View>
              </View>
            </View>

            {/* Progress to next tier */}
            {progressToNextTier && (
              <View style={styles.progressSection}>
                <Text style={styles.progressLabel}>
                  {progressToNextTier.entriesNeeded} more entries or {progressToNextTier.streakNeeded}-day streak to unlock {TIER_NAMES[progression.userTier + 1]} prompts
                </Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      { width: `${Math.max(progressToNextTier.entriesProgress, progressToNextTier.streakProgress) * 100}%` }
                    ]}
                  />
                </View>
              </View>
            )}

            {/* Max tier reached */}
            {progression.userTier === 3 && (
              <View style={styles.maxTierSection}>
                <Ionicons name="checkmark-circle" size={14} color={Colors.gray[500]} />
                <Text style={styles.maxTierText}>All prompts unlocked</Text>
              </View>
            )}
          </Animated.View>
        )}

        {/* Section Header */}
        <Animated.View entering={FadeIn.delay(100)} style={styles.sectionHeader}>
          <Ionicons name="chatbubbles-outline" size={16} color={Colors.gray[500]} />
          <Text style={styles.sectionTitle}>SUGGESTED TOPICS</Text>
        </Animated.View>

        {/* Loading State */}
        {loading && (
          <Animated.View entering={FadeIn} style={styles.loadingContainer}>
            <ShimmeringText
              text="Finding the best prompts for you..."
              style={styles.loadingText}
            />
            <View style={styles.loadingCards}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.skeletonCard}>
                  <View style={styles.skeletonIcon} />
                  <View style={styles.skeletonContent}>
                    <View style={styles.skeletonTitle} />
                    <View style={styles.skeletonDescription} />
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {/* Error State */}
        {error && !loading && (
          <Animated.View entering={FadeIn} style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={loadPromptOptions} style={styles.retryButton}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </Animated.View>
        )}

        {/* Prompt Cards */}
        {!loading && !error && prompts.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(150).springify()}
            layout={LinearTransition.springify()}
          >
            {prompts.map((prompt, index) => (
              <Animated.View
                key={prompt.id}
                entering={FadeInDown.delay(200 + index * 50).springify()}
              >
                <PromptCard
                  prompt={prompt}
                  onPress={() => handleSelectPrompt(prompt)}
                />
              </Animated.View>
            ))}
          </Animated.View>
        )}

        {/* Empty State */}
        {!loading && !error && prompts.length === 0 && (
          <Animated.View entering={FadeIn} style={styles.emptyContainer}>
            <Ionicons name="sparkles-outline" size={48} color={Colors.gray[500]} />
            <Text style={styles.emptyText}>No prompts available right now</Text>
            <Text style={styles.emptySubtext}>Try free flow journaling instead</Text>
          </Animated.View>
        )}

        {/* Divider */}
        {!loading && (
          <Animated.View entering={FadeIn.delay(400)} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </Animated.View>
        )}

        {/* Free Flow Option */}
        {!loading && (
          <Animated.View entering={FadeInDown.delay(450).springify()}>
            <FreeFlowCard onPress={handleFreeFlow} />
          </Animated.View>
        )}

        {/* Bottom padding */}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Brand.divider,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Typography.header.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },
  placeholder: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },

  // Progression Card
  progressionCard: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  unlockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.gray[700],
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  unlockBannerText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Colors.gray[100],
  },
  progressionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.gray[100],
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  tierText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[700],
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },
  progressSection: {
    marginTop: Spacing.sm,
  },
  progressLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    marginBottom: 6,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: Colors.gray[100],
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.gray[400],
    borderRadius: 2,
  },
  maxTierSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  maxTierText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    letterSpacing: Typography.tracking.wide,
  },

  // Loading State
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  loadingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
    marginBottom: Spacing.lg,
  },
  loadingCards: {
    width: '100%',
    gap: Spacing.sm,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.md,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray[100],
    marginRight: Spacing.md,
  },
  skeletonContent: {
    flex: 1,
  },
  skeletonTitle: {
    height: 20,
    width: '60%',
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.xs,
  },
  skeletonDescription: {
    height: 14,
    width: '80%',
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.sm,
  },

  // Error State
  errorContainer: {
    alignItems: 'center',
    paddingVertical: Spacing['2xl'],
  },
  errorText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Colors.error,
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  retryButton: {
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  retryText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
  },

  // Empty State
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing['2xl'],
  },
  emptyText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
    marginTop: Spacing.md,
  },
  emptySubtext: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginTop: Spacing.xs,
  },

  // Divider
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Brand.divider,
  },
  dividerText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    marginHorizontal: Spacing.md,
  },

  bottomPadding: {
    height: Spacing['3xl'],
  },
});
