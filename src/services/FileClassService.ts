import YAML from "yaml";

const CONTENT_CLASS_NAMES = new Set([
	"Task",
	"Media",
	"Item",
	"Atomic",
	"Concept",
	"Sourced",
	"Notepad",
	"Person",
	"Project",
	"Goal",
	"Event",
	"Skill",
	"Recipe",
	"Question",
	"Location",
	"Company",
	"Application",
	"Guide",
]);

export interface ClassField {
	name: string;
	type: string;
	values: string[];
}

export interface ParsedClassFile {
	extendsName?: string;
	fields: ClassField[];
	filesPaths?: string[] | null;
}

export interface ContentClassResult {
	ok: boolean;
	fields: ClassField[];
	error?: string;
}

export function parseClassFile(markdown: string): ParsedClassFile {
	const match = /^---\n([\s\S]*?)\n---/.exec(markdown);
	const doc = (match ? YAML.parse(match[1]) : {}) as Record<string, unknown> | null;
	const body = doc ?? {};
	const rawFields = Array.isArray(body.fields) ? body.fields : [];
	const fields = rawFields.map((field) => {
		const item = field as {
			name?: unknown;
			type?: unknown;
			options?: { valuesList?: Record<string, unknown> };
		};
		const valuesList = item.options?.valuesList;
		const values = valuesList ? Object.values(valuesList).map((value) => String(value)) : [];
		return {
			name: typeof item.name === "string" ? item.name : "",
			type: typeof item.type === "string" ? item.type : "",
			values,
		};
	});
	let filesPaths: string[] | null | undefined;
	if ("filesPaths" in body) {
		if (body.filesPaths === null) {
			filesPaths = null;
		} else if (Array.isArray(body.filesPaths)) {
			filesPaths = body.filesPaths.map((folder) => String(folder));
		} else {
			filesPaths = [];
		}
	}
	const extendsName = typeof body.extends === "string" ? body.extends : undefined;
	return { extendsName, fields, filesPaths };
}

export function readContentClass(
	className: string,
	files: Record<string, string>
): ContentClassResult {
	if (!CONTENT_CLASS_NAMES.has(className)) {
		return { ok: false, fields: [], error: "This class has no card" };
	}

	const chain: ClassField[][] = [];
	const seen = new Set<string>();
	let current: string | undefined = className;

	while (current) {
		if (seen.has(current)) {
			return { ok: false, fields: [], error: "The extends chain has a cycle" };
		}
		seen.add(current);
		if (!(current in files)) {
			return { ok: false, fields: [], error: "The class file is missing" };
		}
		const parsed = parseClassFile(files[current]);
		if (parsed.extendsName?.includes("..")) {
			return { ok: false, fields: [], error: "The extends value is not a class name" };
		}
		chain.push(parsed.fields);
		current = parsed.extendsName;
	}

	chain.reverse();
	return { ok: true, fields: chain.flat() };
}
