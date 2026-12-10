import { matchCovers } from "../../../src/services/timeBlockCovers";

const NOTES = [
	{ path: "media/Show.md", fileClass: "Media" },
	{ path: "tasks/Write.md", fileClass: "Task" },
	{ path: "projects/Bridge.md", fileClass: "Project" },
	{ path: "events/Talk.md", fileClass: "Event" },
];

describe("matchCovers", () => {
	it("matches Media notes and does not match a Task note", () => {
		const result = matchCovers(["Media"], NOTES);

		expect(result.map((note) => note.path)).toEqual(["media/Show.md"]);
	});

	it("matches Task, Project, and Event notes when covers is Task", () => {
		const result = matchCovers(["Task"], NOTES);

		expect(result.map((note) => note.path)).toEqual([
			"tasks/Write.md",
			"projects/Bridge.md",
			"events/Talk.md",
		]);
	});

	it("returns an empty list when no note has a covered class", () => {
		const result = matchCovers(["Media"], [
			{ path: "tasks/Write.md", fileClass: "Task" },
		]);

		expect(result).toEqual([]);
	});
});
