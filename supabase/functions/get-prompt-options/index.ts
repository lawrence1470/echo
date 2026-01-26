import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'
import { callGrok } from '../_shared/openai.ts'
import { searchMemories } from '../_shared/mem0.ts'

interface GuidedPrompt {
  id: string;
  icon: string;
  title: string;
  description: string;
  phase: string;
  questions: unknown[];
  topics: string[] | null;
  depth_tier: number | null;
  entries_required: number | null;
  streak_required: number | null;
}

interface UserProfile {
  current_phase: string;
  focus_area: string | null;
  name: string | null;
  total_entries: number | null;
  current_streak: number | null;
}

interface TopicCoverage {
  topic: string;
  entry_count: number | null;
  last_entry_at: string | null;
}

interface PromptWithMeta extends GuidedPrompt {
  gap_topics?: string[];
  is_newly_unlocked?: boolean;
}

// All valid topics tracked by the system
const ALL_TOPICS = [
  'work', 'relationships', 'health', 'creativity', 'social',
  'personal_growth', 'daily_life', 'emotions', 'family', 'finances'
];

// Calculate user's unlocked depth tier based on engagement
function calculateUnlockedTier(entries: number, streak: number): number {
  if (entries >= 15 || streak >= 7) return 3;
  if (entries >= 5 || streak >= 3) return 2;
  return 1;
}

// Calculate topic gaps (topics not covered in 14+ days or never covered)
function calculateTopicGaps(coverage: TopicCoverage[]): string[] {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const coverageMap = new Map(coverage.map(t => [t.topic, t]));

  return ALL_TOPICS.filter(topic => {
    const topicCoverage = coverageMap.get(topic);
    if (!topicCoverage) return true; // Never covered
    if (!topicCoverage.last_entry_at) return true;
    return new Date(topicCoverage.last_entry_at) < fourteenDaysAgo;
  });
}

// Find prompts that address topic gaps
function findPromptsForGaps(prompts: GuidedPrompt[], topicGaps: string[]): Map<string, string[]> {
  const promptGapMap = new Map<string, string[]>();

  for (const prompt of prompts) {
    if (!prompt.topics) continue;
    const matchingGaps = prompt.topics.filter(t => topicGaps.includes(t));
    if (matchingGaps.length > 0) {
      promptGapMap.set(prompt.id, matchingGaps);
    }
  }

  return promptGapMap;
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    const { user } = authResult;
    console.log(`Get prompt options request from user: ${user.id}`);

    // Use service client for database operations
    const supabase = createServiceClient();

    // Get user profile with engagement metrics
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('current_phase, focus_area, name, total_entries, current_streak')
      .eq('user_id', user.id)
      .single();

    const userProfile = profile as UserProfile | null;
    const userPhase = userProfile?.current_phase || 'learning';
    const focusArea = userProfile?.focus_area || null;
    const totalEntries = userProfile?.total_entries || 0;
    const currentStreak = userProfile?.current_streak || 0;

    // Calculate user's unlocked depth tier
    const userTier = calculateUnlockedTier(totalEntries, currentStreak);
    console.log(`User tier: ${userTier} (entries: ${totalEntries}, streak: ${currentStreak})`);

    // Get user's topic coverage for gap analysis
    const { data: topicCoverage } = await supabase
      .from('topic_coverage')
      .select('topic, entry_count, last_entry_at')
      .eq('user_id', user.id);

    const topicGaps = calculateTopicGaps((topicCoverage as TopicCoverage[]) || []);
    console.log(`Topic gaps: ${topicGaps.join(', ') || 'None'}`);

    // Get all prompts for user's phase within their unlocked tier
    const { data: allPrompts, error: promptsError } = await supabase
      .from('guided_prompts')
      .select('id, icon, title, description, phase, questions, topics, depth_tier, entries_required, streak_required')
      .lte('depth_tier', userTier)
      .or(`phase.eq.${userPhase},phase.eq.both`)
      .order('depth_tier', { ascending: true })
      .order('created_at', { ascending: true });

    if (promptsError) {
      console.error('Error fetching prompts:', promptsError);
      return errorResponse('Failed to fetch prompts', 500);
    }

    if (!allPrompts || allPrompts.length === 0) {
      return jsonResponse({
        success: true,
        prompts: [],
        message: 'No prompts available',
        progression: {
          userTier,
          totalEntries,
          currentStreak,
          upcomingUnlocks: [],
        },
      });
    }

    // Get recently completed prompts (within last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: completedPrompts } = await supabase
      .from('completed_prompts')
      .select('prompt_id')
      .eq('user_id', user.id)
      .gte('completed_at', sevenDaysAgo.toISOString());

    const completedIds = new Set((completedPrompts || []).map((c) => c.prompt_id));

    // Filter out recently completed prompts
    const availablePrompts = (allPrompts as GuidedPrompt[]).filter(
      (p) => !completedIds.has(p.id)
    );

    // Map prompts to their gap topics
    const promptGapMap = findPromptsForGaps(availablePrompts, topicGaps);

    // Get upcoming unlocks (prompts in next tier)
    let upcomingUnlocks: Array<{ id: string; title: string; depth_tier: number; entries_required: number; streak_required: number }> = [];
    if (userTier < 3) {
      const { data: lockedPrompts } = await supabase
        .from('guided_prompts')
        .select('id, title, depth_tier, entries_required, streak_required')
        .eq('depth_tier', userTier + 1)
        .or(`phase.eq.${userPhase},phase.eq.both`)
        .limit(3);

      upcomingUnlocks = (lockedPrompts || []).map(p => ({
        id: p.id,
        title: p.title,
        depth_tier: p.depth_tier,
        entries_required: p.entries_required,
        streak_required: p.streak_required,
      }));
    }

    // Check for newly unlocked prompts (user just reached current tier)
    const newlyUnlockedIds = new Set<string>();
    if (userTier > 1) {
      // If user has exactly the threshold entries/streak, these are newly unlocked
      const justUnlockedTier2 = (totalEntries >= 5 && totalEntries < 7) || (currentStreak === 3);
      const justUnlockedTier3 = (totalEntries >= 15 && totalEntries < 17) || (currentStreak === 7);

      if ((userTier === 2 && justUnlockedTier2) || (userTier === 3 && justUnlockedTier3)) {
        availablePrompts
          .filter(p => p.depth_tier === userTier)
          .forEach(p => newlyUnlockedIds.add(p.id));
      }
    }

    // Add metadata to prompts
    const promptsWithMeta: PromptWithMeta[] = availablePrompts.map(p => ({
      ...p,
      gap_topics: promptGapMap.get(p.id) || [],
      is_newly_unlocked: newlyUnlockedIds.has(p.id),
    }));

    // If we have fewer than 4 prompts, return them all
    if (promptsWithMeta.length <= 4) {
      // Sort by gap coverage (prompts addressing gaps first)
      const sortedPrompts = [...promptsWithMeta].sort((a, b) => {
        const aGapScore = (a.gap_topics?.length || 0) + (a.is_newly_unlocked ? 0.5 : 0);
        const bGapScore = (b.gap_topics?.length || 0) + (b.is_newly_unlocked ? 0.5 : 0);
        return bGapScore - aGapScore;
      });

      return jsonResponse({
        success: true,
        prompts: sortedPrompts,
        total_available: promptsWithMeta.length,
        ai_selected: false,
        topic_gaps: topicGaps,
        progression: {
          userTier,
          totalEntries,
          currentStreak,
          upcomingUnlocks,
        },
      });
    }

    // Try to get relevant memories for context
    let memoryContext = '';
    try {
      const memoryResult = await searchMemories('recent topics concerns goals', user.id, 5);
      if (memoryResult.success && memoryResult.data.length > 0) {
        memoryContext = memoryResult.data.map((m) => m.memory).join(', ');
      }
    } catch (memError) {
      console.warn('Failed to fetch memories for prompt selection:', memError);
    }

    // Use AI to select most relevant prompts
    const promptSummaries = promptsWithMeta
      .map((p) => {
        const gapInfo = p.gap_topics && p.gap_topics.length > 0
          ? ` [ADDRESSES GAPS: ${p.gap_topics.join(', ')}]`
          : '';
        const newInfo = p.is_newly_unlocked ? ' [NEWLY UNLOCKED]' : '';
        const tierInfo = ` (Tier ${p.depth_tier})`;
        return `- ${p.id}${tierInfo}: "${p.title}" - ${p.description}${gapInfo}${newInfo}`;
      })
      .join('\n');

    const selectionPrompt = `Select the 4 most relevant prompts for this user's journaling session.

USER CONTEXT:
- Phase: ${userPhase}
- Focus area: ${focusArea || 'Not specified'}
- Journaling progress: ${totalEntries} entries, ${currentStreak}-day streak
- Depth tier: ${userTier} (has access to tiers 1-${userTier})
- Recent memories/topics: ${memoryContext || 'None available'}

TOPIC GAPS (topics user hasn't explored in 14+ days):
${topicGaps.length > 0 ? topicGaps.join(', ') : 'None - user has broad coverage'}

AVAILABLE PROMPTS:
${promptSummaries}

SELECTION CRITERIA (in priority order):
1. STRONGLY PRIORITIZE prompts marked [ADDRESSES GAPS] - help users explore neglected areas
2. Include any [NEWLY UNLOCKED] prompts to celebrate their progress
3. Match prompts to their current phase and focus area
4. Include variety across different categories
5. Consider depth tier for appropriate challenge level

Return ONLY a JSON array of prompt IDs in order of relevance, like:
["prompt-id-1", "prompt-id-2", "prompt-id-3", "prompt-id-4"]`;

    const result = await callGrok({
      model: 'grok-2-latest',
      messages: [
        { role: 'system', content: 'You are a helpful assistant that selects journaling prompts. Respond only with a JSON array of prompt IDs.' },
        { role: 'user', content: selectionPrompt },
      ],
      max_tokens: 100,
      temperature: 0.3,
    });

    let selectedIds: string[] = [];

    if (result.success) {
      try {
        const responseText = result.data.choices[0]?.message?.content?.trim() || '';
        // Extract JSON array from response (handle potential markdown code blocks)
        const jsonMatch = responseText.match(/\[[\s\S]*?\]/);
        if (jsonMatch) {
          selectedIds = JSON.parse(jsonMatch[0]);
        }
      } catch (parseError) {
        console.warn('Failed to parse AI selection:', parseError);
      }
    }

    // Filter to valid IDs and get prompts in order
    const validIds = selectedIds.filter((id) =>
      promptsWithMeta.some((p) => p.id === id)
    );

    let selectedPrompts: PromptWithMeta[];

    if (validIds.length >= 3) {
      // Use AI selection
      selectedPrompts = validIds
        .slice(0, 4)
        .map((id) => promptsWithMeta.find((p) => p.id === id)!)
        .filter(Boolean);
      console.log(`AI selected ${selectedPrompts.length} prompts:`, validIds.slice(0, 4));
    } else {
      // Fallback: prioritize gap-addressing prompts, then newly unlocked
      selectedPrompts = [...promptsWithMeta]
        .sort((a, b) => {
          const aGapScore = (a.gap_topics?.length || 0) * 2 + (a.is_newly_unlocked ? 1 : 0);
          const bGapScore = (b.gap_topics?.length || 0) * 2 + (b.is_newly_unlocked ? 1 : 0);
          return bGapScore - aGapScore;
        })
        .slice(0, 4);
      console.log('Using fallback selection (gap-prioritized)');
    }

    return jsonResponse({
      success: true,
      prompts: selectedPrompts,
      total_available: promptsWithMeta.length,
      ai_selected: validIds.length >= 3,
      topic_gaps: topicGaps,
      progression: {
        userTier,
        totalEntries,
        currentStreak,
        upcomingUnlocks,
      },
    });
  } catch (error) {
    console.error('Get prompt options error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
});
