import { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand, Typography, Spacing } from '@/constants/theme';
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
import { Preloader, PreloaderPresets } from '@/components/Preloader';

const TRAIT_ORDER: PersonalityTrait[] = [
  'openness',
  'conscientiousness',
  'extraversion',
  'agreeableness',
  'neuroticism',
];

export default function ProfileScreen() {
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
        </View>

        {/* Portrait Section */}
        {portraitLoading && !portrait ? (
          <View style={styles.loadingContainer}>
            <Preloader {...PreloaderPresets.echo} />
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size['3xl'],
    color: Brand.text,
  },
  loadingContainer: {
    height: Dimensions.get('window').height - 200,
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
