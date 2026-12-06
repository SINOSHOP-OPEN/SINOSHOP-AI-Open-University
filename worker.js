/**
 * SINOSHOP AI Open University — AI Teacher Worker  (v3.5)
 * Document-ID: SINOSHOP-AOU-AIT-006
 *
 * 术语口径（README V3，2026-12-05 裁定）：
 *  - MISS    = 检索层未命中。forward:"llm" 已转交模型，forward:"human" 转人工
 *  - BLOCKED = 事实断言层判定。本 Worker 只做检索层，永不返回 BLOCKED
 *
 * 三级路由（2026-12-06 原则）：
 *  A 级 · 知识库直答：r10 exactCoverage 命中 → 原文，0 token
 *  B 级 · 深度作答：未命中 → Workers AI，max_tokens 按质量分档
 *  C 级 · 无关拦截：平台闲聊 或（无领域词 且 分数 < MIN_SCORE）→ 固定文案，0 token
 *
 * 存证口径（2026-12-06 核实）：
 *  GitHub 副本 CRLF，官网副本 LF，MANIFEST 登记 LF 哈希。
 *  sha256        条目级哈希（LF 归一化）
 *  sha256_raw    条目级原始字节哈希
 *  file_sha256   整文件哈希（LF 归一化），与 MANIFEST 可比
 *
 * 端点：
 *  POST /api/ingest?start=1 | ?page=N | ?final=1
 *  POST /api/ask  { q, lang?, debug? }
 *  GET  /api/ask?q=...
 *  GET  /api/health
 *  GET  /api/widget.js
 */

const REPO = 'SINOSHOP-OPEN/SINOSHOP-AI-Open-University';
const BRANCH = 'main';

const KEY_INDEX = 'index:v1';
const KEY_MANIFEST = 'ingest:manifest';
const KEY_PART = 'ingest:part:';
const PAGE_SIZE = 20;

const ALLOWED = ['https://open.sinoshop.org','https://ou.sinoshop.org','https://sinoshop.org','https://www.sinoshop.org','https://open.sinoshop.com','https://ou.sinoshop.com','http://localhost:8080','http://127.0.0.1:8080'];

/* 2026-12-06 r12 裁定：recommend 字段已移除。
   原实现把 label='www.sinoshop.com' 与 url=live.xinmago.cn 绑在一起，
   而 www.sinoshop.com 指向修改已被取消 —— 标签与跳转不一致，
   等于从后门把已取消的指向加回来。
   若日后要恢复推荐入口，label 必须与 url 的 host 一致，不得分离。 */

const OFFTOPIC_REPLY = '您的提问无关悬浮隧道浮桥悬浮港海洋家园工程，请访问www.sinoshop.com 学习善乐生阳气能量养生知识，' + '激发生命本能，用真善美意识推动能量流转，展示个性光辉.';

const DOMAIN_TERMS = [
  '悬浮隧道','浮桥','悬浮港','海洋家园','海工','海洋工程','海洋交通','海洋新能源',
  '事实库','断言','存证','哈希','sha-256','证据三元组','能力雷达','沙盒','调度',
  '脱敏','分级','复现','核验','准入','报名','三阶','学堂','课程','agent','manifesto',
  'sinoshop','aou','faq','blocked','miss',
  '浮力','潜深','吃水','排水量','稳性','压载','载荷','疲劳','腐蚀','盐雾','防腐',
  '锚泊','系泊','缆绳','张力','动力定位','波浪','潮汐','海流','涡激','水动力',
  '结构','焊接','材料','寿命','强度','刚度','阻尼','共振',
  '救生舱','氢能源','制氢','储能','风电','光伏','海洋能','水下','潜水','rov',
  '传感器','仿真','有限元','cfd','隧道','沉管','悬浮','浮式','平台','港',
  'tunnel','floating','buoyancy','mooring','offshore','marine','subsea','hydro',
  'fatigue','corrosion','ballast','draft','payload','simulation','sandbox','assertion'
];

const RIGOR_TERMS = ['为什么','如何','怎么','是否','能否','依据','对比','区别','原理','机制','条件','边界','验证','证明','推导','计算','公式','假设','反例','权衡','why','how','compare','tradeoff','derive','prove','assume','boundary'];
const UNITS_RE = /(米|千米|公里|吨|节|MPa|kPa|kN|kg|m\/s|℃|%|Hz|kW|MW|小时|秒|年)/i;

/* 闲聊 / 质疑：拦，走 C0 */
const PLATFORM_CHATTER = [
  '你们是谁','你是谁','你们是做什么','你们做什么','你们是什么',
  '这个平台','本平台','该平台','平台靠谱','平台可信','平台怎么样','平台是什么',
  '这个项目','本项目','项目背景','项目介绍',
  '网站','官网','这个站','本网站'
];

/* 可答的平台问题：不拦，走 A/B */
const PLATFORM_ANSWERABLE = [
  '怎么报名','如何报名','报名方式','报名条件','准入','怎么参与','如何参与',
  '怎么贡献','如何贡献','提交pr','pull request',
  '开源协议','许可证','license','apache',
  '作者','团队','谁做的','谁维护','联系方式','联系你们',
  '学堂','课程','三阶','manifesto','宪章','宣言',
  'faq','常见问题','帮助文档','使用说明',
  '免责','法律责任','谁负责','担责'
];

const PLATFORM_SELF_EN = ['who are you'];

function isPlatformSelfQuestion(q) {
  const s = String(q).toLowerCase();
  for (const t of PLATFORM_CHATTER) { if (s.indexOf(t) >= 0) return true; }
  for (const t of PLATFORM_SELF_EN) {
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('\\b' + esc + '\\b', 'i').test(s)) return true;
  }
  return false;
}

function isPlatformAnswerable(q) {
  const s = String(q).toLowerCase();
  for (const t of PLATFORM_ANSWERABLE) { if (s.indexOf(t) >= 0) return true; }
  return false;
}

let CACHE = { built_at: null, index: null };

function corsHeaders(origin) {
  const o = ALLOWED.indexOf(origin) >= 0 ? origin : ALLOWED[0];
  return {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-Ingest-Token',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data, null, 2), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, corsHeaders(origin))
  });
}

function tokenize(text) {
  const s = String(text || '').toLowerCase();
  const out = [];
  const latin = s.match(/[a-z0-9][a-z0-9_.\-]{1,}/g);
  if (latin) { for (const w of latin) out.push(w); }
  const cjk = s.match(/[\u4e00-\u9fff]+/g);
  if (cjk) {
    for (const seg of cjk) {
      for (let i = 0; i < seg.length; i++) {
        out.push(seg[i]);
        if (i + 1 < seg.length) out.push(seg.substr(i, 2));
      }
    }
  }
  return out;
}

function normalizeLF(s) { return String(s).replace(/\r\n/g, '\n').replace(/\r/g, '\n'); }

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

function domainHits(q) {
  const s = String(q).toLowerCase();
  const hits = [];
  for (const t of DOMAIN_TERMS) { if (s.indexOf(t.toLowerCase()) >= 0) hits.push(t); }
  return hits;
}

function qualityScore(q, dHits) {
  let s = 0;
  const len = q.length;
  if (len >= 12) s += 1;
  if (len >= 30) s += 1;
  if (len >= 60) s += 1;
  let rigor = 0;
  for (const t of RIGOR_TERMS) if (q.toLowerCase().indexOf(t) >= 0) rigor++;
  s += Math.min(rigor, 3) * 2;
  if (/[0-9]/.test(q)) s += 1;
  if (UNITS_RE.test(q)) s += 2;
  if (/因为|所以|如果|假设|推导|计算|公式|反例/.test(q)) s += 2;
  if (dHits.length >= 2) s += 2;
  if (dHits.length >= 4) s += 1;
  return Math.min(s, 12);
}

function tokensForQuality(qs) {
  if (qs >= 8) return 1600;
  if (qs >= 4) return 900;
  return 400;
}

function chunkMarkdown(path, text) {
  const parts = text.split(/\n(?=#{1,3}\s)/);
  const out = [];
  let idx = 0;
  for (const p of parts) {
    const t = p.trim();
    if (!t) continue;
    const m = t.match(/^#{1,3}\s+(.*)/);
    const title = m ? m[1].trim() : path;
    const pieces = t.length > 1800 ? t.match(/[\s\S]{1,1800}/g) : [t];
    for (const piece of pieces) {
      out.push({ id: path + '#' + (idx++), path: path, title: title, text: piece, answer: null, is_entry: false });
    }
  }
  return out;
}

function looksLikeEntry(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  const hasQ = o.q || o.question || o.title || o.name || o.id;
  const hasA = o.a || o.answer || o.content || o.body || o.text || o.value;
  return !!(hasQ && hasA);
}

function scalarAnswer(o) {
  const cands = [o.a, o.answer, o.content, o.body, o.text, o.value];
  for (const c of cands) { if (typeof c === 'string' && c.length >= 20) return c; }
  let longest = null;
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'string' && v.length >= 20 && (!longest || v.length > longest.length)) longest = v;
  }
  return longest;
}

function normalizeQuestion(s) {
  return String(s || '').toLowerCase().replace(/[\s\u3000]+/g, '').replace(/[?？。．.!！,，、;；:："'“”‘’（）()【】\[\]《》<>]/g, '');
}

function makeEntryChunk(filePath, locator, obj, idx) {
  const title = obj.q || obj.question || obj.title || obj.name || obj.id || (filePath + ' #' + idx);
  const ans = scalarAnswer(obj);
  return {
    id: filePath + '#' + idx,
    path: filePath,
    locator: locator,
    title: String(title),
    ntitle: normalizeQuestion(title),
    text: JSON.stringify(obj, null, 1),
    answer: ans || null,
    is_entry: true
  };
}

/* ===== r10 基准逐字源码（worker_v3_3_q107.mjs:274-314）=====
   整段替换，不得改写。参数分档维度是「问句语言」，不是字符数：
     含汉字 → minLen 6 / minCov 0.6
     不含汉字 → minLen 8 / minCov 0.9
   三个前置 return 1 分支（相等 / 互为子串）保留，且下限为 6。 */
function lcsCjk(a, b) {
  let prev = new Array(b.length + 1).fill(0), best = 0;
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        cur[j] = prev[j - 1] + 1;
        if (cur[j] > best) best = cur[j];
      }
    }
    prev = cur;
  }
  return best;
}

function exactCoverage(chunk, nq) {
  if (!chunk || !chunk.ntitle || !nq) return 0;
  const nt = chunk.ntitle;
  if (nt === nq) return 1;
  if (nq.length >= 6 && nt.indexOf(nq) >= 0) return 1;
  if (nt.length >= 6 && nq.indexOf(nt) >= 0) return 1;
  const qCjk = /[\u4e00-\u9fff]/.test(nq);
  const tCjk = /[\u4e00-\u9fff]/.test(nt);
  if (qCjk !== tCjk) return 0;
  const L = lcsCjk(nq, nt);
  const short = Math.min(nq.length, nt.length);
  const minLen = qCjk ? 6 : 8;
  const minCov = qCjk ? 0.6 : 0.9;
  if (L >= minLen && L / short >= minCov) return L / short;
  return 0;
}

function isExactHit(chunk, nq) { return exactCoverage(chunk, nq) > 0; }
/* ===== r10 基准结束 ===== */

/* 自然问法变体：中文口语常把"X怎么Y"说成"X是怎么Y的"，
   lcsCjk 子串会被中间的"是/的"截断而漏命中。此处只在 A 级原问法
   未命中时补一轮变体匹配，且仅接受 cov===1 的完整命中，避免误命中。
   不改动 r10 基准的 lcsCjk / exactCoverage 一行。 */
function questionVariants(nq) {
  const out = [nq];
  let m = nq.match(/^(.*?)是怎么(.+?)的$/);
  if (m) { const v = m[1] + '怎么' + m[2]; if (out.indexOf(v) < 0) out.push(v); }
  m = nq.match(/^(.*?)是怎么(.+)$/);
  if (m) { const v = m[1] + '怎么' + m[2]; if (out.indexOf(v) < 0) out.push(v); }
  /* 定义类双向归一："什么是X" ↔ "X是什么"。库中定义条目两种语序都有
     （如"悬浮隧道是什么？"与"什么是证据三元组？"），用户反着问时 lcsCjk
     会被"是/什么"的位置差截断。仍只接受 cov===1，不误命中。 */
  m = nq.match(/^什么是(.+)$/);
  if (m) { const v = m[1] + '是什么'; if (out.indexOf(v) < 0) out.push(v); }
  m = nq.match(/^(.+)是什么$/);
  if (m) { const v = '什么是' + m[1]; if (out.indexOf(v) < 0) out.push(v); }
  return out;
}

/* 反问澄清（CLARIFY）——纯规则、零 token。
   场景：用户用枚举问法（有哪些/哪几种/什么类型），但检索命中的全是
   "怎么选/如何选择"这类选型条目，说明库里没有直接答案、但有强相关的
   可答问法。此时不烧 token 让模型猜、也不直接 MISS，而是把选择权交还
   用户：给出命中的可答问法供点击（点击后走 A 级命中，仍是 0 token）。
   触发条件刻意保守——只在「用户枚举 + top 无任何枚举型命中 + 有选型型
   命中」三者同时成立时介入；宁可漏报退化为原 MISS，不可误报。 */
const ENUM_RE = /(有哪些|哪几种|哪些|什么类型|什么种类|什么方式|什么形态|分类|都包括|包括哪些)/;
const ENUM_STRIP_RE = /(有哪些|哪几种|哪些|什么类型|什么种类|什么方式|什么形态|分类|都包括|包括哪些)/g;
const SELECT_RE = /(怎么选|如何选择|怎样选|选择依据|选型|哪种.*好|推荐)/;
/* 从枚举问法抽核心实体：去疑问尾巴与枚举词，如"跨海有哪些方式"→"跨海"。 */
function clarifyEntity(q) {
  let e = String(q).replace(/[？?]/g, '').replace(ENUM_STRIP_RE, '');
  e = e.replace(/^(请问|我想知道|关于)/, '').replace(/(的|啊|呢|呀|是什么)$/, '').trim();
  return e;
}
function clarifyEntityShort(e) {
  return e.replace(/(方式|形态|类型|种类|分类|清单)$/, '').trim();
}
/* top5 里是否已有真正回答枚举的条目（标题含核心实体 且 是枚举型）。
   注意字面误命中不算——"边界有哪些"不含"跨海"，不能算回答了枚举问法。 */
function hasEnumAnswer(entity, topChunks) {
  if (!entity) return false;
  return topChunks.some(function (c) {
    const t = String(c.title || '').replace(/^Q\d+\s*[｜|]\s*/, '').trim();
    return t.indexOf(entity) >= 0 && ENUM_RE.test(t);
  });
}
/* 全库找含核心实体 + 选型信号的可答问法（标题级判定，最多 3 条）。 */
function clarifyOptions(entity, chunks) {
  const keys = [entity, clarifyEntityShort(entity)].filter(function (e, i, a) { return e && e.length >= 2 && a.indexOf(e) === i; });
  const out = [];
  const seen = {};
  for (const k of keys) {
    for (const c of chunks) {
      const t = String(c.title || '').replace(/^Q\d+\s*[｜|]\s*/, '').trim();
      if (!t || !/[？?]$/.test(t)) continue;
      if (t.indexOf(k) < 0) continue;
      if (!SELECT_RE.test(t)) continue;
      if (seen[t]) continue;
      seen[t] = 1;
      out.push({ label: t, q: t });
      if (out.length >= 3) return out;
    }
  }
  return out;
}

/* 递归下钻：包装对象 → 找到真正的问答数组 → 逐条产出。
   旧实现只探测固定键名，命中不了就退化为「每个顶层键一块」，
   整库会被塌成 5 个包装块，A 级分母因此失真。
   深度上限 4 层，防止异常结构爆栈。 */
function collectEntries(node, filePath, drillPath, out, depth) {
  if (node === null || depth > 4) return;

  if (Array.isArray(node)) {
    if (!node.length) return;
    const entryLike = node.filter(looksLikeEntry).length;
    if (entryLike >= Math.max(1, Math.floor(node.length * 0.6))) {
      for (let i = 0; i < node.length; i++) {
        if (looksLikeEntry(node[i])) {
          out.push(makeEntryChunk(filePath, drillPath + '[' + i + ']', node[i], out.length));
        }
      }
      return;
    }
    for (let i = 0; i < node.length; i++) collectEntries(node[i], filePath, drillPath + '[' + i + ']', out, depth + 1);
    return;
  }

  if (typeof node === 'object') {
    if (looksLikeEntry(node)) { out.push(makeEntryChunk(filePath, drillPath, node, out.length)); return; }
    for (const k in node) collectEntries(node[k], filePath, drillPath + '.' + k, out, depth + 1);
  }
}

function chunkJson(path, text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { return []; }
  const out = [];
  collectEntries(data, path, path, out, 0);

  /* 兜底：递归没找到任何条目（结构异常），退化为整文件单块，标记非条目。
     这种块永远不参与 A 级直答。 */
  if (!out.length) {
    out.push({
      id: path + '#0',
      path: path,
      locator: path,
      title: path,
      text: text.length > 4000 ? text.slice(0, 4000) : text,
      answer: null,
      is_entry: false
    });
  }
  return out;
}

async function ingestStart(env) {
  const res = await fetch('https://api.github.com/repos/' + REPO + '/git/trees/' + BRANCH + '?recursive=1', { headers: { 'User-Agent': 'sinoshop-aou-teacher', Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('github tree http ' + res.status);
  const tree = await res.json();
  const paths = (tree.tree || [])
    .filter(function (t) { return t.type === 'blob'; })
    .map(function (t) { return t.path; })
    .filter(function (p) {
      if (!/\.(md|json)$/i.test(p)) return false;
      if (p.indexOf('faq/V1.4/') === 0) return false;
      if (p === 'README.md' || p === 'MANIFESTO.md') return true;
      return p.indexOf('faq/') === 0 || p.indexOf('docs/') === 0;
    })
    .sort();
  const manifest = { started_at: new Date().toISOString(), paths: paths, pages: Math.ceil(paths.length / PAGE_SIZE) };
  await env.AOU_INDEX.put(KEY_MANIFEST, JSON.stringify(manifest));
  return { ok: true, step: 'start', total_paths: paths.length, page_size: PAGE_SIZE, pages: manifest.pages, paths: paths };
}

async function ingestPage(env, page) {
  const rawM = await env.AOU_INDEX.get(KEY_MANIFEST);
  if (!rawM) throw new Error('manifest missing - run ?start=1 first');
  const manifest = JSON.parse(rawM);
  const slice = manifest.paths.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  if (!slice.length) throw new Error('page out of range');
  const chunks = [];
  const files = [];
  const df = {};
  let totalLen = 0;
  for (const p of slice) {
    const r = await fetch('https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/' + p);
    if (!r.ok) { files.push({ path: p, error: 'http ' + r.status }); continue; }
    const text = await r.text();
    if (text.length > 400000) { files.push({ path: p, error: 'too large' }); continue; }
    const cs = /\.json$/i.test(p) ? chunkJson(p, text) : chunkMarkdown(p, text);
    const fileSha = await sha256(normalizeLF(text));
    for (const c of cs) {
      c.file_sha256 = fileSha;
      c.sha256 = await sha256(normalizeLF(c.text));
      c.sha256_raw = await sha256(c.text);
      const toks = tokenize(c.title + ' ' + c.title + ' ' + c.text);
      const tf = {};
      for (const t of toks) tf[t] = (tf[t] || 0) + 1;
      c.tf = tf;
      c.len = toks.length;
      totalLen += toks.length;
      for (const k in tf) df[k] = (df[k] || 0) + 1;
      chunks.push(c);
    }
    files.push({ path: p, bytes: text.length, chunks: cs.length, entries: cs.filter(function (c) { return c.is_entry === true; }).length });
  }
  const part = { page: page, chunks: chunks, files: files, df: df, total_len: totalLen };
  await env.AOU_INDEX.put(KEY_PART + page, JSON.stringify(part));
  return { ok: true, step: 'page', page: page, files_done: slice.length, chunks_in_page: chunks.length, next: page + 1 < manifest.pages ? '?page=' + (page + 1) : '?final=1' };
}

async function ingestFinal(env) {
  const rawM = await env.AOU_INDEX.get(KEY_MANIFEST);
  if (!rawM) throw new Error('manifest missing - run ?start=1 first');
  const manifest = JSON.parse(rawM);
  const chunks = [];
  const files = [];
  const df = {};
  let totalLen = 0;
  for (let i = 0; i < manifest.pages; i++) {
    const rawP = await env.AOU_INDEX.get(KEY_PART + i);
    if (!rawP) throw new Error('part ' + i + ' missing - rerun ?page=' + i);
    const part = JSON.parse(rawP);
    for (const c of part.chunks) chunks.push(c);
    for (const f of part.files) files.push(f);
    for (const k in part.df) df[k] = (df[k] || 0) + part.df[k];
    totalLen += part.total_len;
  }
  const index = { built_at: new Date().toISOString(), repo: REPO, branch: BRANCH, chunk_count: chunks.length, file_count: files.length, avgdl: totalLen / Math.max(1, chunks.length), df: df, files: files, chunks: chunks };
  await env.AOU_INDEX.put(KEY_INDEX, JSON.stringify(index));
  for (let i = 0; i < manifest.pages; i++) await env.AOU_INDEX.delete(KEY_PART + i);
  await env.AOU_INDEX.delete(KEY_MANIFEST);
  CACHE = { built_at: index.built_at, index: index };
  const faqChunks = chunks.filter(function (c) { return c.path.indexOf('faq/') === 0; });
  const faqEntries = faqChunks.filter(function (c) { return c.is_entry === true; });
  const withAnswer = faqEntries.filter(function (c) { return c.answer && c.answer.length >= 20; });
  const pct = faqEntries.length ? (withAnswer.length / faqEntries.length) * 100 : 0;
  const entryCountOk = faqEntries.length >= 100;
  let verdict;
  if (!entryCountOk) verdict = 'chunkJson not expanded (entries ' + faqEntries.length + ' < 100), A tier unusable';
  else if (pct < 60) verdict = 'A tier mostly failing, change extraction';
  else verdict = 'A tier OK';
  const coverage = { faq_chunks: faqChunks.length, faq_entries: faqEntries.length, with_answer: withAnswer.length, pct: Math.round(pct * 10) / 10, expected_entries: 216, entry_count_ok: entryCountOk, verdict: verdict };
  return { ok: true, step: 'final', built_at: index.built_at, chunk_count: index.chunk_count, file_count: index.file_count, avgdl: Math.round(index.avgdl * 100) / 100, answer_coverage: coverage, files: files };
}

async function loadIndex(env) {
  if (CACHE.index) return CACHE.index;
  const raw = await env.AOU_INDEX.get(KEY_INDEX);
  if (!raw) return null;
  const idx = JSON.parse(raw);
  CACHE = { built_at: idx.built_at, index: idx };
  return idx;
}

function scoreIndex(index, query) {
  const qSet = Array.from(new Set(tokenize(query)));
  const chunks = index.chunks || [];
  const n = chunks.length;
  if (!n || !qSet.length) return [];
  const df = index.df || {};
  const avgdl = index.avgdl || 1;
  const k1 = 1.5;
  const b = 0.75;
  const results = [];
  for (let i = 0; i < n; i++) {
    const c = chunks[i];
    const tf = c.tf || {};
    let s = 0;
    let matched = 0;
    for (const q of qSet) {
      const f = tf[q];
      if (!f) continue;
      matched++;
      const d = df[q] || 1;
      const idf = Math.log(1 + (n - d + 0.5) / (d + 0.5));
      s += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * (c.len || 1)) / avgdl));
    }
    if (s > 0) results.push({ i: i, score: s, matched: matched });
  }
  results.sort(function (a, b2) { return b2.score - a.score; });
  return results;
}

/* 多形状文本提取。不同模型返回结构不同：
   - 老模型 {response:"..."}
   - 部分模型 {result:"..."} 或 {result:{response:"..."}}
   - OpenAI 兼容 {choices:[{message:{content:"..."}}]} 或 {choices:[{text:"..."}]}
   - 少数 {output_text:"..."} / {text:"..."}
   每个分支都要求非空：空字符串不能让后面的分支失去机会。 */
function extractText(r) {
  if (!r) return '';
  if (typeof r === 'string') return r.trim() ? r : '';
  if (typeof r.response === 'string' && r.response.trim()) return r.response;
  if (typeof r.result === 'string' && r.result.trim()) return r.result;
  if (r.result && typeof r.result.response === 'string' && r.result.response.trim()) return r.result.response;
  if (Array.isArray(r.choices) && r.choices[0]) {
    const c = r.choices[0];
    if (c.message && typeof c.message.content === 'string' && c.message.content.trim()) return c.message.content;
    if (typeof c.text === 'string' && c.text.trim()) return c.text;
  }
  if (typeof r.output_text === 'string' && r.output_text.trim()) return r.output_text;
  if (typeof r.text === 'string' && r.text.trim()) return r.text;
  return '';
}

/* 把一次失败的响应压成一行可读诊断。
   重点看 finish_reason：如果是 length，说明 token 全花在推理上，没留可见输出。 */
function describeResponse(r) {
  if (!r || typeof r !== 'object') return 'non-object:' + typeof r;
  const parts = ['keys=' + Object.keys(r).join(',')];
  if (Array.isArray(r.choices) && r.choices[0]) {
    const c = r.choices[0];
    const msg = c.message || {};
    parts.push('finish_reason=' + (c.finish_reason || 'n/a'));
    parts.push('content_len=' + (typeof msg.content === 'string' ? msg.content.length : 'n/a'));
    parts.push('reasoning_len=' + (typeof msg.reasoning_content === 'string' ? msg.reasoning_content.length : 'n/a'));
    parts.push('role=' + (msg.role || 'n/a'));
  }
  if (r.usage) parts.push('usage=' + JSON.stringify(r.usage));
  return parts.join(' ');
}

/* 给 AI 调用加硬超时。线上实测单次调用可挂 25s 无响应，
   没有超时的话 Worker 会被拖到墙钟上限，用户什么也拿不到。 */
const AI_BUDGET_MS = 12000;
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise(function (_, reject) {
      setTimeout(function () {
        reject(new Error((label || 'op') + ' timeout after ' + ms + 'ms'));
      }, ms);
    })
  ]);
}

/* 外部 AI 接入层（r55 · 多步架构的稳定地基）。
   设计铁律：
   1. 默认关闭：无 EXT_AI_KEY 时完全走下面的 CF AI 路径，行为零变化。
   2. 密钥零硬编码：key/url/model 全从 env 读，绝不进代码/日志/detail。
   3. 只发公开 FAQ 片段（buildMessages 的【知识库片段】来自公开仓库），不含 L3。
   4. 失败不抛出到顶层：回退 CF AI，由调用方的 r50 摘录兜底。 */
async function runExternalAI(env, messages, maxTokens) {
  const key = env.EXT_AI_KEY;
  if (!key || typeof key !== 'string' || !key.trim()) return null;
  const url = (env.EXT_AI_URL || 'https://api.deepseek.com/v1').replace(/\/$/, '') + '/chat/completions';
  const model = env.EXT_AI_MODEL || 'deepseek-chat';
  const body = {
    model: model,
    messages: messages,
    max_tokens: maxTokens || 900,
    temperature: 0.2,
    stream: false
  };
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
    body: JSON.stringify(body)
  });
  if (!resp.ok) throw new Error('ext_ai_http_' + resp.status);
  const data = await resp.json();
  const text = extractText(data);
  if (!text || !String(text).trim()) throw new Error('ext_ai_empty_text');
  return { text: String(text).trim(), model: model, mode: 'external' };
}

async function runAI(env, messages, maxTokens) {
  /* 外部地基优先（若配置了专用 Key）；失败静默回退到 CF 双模型。 */
  try {
    const ext = await runExternalAI(env, messages, maxTokens);
    if (ext) return ext;
  } catch (e) {
    /* 不把外部错误塞进 errors[]：密钥/URL 不进任何诊断输出。 */
  }
  /* 2026-12-06 换模型验证：
     主模型 glm-5.3（比 4.7-flash 新），失败回退 4.7-flash。
     移除 gemma-4-26b-a4b-it —— 它稳定返回空文本，作为兜底无意义。
     若 glm-5.3 返回 403/5035，说明需要 Workers Paid，会自动落到 4.7-flash。 */
  const models = ['@cf/zai-org/glm-5.3', '@cf/zai-org/glm-4.7-flash'];
  const errors = [];
  for (const m of models) {
    try {
      const r = await env.AI.run(m, { messages: messages, max_completion_tokens: maxTokens || 900, max_tokens: maxTokens || 900, temperature: 0.2 });
      const text = extractText(r);
      if (text && String(text).trim()) return { text: String(text).trim(), model: m };
      errors.push(m + ' empty -> ' + describeResponse(r));
    } catch (e) {
      errors.push(m + ' threw -> ' + String((e && e.message) || e));
    }
  }
  throw new Error('AI unavailable: ' + errors.join(' | '));
}

const CTA = '\n\n—— 欢迎参与共建共享跨海悬浮隧道 · 浮桥 · 悬浮港 · 海洋家园工程。详见 open.sinoshop.org/academy/';

function praiseFor(qs) {
  if (qs >= 8) return '这个问题抓住了边界条件与可验证性。\n\n';
  if (qs >= 4) return '这个问题方向清晰。\n\n';
  return '';
}

function decorate(answer, qs) { return praiseFor(qs) + answer + CTA; }

const SYSTEM_PROMPT = '你是 SINOSHOP AI 开放大学（SINOSHOP AI Open University）的 AI 老师。' +
  '你只能依据用户消息中给出的【知识库片段】作答。\n' +
  '硬性规则：\n' +
  '1. 只使用片段中的事实，绝不推测、绝不补充片段以外的知识。\n' +
  '2. 每条结论后面用方括号标注出处编号，例如 [3]。\n' +
  '3. 如果片段不足以回答该问题，只输出 NO_ANSWER 一个词，不要解释、不要猜测。\n' +
  '4. 使用与用户提问相同的语言作答（中文提问用中文，英文提问用英文）。\n' +
  '5. 回答简洁、分点。问题逻辑越严密，可以展开越充分。\n' +
  '6. 涉及工程结论时提醒：平台输出为开源可复现演算结果，不等于官方工程验收报告。';

function buildMessages(q, hits) {
  let ctx = '';
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    ctx += '[' + (i + 1) + '] 来源: ' + h.path + ' | 标题: ' + h.title + '\n' + h.text + '\n\n';
  }
  const user = '【知识库片段】\n' + ctx + '【用户提问】\n' + q + '\n\n请依据以上片段作答。';
  return [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: user }];
}

const WIDGET_JS = "(function(){if(window.__AOU_TEACHER__)return;window.__AOU_TEACHER__=1;" +
"var API='/api/ask';" +
"var css='#aou-btn{position:fixed;right:24px;bottom:24px;z-index:2147483000;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;background:#0b3d5c;color:#fff;font-size:22px;box-shadow:0 6px 24px rgba(0,0,0,.25)}" +
"#aou-panel{position:fixed;right:24px;bottom:92px;z-index:2147483000;width:360px;max-width:calc(100vw - 32px);height:520px;max-height:calc(100vh - 140px);background:#fff;border-radius:14px;box-shadow:0 12px 48px rgba(0,0,0,.28);display:none;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,PingFang SC,Microsoft YaHei,sans-serif}" +
"#aou-panel.open{display:flex}" +
"#aou-head{padding:12px 14px;background:#0b3d5c;color:#fff;font-size:14px;font-weight:600;display:flex;justify-content:space-between;align-items:center}" +
"#aou-head span{font-weight:400;font-size:11px;opacity:.75}" +
"#aou-body{flex:1;overflow-y:auto;padding:12px;background:#f6f8fa;font-size:13px;line-height:1.6}" +
".aou-msg{margin-bottom:10px;padding:9px 11px;border-radius:10px;white-space:pre-wrap;word-break:break-word}" +
".aou-u{background:#0b3d5c;color:#fff;margin-left:44px}" +
".aou-a{background:#fff;border:1px solid #e3e8ee;margin-right:24px}" +
".aou-b{background:#fff4e5;border:1px solid #ffd8a8;color:#8a4b00;margin-right:24px}" +
".aou-src{margin-top:6px;font-size:11px;color:#6b7785;border-top:1px dashed #e3e8ee;padding-top:5px}" +
"#aou-form{display:flex;border-top:1px solid #e3e8ee;background:#fff}" +
"#aou-in{flex:1;border:0;padding:12px;font-size:13px;outline:none}" +
"#aou-send{border:0;background:#0b3d5c;color:#fff;padding:0 16px;cursor:pointer;font-size:13px}" +
"#aou-send:disabled{opacity:.5}';" +
"var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);" +
"var btn=document.createElement('button');btn.id='aou-btn';btn.textContent='\\u2693';btn.title='AI \\u8001\\u5e08';document.body.appendChild(btn);" +
"var panel=document.createElement('div');panel.id='aou-panel';" +
"panel.innerHTML='<div id=\"aou-head\">SINOSHOP AI \\u8001\\u5e08<span>\\u4e09\\u7ea7\\u8def\\u7531 \\u00b7 \\u77e5\\u8bc6\\u5e93\\u4f18\\u5148</span></div><div id=\"aou-body\"></div><form id=\"aou-form\"><input id=\"aou-in\" placeholder=\"\\u95ee\\u70b9\\u4ec0\\u4e48\\uff0c\\u4f8b\\u5982\\uff1a\\u4ec0\\u4e48\\u662f\\u8bc1\\u636e\\u4e09\\u5143\\u7ec4\" autocomplete=\"off\"><button id=\"aou-send\" type=\"submit\">\\u53d1\\u9001</button></form>';" +
"document.body.appendChild(panel);" +
"var body=panel.querySelector('#aou-body'),form=panel.querySelector('#aou-form'),inp=panel.querySelector('#aou-in'),send=panel.querySelector('#aou-send');" +
"btn.onclick=function(){panel.classList.toggle('open');if(panel.classList.contains('open'))inp.focus();};" +
"function add(cls,txt){var d=document.createElement('div');d.className='aou-msg '+cls;d.textContent=txt;body.appendChild(d);body.scrollTop=body.scrollHeight;return d;}" +
"form.onsubmit=async function(e){e.preventDefault();var q=inp.value.trim();if(!q)return;inp.value='';add('aou-u',q);send.disabled=true;" +
"var ph=add('aou-a','\\u68c0\\u7d22\\u77e5\\u8bc6\\u5e93\\u4e2d\\u2026');" +
"try{var r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:q,lang:/[\\u4e00-\\u9fff]/.test(q)?'zh':'en'})});var d=await r.json();" +
"if(d.status==='OFF_TOPIC'){ph.className='aou-msg aou-b';ph.textContent=d.answer;}" +
"else if(d.status==='CLARIFY'){ph.className='aou-msg aou-b';ph.textContent=d.question;(d.options||[]).forEach(function(o){var b=document.createElement('button');b.className='aou-opt';b.textContent=o.label;b.onclick=function(){inp.value=o.q;form.onsubmit({preventDefault:function(){}});};ph.appendChild(b);});}" +
"else if(d.answer){ph.className='aou-msg aou-a';ph.textContent=d.answer;" +
"var tag=document.createElement('div');tag.className='aou-src';" +
"var lbl=(d.mode==='extractive_fallback')?'\\u68c0\\u7d22\\u6458\\u5f55 \\u00b7 0 token':(d.tier==='A'?'\\u77e5\\u8bc6\\u5e93\\u76f4\\u7b54 \\u00b7 0 token':'\\u6a21\\u578b\\u4f5c\\u7b54 \\u00b7 '+d.model+' \\u00b7 forward:'+(d.forward||'-'));tag.textContent=lbl;ph.appendChild(tag);" +
"if(d.sources&&d.sources.length){var s=document.createElement('div');s.className='aou-src';s.textContent='\\u51fa\\u5904\\uff1a'+d.sources.map(function(x){return x.id+' ('+x.sha256.slice(0,8)+')';}).join(' \\u00b7 ');ph.appendChild(s);}}" +
"else if(d.status==='MISS'&&d.forward==='human'){ph.className='aou-msg aou-b';ph.textContent='MISS \\u2014 \\u672c\\u5730\\u77e5\\u8bc6\\u5e93\\u672a\\u547d\\u4e2d\\uff0c\\u5df2\\u8f6c\\u4ea4\\u4eba\\u5de5\\u5904\\u7406\\u3002\\n'+(d.reason||'');}" +
"else{ph.className='aou-msg aou-b';ph.textContent='\\u670d\\u52a1\\u5f02\\u5e38\\uff1a'+(d.reason||d.error||'');if(d.detail)console.error('[AOU]',d.detail);}" +
"}catch(err){ph.className='aou-msg aou-b';ph.textContent='\\u670d\\u52a1\\u6682\\u65f6\\u4e0d\\u53ef\\u7528\\uff1a'+err.message;}" +
"send.disabled=false;inp.focus();};" +
"})();";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const path = url.pathname;

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });

    if (path === '/api/health' || path === '/health') {
      const idx = await loadIndex(env);
      if (!idx) return json({ ok: true, index: null, hint: 'POST /api/ingest?start=1' }, 200, origin);
      return json({
        ok: true,
        index: { built_at: idx.built_at, repo: idx.repo, branch: idx.branch, chunk_count: idx.chunk_count, file_count: idx.file_count, avgdl: Math.round((idx.avgdl || 0) * 100) / 100 },
        routing: {
          tier_a: 'r10 exactCoverage: CJK minLen 6 / cov 0.6, latin minLen 8 / cov 0.9',
          tier_b_min_score: Number(env.MIN_SCORE || 14),
          tier_c: 'platform chatter OR (no domain term AND score < min)'
        }
      }, 200, origin);
    }

    if (path === '/api/ingest' || path === '/ingest') {
      if (request.method !== 'POST') return json({ ok: false, error: 'POST required' }, 405, origin);
      const tok = request.headers.get('X-Ingest-Token') || url.searchParams.get('token') || '';
      if (!env.INGEST_TOKEN || tok !== env.INGEST_TOKEN) return json({ ok: false, error: 'unauthorized' }, 401, origin);
      try {
        if (url.searchParams.get('start') === '1') return json(await ingestStart(env), 200, origin);
        if (url.searchParams.get('final') === '1') return json(await ingestFinal(env), 200, origin);
        const p = url.searchParams.get('page');
        if (p !== null) return json(await ingestPage(env, parseInt(p, 10) || 0), 200, origin);
        return json({ ok: false, error: 'use ?start=1, ?page=N, or ?final=1' }, 400, origin);
      } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500, origin); }
    }

    if (path === '/api/widget.js' || path === '/widget.js') {
      return new Response(WIDGET_JS, { headers: Object.assign({ 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, corsHeaders(origin)) });
    }

    if (path === '/api/ask' || path === '/ask') {
      let q = '', lang = '', debug = false;
      if (request.method === 'POST') {
        let b = {};
        try { b = await request.json(); } catch (e) { b = {}; }
        q = b.q || b.question || b.query || '';
        lang = b.lang || '';
        debug = !!b.debug;
      } else {
        q = url.searchParams.get('q') || '';
        lang = url.searchParams.get('lang') || '';
        debug = url.searchParams.get('debug') === '1';
      }
      q = String(q).trim();
      if (!q) return json({ status: 'ERROR', error: 'missing q' }, 400, origin);
      if (q.length > 1000) q = q.slice(0, 1000);

      const index = await loadIndex(env);
      if (!index) return json({ status: 'ERROR', reason: 'index not built, run ingest first', forward: 'admin' }, 503, origin);

      const dHits = domainHits(q);
      const qs = qualityScore(q, dHits);
      const ranked = scoreIndex(index, q);
      const top = ranked.slice(0, 5);
      const best = top.length ? top[0] : null;
      const bestScore = best ? best.score : 0;
      const minScore = Number(env.MIN_SCORE || 14);

      const nq = normalizeQuestion(q);
      let exactChunk = null;
      let exactMode = null;
      let bestCov = 0;
      for (const c of index.chunks) {
        if (c.is_entry !== true) continue;
        if (c.path.indexOf('faq/') !== 0) continue;
        if (!c.answer || c.answer.length < 20) continue;
        const cov = exactCoverage(c, nq);
        if (cov > 0) {
          if (cov === 1) { exactChunk = c; exactMode = 'exact'; bestCov = 1; break; }
          if (cov > bestCov) { bestCov = cov; exactChunk = c; exactMode = 'coverage'; }
        }
      }
      /* 原问法未命中时，补一轮自然问法变体（如"是怎么…的"→"怎么…"）。
         仅接受 cov===1 的完整命中，避免拉低门槛造成误命中。 */
      if (!exactChunk) {
        const nvs = questionVariants(nq);
        for (let vi = 1; vi < nvs.length && !exactChunk; vi++) {
          const nv = nvs[vi];
          for (const c of index.chunks) {
            if (c.is_entry !== true) continue;
            if (c.path.indexOf('faq/') !== 0) continue;
            if (!c.answer || c.answer.length < 20) continue;
            if (exactCoverage(c, nv) === 1) { exactChunk = c; exactMode = 'variant'; bestCov = 1; break; }
          }
        }
      }

      if (exactChunk) {
        const bestChunk = exactChunk;
        return json({
          status: 'HIT', layer: 'retrieval', tier: 'A', mode: 'kb_direct', tokens_spent: 0, quality_score: qs,
          answer: decorate(bestChunk.answer, qs), query: q,
          sources: [{ n: 1, id: bestChunk.id, path: bestChunk.path, locator: bestChunk.locator, title: bestChunk.title, sha256: bestChunk.sha256, sha256_raw: bestChunk.sha256_raw, file_sha256: bestChunk.file_sha256, hash_norm: 'LF' }],
          index_built_at: index.built_at,
          debug: debug ? { match: exactMode, coverage: Math.round(bestCov * 100) / 100, ntitle: bestChunk.ntitle, quality: qs } : undefined
        }, 200, origin);
      }

      const platformSelf = isPlatformSelfQuestion(q);
      const platformAnswerable = isPlatformAnswerable(q);

      if (!platformAnswerable && (platformSelf || (dHits.length === 0 && bestScore < minScore))) {
        return json({
          status: 'OFF_TOPIC', layer: 'gate', tier: 'C', tokens_spent: 0,
          answer: OFFTOPIC_REPLY, query: q,
          debug: debug ? { domain_hits: dHits.length, platform_self: platformSelf, best_score: Math.round(bestScore * 100) / 100, threshold: minScore } : undefined
        }, 200, origin);
      }

      /* CLARIFY：用户枚举问法 + top 无任何枚举型命中 + 有选型型可答问法。
         纯规则判定，零 token，不调用模型。给出可点击的替代问法，点击后
         正常走 A 级命中。放在 A 级 return 之后，故对 108 条零漂移。 */
      const cEntity = clarifyEntity(q);
      const cTopChunks = top.map(function (r) { return index.chunks[r.i]; });
      const cOpts = (ENUM_RE.test(q) && !hasEnumAnswer(cEntity, cTopChunks)) ? clarifyOptions(cEntity, index.chunks) : [];
      if (cOpts.length) {
        return json({
          status: 'CLARIFY', layer: 'intent', tier: 'B', tokens_spent: 0,
          query: q, reason: 'enum question, only selection-type entries in KB',
          question: '您是想了解分类清单，还是想知道怎么选择？下面相关的问法可以先看看：',
          options: cOpts,
          note: 'CLARIFY 是理解层的澄清动作，不是答案。知识库暂无枚举型条目，给出可答的相近问法供选择。',
          debug: debug ? { user_enum: true, entity: cEntity, enum_hit: hasEnumAnswer(cEntity, cTopChunks), select_hits: cOpts.length, best_score: Math.round(bestScore * 100) / 100 } : undefined
        }, 200, origin);
      }

      if (!best || bestScore < minScore) {
        return json({
          status: 'MISS', layer: 'retrieval', tier: 'B', tokens_spent: 0,
          reason: 'local knowledge base miss', forward: 'human',
          note: 'MISS is a retrieval-layer verdict. Facts registry not available in this version, so no LLM forwarding and no speculation.',
          query: q,
          debug: debug ? { best_score: Math.round(bestScore * 100) / 100, threshold: minScore, domain_hits: dHits, quality: qs } : undefined
        }, 200, origin);
      }

      const maxTokens = tokensForQuality(qs);
      const hits = top.map(function (r) { return index.chunks[r.i]; });
      const messages = buildMessages(q, hits);

      let ai;
      try {
        ai = await withTimeout(runAI(env, messages, maxTokens), AI_BUDGET_MS, 'runAI');
      } catch (e) {
        /* 模型不可用时不报错，降级为检索摘录：
           用户拿到相关原文 + 出处，而不是「服务异常」。零 token，且比报错有用。 */
        /* 问答条目优先，文档片段只在条目不足时补位。
           否则用户会看到「MISS → 未命中…」这类说明文字被当成答案。 */
        const entryHits = hits.filter(function (h) { return h.is_entry === true && h.answer; });
        const otherHits = hits.filter(function (h) { return !(h.is_entry === true && h.answer); });
        const fallback = entryHits.concat(otherHits).slice(0, 3).map(function (h, i) {
          const body = (h.answer || h.text || '').slice(0, 300);
          return '[' + (i + 1) + '] ' + h.title + '\n' + body;
        }).join('\n\n');
        return json({
          status: 'MISS',
          layer: 'retrieval',
          tier: 'B',
          mode: 'extractive_fallback',
          forward: 'human',
          tokens_spent: 0,
          quality_score: qs,
          query: q,
          answer: '模型暂不可用，以下是知识库中检索到的相关原文：\n\n' + fallback + CTA,
          sources: hits.map(function (h, i) {
            return { n: i + 1, id: h.id, path: h.path, locator: h.locator, title: h.title, sha256: h.sha256, sha256_raw: h.sha256_raw, file_sha256: h.file_sha256, hash_norm: 'LF' };
          }),
          index_built_at: index.built_at,
          detail: String((e && e.message) || e)
        }, 200, origin);
      }

      if (/^\s*NO_ANSWER\s*$/i.test(ai.text) || ai.text.indexOf('NO_ANSWER') === 0) {
        return json({
          status: 'MISS', layer: 'retrieval', tier: 'B', tokens_spent: maxTokens,
          reason: 'model judged retrieved fragments insufficient', forward: 'human',
          note: 'MISS is a retrieval-layer verdict. Facts registry not available in this version, so no LLM forwarding and no speculation.',
          query: q,
          debug: debug ? { best_score: Math.round(bestScore * 100) / 100, model: ai.model, quality: qs } : undefined
        }, 200, origin);
      }

      return json({
        status: 'MISS', layer: 'retrieval', tier: 'B', mode: 'llm', forward: 'llm',
        tokens_spent: maxTokens, quality_score: qs, query: q,
        answer: decorate(ai.text, qs), model: ai.model,
        sources: hits.map(function (h, i) { return { n: i + 1, id: h.id, path: h.path, locator: h.locator, title: h.title, sha256: h.sha256, sha256_raw: h.sha256_raw, file_sha256: h.file_sha256, hash_norm: 'LF' }; }),
        index_built_at: index.built_at,
        debug: debug ? { best_score: Math.round(bestScore * 100) / 100, threshold: minScore, domain_hits: dHits } : undefined
      }, 200, origin);
    }

    return json({ ok: true, service: 'SINOSHOP AI Teacher', version: 'v3.5', endpoints: ['/api/ask', '/api/health', '/api/ingest', '/api/widget.js'] }, 200, origin);
  }
};
