import YAML from "yaml";
import { parseClassFile } from "./FileClassService";

const PROJECT_TEMPLATE = "_templates/6. Project.md";

export interface ContentVault {
	files: Record<string, string>;
}

export interface CreateContentNoteInput {
	className: string;
	title: string;
	fields: Record<string, unknown>;
	folder?: string;
	folderExists: boolean;
	classFile: string;
	templates: Record<string, string>;
	existingPaths: string[];
	templater: (template: string) => string | { error: string };
	vault: ContentVault;
	diskFails: boolean;
}

export interface CreateContentNoteResult {
	ok: boolean;
	vault: ContentVault;
	openedWithCard?: boolean;
	askedForFolder?: boolean;
	error?: string;
}

function needsFolderChoice(className: string, filesPaths: string[] | null | undefined): boolean {
	if (className === "Skill" || className === "Sourced") {
		return true;
	}
	if (filesPaths == null || filesPaths.length !== 1) {
		return true;
	}
	return false;
}

function titleError(title: string): string | undefined {
	if (title.trim() === "") {
		return "The title is empty";
	}
	if (title.includes("/") || title.includes("\\") || title.includes("..")) {
		return "The title cannot contain a path";
	}
	return undefined;
}

function templateFileClass(body: string): string | undefined {
	const match = /^---\n([\s\S]*?)\n---/.exec(body);
	if (!match) {
		return undefined;
	}
	const doc = YAML.parse(match[1]) as { fileClass?: unknown } | null;
	return typeof doc?.fileClass === "string" ? doc.fileClass : undefined;
}

function withFrontmatter(body: string, updates: Record<string, unknown>): string {
	const match = /^---\n([\s\S]*?)\n---\n?/.exec(body);
	const data = (match ? YAML.parse(match[1]) : {}) as Record<string, unknown> | null;
	const rest = match ? body.slice(match[0].length) : body;
	const next = { ...(data ?? {}), ...updates };
	return `---\n${YAML.stringify(next).trimEnd()}\n---\n${rest}`;
}

function matchingTemplate(className: string, templates: Record<string, string>): string | undefined {
	if (className === "Project" && PROJECT_TEMPLATE in templates) {
		return templates[PROJECT_TEMPLATE];
	}
	for (const body of Object.values(templates)) {
		if (templateFileClass(body) === className) {
			return body;
		}
	}
	return undefined;
}

export function createContentNote(input: CreateContentNoteInput): CreateContentNoteResult {
	const parsed = parseClassFile(input.classFile);
	const folderMissing = input.folder === undefined || input.folder === "";
	if (folderMissing && needsFolderChoice(input.className, parsed.filesPaths)) {
		return { ok: false, askedForFolder: true, vault: input.vault };
	}

	const rejected = titleError(input.title);
	if (rejected) {
		return { ok: false, error: rejected, vault: input.vault };
	}

	const folder = input.folder ?? parsed.filesPaths?.[0] ?? "";
	if (!input.folderExists) {
		return { ok: false, error: "The folder is missing", vault: input.vault };
	}

	const notePath = `${folder}/${input.title}.md`;
	if (input.existingPaths.includes(notePath) || notePath in input.vault.files) {
		return { ok: false, error: "That path already exists", vault: input.vault };
	}

	const template = matchingTemplate(input.className, input.templates);
	if (template === undefined) {
		return { ok: false, error: "No matching template", vault: input.vault };
	}

	let rendered: string;
	try {
		const templated = input.templater(template);
		if (typeof templated !== "string") {
			return {
				ok: false,
				error: templated.error || "Templater failed",
				vault: input.vault,
			};
		}
		rendered = templated;
	} catch (error) {
		const message = error instanceof Error ? error.message : "Templater failed";
		return { ok: false, error: message, vault: input.vault };
	}

	const body = withFrontmatter(rendered, { fileClass: input.className, ...input.fields });
	input.vault.files[notePath] = body;
	if (input.diskFails) {
		delete input.vault.files[notePath];
		return { ok: false, error: "The write failed", vault: input.vault };
	}

	return { ok: true, openedWithCard: true, vault: input.vault };
}
