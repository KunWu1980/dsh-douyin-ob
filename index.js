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

const ACTIONS = ["ingest", "batch", "probe", "transcribe", "login", "logout", "clean"];
const TARGET_ACTIONS = new Set(["ingest", "batch", "probe", "transcribe"]);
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
			description: "Share link or share text for ingest/probe, creator homepage for batch, local file path for transcribe. Omit for login/logout/clean.",
		},
		limit: {
			type: "integer",
			description: "How many videos to import in batch mode (1-200). Defaults to 10.",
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
	if (args.action === "ingest" || args.action === "batch") {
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

/** Run the Python engine once and collect its stdout, stderr and RESULT payload. */
async function runScript(settings, args, signal) {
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

	ctx.tools.register({
		name: "douyin_kb",
		description: [
			"Import Douyin (抖音) videos into the user's local Obsidian knowledge base: downloads the video with a dedicated Edge profile, transcribes the speech offline in Chinese with timestamps, and writes a Markdown note into the vault's 抖音收藏 folder.",
			"Use action=ingest with a v.douyin.com share link or share text; action=batch with a creator homepage (https://www.douyin.com/user/MS4wLjABAAAA...) to import several videos; action=probe to preview metadata only; action=transcribe for a local audio/video file; action=login when Douyin rejects the session (opens a browser window for QR sign-in); action=logout to delete the saved sign-in; action=clean to remove downloaded media cache.",
			"Notes are indexed in 抖音收藏/.index.json and repeated videos are skipped unless force is true; force keeps a .bak copy and preserves the user's 要点整理 section.",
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
