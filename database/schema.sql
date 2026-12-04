CREATE TABLE IF NOT EXISTS users (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email text UNIQUE NOT NULL, password_hash text NOT NULL, name text NOT NULL);
CREATE TABLE IF NOT EXISTS profiles (user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data jsonb NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS jobs (id integer PRIMARY KEY, data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS progress (user_id bigint REFERENCES users(id) ON DELETE CASCADE, roadmap_key text, task text, PRIMARY KEY(user_id,roadmap_key,task));
CREATE TABLE IF NOT EXISTS applications (user_id bigint REFERENCES users(id) ON DELETE CASCADE, job_id integer REFERENCES jobs(id), status text NOT NULL CHECK(status IN ('Saved','Applied','Interview','Rejected','Selected','Offer')), PRIMARY KEY(user_id,job_id));
