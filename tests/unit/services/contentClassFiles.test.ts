import fs from "fs";
import path from "path";
import YAML from "yaml";
import { STATUS_VALUES } from "../../helpers/vaultItemFixtures";

const VAULT = path.resolve(__dirname, "../../../../../..");
const CLASS_DIR = path.join(VAULT, "_file_classes");
const inVault = fs.existsSync(CLASS_DIR);

type ClassField = {
	name?: string;
	options?: { valuesList?: Record<string, string> };
};

function fieldValues(fileName: string, fieldName: string): string[] {
	const raw = fs.readFileSync(path.join(CLASS_DIR, fileName), "utf8");
	const match = /^---\n([\s\S]*?)\n---/.exec(raw);
	const doc = YAML.parse(match?.[1] ?? "") as { fields?: ClassField[] };
	const field = doc.fields?.find((item) => item.name === fieldName);
	return Object.values(field?.options?.valuesList ?? {});
}

(inVault ? describe : describe.skip)("content class files", () => {
	it("includes learning in the Task type values", () => {
		expect(fieldValues("Task.md", "type")).toContain("learning");
	});

	it("gives Media the priority values none, low, medium, high, and urgent", () => {
		expect(fieldValues("Media.md", "priority")).toEqual([
			"none",
			"low",
			"medium",
			"high",
			"urgent",
		]);
	});

	it("keeps Company priority at low, medium, and high", () => {
		expect(fieldValues("Company.md", "priority")).toEqual(["low", "medium", "high"]);
	});

	it.each(["Media.md", "Item.md", "Application.md", "Goal.md", "Company.md", "Question.md"])(
		"gives %s the shared status values",
		(fileName) => {
			expect(fieldValues(fileName, "status")).toEqual([...STATUS_VALUES]);
		}
	);

	it("does not change a note that stores another status when the class files are read", () => {
		const notePath = path.join(
			VAULT,
			"_task_notes/Tasks/Give content notes the task card and running view.md"
		);
		const before = fs.readFileSync(notePath, "utf8");

		fieldValues("Task.md", "type");

		expect(fs.readFileSync(notePath, "utf8")).toBe(before);
		expect(before).toContain("status: todo");
	});
});
