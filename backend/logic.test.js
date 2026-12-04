import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, roadmap, extract, feedback } from "./logic.js";
const p = { skills: ["HTML"], weak: ["React"] },
  j = { title: "Developer", skills: ["HTML", "React", "Node.js"] };
test("coverage and roadmap", () => {
  assert.equal(analyze(p, j).score, 50);
  assert.equal(roadmap(p, j).length, 5);
});
test("literal keyword matching", () =>
  assert.deepEqual(extract("React and Node.js", ["React", "Node.js", "Java"]), [
    "React",
    "Node.js",
  ]));
test("feedback", () => assert.equal(feedback(""), "Enter an answer first."));
