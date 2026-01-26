-- Function to update user engagement metrics on new entry
CREATE OR REPLACE FUNCTION update_user_engagement()
RETURNS TRIGGER AS $$
DECLARE
  v_last_entry_date DATE;
  v_current_streak INTEGER;
  v_total_entries INTEGER;
  v_longest_streak INTEGER;
BEGIN
  -- Get current profile data
  SELECT last_entry_date, current_streak, total_entries, longest_streak
  INTO v_last_entry_date, v_current_streak, v_total_entries, v_longest_streak
  FROM user_profiles
  WHERE user_id = NEW.user_id;

  -- If no profile exists, create one
  IF NOT FOUND THEN
    INSERT INTO user_profiles (user_id, total_entries, current_streak, longest_streak, last_entry_date)
    VALUES (NEW.user_id, 1, 1, 1, CURRENT_DATE)
    ON CONFLICT (user_id) DO UPDATE SET
      total_entries = 1,
      current_streak = 1,
      longest_streak = 1,
      last_entry_date = CURRENT_DATE;
    RETURN NEW;
  END IF;

  -- Calculate new streak
  IF v_last_entry_date = CURRENT_DATE THEN
    -- Same day, don't update streak (multiple entries same day)
    v_current_streak := COALESCE(v_current_streak, 1);
  ELSIF v_last_entry_date = CURRENT_DATE - INTERVAL '1 day' THEN
    -- Consecutive day, increment streak
    v_current_streak := COALESCE(v_current_streak, 0) + 1;
  ELSE
    -- Streak broken, reset to 1
    v_current_streak := 1;
  END IF;

  -- Update longest streak if needed
  v_longest_streak := GREATEST(COALESCE(v_longest_streak, 0), v_current_streak);

  -- Update profile
  UPDATE user_profiles
  SET
    total_entries = COALESCE(v_total_entries, 0) + 1,
    current_streak = v_current_streak,
    longest_streak = v_longest_streak,
    last_entry_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists (to allow re-running)
DROP TRIGGER IF EXISTS update_engagement_on_entry ON diary_entries;

-- Create trigger on diary_entries insert
CREATE TRIGGER update_engagement_on_entry
  AFTER INSERT ON diary_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_user_engagement();
