import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(here, "assets", "douyin_kb.py");
const DEFAULT_KB_HOME = path.join(homedir(), ".dsh", "douyin-kb");
const CONFIG_FILE = path.join(DEFAULT_KB_HOME, "config.json");
const DEFAULT_VAULT = path.join(homedir(), "Documents", "Obsidian Vault");
const OBSIDIAN_CONFIG =
	process.platform === "win32"
		? path.join(process.env.APPDATA || path.join(homedir(), "AppData", "Roaming"), "obsidian", "obsidian.json")
		: process.platform === "darwin"
			? path.join(homedir(), "Library", "Application Support", "obsidian", "obsidian.json")
			: path.join(homedir(), ".config", "obsidian", "obsidian.json");

const ACTIONS = ["ingest", "batch", "search", "collect", "probe", "transcribe", "login", "logout", "clean"];
const TARGET_ACTIONS = new Set(["ingest", "batch", "search", "collect", "probe", "transcribe"]);
const MAX_LOG_CHARS = 200_000;

/** Local machine settings live outside the repo, in ~/.dsh/douyin-kb/config.json. */
function readLocalConfig() {
	try {
		const value = JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
		return typeof value === "object" && value !== null ? value : {};
	} catch {
		return {};
	}
}

/** Ask Obsidian itself which vault is open, so no path has to be stored anywhere. */
function detectObsidianVault() {
	try {
		const config = JSON.parse(readFileSync(OBSIDIAN_CONFIG, "utf8"));
		const vaults = Object.values(config?.vaults ?? {}).filter(
			(vault) => vault !== null && typeof vault === "object" && typeof vault.path === "string" && vault.path.length > 0,
		);
		if (vaults.length === 0) return undefined;
		const opened = vaults.find((vault) => vault.open === true);
		if (opened !== undefined) return opened.path;
		vaults.sort((left, right) => Number(right.ts ?? 0) - Number(left.ts ?? 0));
		return vaults[0].path;
	} catch {
		return undefined;
	}
}

/** Runs currently executing inside the bundle process, keyed by the invoking agent/session. */
const activeRuns = new Map();

/** Stable key per session; unknown sessions share a single "default" bucket. */
function runKeyOf(invocation) {
	const session = invocation && invocation.agent ? invocation.agent.session : undefined;
	if (typeof session === "string" && session.length > 0) return session;
	if (session !== null && typeof session === "object" && typeof session.id === "string" && session.id.length > 0) {
		return session.id;
	}
	return "default";
}

function resolveVault(configured) {
	return (
		configured ||
		process.env.OBSIDIAN_VAULT ||
		readLocalConfig().vault ||
		detectObsidianVault() ||
		DEFAULT_VAULT
	);
}

const PARAMETERS = {
	type: "object",
	additionalProperties: false,
	properties: {
		action: {
			type: "string",
			enum: ACTIONS,
			description: "Operation to run.",
		},
		target: {
			type: "string",
			description: "Share link or share text for ingest/probe, creator homepage for batch/search, pending token from search for collect, local file path for transcribe. Omit for login/logout/clean.",
		},
		limit: {
			type: "integer",
			description: "How many creator posts to scan in batch mode (1-200, default 10) or search mode (1-200, default 40).",
		},
		keyword: {
			type: "string",
			description: "search only: space-separated keywords; a video whose title/description/tags contain any keyword becomes a candidate. Empty = every post.",
		},
		picks: {
			type: "string",
			description: "collect only: which search candidates to import, e.g. \"1,3,5-8\"; \"all\" for everything.",
		},
		noteMode: {
			type: "string",
			enum: ["single", "collection"],
			description: "collect only: single = one note per video (existing behavior); collection = merge the confirmed videos into ONE collection note. Defaults to single.",
		},
		alreadyKnown: {
			type: "string",
			description: "search only: comma-separated video IDs to exclude from the candidate list.",
		},
		transcribe: {
			type: "boolean",
			description: "Set false to skip speech transcription and only capture metadata. Defaults to true.",
		},
		force: {
			type: "boolean",
			description: "Overwrite an existing note for the same video (a .bak copy is kept and the manual section is preserved). Defaults to false.",
		},
	},
	required: ["action"],
};

const OUTPUT_SCHEMA = {
	type: "object",
	additionalProperties: false,
	properties: {
		ok: { type: "boolean" },
		action: { type: "string" },
		result: { type: "object", additionalProperties: true },
		log: { type: "string" },
	},
	required: ["ok", "action", "result", "log"],
};

function findPython(configured) {
	const candidates = [
		configured,
		process.env.DOUYIN_KB_PYTHON,
		path.join(DEFAULT_KB_HOME, "..", "dsh-runtimes", "dsh-primary-runtime", "dependencies", "python", "python.exe"),
		"python",
	].filter((item) => typeof item === "string" && item.length > 0);
	for (const candidate of candidates) {
		if (candidate === "python" || existsSync(candidate)) return candidate;
	}
	return "python";
}

function buildArgs(settings, args) {
	const argv = ["-u", SCRIPT, args.action];
	if (TARGET_ACTIONS.has(args.action)) argv.push(String(args.target ?? ""));
	if (args.action === "batch") {
		const limit = Math.max(1, Math.min(Number(args.limit) || 10, 200));
		argv.push("--limit", String(limit));
		// 留出 25s 余量，让脚本在宿主强杀前自行收口并输出部分结果。
		argv.push("--deadline", String(Math.max(30, settings.timeoutSeconds - 25)));
	}
	if (args.action === "search") {
		const keywords = String(args.keyword ?? "").split(/\s+/).filter(Boolean);
		argv.push(...keywords);
		const limit = Math.max(1, Math.min(Number(args.limit) || 40, 200));
		argv.push("--limit", String(limit));
		const already = String(args.alreadyKnown ?? "").split(/[,，\s]+/).filter(Boolean);
		if (already.length > 0) argv.push("--already", already.join(","));
	}
	if (args.action === "collect") {
		argv.push("--picks", String(args.picks ?? "").trim() || "all");
		argv.push("--mode", args.noteMode === "collection" ? "collection" : "single");
		// 留出 25s 余量，让脚本在宿主强杀前自行收口并输出部分结果。
		argv.push("--deadline", String(Math.max(30, settings.timeoutSeconds - 25)));
	}
	if (args.action === "ingest" || args.action === "batch" || args.action === "collect") {
		argv.push("--vault", settings.vault);
		if (settings.keepMedia) argv.push("--keep-media");
	}
	if (args.force === true) argv.push("--force");
	if (args.transcribe === false) argv.push("--no-transcribe");
	return argv;
}

function parseResult(stdout) {
	const line = stdout.split(/\r?\n/).reverse().find((item) => item.startsWith("RESULT "));
	if (line === undefined) return {};
	try {
		const value = JSON.parse(line.slice("RESULT ".length));
		return typeof value === "object" && value !== null ? value : { value };
	} catch {
		return {};
	}
}

/** Kill the whole tree: child.kill() on Windows leaves Playwright's Edge processes alive. */
function killTree(child) {
	const pid = child.pid;
	if (pid === undefined) return;
	if (process.platform === "win32") {
		try {
			spawn("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
			return;
		} catch {
			// fall through to child.kill()
		}
	}
	try {
		process.kill(-pid, "SIGKILL");
	} catch {
		try {
			child.kill("SIGKILL");
		} catch {
			// already gone
		}
	}
}

/** Count of runScript calls in flight (tool, command and panel alike). */
let activeRunCount = 0;

/** Run the Python engine once and collect its stdout, stderr and RESULT payload. */
async function runScript(settings, args, signal) {
	activeRunCount += 1;
	try {
		return await runScriptInner(settings, args, signal);
	} finally {
		activeRunCount -= 1;
	}
}

async function runScriptInner(settings, args, signal) {
	const argv = buildArgs(settings, args);
	const env = {
		...process.env,
		DOUYIN_KB_HOME: settings.kbHome,
		OBSIDIAN_VAULT: settings.vault,
		PYTHONIOENCODING: "utf-8",
		PYTHONUTF8: "1",
	};
	const child = spawn(settings.python, argv, {
		env,
		windowsHide: true,
		detached: process.platform !== "win32",
		stdio: ["ignore", "pipe", "pipe"],
	});
	let stdout = "";
	let stderr = "";
	child.stdout.setEncoding("utf8");
	child.stderr.setEncoding("utf8");
	child.stdout.on("data", (chunk) => {
		stdout = (stdout + chunk).slice(-MAX_LOG_CHARS);
	});
	child.stderr.on("data", (chunk) => {
		stderr = (stderr + chunk).slice(-MAX_LOG_CHARS);
	});
	const onAbort = () => { killTree(child); };
	if (signal && typeof signal.addEventListener === "function") {
		signal.addEventListener("abort", onAbort, { once: true });
	}
	let code;
	try {
		code = await new Promise((resolve, reject) => {
			child.on("error", reject);
			child.on("close", resolve);
		});
	} finally {
		if (signal && typeof signal.removeEventListener === "function") {
			signal.removeEventListener("abort", onAbort);
		}
	}
	const log = [stdout.trim(), stderr.trim()].filter((item) => item.length > 0).join("\n");
	return {
		ok: code === 0,
		action: args.action,
		result: parseResult(stdout),
		log: log.length > 0 ? log : `[douyin_kb] exited with code ${String(code)}`,
	};
}

/** One human-readable line describing a finished ingest. */
function describeIngest(outcome) {
	const result = outcome.result ?? {};
	if (outcome.ok !== true) {
		const tail = String(outcome.log ?? "").split(/\r?\n/).filter((line) => line.trim().length > 0).slice(-4).join("\n");
		return tail.length > 0 ? `抓取失败：\n${tail}` : "抓取失败，请查看日志。";
	}
	const title = String(result.title ?? "").trim();
	const author = String(result.author ?? "").trim();
	const note = String(result.note ?? "").trim();
	if (result.skipped === true) {
		return note.length > 0 ? `已存在，未覆盖：${note}` : "已存在同名笔记，未覆盖。";
	}
	const parts = [];
	if (title.length > 0) parts.push(`《${title}》`);
	if (author.length > 0) parts.push(`作者：${author}`);
	if (result.duration !== undefined) parts.push(`时长：${String(result.duration)} 秒`);
	if (result.segments !== undefined) parts.push(`转写 ${String(result.segments)} 段`);
	const head = parts.length > 0 ? `已导入${parts.join("，")}。` : "已导入。";
	const warning = String(result.transcript_error ?? "").trim();
	const lines = [head];
	if (note.length > 0) lines.push(`笔记：${note}`);
	if (warning.length > 0) lines.push(`注意：转写未完成（${warning}），笔记已保留元数据与文案。`);
	return lines.join("\n");
}

/** Format seconds as mm:ss for candidate lists. */
function fmtSeconds(seconds) {
	const total = Math.max(0, Number(seconds) || 0);
	return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Human-readable summary for action=search. */
function describeSearch(outcome) {
	const result = outcome.result ?? {};
	if (outcome.ok !== true) {
		const tail = String(outcome.log ?? "").split(/\r?\n/).filter((line) => line.trim().length > 0).slice(-4).join("\n");
		return tail.length > 0 ? `搜索失败：\n${tail}` : "搜索失败，请查看日志。";
	}
	const items = Array.isArray(result.items) ? result.items : [];
	const token = String(result.token ?? "");
	if (token.length === 0 || items.length === 0) {
		return "没有命中候选。提示：换更宽泛的关键词，或调大 --limit 再试。";
	}
	const lines = [`找到 ${items.length} 条候选，清单号：${token}`];
	items.slice(0, 30).forEach((item, index) => {
		lines.push(`${index + 1}. 《${String(item.title ?? "")}》 ${fmtSeconds(item.duration)} · ${String(item.published ?? "")} · ${String(item.matched_by ?? "")}`);
	});
	if (items.length > 30) lines.push(`… 其余 ${items.length - 30} 条未列出`);
	lines.push(`确认后运行 /douyin-collect ${token} --picks 1,3-5 --mode collection（汇成一篇合辑）或 --mode single（每条一篇笔记）`);
	return lines.join("\n");
}

/** Human-readable summary for action=collect. */
function describeCollect(outcome) {
	const result = outcome.result ?? {};
	if (outcome.ok !== true) {
		const tail = String(outcome.log ?? "").split(/\r?\n/).filter((line) => line.trim().length > 0).slice(-4).join("\n");
		return tail.length > 0 ? `收录失败：\n${tail}` : "收录失败，请查看日志。";
	}
	const picked = Number(result.picked) || 0;
	const succeeded = Number(result.succeeded) || 0;
	const reused = Number(result.reused) || 0;
	const lines = [];
	if (result.mode === "collection") {
		lines.push(`合辑收录完成：${succeeded}/${picked}` + (reused > 0 ? `（复用已有笔记 ${reused} 条）` : ""));
		const collection = String(result.collection ?? "").trim();
		if (collection.length > 0) lines.push(`合辑笔记：${collection}`);
	} else {
		lines.push(`逐条收录完成：${succeeded}/${picked}`);
		const notes = Array.isArray(result.notes)
			? result.notes.filter((note) => String(note ?? "").trim().length > 0)
			: [];
		for (const note of notes.slice(0, 10)) lines.push(`笔记：${String(note)}`);
	}
	if (result.stopped === true) lines.push("注意：本次因时间限制提前停止，未完成的视频可稍后重试。");
	const failed = Array.isArray(result.failed)
		? result.failed.filter((id) => String(id ?? "").trim().length > 0)
		: [];
	if (failed.length > 0) lines.push(`失败：${failed.join("、")}`);
	return lines.join("\n");
}

/**
 * Panel API: the browser fetches /api/douyin/* directly, so batch search and
 * collect run in place without touching any chat session. Mirrors books-style
 * connection.fetch routes; one Douyin job at a time (the Python engine holds a
 * single browser profile and one .index.json lock).
 */
function createApiHandler(settings) {
	/** @type {{ action: string, controller: AbortController } | null} */
	let current = null;

	function jsonResponse(value, status = 200) {
		return new Response(JSON.stringify(value), {
			status,
			headers: { "Content-Type": "application/json; charset=utf-8" },
		});
	}

	function busyPayload() {
		return { ok: false, busy: true, error: `douyin_kb 正在执行 ${current?.action ?? "其他任务"}，请等待完成后再试。` };
	}

	function start(action, args) {
		if (current !== null) return busyPayload();
		const controller = new AbortController();
		current = { action, controller };
		const promise = runScript(settings, { ...args, action }, controller.signal)
			.catch((error) => ({
				ok: false,
				action,
				result: {},
				log: `抓取失败：${String((error && error.message) || error)}`,
			}))
			.finally(() => {
				if (current && current.controller === controller) current = null;
			});
		return { ok: true, started: true, action, promise };
	}

	async function handle(request) {
		const url = new URL(request.url);
		const route = url.pathname.replace(/^\/api\/douyin\//, "");
		const method = request.method;

		if (route === "status" && method === "GET") {
			return jsonResponse({
				ok: true,
				busy: current !== null,
				action: current?.action ?? null,
				vault: settings.vault,
			});
		}

		if (route === "stop" && method === "POST") {
			if (current === null) return jsonResponse({ ok: true, stopped: false, message: "当前没有正在进行的任务。" });
			current.controller.abort();
			return jsonResponse({ ok: true, stopped: true });
		}

		let body = {};
		try {
			body = await request.json();
		} catch {
			body = {};
		}

		if (route === "ingest" && method === "POST") {
			const target = String(body.target ?? "").trim();
			if (!target) return jsonResponse({ ok: false, error: "缺少抖音链接。" }, 400);
			const started = start("ingest", { target, force: body.force === true });
			if (!started.started) return jsonResponse(busyPayload(), 409);
			const outcome = await started.promise;
			if (started.controller.signal.aborted) return jsonResponse({ ok: true, stopped: true, action: "ingest", text: "已停止抓取。" });
			return jsonResponse({ ok: outcome.ok, action: "ingest", text: describeIngest(outcome), result: outcome.result });
		}

		if (route === "search" && method === "POST") {
			const target = String(body.target ?? "").trim();
			if (!target) return jsonResponse({ ok: false, error: "缺少博主主页链接。" }, 400);
			const keyword = String(body.keyword ?? "").trim();
			const limit = Math.max(1, Math.min(Number(body.limit) || 40, 200));
			const started = start("search", { target, keyword, limit });
			if (!started.started) return jsonResponse(busyPayload(), 409);
			const outcome = await started.promise;
			if (started.controller.signal.aborted) return jsonResponse({ ok: true, stopped: true, action: "search", text: "已停止搜索。", token: "", items: [] });
			const items = Array.isArray(outcome.result?.items) ? outcome.result.items : [];
			return jsonResponse({
				ok: outcome.ok,
				action: "search",
				text: describeSearch(outcome),
				token: String(outcome.result?.token ?? ""),
				items,
			});
		}

		if (route === "collect" && method === "POST") {
			const token = String(body.token ?? "").trim();
			if (!token) return jsonResponse({ ok: false, error: "缺少候选清单号。" }, 400);
			const picks = String(body.picks ?? "").trim() || "all";
			const noteMode = body.noteMode === "single" ? "single" : "collection";
			const started = start("collect", { target: token, picks, noteMode });
			if (!started.started) return jsonResponse(busyPayload(), 409);
			const outcome = await started.promise;
			if (started.controller.signal.aborted) return jsonResponse({ ok: true, stopped: true, action: "collect", text: "已停止收录。" });
			return jsonResponse({ ok: outcome.ok, action: "collect", text: describeCollect(outcome), result: outcome.result });
		}

		return jsonResponse({ ok: false, error: "Unknown route" }, 404);
	}

	return { handle };
}

function apply(ctx, config) {
	const timeoutSeconds = Math.max(30, Number(config?.timeoutSeconds) || 900);
	const settings = {
		vault: resolveVault(config?.vault),
		kbHome: config?.kbHome || DEFAULT_KB_HOME,
		python: findPython(config?.python),
		timeoutSeconds,
		keepMedia: config?.keepMedia === true,
	};
	const timeoutMs = timeoutSeconds * 1000;

	// 面板 API：/api/douyin/* 直连宿主，不经会话。connection 服务可能比插件晚就绪，
	// 立即注册失败则监听服务事件 + 轮询兜底（与 books 插件同款防御）。
	const api = createApiHandler(settings);
	ctx.effect(() => {
		let stopped = false;
		const disposers = [];
		let registered = false;
		const routes = ["status", "stop", "ingest", "search", "collect"];
		const registerRoutes = () => {
			if (registered || stopped) return true;
			let connection;
			try {
				connection = ctx.get("connection");
			} catch {
				connection = undefined;
			}
			if (!connection?.fetch?.register) return false;
			for (const name of routes) {
				disposers.push(connection.fetch.register({
					path: "/api/douyin/" + name,
					methods: name === "status" ? ["GET"] : ["POST"],
					requestBody: "buffered",
					fetch: (request) => api.handle(request),
				}));
			}
			registered = true;
			return true;
		};
		if (!registerRoutes()) {
			ctx.logger?.info?.("[douyin-ob] waiting for the connection service to register /api/douyin/* routes");
			const unsubscribe = ctx.on?.("internal/service", () => registerRoutes());
			if (typeof unsubscribe === "function") disposers.push(unsubscribe);
			let attempts = 0;
			const timer = setInterval(() => {
				attempts += 1;
				if (registerRoutes() || attempts > 120) clearInterval(timer);
			}, 500);
			if (timer.unref) timer.unref();
			disposers.push(() => clearInterval(timer));
		}
		return () => {
			stopped = true;
			const pending = disposers.splice(0);
			return Promise.allSettled(pending.map((dispose) => (typeof dispose === "function" ? dispose() : dispose)));
		};
	}, "douyin-ob /api routes");

	ctx.tools.register({
		name: "douyin_kb",
		description: [
			"Import Douyin (抖音) videos into the user's local Obsidian knowledge base: downloads the video with a dedicated Edge profile, transcribes the speech offline in Chinese with timestamps, and writes Markdown notes into the vault's 抖音收藏 folder.",
			"Use action=ingest with a v.douyin.com share link or share text; action=batch with a creator homepage (https://www.douyin.com/user/MS4wLjABAAAA...); action=search with a creator homepage or homepage share short link (https://v.douyin.com/... resolves automatically; a VIDEO share link cannot be used for search) plus keyword to LIST matching candidates (no download; keyword variants like 2026年珠海航展→珠海航展 are matched automatically); action=collect with the token returned by search plus picks like \"1,3,5-8\" to import the confirmed videos (noteMode single = one note per video, collection = ONE merged collection note); action=probe to preview metadata only; action=transcribe for a local audio/video file; action=login when Douyin rejects the session (opens a browser window for QR sign-in); action=logout to delete the saved sign-in; action=clean to remove downloaded media cache.",
			"Notes are indexed in 抖音收藏/.index.json (collections in .collections.json) and repeated videos are skipped unless force is true; force keeps a .bak copy and preserves the user's 要点整理 section.",
		].join(" "),
		parameters: PARAMETERS,
		output: {
			schema: OUTPUT_SCHEMA,
			render: (_args, value) => [{ type: "text", text: String(value.log ?? "").trim() || "[douyin_kb] done" }],
		},
		timeoutMs,
		isConcurrencySafe: () => false,
		async execute(args, exec) {
			const action = String(args.action);
			if (!ACTIONS.includes(action)) throw new Error(`douyin_kb: unsupported action ${action}`);
			if (TARGET_ACTIONS.has(action) && !String(args.target ?? "").trim()) {
				throw new Error(`douyin_kb action=${action} requires a non-empty target`);
			}
			if (action === "collect" && !String(args.picks ?? "").trim()) {
				throw new Error(`douyin_kb action=collect requires picks, e.g. "1,3,5-8"`);
			}
			const outcome = await runScript(settings, args, exec.signal);
			if (exec.signal && exec.signal.aborted) throw new Error("douyin_kb aborted");
			return outcome;
		},
	});

	ctx.effect(() => ctx.commands.register({
		name: "douyin",
		description: "把一条抖音视频下载、离线转写并写入本机 Obsidian 知识库",
		input: { hint: "<抖音分享链接或整段分享文案> [--force]" },
		handler: async (invocation) => {
			const raw = String(invocation.rawInput ?? "").trim();
			const forceFlag = /(^|\s)--force(\s|$)/.test(raw);
			const target = raw.replace(/(^|\s)--force(\s|$)/g, " ").trim();
			if (target.length === 0) {
				return { kind: "error", text: "请在 /douyin 后面粘贴一条抖音分享链接。" };
			}
			const controller = new AbortController();
			const entry = { controller, stopped: false };
			const key = runKeyOf(invocation);
			activeRuns.set(key, entry);
			const timer = setTimeout(() => controller.abort(), timeoutMs);
			try {
				const outcome = await runScript(settings, { action: "ingest", target, force: forceFlag }, controller.signal);
				if (controller.signal.aborted) {
					return { kind: "error", text: entry.stopped ? "已停止抓取。" : "抓取超时（超过允许时长），请重试。" };
				}
				return { kind: outcome.ok ? "success" : "error", text: describeIngest(outcome) };
			} catch (error) {
				return { kind: "error", text: `抓取失败：${String((error && error.message) || error)}` };
			} finally {
				clearTimeout(timer);
				activeRuns.delete(key);
			}
		},
	}), "douyin-kb /douyin command");

	ctx.effect(() => ctx.commands.register({
		name: "douyin-search",
		description: "列出博主作品中包含关键词的候选视频（不下载，生成候选清单）",
		input: { hint: "<博主主页链接> [关键词1 关键词2 …] [--limit 40]" },
		handler: async (invocation) => {
			const raw = String(invocation.rawInput ?? "").trim();
			if (raw.length === 0) {
				return { kind: "error", text: "请提供博主主页链接，可附带关键词，例如：/douyin-search https://www.douyin.com/user/MS4w… AI 工具" };
			}
			const limitMatch = raw.match(/--limit\s+(\d{1,3})/);
			const limit = limitMatch ? Number(limitMatch[1]) : 40;
			const target = raw.replace(/--limit\s+\d{1,3}/g, " ").trim();
			const pieces = target.split(/\s+/);
			const url = pieces[0];
			const keywords = pieces.slice(1);
			const controller = new AbortController();
			const entry = { controller, stopped: false };
			const key = runKeyOf(invocation);
			activeRuns.set(key, entry);
			const timer = setTimeout(() => controller.abort(), timeoutMs);
			try {
				const outcome = await runScript(settings, { action: "search", target: url, keyword: keywords.join(" "), limit }, controller.signal);
				if (controller.signal.aborted) {
					return { kind: "error", text: entry.stopped ? "已停止搜索。" : "搜索超时，请重试。" };
				}
				return { kind: outcome.ok ? "success" : "error", text: describeSearch(outcome) };
			} catch (error) {
				return { kind: "error", text: `搜索失败：${String((error && error.message) || error)}` };
			} finally {
				clearTimeout(timer);
				activeRuns.delete(key);
			}
		},
	}), "douyin-kb /douyin-search command");

	ctx.effect(() => ctx.commands.register({
		name: "douyin-collect",
		description: "按候选清单编号收录视频（--mode collection 汇成一篇合辑，--mode single 每条一篇笔记）",
		input: { hint: "<候选清单号> --picks 1,3-8 [--mode collection|single]" },
		handler: async (invocation) => {
			const raw = String(invocation.rawInput ?? "").trim();
			const token = raw.split(/\s+/)[0] ?? "";
			if (token.length === 0) {
				return { kind: "error", text: "请提供 /douyin-search 输出的候选清单号，例如：/douyin-collect 20260101-120000 --picks 1,3-5 --mode collection" };
			}
			const picksMatch = raw.match(/--picks\s+([^\s]+)/);
			const picks = picksMatch ? picksMatch[1] : "all";
			const mode = /--mode\s+single/.test(raw) ? "single" : /--mode\s+collection/.test(raw) ? "collection" : "single";
			const controller = new AbortController();
			const entry = { controller, stopped: false };
			const key = runKeyOf(invocation);
			activeRuns.set(key, entry);
			const timer = setTimeout(() => controller.abort(), timeoutMs);
			try {
				const outcome = await runScript(settings, { action: "collect", target: token, picks, noteMode: mode }, controller.signal);
				if (controller.signal.aborted) {
					return { kind: "error", text: entry.stopped ? "已停止收录。" : "收录超时，已完成的部分已保存，可重试补齐。" };
				}
				return { kind: outcome.ok ? "success" : "error", text: describeCollect(outcome) };
			} catch (error) {
				return { kind: "error", text: `收录失败：${String((error && error.message) || error)}` };
			} finally {
				clearTimeout(timer);
				activeRuns.delete(key);
			}
		},
	}), "douyin-kb /douyin-collect command");

	ctx.effect(() => ctx.commands.register({
		name: "douyin-stop",
		description: "停止正在进行的抖音抓取",
		handler: async (invocation) => {
			const entry = activeRuns.get(runKeyOf(invocation));
			if (entry === undefined) {
				return { kind: "error", text: "当前没有正在进行的抓取。" };
			}
			entry.stopped = true;
			entry.controller.abort();
			return { kind: "success", text: "正在停止抓取…" };
		},
	}), "douyin-kb /douyin-stop command");
}

const inject = ["tools", "commands"];

export { apply, inject };
