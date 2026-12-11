import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import ts from "typescript";
import { Window } from "happy-dom";

const require = createRequire(import.meta.url);
function load(file, dependencies = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  vm.runInNewContext(code, { exports, require: name => dependencies[name] ?? require(name), console });
  return exports;
}
const COURSE_ID = "5f0c2a91-7b3e-4d8a-9c61-2e4b8f1d7a30";
const manifest = JSON.parse(fs.readFileSync("course-content/ai-for-managers/manifest.json", "utf8"));
const sources = JSON.parse(fs.readFileSync("course-content/sources.json", "utf8"));
const storyboard = JSON.parse(fs.readFileSync("course-content/ai-for-managers/storyboard.json", "utf8"));

test("AI for Managers sections are bound, built from the storyboard and render every slide", () => {
  const metadata = load("lib/compiledSectionMetadata.ts");
  const documents = load("lib/tsxDocument.ts");
  const migration = fs.readFileSync("db/migrations/202611300001_ai_for_managers_course.sql", "utf8");
  assert.equal(Object.keys(manifest).length, 2);
  for (const [sectionId, entry] of Object.entries(manifest)) {
    assert.ok(sources.some(s => s.courseId === COURSE_ID && s.sectionId === sectionId && s.path === entry.path));
    assert.ok(migration.includes(sectionId));
    assert.equal(metadata.getCompiledSectionMetadata(sectionId)?.path, entry.path);
    const source = fs.readFileSync(entry.path, "utf8");
    assert.equal(createHash("sha256").update(source).digest("hex"), entry.revision);
    const section = Number(entry.path.match(/Section(\d)\.js$/)[1]);
    const storyboardSlides = storyboard.slides.filter(s => s.section === section).length;
    const base = entry.path.replace(/\.js$/, ".base.js.txt"); // Section 2 appends a hand-supplied bundle
    if (!fs.existsSync(base)) assert.equal(entry.teachingSlides, storyboardSlides);
    const window = new Window(), messages = [];
    vm.runInNewContext(documents.createTsxDocument(source, null, "", "", "count", true).match(/<script>([\s\S]*?)<\/script>/)[1],
      { document: window.document, Node: window.Node, parent: { postMessage: message => messages.push(message) } });
    assert.equal(messages[0].slides, entry.teachingSlides);
  }
});

test("every download slide ships its skill file", () => {
  for (const slide of storyboard.slides.filter(s => s.download)) {
    const entry = Object.values(manifest).find(e => e.path.endsWith(`Section${slide.section}.js`));
    const skill = fs.readFileSync(`course-content/ai-for-managers/skills/${slide.download.skill}.skill`).toString("base64");
    assert.ok(fs.readFileSync(entry.path, "utf8").includes(skill), slide.download.skill);
  }
  assert.ok(storyboard.slides.some(s => s.download?.skill === "morning-brief-vn"));
});
