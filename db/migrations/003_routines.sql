CREATE TABLE routines (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gym_id bigint NOT NULL REFERENCES gyms(id),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  UNIQUE (gym_id, id)
);

CREATE UNIQUE INDEX routines_gym_name_key ON routines(gym_id, lower(name));

CREATE TABLE routine_days (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  routine_id bigint NOT NULL REFERENCES routines(id),
  position integer NOT NULL CHECK (position BETWEEN 1 AND 7),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 60),
  UNIQUE (routine_id, position)
);

CREATE TABLE routine_exercises (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  day_id bigint NOT NULL REFERENCES routine_days(id),
  position integer NOT NULL CHECK (position BETWEEN 1 AND 12),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  sets integer NOT NULL CHECK (sets BETWEEN 1 AND 20),
  reps integer NOT NULL CHECK (reps BETWEEN 1 AND 100),
  rest_seconds integer NOT NULL CHECK (rest_seconds BETWEEN 0 AND 900),
  UNIQUE (day_id, position)
);

CREATE TABLE routine_assignments (
  gym_id bigint NOT NULL,
  member_id bigint NOT NULL,
  routine_id bigint NOT NULL,
  assigned_by bigint NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (gym_id, member_id),
  FOREIGN KEY (gym_id, member_id) REFERENCES users(gym_id, id),
  FOREIGN KEY (gym_id, assigned_by) REFERENCES users(gym_id, id),
  FOREIGN KEY (gym_id, routine_id) REFERENCES routines(gym_id, id)
);

CREATE INDEX routine_assignments_routine_idx ON routine_assignments(gym_id, routine_id);
