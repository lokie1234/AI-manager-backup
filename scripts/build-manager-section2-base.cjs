// Bundle the original interactive Applied Agentic AI Section 1 slides (React components, CSS Modules,
// React DOM, embedded assets) into course-content/ai-for-managers/Section2.base.js.txt.
// Then run `node scripts/build-course-deck.cjs ai-for-managers`, which appends these slides after the storyboard.
// Adapted from the offline exporter of commit ecfc8f9 (scripts/generate-builtin-tsx.cjs).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
const offline = path.join(root, 'scripts/offline');
const out = path.join(root, 'course-content/ai-for-managers/Section2.base.js.txt');
const mime = {'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.pdf':'application/pdf','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.zip':'application/zip','.txt':'text/plain;charset=utf-8','.md':'text/plain;charset=utf-8'};
const embeddedFile = file => `data:${mime[path.extname(file).toLowerCase()] || 'application/octet-stream'};base64,${fs.readFileSync(file).toString('base64')}`;
const publicFile = value => {
  const file = path.resolve(root, 'public', '.' + value);
  if (!file.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(file)) throw Error('Missing offline asset: ' + value);
  return file;
};
const importPath = file => JSON.stringify(path.join(offline, file).replaceAll('\\', '/'));
// Slide 2 of this bundle is replaced in the app by a live class answer board (the original idea form needs the Section 1 server).
// Text changes for this course only; the Section 1 components themselves stay unchanged.
const rewrites = {
  'SectionOneNativeSlide.tsx': [
    ['<Flow items={["Gemini", "Google Sheets",', '<Flow items={[<>Tạo code với AI<br/><small style={{fontSize: 11, fontWeight: 600}}>(Claude, GPT, Gemini, ...)</small></>, "Google Sheets",'],
    ['<Shell title="Ví dụ Prompt" eyebrow="PROMPT THỰC HÀNH"', '<Shell title="Tổng hợp các nhu cầu thành prompt cho&nbsp;AI" eyebrow="PROMPT THỰC HÀNH"'],
    ['<Shell title="Tạo các file theo đúng hướng dẫn của Gemini"', '<Shell title="Tạo các file theo đúng hướng dẫn của&nbsp;AI"'],
    // Card 02 of the apply-idea slide copies this prompt.
    ['const PROMPT_LINES = [', 'export const PROMPT_LINES = ['],
  ],
  'SectionOneHtmlSlide.tsx': [
    ['https://script.google.com/macros/s/AKfycbz43PTfDZrLjIPF9ozsvOxfHdsvyWie2wD7984Fwtbz1xS-Q0a33J94loSFjcAltLGd/exec', 'https://script.google.com/macros/s/AKfycbxol5QQsTXzZ6AeJG7th_ukdQTJ4dIGSiinQZN9r0KUk9js4b33qMS357SRP0W3JWOB/exec'],
    ['import styles from "./SectionOneHtmlSlide.module.css";', 'import styles from "./SectionOneHtmlSlide.module.css";\nimport { PROMPT_LINES } from "./SectionOneNativeSlide";'],
    ['function ApplyIdeaSlide() {', 'function ApplyIdeaSlide() {\n  const [promptCopied, setPromptCopied] = useState(false);\n  const copyPrompt = () => navigator.clipboard.writeText(PROMPT_LINES.join("\\n")).then(() => { setPromptCopied(true); window.setTimeout(() => setPromptCopied(false), 1600); }, () => setPromptCopied(false));'],
    ['            </div>\n          </article>\n        ))}\n      </div>\n\n      <div className={styles.applyIdeaFooter}>', '            </div>\n            {step.num === "02" && (\n              <button type="button" data-interactive="true" onClick={copyPrompt} style={{ alignSelf: "flex-start", marginTop: 10, padding: "7px 12px", border: 0, borderRadius: 9, background: "var(--navy-900)", color: "#fff", fontSize: 11.5, fontWeight: 800, whiteSpace: "nowrap", cursor: "pointer" }}>\n                {promptCopied ? "✓ Đã sao chép" : "⧉ Sao chép prompt"}\n              </button>\n            )}\n          </article>\n        ))}\n      </div>\n\n      <div className={styles.applyIdeaFooter}>'],
    ['<h1>Tự áp dụng với Idea ban đầu của bạn</h1>', '<h1>Tự thực hành làm 1 web app&nbsp;khác</h1>'],
    ['title: "Lấy lại Idea ban đầu",', 'title: "Chọn 1 web app khác",'],
    ['desc: "Sử dụng bài toán bạn đã chọn ở đầu buổi (Xin nghỉ phép, Đặt xe, Báo cáo sự cố, Quản lý tài sản...) làm yêu cầu đầu vào.",', 'desc: "Ví dụ: App Đánh giá thử việc, Báo cáo kết quả, Quản lý chấm công, Báo cáo sự cố, ...",'],
    ['{ label: "Đầu vào", value: "Ý tưởng kinh doanh cá nhân" }', '{ label: "Đầu vào", value: "Nhu cầu thực tế của đơn vị" }'],
    ['badge: "CHUẨN HÓA VỚI AI",', 'badge: "CHỈNH SỬA PROMPT MẪU",'],
    ['title: "Prompt chuẩn + Design DNA",', 'title: "Sửa prompt mẫu cho bài toán mới",'],
    ['desc: "Mô tả 5 yếu tố cốt lõi (Mục tiêu, User, Dữ liệu, Quy trình, Báo cáo) và đính kèm file design-dna.txt để Gemini sinh UI chuẩn EIU.",', 'desc: "Dùng lại prompt mẫu, thay 5 yếu tố (Mục tiêu, User, Dữ liệu, Quy trình, Báo cáo) theo bài toán của bạn; yêu cầu AI tạo app Google Apps Script gồm 2 file.",'],
    ['{ label: "Prompt", value: "Cấu trúc 5 thành phần chuẩn" }', '{ label: "Prompt", value: "Prompt mẫu" }'],
    ['{ label: "Giao diện", value: "Tải & đính kèm design-dna.txt" }', '{ label: "Đầu ra", value: "2 file: Code.gs và Index.html" }'],
    ['Vận dụng toàn bộ quy trình AI và Design DNA vừa học', 'Vận dụng toàn bộ quy trình AI vừa học'],
    ['<strong>Prompt mẫu gửi Gemini</strong>', '<strong>Prompt mẫu gửi AI</strong>'],
    // Course kicker on the apply-idea and realtime-dashboard slides.
    ['<span>THỰC HÀNH TỰ DO</span>\n          <i>EIU · APPLIED AGENTIC AI</i>', '<span>THỰC HÀNH TỰ DO</span>\n          <i>EIU · AI FOR MANAGERS</i>'],
    ['<span>DEMO MỞ RỘNG</span>\n          <i>EIU · APPLIED AGENTIC AI</i>', '<span>DEMO MỞ RỘNG</span>\n          <i>EIU · AI FOR MANAGERS</i>'],
  ],
};
// Slide 19 of this bundle is the course-scoped showcase board.
const showcase = { slide: 19, text: { title: 'Bảng chia sẻ app đã hoàn thành', message: 'Sau khi hoàn thiện Web App, lấy URL kết thúc bằng /exec và đưa bài làm của bạn lên bảng chia sẻ chung!', placeholder: 'https://script.google.com/macros/s/.../exec' } };
const board = { question: 'Nếu được dùng AI để tự động hóa một quy trình, bạn muốn AI làm việc gì?', hint: 'Gửi ý tưởng ngắn từ thiết bị của bạn; cả lớp cùng thấy trên bảng.', key: 'y-tuong-ai' };

(async () => {
  const emergencyName = fs.readFileSync(path.join(root, 'app/api/emergency-download/route.ts'), 'utf8').match(/config:\s*\{\s*source:\s*["']([a-zA-Z0-9_.-]+)["']/)?.[1];
  if (!emergencyName) throw Error('Cannot resolve the original Emergency download');
  const result = await esbuild.build({
    stdin: {
      // Admin-view slides 4, 5, 7, 11-17, 25, 27, 29-33, 40-43 of Applied Agentic AI Section 1 (slide 15 redrawn as CodeWithAi; quiz 43 played locally).
      contents: `
        import Native from './components/section1/SectionOneNativeSlide';
        import Html from './components/section1/SectionOneHtmlSlide';
        import CodeWithAi from ${importPath('CodeWithAi')};
        import SectionOneQuiz from ${importPath('SectionOneQuiz')};
        import {createOfflineSlides} from ${importPath('runtime')};
        const native = page => () => <Native page={page} scale={1}/>;
        export default createOfflineSlides([
          () => <Html kind="leave-demo" scale={1} isAdmin={false}/>,
          () => <div style={{width:960,height:540,display:'grid',placeItems:'center',padding:60,textAlign:'center',background:'#f7f4ed',color:'#17324a',fontSize:34,fontWeight:700}}>${board.question}</div>,
          ...[5, 9, 11, 12, 13].map(native),
          () => <CodeWithAi/>,
          ...[15, 16, 24, 26, 28, 29, 30, 31, 32].map(native),
          () => <Html kind="apply-idea" scale={1} isAdmin={false}/>,
          () => <div style={{width:960,height:540,display:'grid',placeItems:'center',background:'#f7f4ed',color:'#17324a',fontSize:34,fontWeight:700}}>${showcase.text.title}</div>,
          () => <Html kind="realtime-dashboard" scale={1} isAdmin={false}/>,
          () => <SectionOneQuiz/>,
        ]);`,
      resolveDir: root, sourcefile: 'offline-entry.tsx', loader: 'tsx',
    },
    absWorkingDir: root, bundle: true, write: false, outdir: 'out',
    platform: 'browser', format: 'cjs', target: 'es2020', minify: true,
    jsx: 'automatic', define: {'process.env.NODE_ENV': '"production"'}, legalComments: 'eof',
    plugins: [{name: 'offline-assets', setup(build) {
      build.onResolve({filter: /^next\/image$/}, () => ({path: path.join(offline, 'Image.tsx')}));
      build.onResolve({filter: /^@\/lib\/slideStorage$/}, () => ({path: path.join(offline, 'slideStorage.ts')}));
      build.onResolve({filter: /^eiu:emergency$/}, () => ({path: 'emergency', namespace: 'embedded'}));
      build.onLoad({filter: /.*/, namespace: 'embedded'}, () => ({contents: `export default ${JSON.stringify({bytes: fs.readFileSync(path.join(root, 'assets/emergency', emergencyName)).toString('base64'), mime: mime[path.extname(emergencyName)] || 'application/octet-stream'})}`, loader: 'js'}));
      build.onLoad({filter: /\.(tsx?|css)$/}, args => {
        if (args.path.includes(path.sep + 'node_modules' + path.sep) || args.path.startsWith(offline + path.sep)) return;
        if (args.path.endsWith('.css')) {
          const contents = fs.readFileSync(args.path, 'utf8').replace(/url\(\s*['"]?(\/[^)'"\s]+)['"]?\s*\)/g, (_, url) => `url("${embeddedFile(publicFile(url))}")`);
          return {contents, loader: args.path.endsWith('.module.css') ? 'local-css' : 'css', resolveDir: path.dirname(args.path)};
        }
        let source = fs.readFileSync(args.path, 'utf8');
        for (const [from, to] of rewrites[path.basename(args.path)] || []) {
          if (source.split(from).length !== 2) throw Error('Rewrite must match once: ' + from);
          source = source.replace(from, () => to);
        }
        const isHtml = args.path.endsWith('SectionOneHtmlSlide.tsx');
        let needsCopy = false, needsFetch = false, needsForm = false;
        source = source.replace(/(?:window\.)?navigator\.clipboard\.writeText/g, () => { needsCopy = true; return 'offlineCopy'; });
        if (args.path.endsWith('SlideTwentyEightEmergency.tsx')) {
          source = source.replace(/\bfetch\(/g, 'offlineEmergencyFetch(').replaceAll('/api/emergency-download', 'eiu:emergency'); needsFetch = true;
        }
        source = source.replace(/href="(\/downloads\/[^"]+)" download(?=\s|>)/g, (_, url) => `href="${url}" download="${path.basename(url)}"`);
        const parsed = ts.createSourceFile(args.path, source, ts.ScriptTarget.Latest, true);
        const transformed = ts.transform(parsed, [context => {
          const visit = node => {
            // Lesson frames omit allow-forms: dispatch local demo submissions in JavaScript.
            if (ts.isJsxOpeningElement(node) && node.tagName.getText(parsed) === 'form') {
              needsForm = true;
              return ts.factory.updateJsxOpeningElement(node, ts.factory.createIdentifier('OfflineForm'), node.typeArguments, ts.visitEachChild(node.attributes, visit, context));
            }
            if (ts.isJsxClosingElement(node) && node.tagName.getText(parsed) === 'form') return ts.factory.updateJsxClosingElement(node, ts.factory.createIdentifier('OfflineForm'));
            // Server-backed idea form/results stay out of the bundle.
            if (isHtml && ts.isFunctionDeclaration(node) && ['SlideFour', 'IdeaResults'].includes(node.name?.text)) return undefined;
            if (isHtml && ts.isJsxExpression(node) && /kind === "(?:slide4|idea-results)"/.test(node.getText(parsed))) return undefined;
            if (isHtml && ts.isImportDeclaration(node) && ['@/lib/db/browser', '@/lib/liveRefresh'].includes(node.moduleSpecifier.text)) return undefined;
            if (ts.isStringLiteral(node) && /^\/(?:branding|downloads|images|slides|fonts|templates)\//.test(node.text)) return ts.factory.createStringLiteral(embeddedFile(publicFile(node.text)));
            return ts.visitEachChild(node, visit, context);
          };
          return node => ts.visitNode(node, visit);
        }]);
        let contents = ts.createPrinter().printFile(transformed.transformed[0]); transformed.dispose();
        const helpers = [needsCopy ? 'offlineCopy' : null, needsFetch ? 'offlineEmergencyFetch' : null].filter(Boolean);
        if (helpers.length) contents = `import {${helpers.join(',')}} from ${importPath('browser')};\n` + contents;
        if (needsForm) contents = `import OfflineForm from ${importPath('Form')};\n` + contents;
        return {contents, loader: args.path.endsWith('.tsx') ? 'tsx' : 'ts', resolveDir: path.dirname(args.path)};
      });
    }}],
  });
  const js = result.outputFiles.find(file => file.path.endsWith('.js')).text;
  const css = result.outputFiles.find(file => file.path.endsWith('.css'))?.text || '';
  const license = fs.readFileSync(path.join(path.dirname(require.resolve('react/package.json')), 'LICENSE'), 'utf8');
  const body = `// AI for Managers Section 2: interactive slides from Applied Agentic AI Section 1. Generated by scripts/build-manager-section2-base.cjs.\n/* Bundled React / React DOM license:\n${license}*/\nconst offlineCss=${JSON.stringify(css)};\n${js}\nconst offlineFactories=module.exports.default;\nmodule.exports={default:offlineFactories.map(factory=>()=>factory(offlineCss)),answerBoards:{"2":${JSON.stringify(board)}},showcase:${JSON.stringify(showcase)}};\nexports.default=module.exports.default;\n`;
  const check = {module: {exports: {}}}; check.exports = check.module.exports;
  vm.runInNewContext(body, check);
  if (check.module.exports.default.length !== 21) throw Error('Expected 21 slides, got ' + check.module.exports.default.length);
  fs.writeFileSync(out, body);
  console.log(`Section2.base.js.txt: 21 slides, ${Buffer.byteLength(body)} bytes`);
})().catch(error => { console.error(error); process.exitCode = 1; });
