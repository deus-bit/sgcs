ALTER TABLE routine_days ADD UNIQUE (routine_id, id);
ALTER TABLE routine_exercises ADD UNIQUE (day_id, id);

CREATE TABLE workout_sessions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gym_id bigint NOT NULL,
  member_id bigint NOT NULL,
  routine_id bigint NOT NULL,
  day_id bigint NOT NULL,
  trained_on date NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  UNIQUE (gym_id, member_id, day_id, trained_on),
  UNIQUE (day_id, id),
  FOREIGN KEY (gym_id, member_id) REFERENCES users(gym_id, id),
  FOREIGN KEY (gym_id, routine_id) REFERENCES routines(gym_id, id),
  FOREIGN KEY (routine_id, day_id) REFERENCES routine_days(routine_id, id)
);

CREATE INDEX workout_sessions_history_idx
  ON workout_sessions(gym_id, member_id, trained_on DESC, id DESC);

CREATE TABLE workout_sets (
  session_id bigint NOT NULL,
  day_id bigint NOT NULL,
  exercise_id bigint NOT NULL,
  position integer NOT NULL CHECK (position BETWEEN 1 AND 40),
  reps integer NOT NULL CHECK (reps BETWEEN 1 AND 100),
  weight_kg numeric(6, 2) CHECK (weight_kg BETWEEN 0 AND 999.99),
  PRIMARY KEY (session_id, exercise_id, position),
  FOREIGN KEY (day_id, session_id) REFERENCES workout_sessions(day_id, id) ON DELETE CASCADE,
  FOREIGN KEY (day_id, exercise_id) REFERENCES routine_exercises(day_id, id)
);
