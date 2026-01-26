import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  FadeIn,
  FadeOut,
  Layout,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, Colors, BorderRadius } from '@/constants/theme';

export type TakeawayType = 'feeling' | 'person' | 'commitment' | 'event' | 'insight';

export interface Takeaway {
  id: string;
  content: string;
  type: TakeawayType;
  validated: boolean;
  user_added: boolean;
}

interface TakeawayValidatorProps {
  takeaways: Takeaway[];
  onTakeawaysChange: (takeaways: Takeaway[]) => void;
  onSave: () => void;
  isSaving?: boolean;
}

const TAKEAWAY_TYPE_ICONS: Record<TakeawayType, keyof typeof Feather.glyphMap> = {
  feeling: 'heart',
  person: 'user',
  commitment: 'target',
  event: 'calendar',
  insight: 'zap',
};

const TAKEAWAY_TYPE_LABELS: Record<TakeawayType, string> = {
  feeling: 'Feeling',
  person: 'Person',
  commitment: 'Commitment',
  event: 'Event',
  insight: 'Insight',
};

interface TakeawayItemProps {
  takeaway: Takeaway;
  onToggle: () => void;
  onRemove: () => void;
}

function TakeawayItem({ takeaway, onToggle, onRemove }: TakeawayItemProps) {
  const scale = useSharedValue(1);

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSpring(0.95, { damping: 15, stiffness: 400 }, () => {
      scale.value = withSpring(1);
    });
    onToggle();
  }, [onToggle]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const icon = TAKEAWAY_TYPE_ICONS[takeaway.type];
  const label = TAKEAWAY_TYPE_LABELS[takeaway.type];
  const isCommitment = takeaway.type === 'commitment';

  return (
    <Animated.View
      style={[styles.takeawayItem, animatedStyle]}
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      layout={Layout.springify()}
    >
      <Pressable onPress={handlePress} style={styles.takeawayContent}>
        {/* Checkbox */}
        <View style={[styles.checkbox, takeaway.validated && styles.checkboxChecked]}>
          {takeaway.validated && <Feather name="check" size={14} color={Colors.black} />}
        </View>

        {/* Icon and content */}
        <View style={styles.takeawayTextContainer}>
          <View style={styles.takeawayHeader}>
            <Feather
              name={icon}
              size={12}
              color={isCommitment ? Colors.warning : Colors.gray[500]}
            />
            <Text style={[styles.takeawayLabel, isCommitment && styles.commitmentLabel]}>
              {label}
              {takeaway.user_added && ' (added)'}
            </Text>
          </View>
          <Text
            style={[styles.takeawayText, !takeaway.validated && styles.takeawayTextDimmed]}
            numberOfLines={2}
          >
            {takeaway.content}
          </Text>
        </View>

        {/* Remove button for user-added items */}
        {takeaway.user_added && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onRemove();
            }}
            style={styles.removeButton}
          >
            <Feather name="x" size={16} color={Colors.gray[500]} />
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

interface AddTakeawayFormProps {
  onAdd: (content: string, type: TakeawayType) => void;
}

function AddTakeawayForm({ onAdd }: AddTakeawayFormProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [content, setContent] = useState('');
  const [selectedType, setSelectedType] = useState<TakeawayType>('insight');

  const handleSubmit = useCallback(() => {
    if (content.trim().length < 3) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onAdd(content.trim(), selectedType);
    setContent('');
    setIsExpanded(false);
  }, [content, selectedType, onAdd]);

  if (!isExpanded) {
    return (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setIsExpanded(true);
        }}
        style={styles.addButton}
      >
        <Feather name="plus" size={16} color={Colors.gray[500]} />
        <Text style={styles.addButtonText}>Add something I missed</Text>
      </Pressable>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={styles.addForm}
    >
      <TextInput
        style={styles.addInput}
        placeholder="What did I miss?"
        placeholderTextColor={Colors.gray[500]}
        value={content}
        onChangeText={setContent}
        multiline
        autoFocus
        returnKeyType="done"
      />

      {/* Type selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.typeSelector}
        contentContainerStyle={styles.typeSelectorContent}
      >
        {(Object.keys(TAKEAWAY_TYPE_LABELS) as TakeawayType[]).map((type) => (
          <Pressable
            key={type}
            onPress={() => {
              Haptics.selectionAsync();
              setSelectedType(type);
            }}
            style={[styles.typeChip, selectedType === type && styles.typeChipSelected]}
          >
            <Feather
              name={TAKEAWAY_TYPE_ICONS[type]}
              size={12}
              color={selectedType === type ? Colors.black : Colors.gray[500]}
            />
            <Text
              style={[styles.typeChipText, selectedType === type && styles.typeChipTextSelected]}
            >
              {TAKEAWAY_TYPE_LABELS[type]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Actions */}
      <View style={styles.addFormActions}>
        <Pressable
          onPress={() => {
            setIsExpanded(false);
            setContent('');
          }}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          style={[styles.submitButton, content.trim().length < 3 && styles.submitButtonDisabled]}
          disabled={content.trim().length < 3}
        >
          <Text style={styles.submitButtonText}>Add</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export function TakeawayValidator({
  takeaways,
  onTakeawaysChange,
  onSave,
  isSaving = false,
}: TakeawayValidatorProps) {
  const handleToggle = useCallback(
    (id: string) => {
      onTakeawaysChange(
        takeaways.map((t) => (t.id === id ? { ...t, validated: !t.validated } : t))
      );
    },
    [takeaways, onTakeawaysChange]
  );

  const handleRemove = useCallback(
    (id: string) => {
      onTakeawaysChange(takeaways.filter((t) => t.id !== id));
    },
    [takeaways, onTakeawaysChange]
  );

  const handleAdd = useCallback(
    (content: string, type: TakeawayType) => {
      const newTakeaway: Takeaway = {
        id: `user_${Date.now()}`,
        content,
        type,
        validated: true,
        user_added: true,
      };
      onTakeawaysChange([...takeaways, newTakeaway]);
    },
    [takeaways, onTakeawaysChange]
  );

  const validatedCount = takeaways.filter((t) => t.validated).length;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Here's what I took away</Text>
        <Text style={styles.subtitle}>
          Toggle off anything that doesn't feel right
        </Text>
      </View>

      {/* Takeaways list */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {takeaways.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={32} color={Colors.gray[400]} />
            <Text style={styles.emptyStateText}>
              I didn't catch any specific takeaways.{'\n'}Add your own below.
            </Text>
          </View>
        ) : (
          takeaways.map((takeaway) => (
            <TakeawayItem
              key={takeaway.id}
              takeaway={takeaway}
              onToggle={() => handleToggle(takeaway.id)}
              onRemove={() => handleRemove(takeaway.id)}
            />
          ))
        )}

        <AddTakeawayForm onAdd={handleAdd} />
      </ScrollView>

      {/* Save button */}
      <View style={styles.footer}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onSave();
          }}
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          disabled={isSaving}
        >
          {isSaving ? (
            <Text style={styles.saveButtonText}>Saving...</Text>
          ) : (
            <>
              <Text style={styles.saveButtonText}>Save Entry</Text>
              {validatedCount > 0 && (
                <Text style={styles.saveButtonCount}>({validatedCount} takeaways)</Text>
              )}
            </>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontFamily: Typography.header.semibold,
    fontSize: Typography.size['2xl'],
    color: Brand.text,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
  },

  // List
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },

  // Takeaway item
  takeawayItem: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  takeawayContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.gray[400],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Colors.white,
    borderColor: Colors.white,
  },
  takeawayTextContainer: {
    flex: 1,
  },
  takeawayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  takeawayLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  commitmentLabel: {
    color: Colors.warning,
  },
  takeawayText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
    lineHeight: Typography.size.base * 1.4,
  },
  takeawayTextDimmed: {
    color: Colors.gray[500],
    textDecorationLine: 'line-through',
  },
  removeButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.xs,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyStateText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    textAlign: 'center',
    marginTop: Spacing.sm,
  },

  // Add button
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.xs,
  },
  addButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    marginLeft: Spacing.xs,
  },

  // Add form
  addForm: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  addInput: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  typeSelector: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  typeSelectorContent: {
    gap: Spacing.xs,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray[100],
    marginRight: Spacing.xs,
  },
  typeChipSelected: {
    backgroundColor: Colors.white,
  },
  typeChipText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    marginLeft: 4,
  },
  typeChipTextSelected: {
    color: Colors.black,
  },
  addFormActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  cancelButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  cancelButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },
  submitButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Colors.black,
  },

  // Footer
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Colors.black,
  },
  saveButtonCount: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[600],
    marginLeft: Spacing.xs,
  },
});
