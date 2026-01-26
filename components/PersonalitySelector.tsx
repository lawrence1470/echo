import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, Colors, BorderRadius } from '@/constants/theme';
import { PersonalityType } from '@/contexts/OnboardingContext';

interface PersonalityOption {
  key: PersonalityType;
  name: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
}

const PERSONALITY_OPTIONS: PersonalityOption[] = [
  {
    key: 'goggins',
    name: 'Goggins',
    description: 'No excuses. Brutally honest. Stay hard.',
    icon: 'zap',
  },
  {
    key: 'therapist',
    name: 'Therapist',
    description: 'Gentle, reflective, validating.',
    icon: 'heart',
  },
  {
    key: 'coach',
    name: 'Coach',
    description: 'Strategic, goal-focused, motivating.',
    icon: 'target',
  },
  {
    key: 'friend',
    name: 'Friend',
    description: 'Casual, supportive, relatable.',
    icon: 'smile',
  },
  {
    key: 'stoic',
    name: 'Stoic',
    description: 'Calm, philosophical, perspective-focused.',
    icon: 'compass',
  },
];

interface PersonalitySelectorProps {
  selected: PersonalityType;
  onSelect: (personality: PersonalityType) => void;
}

function PersonalityCard({
  option,
  isSelected,
  onPress,
}: {
  option: PersonalityOption;
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSpring(0.95, { damping: 15, stiffness: 400 }, () => {
      scale.value = withSpring(1);
    });
    onPress();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        style={[styles.card, isSelected && styles.cardSelected]}
      >
        <View style={[styles.iconContainer, isSelected && styles.iconContainerSelected]}>
          <Feather
            name={option.icon}
            size={20}
            color={isSelected ? Colors.black : Colors.gray[500]}
          />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.name, isSelected && styles.nameSelected]}>
            {option.name}
          </Text>
          <Text style={[styles.description, isSelected && styles.descriptionSelected]}>
            {option.description}
          </Text>
        </View>
        <View style={[styles.radio, isSelected && styles.radioSelected]}>
          {isSelected && (
            <View style={styles.radioInner} />
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function PersonalitySelector({ selected, onSelect }: PersonalitySelectorProps) {
  return (
    <View style={styles.container}>
      {PERSONALITY_OPTIONS.map((option) => (
        <PersonalityCard
          key={option.key}
          option={option}
          isSelected={selected === option.key}
          onPress={() => onSelect(option.key)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
    width: '100%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: Colors.white,
    backgroundColor: Colors.gray[100],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  iconContainerSelected: {
    backgroundColor: Colors.white,
  },
  textContainer: {
    flex: 1,
  },
  name: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    marginBottom: 2,
  },
  nameSelected: {
    color: Colors.white,
  },
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },
  descriptionSelected: {
    color: Colors.gray[400],
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.gray[400],
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
  },
  radioSelected: {
    borderColor: Colors.white,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.white,
  },
});
