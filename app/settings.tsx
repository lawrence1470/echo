import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, Typography, Spacing, Colors, BorderRadius, Shadows } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useOnboardingStatus } from '@/contexts/OnboardingContext';
import { GoalSelector } from '@/components/GoalSelector';
import { useUserGoal } from '@/hooks/useUserGoal';
import { GoalKey, JOURNALING_GOALS } from '@/types/database';
import { supabase } from '@/lib/supabase';

// ============================================================================
// SECTION HEADER
// ============================================================================

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title}</Text>
  );
}

// ============================================================================
// SETTING ROW
// ============================================================================

interface SettingRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  showChevron?: boolean;
  danger?: boolean;
}

function SettingRow({ icon, label, value, onPress, showChevron = true, danger = false }: SettingRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.settingRow,
        pressed && styles.settingRowPressed,
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingRowLeft}>
        <View style={[styles.iconContainer, danger && styles.iconContainerDanger]}>
          <Feather name={icon} size={18} color={danger ? Colors.error : Colors.gray[600]} />
        </View>
        <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
      </View>
      <View style={styles.settingRowRight}>
        {value && <Text style={styles.settingValue}>{value}</Text>}
        {showChevron && onPress && (
          <Feather name="chevron-right" size={20} color={Colors.gray[400]} />
        )}
      </View>
    </Pressable>
  );
}

// ============================================================================
// SUBSCRIPTION CARD
// ============================================================================

interface SubscriptionCardProps {
  onSubscribe: (plan: 'monthly' | 'yearly') => void;
  isSubscribed?: boolean;
}

function SubscriptionCard({ onSubscribe, isSubscribed = false }: SubscriptionCardProps) {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');

  if (isSubscribed) {
    return (
      <View style={styles.subscribedCard}>
        <View style={styles.subscribedBadge}>
          <Feather name="check-circle" size={16} color={Colors.success} />
          <Text style={styles.subscribedBadgeText}>Premium Active</Text>
        </View>
        <Text style={styles.subscribedText}>
          You have access to all premium features
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.subscriptionCard}>
      {/* Header */}
      <View style={styles.subscriptionHeader}>
        <Text style={styles.subscriptionTitle}>Upgrade to Premium</Text>
        <Text style={styles.subscriptionSubtitle}>
          Unlock unlimited recordings and AI insights
        </Text>
      </View>

      {/* Plan Selection */}
      <View style={styles.planOptions}>
        {/* Monthly Plan */}
        <Pressable
          style={[
            styles.planOption,
            selectedPlan === 'monthly' && styles.planOptionSelected,
          ]}
          onPress={() => setSelectedPlan('monthly')}
        >
          <View style={styles.planOptionContent}>
            <Text style={[
              styles.planName,
              selectedPlan === 'monthly' && styles.planNameSelected,
            ]}>
              Monthly
            </Text>
            <Text style={[
              styles.planPrice,
              selectedPlan === 'monthly' && styles.planPriceSelected,
            ]}>
              $2.99
            </Text>
            <Text style={styles.planPeriod}>/month</Text>
          </View>
          <View style={[
            styles.radioOuter,
            selectedPlan === 'monthly' && styles.radioOuterSelected,
          ]}>
            {selectedPlan === 'monthly' && <View style={styles.radioInner} />}
          </View>
        </Pressable>

        {/* Yearly Plan */}
        <Pressable
          style={[
            styles.planOption,
            selectedPlan === 'yearly' && styles.planOptionSelected,
          ]}
          onPress={() => setSelectedPlan('yearly')}
        >
          <View style={styles.saveBadge}>
            <Text style={styles.saveBadgeText}>Save 33%</Text>
          </View>
          <View style={styles.planOptionContent}>
            <Text style={[
              styles.planName,
              selectedPlan === 'yearly' && styles.planNameSelected,
            ]}>
              Yearly
            </Text>
            <Text style={[
              styles.planPrice,
              selectedPlan === 'yearly' && styles.planPriceSelected,
            ]}>
              $24
            </Text>
            <Text style={styles.planPeriod}>/year</Text>
          </View>
          <View style={[
            styles.radioOuter,
            selectedPlan === 'yearly' && styles.radioOuterSelected,
          ]}>
            {selectedPlan === 'yearly' && <View style={styles.radioInner} />}
          </View>
        </Pressable>
      </View>

      {/* Subscribe Button */}
      <Pressable
        style={({ pressed }) => [
          styles.subscribeButton,
          pressed && styles.subscribeButtonPressed,
        ]}
        onPress={() => onSubscribe(selectedPlan)}
      >
        <Text style={styles.subscribeButtonText}>
          Continue
        </Text>
      </Pressable>

      {/* Terms */}
      <Text style={styles.subscriptionTerms}>
        Cancel anytime. Subscription auto-renews.
      </Text>
    </View>
  );
}

// ============================================================================
// EMAIL EDIT MODAL
// ============================================================================

interface EmailEditModalProps {
  visible: boolean;
  currentEmail: string;
  onClose: () => void;
  onSave: (newEmail: string) => void;
}

function EmailEditModal({ visible, currentEmail, onClose, onSave }: EmailEditModalProps) {
  const [email, setEmail] = useState(currentEmail);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!email || email === currentEmail) {
      onClose();
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setSaving(true);
    // TODO: Implement actual email update with OTP verification
    setTimeout(() => {
      setSaving(false);
      Alert.alert(
        'Verification Required',
        'We\'ll send a verification code to your new email address.',
        [{ text: 'OK', onPress: onClose }]
      );
    }, 500);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} style={styles.modalCloseButton}>
            <Text style={styles.modalCloseText}>Cancel</Text>
          </Pressable>
          <Text style={styles.modalTitle}>Edit Email</Text>
          <Pressable
            onPress={handleSave}
            style={styles.modalSaveButton}
            disabled={saving}
          >
            <Text style={[
              styles.modalSaveText,
              saving && styles.modalSaveTextDisabled,
            ]}>
              {saving ? 'Saving...' : 'Save'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.modalContent}>
          <Text style={styles.inputLabel}>Email Address</Text>
          <TextInput
            style={styles.textInput}
            value={email}
            onChangeText={setEmail}
            placeholder="your@email.com"
            placeholderTextColor={Colors.gray[400]}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          <Text style={styles.inputHint}>
            You'll need to verify your new email address
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

// ============================================================================
// MAIN SETTINGS SCREEN
// ============================================================================

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { resetOnboarding } = useOnboardingStatus();
  const { goal, refetch: refetchGoal } = useUserGoal();
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [isSubscribed] = useState(false); // TODO: Get from subscription state
  const [selectedGoal, setSelectedGoal] = useState<GoalKey | null>(null);

  const userEmail = user?.email || 'Not set';

  // Sync selected goal with fetched goal
  useEffect(() => {
    if (goal?.goalKey) {
      setSelectedGoal(goal.goalKey);
    }
  }, [goal?.goalKey]);

  // Update goal in Supabase when user selects a new one
  const handleGoalChange = useCallback(async (newGoal: GoalKey) => {
    setSelectedGoal(newGoal);

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const goalData = JOURNALING_GOALS[newGoal];
      const { error } = await supabase
        .from('user_goals')
        .upsert({
          user_id: authUser.id,
          goal_key: newGoal,
          entries_per_week: 0, // Deprecated field, kept for DB compatibility
          minutes_per_session: goalData.minutesPerSession,
        }, {
          onConflict: 'user_id',
        });

      if (error) {
        console.error('[Settings] Error saving goal:', error);
        // Revert on error
        if (goal?.goalKey) setSelectedGoal(goal.goalKey);
      } else {
        refetchGoal();
      }
    } catch (err) {
      console.error('[Settings] Error saving goal:', err);
      if (goal?.goalKey) setSelectedGoal(goal.goalKey);
    }
  }, [goal?.goalKey, refetchGoal]);

  const handleReviewOnboarding = async () => {
    await resetOnboarding();
    router.replace('/onboarding');
  };

  const handleSubscribe = (plan: 'monthly' | 'yearly') => {
    // TODO: Implement subscription flow with RevenueCat
    Alert.alert(
      'Coming Soon',
      `${plan === 'yearly' ? 'Yearly' : 'Monthly'} subscription will be available soon!`
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // TODO: Implement account deletion
            Alert.alert('Coming Soon', 'Account deletion will be available soon.');
          },
        },
      ]
    );
  };

  const handleResetAsNewUser = () => {
    Alert.alert(
      'Reset as New User',
      'This will sign you out and reset onboarding. You\'ll see the full new user experience on next launch.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetOnboarding();
            await signOut();
            router.replace('/');
          },
        },
      ]
    );
  };

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open link');
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={Brand.text} />
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Subscription Card */}
        <SubscriptionCard
          onSubscribe={handleSubscribe}
          isSubscribed={isSubscribed}
        />

        {/* Account Section */}
        <SectionHeader title="ACCOUNT" />
        <View style={styles.section}>
          <SettingRow
            icon="mail"
            label="Email"
            value={userEmail}
            onPress={() => setEmailModalVisible(true)}
          />
        </View>

        {/* Journaling Goal Section */}
        <SectionHeader title="JOURNALING" />
        <View style={styles.goalSection}>
          <Text style={styles.goalDescription}>
            Set your daily session goal. This helps track your progress during recordings.
          </Text>
          <GoalSelector
            selectedGoal={selectedGoal}
            onSelectGoal={handleGoalChange}
          />
        </View>

        {/* Support Section */}
        <SectionHeader title="SUPPORT" />
        <View style={styles.section}>
          <SettingRow
            icon="play-circle"
            label="Review Onboarding"
            onPress={handleReviewOnboarding}
          />
          <SettingRow
            icon="help-circle"
            label="Help & FAQ"
            onPress={() => openLink('https://example.com/help')}
          />
          <SettingRow
            icon="message-circle"
            label="Contact Us"
            onPress={() => openLink('mailto:support@example.com')}
          />
          <SettingRow
            icon="file-text"
            label="Privacy Policy"
            onPress={() => openLink('https://example.com/privacy')}
          />
          <SettingRow
            icon="file"
            label="Terms of Service"
            onPress={() => openLink('https://example.com/terms')}
          />
        </View>

        {/* Danger Zone */}
        <SectionHeader title="ACCOUNT ACTIONS" />
        <View style={styles.section}>
          <SettingRow
            icon="log-out"
            label="Sign Out"
            onPress={handleSignOut}
            showChevron={false}
          />
          <SettingRow
            icon="trash-2"
            label="Delete Account"
            onPress={handleDeleteAccount}
            showChevron={false}
            danger
          />
        </View>

        {/* Developer Section - Only in DEV */}
        {__DEV__ && (
          <>
            <SectionHeader title="DEVELOPER" />
            <View style={styles.section}>
              <SettingRow
                icon="refresh-cw"
                label="Reset as New User"
                onPress={handleResetAsNewUser}
                showChevron={false}
              />
            </View>
          </>
        )}

        {/* App Version */}
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </ScrollView>

      {/* Email Edit Modal */}
      <EmailEditModal
        visible={emailModalVisible}
        currentEmail={userEmail}
        onClose={() => setEmailModalVisible(false)}
        onSave={(newEmail) => {
          // TODO: Implement email update
          console.log('New email:', newEmail);
          setEmailModalVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing['3xl'],
  },

  // Section
  sectionHeader: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    letterSpacing: 1,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    marginHorizontal: Spacing.lg,
  },
  section: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.md,
    overflow: 'hidden',
  },

  // Goal Section
  goalSection: {
    marginHorizontal: Spacing.md,
  },
  goalDescription: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    marginBottom: Spacing.md,
  },

  // Setting Row
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  settingRowPressed: {
    backgroundColor: Colors.gray[100],
  },
  settingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  settingRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerDanger: {
    backgroundColor: '#450a0a',
  },
  settingLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  settingLabelDanger: {
    color: Colors.error,
  },
  settingValue: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    maxWidth: 180,
  },

  // Subscription Card
  subscriptionCard: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.xl,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  subscriptionHeader: {
    marginBottom: Spacing.lg,
  },
  subscriptionTitle: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size.xl,
    color: Brand.text,
    marginBottom: Spacing.xs,
  },
  subscriptionSubtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },

  // Plan Options
  planOptions: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  planOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    backgroundColor: Brand.background,
  },
  planOptionSelected: {
    borderColor: Colors.black,
    backgroundColor: Colors.gray[50],
  },
  planOptionContent: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xs,
  },
  planName: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Colors.gray[600],
    marginRight: Spacing.sm,
  },
  planNameSelected: {
    color: Brand.text,
  },
  planPrice: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size.xl,
    color: Colors.gray[600],
  },
  planPriceSelected: {
    color: Brand.text,
  },
  planPeriod: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },
  saveBadge: {
    position: 'absolute',
    top: -10,
    right: Spacing.md,
    backgroundColor: Colors.black,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  saveBadgeText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.xs,
    color: Colors.white,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: Colors.black,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.black,
  },

  // Subscribe Button
  subscribeButton: {
    backgroundColor: Colors.black,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  subscribeButtonPressed: {
    backgroundColor: Colors.gray[800],
  },
  subscribeButtonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Colors.white,
  },
  subscriptionTerms: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[400],
    textAlign: 'center',
  },

  // Subscribed State
  subscribedCard: {
    backgroundColor: '#052e16',
    borderRadius: BorderRadius.xl,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#166534',
  },
  subscribedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  subscribedBadgeText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Colors.success,
  },
  subscribedText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[600],
  },

  // Version
  versionText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[400],
    textAlign: 'center',
    marginTop: Spacing.xl,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  modalCloseButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  modalCloseText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Colors.gray[600],
  },
  modalTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },
  modalSaveButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  modalSaveText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Colors.black,
  },
  modalSaveTextDisabled: {
    color: Colors.gray[400],
  },
  modalContent: {
    padding: Spacing.lg,
  },
  inputLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
    marginBottom: Spacing.sm,
  },
  textInput: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
    backgroundColor: Colors.gray[50],
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  inputHint: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    marginTop: Spacing.sm,
  },
});
