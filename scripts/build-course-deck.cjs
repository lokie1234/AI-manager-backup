// Build a storyboard course (course-content/<dir>/storyboard.json + renderer.tsx.txt) into Section<N>.js.
// Usage: node scripts/build-course-deck.cjs ai-for-managers
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const vm = require('node:vm');
const ts = require('typescript');
const dir = process.argv[2];
if (!/^[a-z0-9-]+$/.test(dir || '') || dir === 'web-app-development') throw new Error('Usage: build-course-deck.cjs <course-dir> (Web Dev uses build-web-app-course.cjs)');
const root = path.resolve('course-content', dir);
const course = JSON.parse(fs.readFileSync(path.join(root, 'storyboard.json'), 'utf8'));
const renderer = fs.readFileSync(path.join(root, 'renderer.tsx.txt'), 'utf8');
const bindings = JSON.parse(fs.readFileSync('course-content/sources.json', 'utf8'));
const assets = { 'Course Inter': 'data:font/woff2;base64,' + fs.readFileSync('course-content/web-app-development/fonts/Inter-Variable.woff2').toString('base64') };
const skillsDir = path.join(root, 'skills');
for (const file of fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir) : []) {
  if (file.endsWith('.skill')) assets['skill:' + file.slice(0, -6)] = 'data:application/zip;base64,' + fs.readFileSync(path.join(skillsDir, file)).toString('base64');
}
const imagesDir = path.join(root, 'images');
for (const file of fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir) : []) {
  const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }[path.extname(file).toLowerCase()];
  if (type) assets['img:' + file] = `data:${type};base64,` + fs.readFileSync(path.join(imagesDir, file)).toString('base64');
}
const filesDir = path.join(root, 'files');
for (const file of fs.existsSync(filesDir) ? fs.readdirSync(filesDir) : []) {
  if (file.endsWith('.xlsx')) assets['file:' + file] = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + fs.readFileSync(path.join(filesDir, file)).toString('base64');
}
const manifest = {};
for (const filter of [...new Set(course.slides.map(s => s.section))].sort()) {
  const name = `Section${filter}.js`, rel = `course-content/${dir}/${name}`;
  const binding = bindings.find(item => item.path === rel);
  if (!binding) throw Error('Missing verified course/section binding for ' + rel);
  const slides = course.slides.filter(s => s.section === filter);
  const used = new Set(['Course Inter', ...slides.filter(s => s.download && !s.download.pending).flatMap(s => ['skill:' + s.download.skill, ...(s.download.demo ? ['skill:' + s.download.demo.skill] : [])]), ...slides.flatMap(s => (s.shots || []).map(shot => 'img:' + shot.img)), ...slides.filter(s => s.table?.download).map(s => 'file:' + s.table.download)]);
  for (const key of used) if (!assets[key]) throw Error('Missing asset ' + key);
  const sectionAssets = Object.fromEntries([...used].map(key => [key, assets[key]]));
  const source = renderer.replace('// __COURSE_DATA__', () => `const course: { title: string; summary: string; slides: SlideData[] } = ${JSON.stringify({ title: course.title, summary: course.summary, slides }, null, 2)};\nconst assets: Record<string,string> = ${JSON.stringify(sectionAssets)};`);
  const result = ts.transpileModule(source, { fileName: 'section.tsx', reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, jsxFactory: 'h', jsxFragmentFactory: 'Fragment', esModuleInterop: true } });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) throw Error(ts.flattenDiagnosticMessageText(errors[0].messageText, ' '));
  // A hand-supplied bundle (Section<N>.base.js.txt) keeps its slides after the storyboard slides.
  const basePath = path.join(root, `Section${filter}.base.js.txt`);
  const base = fs.existsSync(basePath) ? fs.readFileSync(basePath, 'utf8') : null;
  const baseModule = { exports: {} };
  if (base) vm.runInNewContext(base, { module: baseModule, exports: baseModule.exports });
  const baseSlides = base ? baseModule.exports.default.length : 0;
  // A base bundle may mark its own slides (1-based, relative to the bundle) as live answer boards.
  const baseBoards = Object.entries(base && baseModule.exports.answerBoards || {});
  // ...and one slide as the course-scoped showcase board: { slide, text }.
  const baseShowcase = base && baseModule.exports.showcase;
  const wrap = code => `(()=>{const module={exports:{}},exports=module.exports;\n${code}\nreturn module.exports.default})()`;
  const output = base ? `module.exports={default:[...${wrap(result.outputText)},...${wrap(base)}]};\n` : result.outputText;
  fs.writeFileSync(path.join(root, name), output);
  manifest[binding.sectionId] = {
    courseId: binding.courseId, path: binding.path,
    revision: createHash('sha256').update(output).digest('hex'),
    bytes: Buffer.byteLength(output),
    teachingSlides: slides.length + baseSlides,
    learnerSlides: slides.filter(slide => !slide.adminOnly).length + baseSlides,
    preservesBusinessTemplate: true,
    // 'answer-board' slides are replaced in the app by the live class answer wall.
    nativeSlides: Object.fromEntries(['teaching', 'learner'].map(role => { const shown = slides.filter(s => role === 'teaching' || !s.adminOnly); return [role, Object.fromEntries([...shown.flatMap((s, i) => s.visual === 'answer-board' ? [[String(i + 1), 'answers']] : []), ...baseBoards.map(([n]) => [String(shown.length + Number(n)), 'answers']), ...(baseShowcase ? [[String(shown.length + baseShowcase.slide), 'showcase']] : [])])]; })),
    answerBoards: Object.fromEntries([...slides.flatMap((s, i) => s.visual === 'answer-board' ? [[String(i + 1), { question: s.title, hint: s.message, ...s.board }]] : []), ...baseBoards.map(([n, board]) => [String(slides.length + Number(n)), board])]),
    ...(baseShowcase ? { showcaseText: baseShowcase.text } : {}),
  };
  console.log(name, slides.length + baseSlides, 'slides', Buffer.byteLength(output), 'bytes');
}
// Sections with no storyboard slides are hand-supplied JS: keep their slide counts, refresh the hash.
const previous = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
for (const binding of bindings.filter(item => item.path.startsWith(`course-content/${dir}/`) && !manifest[item.sectionId] && previous[item.sectionId])) {
  const source = fs.readFileSync(binding.path);
  manifest[binding.sectionId] = { ...previous[binding.sectionId], revision: createHash('sha256').update(source).digest('hex'), bytes: source.length };
}
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
