import { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, Typography, Spacing, Colors } from '@/constants/theme';
import {
  PortraitHeader,
  TraitCard,
  TopicCoverage,
  ValuesSection,
  CoverageGapPrompt,
  EmptyPortrait,
  PortraitFeedback,
} from '@/components/personality';
import { usePersonalityPortrait } from '@/hooks/usePersonalityPortrait';
import { useFocusEffect } from '@react-navigation/native';
import { PersonalityTrait } from '@/types/database';
import { Matrix, loader } from '@/components/Matrix';

const TRAIT_ORDER: PersonalityTrait[] = [
  'openness',
  'conscientiousness',
  'extraversion',
  'agreeableness',
  'neuroticism',
];

export default function ProfileScreen() {
  const router = useRouter();
  const {
    portrait,
    loading: portraitLoading,
    insufficientData,
    currentEntryCount,
    minimumEntriesNeeded,
    fetch: fetchPortrait,
  } = usePersonalityPortrait();

  // Fetch data when screen focuses
  useFocusEffect(
    useCallback(() => {
      fetchPortrait();
    }, [fetchPortrait])
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <Pressable
            style={({ pressed }) => [
              styles.settingsButton,
              pressed && styles.settingsButtonPressed,
            ]}
            onPress={() => router.push('/settings')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Feather name="settings" size={22} color={Colors.gray[500]} />
          </Pressable>
        </View>

        {/* Portrait Section */}
        {portraitLoading && !portrait ? (
          <View style={styles.loadingContainer}>
            <Matrix
              rows={7}
              cols={7}
              frames={loader}
              fps={12}
              loop={true}
              autoplay={true}
              size={10}
              gap={6}
              enableHaptics={false}
              palette={{
                on: Colors.gray[800],
                off: Colors.gray[200],
              }}
            />
          </View>
        ) : insufficientData || !portrait ? (
          <EmptyPortrait
            currentEntries={currentEntryCount}
            minimumRequired={minimumEntriesNeeded}
          />
        ) : (
          <View style={styles.portraitContent}>
            {/* Portrait Header */}
            <PortraitHeader portrait={portrait} />

            {/* Topic Coverage */}
            <TopicCoverage coveredTopics={portrait.topics_covered} />

            {/* Trait Cards */}
            <View style={styles.traitsSection}>
              <Text style={styles.sectionTitle}>Personality Patterns</Text>
              {TRAIT_ORDER.map((trait) => (
                <TraitCard
                  key={trait}
                  trait={trait}
                  data={portrait.traits[trait]}
                />
              ))}
            </View>

            {/* Values and Coping */}
            <ValuesSection
              values={portrait.top_values}
              copingPatterns={portrait.coping_patterns}
            />

            {/* Coverage Gap Prompt */}
            <CoverageGapPrompt gaps={portrait.coverage_gaps} />

            {/* Feedback Card - shows when portrait is mature */}
            <PortraitFeedback
              portrait={portrait}
              onFeedbackSubmitted={() => fetchPortrait()}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['3xl'],
    color: Brand.text,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray[50],
  },
  settingsButtonPressed: {
    backgroundColor: Colors.gray[100],
  },
  loadingContainer: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portraitContent: {
    flex: 1,
  },
  traitsSection: {
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    marginBottom: Spacing.md,
  },
});
