import YAML from "yaml";
import { createContentNote } from "../../../src/services/contentNoteCreate";
import { classMarkdown } from "../../helpers/vaultItemFixtures";

const MEDIA_TEMPLATE = "---\nfileClass: Media\n---\nTEMPLATE\n";
const DECOY_TEMPLATE = "---\nfileClass: Task\n---\nDECOY\n";

function frontmatterOf(body: string): Record<string, unknown> {
	const match = /^---\n([\s\S]*?)\n---/.exec(body);
	expect(match).not.toBeNull();
	return YAML.parse(match?.[1] ?? "") as Record<string, unknown>;
}

function mediaClass(filesPaths: string[] | null = ["8_Assets/Media"]): string {
	return classMarkdown(null, [{ name: "priority", type: "Select" }], filesPaths);
}

function create(
	overrides: Partial<Parameters<typeof createContentNote>[0]> = {}
) {
	return createContentNote({
		className: "Media",
		title: "My Film",
		fields: { priority: "low" },
		folder: "8_Assets/Media",
		folderExists: true,
		classFile: mediaClass(),
		templates: {
			"_templates/12. Media.md": MEDIA_TEMPLATE,
			"_templates/other.md": DECOY_TEMPLATE,
		},
		existingPaths: [],
		templater: (template: string) => `${template}RENDERED`,
		vault: { files: {} },
		diskFails: false,
		...overrides,
	});
}

describe("createContentNote", () => {
	it("writes the title as the filename, sets fileClass and field values, and opens the card", () => {
		const result = create();
		const written = result.vault.files["8_Assets/Media/My Film.md"];

		expect(result.ok).toBe(true);
		expect(result.openedWithCard).toBe(true);
		expect(written).toContain("TEMPLATE");
		expect(written).toContain("RENDERED");
		expect(written).not.toContain("DECOY");
		expect(frontmatterOf(written)).toMatchObject({
			fileClass: "Media",
			priority: "low",
		});
	});

	it("uses _templates/6. Project.md and keeps the title as the filename", () => {
		const result = create({
			className: "Project",
			title: "Bridge",
			folder: "2_Projects",
			fields: {},
			classFile: classMarkdown(null, [], ["2_Projects"]),
			templates: {
				"_templates/6. Project.md": "PROJECT",
				"_templates/other.md": "---\nfileClass: Project\n---\nDECOY\n",
			},
		});
		const written = result.vault.files["2_Projects/Bridge.md"];

		expect(result.ok).toBe(true);
		expect(written).toContain("PROJECT");
		expect(written).toContain("RENDERED");
		expect(written).not.toContain("DECOY");
		expect(result.vault.files["2_Projects/Bridge.md"]).toBe(written);
	});

	it.each([
		{ label: "Skill", className: "Skill", filesPaths: undefined },
		{ label: "Sourced", className: "Sourced", filesPaths: undefined },
		{
			label: "several filesPaths",
			className: "Media",
			filesPaths: ["8_Assets/Media", "8_Assets/Other"],
		},
		{ label: "filesPaths null", className: "Media", filesPaths: null },
		{ label: "filesPaths empty", className: "Media", filesPaths: [] as string[] },
	])("asks for a folder and writes nothing for $label", ({ className, filesPaths }) => {
		const vault = { files: {} };
		const result = create({
			className,
			folder: undefined,
			vault,
			classFile: classMarkdown(
				null,
				[],
				filesPaths === undefined ? undefined : filesPaths
			),
		});

		expect(result.ok).toBe(false);
		expect(result.askedForFolder).toBe(true);
		expect(result.vault.files).toEqual({});
		expect(vault.files).toEqual({});
	});

	it.each([
		{ label: "an empty title", title: "", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a title empty after trimming", title: "   ", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a title containing /", title: "a/b", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a title containing \\", title: "a\\b", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a title containing ..", title: "..", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a title containing a parent segment", title: "a/../b", folder: "8_Assets/Media", folderExists: true, exists: false },
		{ label: "a missing folder", title: "My Film", folder: "8_Assets/Media", folderExists: false, exists: false },
		{ label: "an existing path", title: "My Film", folder: "8_Assets/Media", folderExists: true, exists: true },
	])("shows an error and writes nothing for $label", ({ title, folder, folderExists, exists }) => {
		const vault = { files: exists ? { "8_Assets/Media/My Film.md": "OLD" } : {} };
		const result = create({
			title,
			folder,
			folderExists,
			existingPaths: exists ? ["8_Assets/Media/My Film.md"] : [],
			vault,
		});

		expect(result.ok).toBe(false);
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
		expect(vault.files).toEqual(exists ? { "8_Assets/Media/My Film.md": "OLD" } : {});
	});

	it.each([
		{ label: "no matching template", templates: { "_templates/other.md": DECOY_TEMPLATE }, templater: (template: string) => template },
		{
			label: "a Templater failure",
			templates: { "_templates/12. Media.md": MEDIA_TEMPLATE },
			templater: () => ({ error: "templater failed" }),
		},
	])("shows an error and leaves no file for $label", ({ templates, templater }) => {
		const vault = { files: {} };
		const result = create({ templates, templater, vault });

		expect(result.ok).toBe(false);
		expect(result.error).toEqual(expect.any(String));
		expect(vault.files).toEqual({});
	});

	it("removes a file and shows an error when the write fails after the file was started", () => {
		const vault = { files: {} };
		const result = create({ vault, diskFails: true });

		expect(result.ok).toBe(false);
		expect(result.error).toEqual(expect.any(String));
		expect(vault.files).toEqual({});
	});

	it("stores a title that looks like a command as the filename", () => {
		const result = create({ title: "My $(film)" });
		const written = result.vault.files["8_Assets/Media/My $(film).md"];

		expect(result.ok).toBe(true);
		expect(written).toContain("RENDERED");
		expect(written).not.toContain("uid=");
	});
});
