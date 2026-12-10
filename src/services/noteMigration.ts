const STATUS_MAP: Record<string, string> = {
	dropped: "archived",
	paused: "backburner",
	"to review": "in-review",
	"to-apply": "todo",
	interview: "active",
	test: "active",
	interviewed: "active",
	withdrawn: "archived",
	ghosted: "archived",
	applied: "done",
	offered: "done",
	rejected: "done",
};

const DATE_KEYS = ["deadline", "expires"] as const;

export interface MigratedNote {
	frontmatter: Record<string, unknown>;
	reported: boolean;
}

export interface VaultNote {
	path: string;
	frontmatter: Record<string, unknown>;
}

export interface MigrateVaultResult {
	notes: VaultNote[];
	reports: string[];
}

export function migrateNote(frontmatter: Record<string, unknown>): MigratedNote {
	const next = { ...frontmatter };
	let reported = false;
	for (const key of DATE_KEYS) {
		if (!(key in next)) {
			continue;
		}
		if (next.due === undefined) {
			next.due = next[key];
		} else if (next.due !== next[key]) {
			reported = true;
		}
		delete next[key];
	}
	if (typeof next.status === "string" && next.status in STATUS_MAP) {
		next.status = STATUS_MAP[next.status];
	}
	if (next.priority === "normal") {
		next.priority = "medium";
	}
	return { frontmatter: next, reported };
}

export function migrateVault(
	notes: VaultNote[],
	options?: { fail?: (notePath: string) => boolean }
): MigrateVaultResult {
	const reports: string[] = [];
	const next = notes.map((note) => {
		if (options?.fail?.(note.path)) {
			reports.push(note.path);
			return note;
		}
		const migrated = migrateNote(note.frontmatter);
		if (migrated.reported) {
			reports.push(note.path);
		}
		return { path: note.path, frontmatter: migrated.frontmatter };
	});
	return { notes: next, reports };
}
