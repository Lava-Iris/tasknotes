import { migrateNote, migrateVault } from "../../../src/services/noteMigration";

const STATUS_MAP = [
	["dropped", "archived"],
	["paused", "backburner"],
	["to review", "in-review"],
	["to-apply", "todo"],
	["interview", "active"],
	["test", "active"],
	["interviewed", "active"],
	["withdrawn", "archived"],
	["ghosted", "archived"],
	["applied", "done"],
	["offered", "done"],
	["rejected", "done"],
] as const;

describe("migrateNote", () => {
	it.each(["deadline", "expires"] as const)(
		"copies %s to due and removes it when due is missing",
		(key) => {
			const result = migrateNote({ title: "Keep", [key]: "2026-04-01" });

			expect(result.frontmatter.due).toBe("2026-04-01");
			expect(result.frontmatter[key]).toBeUndefined();
			expect(result.frontmatter.title).toBe("Keep");
			expect(result.reported).toBe(false);
		}
	);

	it.each(["deadline", "expires"] as const)(
		"keeps a different due, removes %s, and reports the note",
		(key) => {
			const result = migrateNote({
				title: "Keep",
				due: "2026-01-01",
				[key]: "2026-02-02",
			});

			expect(result.frontmatter.due).toBe("2026-01-01");
			expect(result.frontmatter[key]).toBeUndefined();
			expect(result.reported).toBe(true);
		}
	);

	it.each(["deadline", "expires"] as const)(
		"keeps the same due, removes %s, and does not report the note",
		(key) => {
			const result = migrateNote({
				title: "Keep",
				due: "2026-01-01",
				[key]: "2026-01-01",
			});

			expect(result.frontmatter.due).toBe("2026-01-01");
			expect(result.frontmatter[key]).toBeUndefined();
			expect(result.reported).toBe(false);
		}
	);

	it.each(["applied", "followUp", "expires_estimated", "taken_out"] as const)(
		"keeps %s",
		(key) => {
			const result = migrateNote({ title: "Keep", [key]: "2026-03-03" });

			expect(result.frontmatter[key]).toBe("2026-03-03");
		}
	);

	it.each(STATUS_MAP)("rewrites status %s to %s", (from, to) => {
		const result = migrateNote({ title: "Keep", status: from });

		expect(result.frontmatter.status).toBe(to);
		expect(result.frontmatter.title).toBe("Keep");
	});

	it.each(["custom", "dropped; delete from notes", "", null])(
		"leaves status %p as stored",
		(status) => {
			const result = migrateNote({ title: "Keep", status });

			expect(result.frontmatter.status).toBe(status);
		}
	);

	it("rewrites priority normal to medium", () => {
		const result = migrateNote({ title: "Keep", priority: "normal" });

		expect(result.frontmatter.priority).toBe("medium");
	});

	it("leaves a note unchanged when it already matches the map", () => {
		const matching = { title: "Keep", status: "archived", priority: "medium", due: "2026-01-01" };
		const once = migrateNote({ ...matching, status: "dropped" });
		const twice = migrateNote(once.frontmatter);

		expect(once.frontmatter.status).toBe("archived");
		expect(twice.frontmatter).toEqual(once.frontmatter);
		expect(twice.reported).toBe(false);
	});
});

describe("migrateVault", () => {
	it("reports a failed write and continues with the next note", () => {
		const result = migrateVault(
			[
				{ path: "a/First.md", frontmatter: { status: "dropped" } },
				{ path: "b/Second.md", frontmatter: { status: "paused" } },
			],
			{ fail: (notePath: string) => notePath === "a/First.md" }
		);

		expect(result.reports).toContain("a/First.md");
		expect(result.notes[0].frontmatter.status).toBe("dropped");
		expect(result.notes[1].frontmatter.status).toBe("backburner");
	});

	it("leaves each note in its current folder", () => {
		const result = migrateVault([
			{ path: "8_Assets/Items/Lamp.md", frontmatter: { status: "dropped" } },
		]);

		expect(result.notes.map((note) => note.path)).toEqual(["8_Assets/Items/Lamp.md"]);
	});
});
