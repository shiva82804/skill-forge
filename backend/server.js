import "dotenv/config";
import express from "express";
import cors from "cors";
import pg from "pg";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  analyze,
  key,
  roadmap,
  extract,
  questions,
  feedback,
  resource,
} from "./logic.js";
const {
  DATABASE_URL,
  JWT_SECRET,
  FRONTEND_ORIGIN = "http://localhost:5173",
  PORT = 4000,
} = process.env;
if (!DATABASE_URL || !JWT_SECRET || JWT_SECRET.length < 32)
  throw Error("Set DATABASE_URL and JWT_SECRET (32+ characters)");
const db = new pg.Pool({ connectionString: DATABASE_URL });
const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json({ limit: "100kb" }));
const wrap = (f) => (req, res, next) =>
  Promise.resolve(f(req, res)).catch(next);
const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const token = (u) =>
  jwt.sign({ sub: String(u.id) }, JWT_SECRET, { expiresIn: "8h" });
const emailOf = (b) =>
  String(b.email || "")
    .trim()
    .toLowerCase();
app.get(
  "/api/health",
  wrap(async (req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  }),
);
app.post(
  "/api/register",
  wrap(async (req, res) => {
    const email = emailOf(req.body),
      password = req.body.password,
      name = String(req.body.name || "").trim();
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      !name ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw fail("Valid name, email and password (8–72 bytes) required");
    const hash = await bcrypt.hash(password, 12);
    const u = (
      await db.query(
        "INSERT INTO users(email,password_hash,name) VALUES($1,$2,$3) RETURNING id,name,email",
        [email, hash, name],
      )
    ).rows[0];
    res.status(201).json({ token: token(u), user: u });
  }),
);
app.post(
  "/api/login",
  wrap(async (req, res) => {
    const u = (
      await db.query("SELECT * FROM users WHERE email=$1", [emailOf(req.body)])
    ).rows[0];
    if (
      !u ||
      typeof req.body.password !== "string" ||
      !(await bcrypt.compare(req.body.password, u.password_hash))
    )
      throw fail("Invalid email or password", 401);
    res.json({
      token: token(u),
      user: { id: u.id, name: u.name, email: u.email },
    });
  }),
);
app.use("/api", (req, res, next) => {
  try {
    req.uid = jwt.verify(
      (req.headers.authorization || "").replace(/^Bearer /, ""),
      JWT_SECRET,
    ).sub;
    next();
  } catch {
    res.status(401).json({ error: "Please sign in" });
  }
});
const jobs = async () =>
  (await db.query("SELECT data FROM jobs ORDER BY id")).rows.map((r) => r.data);
const profile = async (id) =>
  (await db.query("SELECT data FROM profiles WHERE user_id=$1", [id])).rows[0]
    ?.data || {};
const strings = (a) =>
  Array.isArray(a)
    ? [
        ...new Set(
          a
            .filter((x) => typeof x === "string")
            .map((x) => x.trim().slice(0, 100))
            .filter(Boolean),
        ),
      ].slice(0, 100)
    : [];
app.get(
  "/api/profile",
  wrap(async (req, res) => res.json(await profile(req.uid))),
);
app.put(
  "/api/profile",
  wrap(async (req, res) => {
    const p = {};
    for (const k of [
      "name",
      "education",
      "experience",
      "projects",
      "certifications",
    ])
      p[k] = String(req.body[k] || "").slice(0, 3000);
    p.skills = strings(req.body.skills);
    p.weak = strings(req.body.weak);
    await db.query(
      "INSERT INTO profiles(user_id,data) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET data=EXCLUDED.data",
      [req.uid, p],
    );
    res.json(p);
  }),
);
app.get(
  "/api/jobs",
  wrap(async (req, res) => {
    const p = await profile(req.uid);
    res.json(
      (await jobs())
        .map((j) => ({ ...j, ...analyze(p, j), skills: j.skills }))
        .sort((a, b) => b.score - a.score),
    );
  }),
);
app.post(
  "/api/extract",
  wrap(async (req, res) =>
    res.json({
      skills: extract(String(req.body.text || ""), [
        ...new Set(
          (await jobs())
            .flatMap((j) => j.skills)
            .concat(["Communication", "Teamwork", "Problem solving"]),
        ),
      ]),
    }),
  ),
);
app.post(
  "/api/plan",
  wrap(async (req, res) => {
    const j = req.body.job;
    if (!j || typeof j.title !== "string" || !Array.isArray(j.skills))
      throw fail("Select a job");
    j.skills = strings(j.skills);
    if (!j.skills.length) throw fail("At least one required skill is needed");
    const p = await profile(req.uid),
      a = analyze(p, j),
      k = key(j),
      tasks = roadmap(p, j),
      done = (
        await db.query(
          "SELECT task FROM progress WHERE user_id=$1 AND roadmap_key=$2",
          [req.uid, k],
        )
      ).rows.map((r) => r.task);
    res.json({
      ...a,
      key: k,
      tasks,
      done,
      progress: Math.round(
        (tasks.filter((t) => done.includes(t.name)).length / tasks.length) *
          100,
      ),
      resources: a.gaps.map((name) => ({ name, url: resource(name) })),
      questions: {
        Technical: questions(j, "Technical"),
        HR: questions(j, "HR"),
        Behavioral: questions(j, "Behavioral"),
      },
    });
  }),
);
app.put(
  "/api/progress",
  wrap(async (req, res) => {
    const { key, task, done } = req.body;
    if (
      typeof key !== "string" ||
      typeof task !== "string" ||
      key.length > 12000 ||
      task.length > 200 ||
      typeof done !== "boolean"
    )
      throw fail("Invalid task");
    if (done)
      await db.query(
        "INSERT INTO progress VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        [req.uid, key, task],
      );
    else
      await db.query(
        "DELETE FROM progress WHERE user_id=$1 AND roadmap_key=$2 AND task=$3",
        [req.uid, key, task],
      );
    res.json({ ok: true });
  }),
);
app.post("/api/feedback", (req, res) =>
  res.json({ feedback: feedback(String(req.body.answer || "")) }),
);
app.get(
  "/api/applications",
  wrap(async (req, res) =>
    res.json(
      (
        await db.query(
          "SELECT a.job_id,a.status,j.data AS job FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.user_id=$1",
          [req.uid],
        )
      ).rows,
    ),
  ),
);
app.put(
  "/api/applications/:id",
  wrap(async (req, res) => {
    const s = req.body.status;
    if (
      ![
        "Saved",
        "Applied",
        "Interview",
        "Rejected",
        "Selected",
        "Offer",
      ].includes(s)
    )
      throw fail("Invalid status");
    await db.query(
      "INSERT INTO applications VALUES($1,$2,$3) ON CONFLICT(user_id,job_id) DO UPDATE SET status=EXCLUDED.status",
      [req.uid, req.params.id, s],
    );
    res.json({ ok: true });
  }),
);
app.delete(
  "/api/applications/:id",
  wrap(async (req, res) => {
    await db.query("DELETE FROM applications WHERE user_id=$1 AND job_id=$2", [
      req.uid,
      req.params.id,
    ]);
    res.json({ ok: true });
  }),
);
app.get(
  "/api/market",
  wrap(async (req, res) => {
    const js = await jobs(),
      counts = {};
    for (const j of js)
      for (const s of j.skills) counts[s] = (counts[s] || 0) + 1;
    res.json({
      total: js.length,
      skills: Object.entries(counts).sort((a, b) => b[1] - a[1]),
    });
  }),
);
app.use((err, req, res, next) => {
  if (err.code === "23505")
    return res.status(409).json({ error: "Email already registered" });
  if (!err.status) console.error(err.message);
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Server error" });
});
app.listen(PORT, () => console.log(`SkillForge API on ${PORT}`));
