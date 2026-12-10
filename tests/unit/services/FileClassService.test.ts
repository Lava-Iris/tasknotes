import { readContentClass } from "../../../src/services/FileClassService";
import {
	NO_CARD_CLASS_NAMES,
	classMarkdown,
} from "../../helpers/vaultItemFixtures";

const taskFields = [
	{ name: "status", type: "Select" },
	{ name: "priority", type: "Select" },
];
const projectFields = [{ name: "outcome", type: "Input" }];

describe("readContentClass", () => {
	it("lists Task fields and then Project fields when Project extends Task", () => {
		const result = readContentClass("Project", {
			Task: classMarkdown(null, taskFields),
			Project: classMarkdown("Task", projectFields),
		});

		expect(result.ok).toBe(true);
		expect(result.fields.map((field) => field.name)).toEqual([
			"status",
			"priority",
			"outcome",
		]);
	});

	it.each([...NO_CARD_CLASS_NAMES, ""])(
		"says %s has no card and returns no fields",
		(className) => {
			const result = readContentClass(className, {
				[className]: classMarkdown(null, [{ name: "secret", type: "Input" }]),
			});

			expect(result.ok).toBe(false);
			expect(result.error).toMatch(/this class has no card/i);
			expect(result.fields).toEqual([]);
		}
	);

	it.each([
		{
			label: "a missing class file",
			className: "Project",
			files: { Project: classMarkdown("Task", projectFields) },
		},
		{
			label: "an extends cycle",
			className: "Project",
			files: {
				Task: classMarkdown("Project", taskFields),
				Project: classMarkdown("Task", projectFields),
			},
		},
	])("returns an error and no fields for $label", ({ className, files }) => {
		const result = readContentClass(className, files);

		expect(result.ok).toBe(false);
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
		expect(result.fields).toEqual([]);
	});

	it("treats an extends path as a class name and does not return fields from outside the class map", () => {
		const result = readContentClass("Project", {
			Project: classMarkdown("../../etc/passwd", projectFields),
			"../../etc/passwd": classMarkdown(null, [{ name: "secret", type: "Input" }]),
		});

		expect(result.ok).toBe(false);
		expect(result.fields).toEqual([]);
		expect(JSON.stringify(result)).not.toContain("secret");
	});
});
