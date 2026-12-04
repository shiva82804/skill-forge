export const status = (p, s) =>
  (p.skills || []).some((x) => x.toLowerCase() === s.toLowerCase())
    ? "Available"
    : (p.weak || []).some((x) => x.toLowerCase() === s.toLowerCase())
      ? "Needs improvement"
      : "Missing";
export function analyze(p, j) {
  const skills = j.skills.map((skill) => ({ skill, status: status(p, skill) }));
  return {
    skills,
    score: Math.round(
      (100 *
        skills.reduce(
          (n, x) =>
            n +
            (x.status === "Available"
              ? 1
              : x.status === "Needs improvement"
                ? 0.5
                : 0),
          0,
        )) /
        Math.max(1, skills.length),
    ),
    gaps: skills.filter((x) => x.status !== "Available").map((x) => x.skill),
  };
}
export const key = (j) => JSON.stringify([j.title, j.skills]);
const links = {
  React: "https://react.dev/learn",
  "Node.js": "https://nodejs.org/en/learn",
  Python: "https://docs.python.org/3/tutorial/",
  SQL: "https://www.postgresql.org/docs/current/tutorial.html",
  HTML: "https://developer.mozilla.org/en-US/docs/Web/HTML",
  CSS: "https://developer.mozilla.org/en-US/docs/Web/CSS",
  JavaScript: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
  Git: "https://git-scm.com/doc",
  MongoDB: "https://www.mongodb.com/docs/",
  Docker: "https://docs.docker.com/",
  Pandas: "https://pandas.pydata.org/docs/",
  "Power BI": "https://learn.microsoft.com/en-us/power-bi/",
  "Express.js": "https://expressjs.com/",
  TypeScript: "https://www.typescriptlang.org/docs/",
  FastAPI: "https://fastapi.tiangolo.com/",
  PyTorch: "https://pytorch.org/tutorials/",
  "Scikit-learn": "https://scikit-learn.org/stable/",
};
export const resource = (s) =>
  Object.hasOwn(links, s) ? links[s] : "https://www.freecodecamp.org/learn/";
export function roadmap(p, j) {
  return [
    ...analyze(p, j).gaps.map((name) => ({
      name,
      desc: `Study ${name} fundamentals, practice and build a small project.`,
    })),
    { name: "Portfolio project", desc: "Build a project for the target role." },
    {
      name: "Interview preparation",
      desc: "Practice technical, HR and behavioral questions.",
    },
    { name: "Job preparation", desc: "Update resume and portfolio." },
  ].map((t, i) => ({ ...t, week: i + 1, url: resource(t.name) }));
}
export function extract(text, skills) {
  return skills.filter((s) =>
    new RegExp(
      "(^|[^a-z0-9])" +
        s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "(?=$|[^a-z0-9])",
      "i",
    ).test(text),
  );
}
export function questions(j, type) {
  return type === "Technical"
    ? j.skills.map((s) => `Explain ${s} and describe a practical use case.`)
    : type === "HR"
      ? [
          "Tell me about yourself.",
          "Why this role?",
          "What are your strengths?",
        ]
      : [
          "Describe a challenging project.",
          "Describe a conflict you resolved.",
          "How do you handle deadlines?",
        ];
}
export function feedback(a) {
  return !a.trim()
    ? "Enter an answer first."
    : a.trim().split(/\s+/).length < 25
      ? "Add details and a specific example."
      : "Good length. Review accuracy and explain the outcome. Rule-based feedback only.";
}
