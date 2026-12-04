# Database module

PostgreSQL. Run schema.sql then seed.sql in the skillforge database. Five tables: users (hashed credentials), profiles (JSONB skill profile), jobs (fictional job JSONB), progress (user/roadmap/task), applications (user/job/status). Foreign keys enforce ownership relationships; backend scopes queries to authenticated user. Never commit credentials or real user data. Test by registering two demo users and checking that progress and saved jobs are isolated.
