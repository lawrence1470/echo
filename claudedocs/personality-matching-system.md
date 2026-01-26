# Personality Matching & Comparison System (Full 200+ Traits)

> **Purpose:** Enable cross-user personality comparison across ALL dimensions — inspired by [Dimensional](https://www.dimensional.me/) but learned organically through journaling instead of questionnaires.

---

## Vision

Echo learns 200+ personality traits passively from journal entries, then enables:

- "How do I compare to other users?"
- "Find people like me"
- "Accountability buddy matching"
- "Anonymous benchmarking"
- "Compatibility scores"

**Key Differentiator from Dimensional:**

| Dimensional | Echo |
|-------------|------|
| Takes questionnaires upfront | Learns passively from entries |
| One-time snapshot | Evolves over time |
| Self-reported | Inferred from behavior |
| Static profile | Living profile |

---

## The 15 Dimensions (200+ Traits)

### Dimension 1: Primary Traits (Big Five - 5 traits)

The foundational personality model from [NEO-PI-R](https://en.wikipedia.org/wiki/Revised_NEO_Personality_Inventory).

| Trait | Scale | Description |
|-------|-------|-------------|
| Openness | -1 to 1 | Curiosity, creativity, willingness to try new things |
| Conscientiousness | -1 to 1 | Organization, discipline, goal-orientation |
| Extraversion | -1 to 1 | Social energy, assertiveness, talkativeness |
| Agreeableness | -1 to 1 | Cooperation, trust, empathy |
| Neuroticism | -1 to 1 | Emotional volatility, anxiety, stress response |

**Risk Level: LOW** — Well-researched, easy to infer from journal content.

---

### Dimension 2: Secondary Traits (Big Five Facets - 30 traits)

Each Big Five trait has 6 facets from the [NEO-PI-R model](https://ipip.ori.org/newNEO_FacetsTable.htm).

#### Openness Facets
| Facet | Description | Detection Method |
|-------|-------------|------------------|
| O1: Fantasy | Vivid imagination, daydreaming | Mentions of imagining, dreaming, "what if" |
| O2: Aesthetics | Appreciation of art, beauty | Mentions of art, music, nature beauty |
| O3: Feelings | Awareness of inner emotions | Emotional vocabulary depth |
| O4: Actions | Willingness to try new activities | Mentions of trying new things |
| O5: Ideas | Intellectual curiosity | Questions asked, topics explored |
| O6: Values | Readiness to re-examine values | Challenging own beliefs |

#### Conscientiousness Facets
| Facet | Description | Detection Method |
|-------|-------------|------------------|
| C1: Competence | Belief in own capability | Self-efficacy statements |
| C2: Order | Organization, tidiness | Mentions of planning, organizing |
| C3: Dutifulness | Adherence to obligations | Following through on commitments |
| C4: Achievement Striving | Drive to succeed | Goal mentions, ambition |
| C5: Self-Discipline | Task persistence | Completing difficult tasks |
| C6: Deliberation | Thinking before acting | Mentions of weighing options |

#### Extraversion Facets
| Facet | Description | Detection Method |
|-------|-------------|------------------|
| E1: Warmth | Affection toward others | Positive mentions of people |
| E2: Gregariousness | Preference for company | Social activity mentions |
| E3: Assertiveness | Social dominance | Taking charge, leading |
| E4: Activity | Pace of life | Busy-ness, energy level |
| E5: Excitement Seeking | Need for stimulation | Thrill-seeking mentions |
| E6: Positive Emotions | Tendency to feel joy | Positive emotion frequency |

#### Agreeableness Facets
| Facet | Description | Detection Method |
|-------|-------------|------------------|
| A1: Trust | Belief in others' honesty | Trust vs suspicion mentions |
| A2: Straightforwardness | Frankness, sincerity | Direct vs indirect communication |
| A3: Altruism | Active concern for others | Helping behavior mentions |
| A4: Compliance | Response to conflict | Yielding vs fighting |
| A5: Modesty | Humble self-presentation | Self-aggrandizing vs modest |
| A6: Tender-Mindedness | Sympathy for others | Empathy expressions |

#### Neuroticism Facets
| Facet | Description | Detection Method |
|-------|-------------|------------------|
| N1: Anxiety | Worry, nervousness | Anxiety-related words |
| N2: Angry Hostility | Tendency toward anger | Anger expressions |
| N3: Depression | Sadness, hopelessness | Depressive language |
| N4: Self-Consciousness | Social anxiety | Embarrassment, shame mentions |
| N5: Impulsiveness | Acting without thinking | Impulsive behavior mentions |
| N6: Vulnerability | Stress susceptibility | Overwhelm expressions |

**Risk Level: MEDIUM** — More nuanced, may require multiple entries to detect accurately.

---

### Dimension 3: Values (10 traits)

Based on [Schwartz's Theory of Basic Human Values](https://en.wikipedia.org/wiki/Theory_of_basic_human_values).

| Value | Description | Detection Method |
|-------|-------------|------------------|
| Self-Direction | Independence, freedom, creativity | Autonomy mentions |
| Stimulation | Excitement, novelty, challenge | Adventure seeking |
| Hedonism | Pleasure, enjoyment | Fun, pleasure mentions |
| Achievement | Success, competence, ambition | Goal/success talk |
| Power | Status, control, dominance | Control/influence mentions |
| Security | Safety, stability, order | Safety concerns |
| Conformity | Following rules, meeting expectations | Rule-following |
| Tradition | Respect for customs, culture | Tradition mentions |
| Benevolence | Caring for close others | Helping loved ones |
| Universalism | Tolerance, social justice, environment | Broader concern for humanity |

**Risk Level: MEDIUM** — Values emerge over time, need sufficient entries.

---

### Dimension 4: Attachment Style (4 types + 4 dimensions)

Based on [Attachment Theory](https://en.wikipedia.org/wiki/Attachment_in_adults).

#### Primary Types
| Type | Description | Detection Method |
|------|-------------|------------------|
| Secure | Comfortable with intimacy and independence | Balanced relationship talk |
| Anxious-Preoccupied | Craves closeness, fears abandonment | Worry about relationships |
| Dismissive-Avoidant | Values independence, minimizes intimacy | Emotional distance |
| Fearful-Avoidant | Wants closeness but fears it | Contradictory relationship patterns |

#### Dimensional Scores
| Dimension | Scale | Description |
|-----------|-------|-------------|
| Anxiety | 0 to 1 | Fear of abandonment/rejection |
| Avoidance | 0 to 1 | Discomfort with closeness |
| Security | 0 to 1 | Comfort with intimacy |
| Dependence | 0 to 1 | Need for partner validation |

**Risk Level: HIGH** — Very personal, requires relationship content to infer accurately.

⚠️ **Bug Risk:** Users who don't journal about relationships will have incomplete data.

---

### Dimension 5: Love Languages (5 traits)

Based on [Gary Chapman's 5 Love Languages](https://en.wikipedia.org/wiki/The_Five_Love_Languages).

| Language | Description | Detection Method |
|----------|-------------|------------------|
| Words of Affirmation | Values verbal appreciation | Compliments given/wanted |
| Quality Time | Values undivided attention | Time together mentions |
| Receiving Gifts | Values thoughtful gifts | Gift mentions |
| Acts of Service | Values helpful actions | Service given/received |
| Physical Touch | Values physical affection | Touch/affection mentions |

**Risk Level: HIGH** — Requires romantic relationship content.

⚠️ **Bug Risk:** Single users or those who don't discuss relationships will have no data.

---

### Dimension 6: Love Attitudes (6 traits)

Based on Lee's Love Styles (Colors of Love).

| Style | Description | Detection Method |
|-------|-------------|------------------|
| Eros | Passionate, romantic love | Passion/chemistry mentions |
| Ludus | Playful, game-playing love | Casual dating mentions |
| Storge | Friendship-based love | Best friend partner mentions |
| Pragma | Practical, logical love | Compatibility focus |
| Mania | Obsessive, possessive love | Jealousy, obsession mentions |
| Agape | Selfless, unconditional love | Self-sacrifice for partner |

**Risk Level: HIGH** — Requires romantic content.

---

### Dimension 7: Conflict Style (5 traits)

Based on [Thomas-Kilmann Conflict Model](https://kilmanndiagnostics.com/overview-thomas-kilmann-conflict-mode-instrument-tki/).

| Style | Assertiveness | Cooperativeness | Description |
|-------|---------------|-----------------|-------------|
| Competing | High | Low | Win at all costs |
| Collaborating | High | High | Find win-win solution |
| Compromising | Medium | Medium | Meet in the middle |
| Avoiding | Low | Low | Sidestep conflict |
| Accommodating | Low | High | Yield to others |

**Risk Level: MEDIUM** — Requires conflict situations to be mentioned.

---

### Dimension 8: Communication Style (5 traits)

| Dimension | Scale | Description |
|-----------|-------|-------------|
| Directness | -1 to 1 | Direct ↔ Indirect |
| Analyticalness | -1 to 1 | Analytical ↔ Emotional |
| Verbosity | -1 to 1 | Concise ↔ Verbose |
| Formality | -1 to 1 | Casual ↔ Formal |
| Assertiveness | -1 to 1 | Accommodating ↔ Assertive |

**Risk Level: LOW** — Can be inferred from writing style itself.

---

### Dimension 9: Cognitive Style (6 traits)

| Trait | Scale | Description |
|-------|-------|-------------|
| Thinking vs Feeling | -1 to 1 | Logic vs emotion driven decisions |
| Sensing vs Intuition | -1 to 1 | Concrete vs abstract thinking |
| Judging vs Perceiving | -1 to 1 | Structured vs flexible approach |
| Detail-Oriented | 0 to 1 | Focus on specifics |
| Big-Picture | 0 to 1 | Focus on overall patterns |
| Risk Tolerance | 0 to 1 | Comfort with uncertainty |

**Risk Level: LOW** — Inferable from how they describe situations.

---

### Dimension 10: Interests (12 categories)

| Interest | Description | Detection Method |
|----------|-------------|------------------|
| Arts & Culture | Art, music, theater | Topic mentions |
| Science & Technology | Tech, science, innovation | Topic mentions |
| Nature & Outdoors | Hiking, nature, environment | Topic mentions |
| Sports & Fitness | Exercise, sports, health | Topic mentions |
| Social & Community | Volunteering, community | Topic mentions |
| Business & Finance | Money, investing, career | Topic mentions |
| Politics & Current Events | News, politics, social issues | Topic mentions |
| Spirituality & Religion | Faith, meaning, philosophy | Topic mentions |
| Family & Home | Domestic life, parenting | Topic mentions |
| Travel & Adventure | Exploration, new places | Topic mentions |
| Food & Cooking | Cuisine, dining | Topic mentions |
| Entertainment & Media | Movies, TV, gaming | Topic mentions |

**Risk Level: LOW** — Easy to detect from content.

---

### Dimension 11: Coping Patterns (8 traits)

| Pattern | Description | Detection Method |
|---------|-------------|------------------|
| Problem-Focused | Takes action to fix issues | Action planning mentions |
| Emotion-Focused | Processes feelings first | Emotional processing |
| Avoidant | Delays dealing with problems | Procrastination mentions |
| Social Support | Reaches out to others | Seeking help mentions |
| Cognitive Reframe | Changes perspective | Reframing language |
| Physical Outlet | Exercise, movement | Physical coping |
| Creative Expression | Art, writing, music | Creative coping |
| Substance/Escape | Unhealthy coping | Escape behaviors |

**Risk Level: MEDIUM** — Requires stress situations to be mentioned.

---

### Dimension 12: Emotional Patterns (6 traits)

| Trait | Scale | Description |
|-------|-------|-------------|
| Baseline Mood | -1 to 1 | Typical emotional state |
| Emotional Range | 0 to 1 | Variability in emotions |
| Recovery Speed | 0 to 1 | How quickly they bounce back |
| Emotional Awareness | 0 to 1 | Ability to identify feelings |
| Emotional Expression | 0 to 1 | Tendency to express emotions |
| Emotional Regulation | 0 to 1 | Ability to manage emotions |

**Risk Level: LOW** — Directly observable from journal sentiment.

---

### Dimension 13: Life Focus Areas (8 traits)

| Area | Weight (0-1) | Description |
|------|--------------|-------------|
| Career/Work | 0-1 | How much they talk about work |
| Relationships | 0-1 | Romantic and close relationships |
| Family | 0-1 | Family of origin, children |
| Friendships | 0-1 | Platonic relationships |
| Health/Fitness | 0-1 | Physical and mental wellness |
| Personal Growth | 0-1 | Self-improvement, learning |
| Finances | 0-1 | Money, security |
| Leisure/Hobbies | 0-1 | Fun, relaxation |

**Risk Level: LOW** — Easy to calculate from topic frequency.

---

### Dimension 14: Strengths (24 traits)

Based on VIA Character Strengths.

| Strength | Category | Description |
|----------|----------|-------------|
| Creativity | Wisdom | Original thinking |
| Curiosity | Wisdom | Interest in the world |
| Judgment | Wisdom | Critical thinking |
| Love of Learning | Wisdom | Mastering new skills |
| Perspective | Wisdom | Providing wise counsel |
| Bravery | Courage | Facing fears |
| Perseverance | Courage | Finishing what you start |
| Honesty | Courage | Being authentic |
| Zest | Courage | Approaching life with energy |
| Love | Humanity | Valuing close relationships |
| Kindness | Humanity | Doing favors for others |
| Social Intelligence | Humanity | Awareness of others' feelings |
| Teamwork | Justice | Working well in groups |
| Fairness | Justice | Treating people equally |
| Leadership | Justice | Organizing group activities |
| Forgiveness | Temperance | Letting go of grudges |
| Humility | Temperance | Not seeking the spotlight |
| Prudence | Temperance | Being careful |
| Self-Regulation | Temperance | Controlling impulses |
| Appreciation of Beauty | Transcendence | Noticing excellence |
| Gratitude | Transcendence | Being thankful |
| Hope | Transcendence | Expecting the best |
| Humor | Transcendence | Liking to laugh |
| Spirituality | Transcendence | Having purpose |

**Risk Level: MEDIUM** — Requires varied situations to detect.

---

### Dimension 15: Lifestyle (10 traits)

| Trait | Scale | Description |
|-------|-------|-------------|
| Morning vs Night Person | -1 to 1 | Chronotype |
| Introvert vs Extrovert Energy | -1 to 1 | How they recharge |
| Planner vs Spontaneous | -1 to 1 | Structure preference |
| Minimalist vs Maximalist | -1 to 1 | Stuff preference |
| Homebody vs Explorer | -1 to 1 | Location preference |
| Solo vs Social Activities | -1 to 1 | Activity preference |
| Health Conscious | 0 to 1 | Diet/exercise focus |
| Tech Savvy | 0 to 1 | Technology comfort |
| Environmentally Conscious | 0 to 1 | Eco-awareness |
| Work-Life Balance | 0 to 1 | Boundary setting |

**Risk Level: LOW** — Inferable from daily life mentions.

---

## Total Trait Count

| Dimension | Trait Count |
|-----------|-------------|
| Primary Traits (Big Five) | 5 |
| Secondary Traits (Facets) | 30 |
| Values | 10 |
| Attachment Style | 8 |
| Love Languages | 5 |
| Love Attitudes | 6 |
| Conflict Style | 5 |
| Communication Style | 5 |
| Cognitive Style | 6 |
| Interests | 12 |
| Coping Patterns | 8 |
| Emotional Patterns | 6 |
| Life Focus Areas | 8 |
| Strengths | 24 |
| Lifestyle | 10 |
| **TOTAL** | **148 core traits** |

*Note: With sub-facets, combinations, and derived scores, this can expand to 200+*

---

## Risk Assessment & Bug Prevention

### HIGH RISK Traits (Likely Bugs)

| Dimension | Risk | Mitigation |
|-----------|------|------------|
| **Attachment Style** | Requires relationship content | Show "Not enough data" if <5 relationship entries |
| **Love Languages** | Requires romantic content | Only show for users with relationship entries |
| **Love Attitudes** | Requires romantic content | Only show for users with relationship entries |
| **Sexual Attitudes** | Very personal, rare in journals | SKIP for MVP — too risky |
| **Political Ideology** | Controversial, hard to infer | SKIP for MVP — too risky |

### MEDIUM RISK Traits

| Dimension | Risk | Mitigation |
|-----------|------|------------|
| **Secondary Traits (30 facets)** | Needs varied content | Require 20+ entries before showing |
| **Values** | Emerges slowly | Require 15+ entries |
| **Conflict Style** | Needs conflict mentions | Show "Unknown" if no conflict entries |
| **Coping Patterns** | Needs stress mentions | Show "Unknown" if no stress entries |
| **Strengths** | Needs varied situations | Require 25+ entries |

### LOW RISK Traits

| Dimension | Why Low Risk |
|-----------|--------------|
| **Primary Traits (Big Five)** | Well-researched, broad signals |
| **Communication Style** | Inferable from writing itself |
| **Cognitive Style** | Observable from reasoning |
| **Interests** | Easy topic detection |
| **Emotional Patterns** | Direct from sentiment |
| **Life Focus Areas** | Simple frequency counting |
| **Lifestyle** | Observable from content |

---

## Confidence System

Every trait has a confidence score based on data availability:

```typescript
interface TraitScore {
  value: number;           // The actual score (-1 to 1 or 0 to 1)
  confidence: number;      // 0-1 confidence in the score
  signal_count: number;    // Number of entries with signals
  last_updated: Date;
  status: 'insufficient' | 'low' | 'medium' | 'high';
}

function calculateConfidence(signalCount: number, dimension: string): number {
  const thresholds = {
    primary_traits: { min: 5, full: 20 },
    secondary_traits: { min: 10, full: 40 },
    values: { min: 8, full: 30 },
    attachment: { min: 5, full: 15 },
    love_languages: { min: 3, full: 10 },
    // ... etc
  };

  const t = thresholds[dimension];
  if (signalCount < t.min) return 0;
  return Math.min((signalCount - t.min) / (t.full - t.min), 1);
}
```

### UI Display Rules

| Confidence | Display |
|------------|---------|
| 0 (insufficient) | "Not enough data yet" — hide trait |
| 0.01-0.33 (low) | Show with "Early estimate" badge |
| 0.34-0.66 (medium) | Show with "Building confidence" badge |
| 0.67-1.0 (high) | Show normally |

---

## Database Schema

```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE personality_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) UNIQUE,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 1: PRIMARY TRAITS (Big Five) - 5 traits
  -- ═══════════════════════════════════════════════════════════

  openness DECIMAL(4,3),
  openness_confidence DECIMAL(3,2) DEFAULT 0,
  conscientiousness DECIMAL(4,3),
  conscientiousness_confidence DECIMAL(3,2) DEFAULT 0,
  extraversion DECIMAL(4,3),
  extraversion_confidence DECIMAL(3,2) DEFAULT 0,
  agreeableness DECIMAL(4,3),
  agreeableness_confidence DECIMAL(3,2) DEFAULT 0,
  neuroticism DECIMAL(4,3),
  neuroticism_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 2: SECONDARY TRAITS (Facets) - 30 traits
  -- Stored as JSONB for flexibility
  -- ═══════════════════════════════════════════════════════════

  facets JSONB DEFAULT '{
    "openness": {
      "fantasy": null, "aesthetics": null, "feelings": null,
      "actions": null, "ideas": null, "values": null
    },
    "conscientiousness": {
      "competence": null, "order": null, "dutifulness": null,
      "achievement_striving": null, "self_discipline": null, "deliberation": null
    },
    "extraversion": {
      "warmth": null, "gregariousness": null, "assertiveness": null,
      "activity": null, "excitement_seeking": null, "positive_emotions": null
    },
    "agreeableness": {
      "trust": null, "straightforwardness": null, "altruism": null,
      "compliance": null, "modesty": null, "tender_mindedness": null
    },
    "neuroticism": {
      "anxiety": null, "angry_hostility": null, "depression": null,
      "self_consciousness": null, "impulsiveness": null, "vulnerability": null
    }
  }',

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 3: VALUES (Schwartz) - 10 traits
  -- ═══════════════════════════════════════════════════════════

  values_profile JSONB DEFAULT '{
    "self_direction": null, "stimulation": null, "hedonism": null,
    "achievement": null, "power": null, "security": null,
    "conformity": null, "tradition": null, "benevolence": null,
    "universalism": null
  }',
  values_ranked TEXT[] DEFAULT '{}',

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 4: ATTACHMENT STYLE - 4 types + 4 dimensions
  -- ═══════════════════════════════════════════════════════════

  attachment_type TEXT CHECK (attachment_type IN (
    'secure', 'anxious', 'avoidant', 'fearful', 'unknown'
  )) DEFAULT 'unknown',
  attachment_anxiety DECIMAL(3,2),
  attachment_avoidance DECIMAL(3,2),
  attachment_security DECIMAL(3,2),
  attachment_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 5: LOVE LANGUAGES - 5 traits
  -- ═══════════════════════════════════════════════════════════

  love_languages JSONB DEFAULT '{
    "words_of_affirmation": null, "quality_time": null,
    "receiving_gifts": null, "acts_of_service": null,
    "physical_touch": null
  }',
  love_languages_ranked TEXT[] DEFAULT '{}',
  love_languages_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 6: LOVE ATTITUDES - 6 traits
  -- ═══════════════════════════════════════════════════════════

  love_attitudes JSONB DEFAULT '{
    "eros": null, "ludus": null, "storge": null,
    "pragma": null, "mania": null, "agape": null
  }',
  love_attitudes_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 7: CONFLICT STYLE - 5 traits
  -- ═══════════════════════════════════════════════════════════

  conflict_style JSONB DEFAULT '{
    "competing": null, "collaborating": null, "compromising": null,
    "avoiding": null, "accommodating": null
  }',
  conflict_style_primary TEXT,
  conflict_style_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 8: COMMUNICATION STYLE - 5 traits
  -- ═══════════════════════════════════════════════════════════

  communication_directness DECIMAL(4,3),
  communication_analyticalness DECIMAL(4,3),
  communication_verbosity DECIMAL(4,3),
  communication_formality DECIMAL(4,3),
  communication_assertiveness DECIMAL(4,3),
  communication_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 9: COGNITIVE STYLE - 6 traits
  -- ═══════════════════════════════════════════════════════════

  cognitive_style JSONB DEFAULT '{
    "thinking_feeling": null, "sensing_intuition": null,
    "judging_perceiving": null, "detail_oriented": null,
    "big_picture": null, "risk_tolerance": null
  }',
  cognitive_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 10: INTERESTS - 12 categories
  -- ═══════════════════════════════════════════════════════════

  interests JSONB DEFAULT '{
    "arts_culture": 0, "science_technology": 0, "nature_outdoors": 0,
    "sports_fitness": 0, "social_community": 0, "business_finance": 0,
    "politics_current_events": 0, "spirituality_religion": 0,
    "family_home": 0, "travel_adventure": 0, "food_cooking": 0,
    "entertainment_media": 0
  }',
  interests_top TEXT[] DEFAULT '{}',

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 11: COPING PATTERNS - 8 traits
  -- ═══════════════════════════════════════════════════════════

  coping_patterns JSONB DEFAULT '{
    "problem_focused": null, "emotion_focused": null, "avoidant": null,
    "social_support": null, "cognitive_reframe": null, "physical_outlet": null,
    "creative_expression": null, "escape": null
  }',
  coping_patterns_ranked TEXT[] DEFAULT '{}',
  coping_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 12: EMOTIONAL PATTERNS - 6 traits
  -- ═══════════════════════════════════════════════════════════

  emotional_baseline DECIMAL(4,3),
  emotional_range DECIMAL(3,2),
  emotional_recovery DECIMAL(3,2),
  emotional_awareness DECIMAL(3,2),
  emotional_expression DECIMAL(3,2),
  emotional_regulation DECIMAL(3,2),
  emotional_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 13: LIFE FOCUS AREAS - 8 traits
  -- ═══════════════════════════════════════════════════════════

  life_focus JSONB DEFAULT '{
    "career": 0, "relationships": 0, "family": 0, "friendships": 0,
    "health": 0, "personal_growth": 0, "finances": 0, "leisure": 0
  }',
  life_focus_primary TEXT,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 14: STRENGTHS (VIA) - 24 traits
  -- ═══════════════════════════════════════════════════════════

  strengths JSONB DEFAULT '{
    "creativity": null, "curiosity": null, "judgment": null,
    "love_of_learning": null, "perspective": null, "bravery": null,
    "perseverance": null, "honesty": null, "zest": null,
    "love": null, "kindness": null, "social_intelligence": null,
    "teamwork": null, "fairness": null, "leadership": null,
    "forgiveness": null, "humility": null, "prudence": null,
    "self_regulation": null, "appreciation_of_beauty": null,
    "gratitude": null, "hope": null, "humor": null, "spirituality": null
  }',
  strengths_top TEXT[] DEFAULT '{}',
  strengths_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- DIMENSION 15: LIFESTYLE - 10 traits
  -- ═══════════════════════════════════════════════════════════

  lifestyle JSONB DEFAULT '{
    "chronotype": null, "energy_source": null, "structure_preference": null,
    "stuff_preference": null, "location_preference": null,
    "activity_preference": null, "health_conscious": null,
    "tech_savvy": null, "eco_conscious": null, "work_life_balance": null
  }',
  lifestyle_confidence DECIMAL(3,2) DEFAULT 0,

  -- ═══════════════════════════════════════════════════════════
  -- VECTOR EMBEDDINGS (for similarity matching)
  -- ═══════════════════════════════════════════════════════════

  -- Full structured vector (all numeric traits combined)
  structured_vector vector(100),

  -- Semantic embedding of personality summary
  semantic_embedding vector(1536),

  -- Values-only embedding for value-based matching
  values_embedding vector(1536),

  -- ═══════════════════════════════════════════════════════════
  -- METADATA
  -- ═══════════════════════════════════════════════════════════

  entries_analyzed INTEGER DEFAULT 0,
  overall_confidence DECIMAL(3,2) DEFAULT 0,
  is_discoverable BOOLEAN DEFAULT false,
  comparison_visibility TEXT DEFAULT 'private',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for similarity search
CREATE INDEX idx_personality_structured ON personality_profiles
  USING hnsw (structured_vector vector_cosine_ops);

CREATE INDEX idx_personality_semantic ON personality_profiles
  USING hnsw (semantic_embedding vector_cosine_ops);

CREATE INDEX idx_personality_values ON personality_profiles
  USING hnsw (values_embedding vector_cosine_ops);

-- Index for discoverable users
CREATE INDEX idx_personality_discoverable ON personality_profiles(is_discoverable)
  WHERE is_discoverable = true;
```

---

## Extraction Prompt

```typescript
const personalityExtractionPrompt = `Analyze this journal entry for personality signals.

ENTRY:
{transcription}

Return JSON with ONLY traits you have CLEAR evidence for. Use null for anything uncertain.

{
  "primary_traits": {
    "openness": { "direction": "high|low", "confidence": 0.0-1.0, "evidence": "quote" },
    // ... only include traits with clear signals
  },
  "values_expressed": ["achievement", "benevolence"],
  "attachment_signals": {
    "type": "secure|anxious|avoidant|fearful",
    "evidence": "quote"
  },
  "conflict_style": "collaborating",
  "coping_patterns": ["problem_focused", "social_support"],
  "emotional_state": {
    "mood": 0.5,
    "intensity": 0.7
  },
  "topics": ["work", "relationships"],
  "communication_style": {
    "directness": 0.8,
    "analyticalness": 0.3
  },
  "strengths_displayed": ["perseverance", "kindness"]
}

RULES:
- Only include traits with clear evidence
- Use null for uncertain traits
- Provide brief evidence quotes
- Don't over-infer
- One entry = one data point, not a full picture`;
```

---

## MVP Scope vs Full Scope

### MVP (Ship First)

| Include | Skip |
|---------|------|
| ✅ Primary Traits (Big Five) | ❌ Secondary Traits (30 facets) |
| ✅ Values (top 5 only) | ❌ Full 10 values |
| ✅ Communication Style | ❌ Cognitive Style |
| ✅ Emotional Patterns | ❌ Attachment Style |
| ✅ Life Focus Areas | ❌ Love Languages |
| ✅ Interests | ❌ Love Attitudes |
| ✅ Coping Patterns | ❌ Strengths (24) |
| ✅ Lifestyle | ❌ Conflict Style |

**MVP = ~50 traits** → Expand to 148+ later

### Why This MVP Scope?

1. **Low-risk traits first** — Communication, interests, lifestyle are easy to detect
2. **Avoid relationship-dependent traits** — Attachment, love languages need specific content
3. **Build confidence** — Get accuracy right before expanding
4. **User trust** — Don't show uncertain data

---

## Files to Create

| Action | File | Purpose |
|--------|------|---------|
| CREATE | `supabase/migrations/20260120_personality_profiles.sql` | Full schema |
| CREATE | `supabase/functions/analyze-personality/index.ts` | Per-entry extraction |
| CREATE | `supabase/functions/aggregate-personality/index.ts` | Build full profile |
| CREATE | `supabase/functions/find-similar-users/index.ts` | Similarity search |
| CREATE | `supabase/functions/compare-users/index.ts` | Trait-by-trait comparison |
| CREATE | `app/personality-profile.tsx` | Full profile display |
| CREATE | `app/personality-compare.tsx` | Comparison UI |
| CREATE | `app/find-matches.tsx` | User discovery |
| CREATE | `components/TraitBar.tsx` | Trait visualization |
| CREATE | `components/PersonalityRadar.tsx` | Radar chart |
| CREATE | `components/ConfidenceBadge.tsx` | Confidence indicator |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Trait accuracy (user validation) | >75% |
| Users viewing their profile | >60% |
| Users opting into matching | >25% |
| Comparison engagement | >40% compare with someone |

---

## Summary

This system provides:

- ✅ **148 core traits** across 15 dimensions
- ✅ **Confidence scoring** to prevent showing uncertain data
- ✅ **Risk mitigation** for relationship-dependent traits
- ✅ **MVP-first approach** starting with low-risk traits
- ✅ **pgvector matching** for similarity search
- ✅ **Privacy controls** for opt-in discovery

**Sources:**
- [NEO-PI-R / Big Five Facets](https://en.wikipedia.org/wiki/Revised_NEO_Personality_Inventory)
- [Schwartz Values Theory](https://en.wikipedia.org/wiki/Theory_of_basic_human_values)
- [Attachment Theory](https://en.wikipedia.org/wiki/Attachment_in_adults)
- [5 Love Languages](https://en.wikipedia.org/wiki/The_Five_Love_Languages)
- [Thomas-Kilmann Conflict Model](https://kilmanndiagnostics.com/overview-thomas-kilmann-conflict-mode-instrument-tki/)
- [Dimensional App](https://www.dimensional.me/)
