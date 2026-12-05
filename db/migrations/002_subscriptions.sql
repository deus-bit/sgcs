ALTER TABLE users ADD CONSTRAINT users_gym_id_id_key UNIQUE (gym_id, id);

CREATE TABLE plans (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gym_id bigint NOT NULL REFERENCES gyms(id),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  duration_days integer NOT NULL CHECK (duration_days BETWEEN 1 AND 730),
  price numeric(9, 2) NOT NULL CHECK (price >= 0 AND price <= 9999999.99),
  UNIQUE (gym_id, id)
);

CREATE UNIQUE INDEX plans_gym_name_key ON plans (gym_id, lower(name));

CREATE TABLE subscriptions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gym_id bigint NOT NULL,
  member_id bigint NOT NULL,
  plan_id bigint NOT NULL,
  registered_by bigint NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on >= starts_on),
  kind text NOT NULL CHECK (kind IN ('assignment', 'renewal')),
  registered_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (gym_id, member_id) REFERENCES users(gym_id, id),
  FOREIGN KEY (gym_id, plan_id) REFERENCES plans(gym_id, id),
  FOREIGN KEY (gym_id, registered_by) REFERENCES users(gym_id, id),
  UNIQUE (gym_id, member_id, starts_on)
);
