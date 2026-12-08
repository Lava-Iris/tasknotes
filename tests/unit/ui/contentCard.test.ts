import { applyCardEdit, buildContentCard } from "../../../src/ui/contentCard";
import {
	BUILT_IN_OPEN_FIELDS,
	DATE_FIELDS,
	NO_CARD_CLASS_NAMES,
	RELATION_FIELDS,
	STATUS_VALUES,
	TRACKING_FIELDS,
	classMarkdown,
} from "../../helpers/vaultItemFixtures";

const taskFile = classMarkdown(null, [
	{ name: "status", type: "Select", values: [...STATUS_VALUES] },
	{ name: "priority", type: "Select", values: ["none", "low", "medium", "high", "urgent"] },
]);
const projectFile = classMarkdown("Task", [{ name: "outcome", type: "Input" }]);

function card(overrides: Partial<Parameters<typeof buildContentCard>[0]> = {}) {
	return buildContentCard({
		className: "Project",
		classFiles: { Task: taskFile, Project: projectFile },
		frontmatter: { fileClass: "Project", status: "todo" },
		alwaysOpenSettings: null,
		settingsInvalid: false,
		...overrides,
	});
}

describe("buildContentCard", () => {
	it("lists Task fields and then Project fields", () => {
		const result = card();

		expect(result.fields).toEqual(["status", "priority", "outcome"]);
	});

	it("puts an unnamed date, timeEstimate, a file, and other text in their sections and keeps the built-in fields open", () => {
		const result = card({
			className: "Task",
			classFiles: {
				Task: classMarkdown(null, [
					{ name: "status", type: "Select", values: ["todo", "done"] },
					{ name: "priority", type: "Select", values: ["low"] },
					{ name: "due", type: "Date" },
					{ name: "parent", type: "File" },
					{ name: "watchedOn", type: "Date" },
					{ name: "timeEstimate", type: "Number" },
					{ name: "attachment", type: "File" },
					{ name: "remark", type: "Input" },
				]),
			},
			frontmatter: { fileClass: "Task" },
		});

		expect(result.sections.Dates).toContain("watchedOn");
		expect(result.sections.Tracking).toContain("timeEstimate");
		expect(result.sections.Relations).toContain("attachment");
		expect(result.sections.Other).toContain("remark");
		expect(result.open).toEqual([...BUILT_IN_OPEN_FIELDS]);
	});

	it("puts Date, DateTime, and the named date keys under Dates", () => {
		const fields = [
			{ name: "watchedOn", type: "Date" },
			{ name: "when", type: "DateTime" },
			...DATE_FIELDS.filter((name) => name !== "watchedOn").map((name) => ({
				name,
				type: "Input",
			})),
		];
		const result = card({
			className: "Task",
			classFiles: { Task: classMarkdown(null, fields) },
			frontmatter: { fileClass: "Task" },
		});
		const dateNames = ["watchedOn", "when", ...DATE_FIELDS.filter((name) => name !== "watchedOn")];

		for (const name of dateNames) {
			expect(result.sections.Dates).toContain(name);
			expect(result.sections.Tracking).not.toContain(name);
			expect(result.sections.Relations).not.toContain(name);
			expect(result.sections.Other).not.toContain(name);
		}
	});

	it("puts the tracking keys under Tracking", () => {
		const result = card({
			className: "Task",
			classFiles: {
				Task: classMarkdown(
					null,
					TRACKING_FIELDS.map((name) => ({ name, type: "Input" }))
				),
			},
			frontmatter: { fileClass: "Task" },
		});

		for (const name of TRACKING_FIELDS) {
			expect(result.sections.Tracking).toContain(name);
			expect(result.sections.Dates).not.toContain(name);
			expect(result.sections.Relations).not.toContain(name);
			expect(result.sections.Other).not.toContain(name);
		}
	});

	it("puts file fields and the relation keys under Relations", () => {
		const fields = RELATION_FIELDS.map((name) => {
			if (name === "attachment") return { name, type: "File" };
			if (name === "gallery") return { name, type: "MultiFile" };
			return { name, type: "Input" };
		});
		const result = card({
			className: "Task",
			classFiles: { Task: classMarkdown(null, fields) },
			frontmatter: { fileClass: "Task" },
		});

		for (const name of RELATION_FIELDS) {
			expect(result.sections.Relations).toContain(name);
			expect(result.sections.Dates).not.toContain(name);
			expect(result.sections.Tracking).not.toContain(name);
			expect(result.sections.Other).not.toContain(name);
		}
	});

	it.each([
		{ label: "missing settings", settingsInvalid: false, alwaysOpenSettings: null },
		{ label: "invalid settings", settingsInvalid: true, alwaysOpenSettings: null },
	])("opens the built-in fields when per-class settings are $label", ({ settingsInvalid, alwaysOpenSettings }) => {
		const result = card({ settingsInvalid, alwaysOpenSettings, frontmatter: { fileClass: "Project" } });

		expect(result.open).toEqual([...BUILT_IN_OPEN_FIELDS]);
	});

	it("opens the per-class settings list when the note has no alwaysOpen list", () => {
		const result = card({
			alwaysOpenSettings: { Project: ["status", "due"] },
			frontmatter: { fileClass: "Project", status: "todo" },
		});

		expect(result.open).toEqual(["status", "due"]);
	});

	it("replaces the class list with the note alwaysOpen list", () => {
		const result = card({
			alwaysOpenSettings: { Project: ["status", "due"] },
			frontmatter: { fileClass: "Project", alwaysOpen: ["priority"] },
		});

		expect(result.open).toEqual(["priority"]);
	});

	it("shows an error and writes nothing when alwaysOpen names a field the class does not have", () => {
		const frontmatter = { fileClass: "Project", alwaysOpen: ["notAField"], status: "todo" };
		const result = card({ frontmatter });

		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
		expect(result.written).toBe(false);
		expect(frontmatter).toEqual({ fileClass: "Project", alwaysOpen: ["notAField"], status: "todo" });
	});

	it.each([
		["status", "active"],
		["due", "2026-12-08"],
		["start", "2026-12-08T10:00:00"],
		["frog", true],
		["remark", "hello"],
		["points", 3],
		["tags", ["a"]],
		["attachment", "[[File]]"],
		["remark", "<script>alert(1)</script>"],
	] as const)("writes only %s when that control changes", (key, value) => {
		const before = {
			status: "todo",
			due: "2026-12-01",
			start: "2026-12-01T01:00:00",
			frog: false,
			remark: "old",
			points: 1,
			tags: ["old"],
			attachment: "[[Old]]",
			title: "Keep",
		};
		const result = applyCardEdit({
			frontmatter: { ...before },
			key,
			value,
			write: () => undefined,
		});

		expect(result.frontmatter[key]).toEqual(value);
		expect(result.error).toBeUndefined();
		for (const other of Object.keys(before)) {
			if (other !== key) {
				expect(result.frontmatter[other]).toEqual(before[other as keyof typeof before]);
			}
		}
	});

	it("labels Media done as rewatching", () => {
		const result = card({
			className: "Media",
			classFiles: {
				Media: classMarkdown(null, [
					{ name: "status", type: "Select", values: [...STATUS_VALUES] },
				]),
			},
			frontmatter: { fileClass: "Media", status: "done" },
		});

		expect(result.statusLabels.done).toBe("rewatching");
	});

	it("offers the class's own status values", () => {
		const result = card({
			className: "Media",
			classFiles: {
				Media: classMarkdown(null, [
					{ name: "status", type: "Select", values: ["todo", "done"] },
				]),
			},
			frontmatter: { fileClass: "Media" },
		});

		expect(result.statusValues).toEqual(["todo", "done"]);
	});

	it("opens schedule start with the same calendar popup as the completed date", () => {
		const result = card();

		expect(result.scheduleStartPopup).toBe(result.completedDatePopup);
		expect(result.scheduleStartPopup).toBe("calendar");
	});

	it("restores the stored value and leaves the key unchanged when the write fails", () => {
		const before = { status: "todo", title: "Keep" };
		const result = applyCardEdit({
			frontmatter: { ...before },
			key: "status",
			value: "active",
			write: () => {
				throw new Error("disk");
			},
		});

		expect(result.frontmatter).toEqual(before);
		expect(result.controlValue).toBe("todo");
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
	});

	it.each([
		{
			label: "a class outside the content list",
			className: NO_CARD_CLASS_NAMES[0],
			classFiles: { Me: classMarkdown(null, [{ name: "status", type: "Select" }]) },
			phrase: /this class has no card/i,
		},
		{
			label: "a missing class file",
			className: "Project",
			classFiles: { Project: classMarkdown("Task", [{ name: "outcome", type: "Input" }]) },
			phrase: /.+/,
		},
		{
			label: "an extends cycle",
			className: "Project",
			classFiles: {
				Task: classMarkdown("Project", [{ name: "status", type: "Select" }]),
				Project: classMarkdown("Task", [{ name: "outcome", type: "Input" }]),
			},
			phrase: /.+/,
		},
	])("shows an error and writes nothing for $label", ({ className, classFiles, phrase }) => {
		const frontmatter = { fileClass: className, status: "todo" };
		const result = card({ className, classFiles, frontmatter: { ...frontmatter } });

		expect(result.error).toMatch(phrase);
		expect(result.written).toBe(false);
		expect(frontmatter).toEqual({ fileClass: className, status: "todo" });
	});

	it("shows the fields already loaded and an error when a card load does not finish", () => {
		const result = card({
			className: "Task",
			classFiles: {
				Task: classMarkdown(null, [
					{ name: "status", type: "Select" },
					{ name: "priority", type: "Select" },
					{ name: "due", type: "Date" },
				]),
			},
			frontmatter: { fileClass: "Task" },
			loadField: (name: string) => (name === "priority" ? "hang" : "ok"),
		});

		expect(result.loaded).toContain("status");
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
	});

	it("gives a timeblock note the same card as its class", () => {
		const plain = card({ frontmatter: { fileClass: "Project", status: "todo" } });
		const block = card({
			frontmatter: { fileClass: "Project", status: "todo", type: "timeblock" },
		});

		expect(block.sections).toEqual(plain.sections);
		expect(block.fields).toEqual(plain.fields);
		expect(block.error).toBeUndefined();
	});
});
