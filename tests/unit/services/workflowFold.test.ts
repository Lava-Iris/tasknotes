import path from "path";
import { foldWorkflows } from "../../../src/services/workflowFold";
import {
	CONTENT_CLASS_NAMES,
	MIT_GRANT,
	NO_COPY_GRANT,
} from "../../helpers/vaultItemFixtures";

const SOURCE = "export const engine = true;\n";
const PATHS = [
	"_task_notes/Workflows/stamp-started-at.md",
	"_task_notes/Workflows/daily-active-task-review.md",
];

function fold(licenseText: string) {
	return foldWorkflows({
		licenseText,
		sourceFiles: { "engine.ts": SOURCE },
		enabledPlugins: ["tasknotes", "tasknotes-workflows", "templater-obsidian"],
		workflowPaths: PATHS,
		targetClasses: [...CONTENT_CLASS_NAMES],
	});
}

describe("foldWorkflows", () => {
	it("copies the source and puts the license file in the same directory", () => {
		const result = fold(MIT_GRANT);
		const enginePath = Object.keys(result.files).find((filePath) => filePath.endsWith("engine.ts"));
		const licensePath = Object.keys(result.files).find((filePath) => filePath.endsWith("LICENSE"));

		expect(result.copied).toBe(true);
		expect(result.stopForDecision).toBe(false);
		expect(enginePath).toBeDefined();
		expect(licensePath).toBeDefined();
		expect(result.files[enginePath ?? ""]).toBe(SOURCE);
		expect(result.files[licensePath ?? ""]).toBe(MIT_GRANT);
		expect(path.dirname(enginePath ?? "")).toBe(path.dirname(licensePath ?? ""));
	});

	it("copies nothing and stops for a decision when the license does not allow the fold", () => {
		const result = fold(NO_COPY_GRANT);

		expect(result.copied).toBe(false);
		expect(result.stopForDecision).toBe(true);
		expect(result.files).toEqual({});
		expect(result.enabledPlugins).toEqual([
			"tasknotes",
			"tasknotes-workflows",
			"templater-obsidian",
		]);
	});

	it("disables the installed tasknotes-workflows plugin when the fold finishes", () => {
		const result = fold(MIT_GRANT);

		expect(result.copied).toBe(true);
		expect(result.enabledPlugins).toEqual(["tasknotes", "templater-obsidian"]);
	});

	it("keeps workflow paths and accepts every content class", () => {
		const result = fold(MIT_GRANT);

		expect(result.workflowPaths).toEqual(PATHS);
		expect(result.acceptedTargetClasses).toEqual(expect.arrayContaining([...CONTENT_CLASS_NAMES]));
	});
});
