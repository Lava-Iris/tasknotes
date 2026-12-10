import { checkTimeBlockOccurrence } from "../../../src/services/timeBlockOccurrence";

const WINDOW = {
	path: "blocks/Focus.md",
	covers: ["Media"],
	windowStart: "2026-12-08T09:00:00",
	windowEnd: "2026-12-08T10:00:00",
	nextStart: "2026-12-09T09:00:00",
	completeInstances: [] as string[],
};

function check(overrides: Partial<Parameters<typeof checkTimeBlockOccurrence>[0]> = {}) {
	return checkTimeBlockOccurrence({
		block: WINDOW,
		notes: [],
		now: "2026-12-08T11:00:00",
		obsidianWasClosed: false,
		hangPaths: [],
		...overrides,
	});
}

describe("checkTimeBlockOccurrence", () => {
	it("stores the occurrence complete and leaves the next occurrence", () => {
		const result = check({
			notes: [
				{
					path: "media/Show.md",
					fileClass: "Media",
					timeEntries: [{ startTime: "2026-12-08T09:15:00" }],
				},
			],
		});

		expect(result.completeInstances).toContain("2026-12-08");
		expect(result.completeInstances).not.toContain("2026-12-09");
	});

	it("leaves the occurrence incomplete when no time entry starts during the window", () => {
		const result = check({
			notes: [
				{
					path: "media/Show.md",
					fileClass: "Media",
					timeEntries: [{ startTime: "2026-12-08T11:15:00" }],
				},
			],
		});

		expect(result.completeInstances).toEqual([]);
	});

	it("runs the check on the next launch when Obsidian was closed through the end of the window", () => {
		const result = check({
			obsidianWasClosed: true,
			notes: [
				{
					path: "media/Show.md",
					fileClass: "Media",
					timeEntries: [{ startTime: "2026-12-08T09:15:00" }],
				},
			],
		});

		expect(result.ranOnLaunch).toBe(true);
		expect(result.completeInstances).toContain("2026-12-08");
	});

	it("reports a note that does not finish and still completes from a note that did", () => {
		const result = check({
			hangPaths: ["media/Hung.md"],
			notes: [
				{
					path: "media/Show.md",
					fileClass: "Media",
					timeEntries: [{ startTime: "2026-12-08T09:15:00" }],
				},
				{ path: "media/Hung.md", fileClass: "Media", timeEntries: [] },
			],
		});

		expect(result.reports).toContain("media/Hung.md");
		expect(result.completeInstances).toContain("2026-12-08");
	});
});
