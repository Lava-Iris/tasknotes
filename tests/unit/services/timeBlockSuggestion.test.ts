import {
	buildTimeBlockList,
	onOtherBlockScheduled,
	onScheduledStart,
} from "../../../src/services/timeBlockSuggestion";

const NOW = "2026-12-08T10:00:00";

function listed(overrides: Partial<Parameters<typeof buildTimeBlockList>[0]> = {}) {
	return buildTimeBlockList({
		covers: ["Media"],
		started: true,
		now: NOW,
		notes: [],
		hangPaths: [],
		...overrides,
	});
}

describe("time block suggestion", () => {
	it("does not start a timer when the scheduled start arrives and the user has not started the block", () => {
		const result = onScheduledStart({
			startedByUser: false,
			scheduledStart: NOW,
			now: NOW,
		});

		expect(result.timerStarted).toBe(false);
	});

	it("includes covered notes and excludes done, expired, archived, and backburner", () => {
		const result = listed({
			notes: [
				{ path: "media/Open.md", fileClass: "Media", status: "todo", due: "2026-12-08", priority: "high" },
				{ path: "media/Done.md", fileClass: "Media", status: "done", due: "2026-12-08", priority: "high" },
				{ path: "media/Expired.md", fileClass: "Media", status: "expired", due: "2026-12-08", priority: "high" },
				{ path: "media/Archived.md", fileClass: "Media", status: "archived", due: "2026-12-08", priority: "high" },
				{ path: "media/Back.md", fileClass: "Media", status: "backburner", due: "2026-12-08", priority: "high" },
				{ path: "tasks/Other.md", fileClass: "Task", status: "todo", due: "2026-12-08", priority: "high" },
			],
		});

		expect(result.paths).toEqual(["media/Open.md"]);
	});

	it("sorts a due and priority tie as active, then in-review, then todo", () => {
		const result = listed({
			notes: [
				{ path: "media/Todo.md", fileClass: "Media", status: "todo", due: "2026-12-08", priority: "high" },
				{ path: "media/Active.md", fileClass: "Media", status: "active", due: "2026-12-08", priority: "high" },
				{ path: "media/Review.md", fileClass: "Media", status: "in-review", due: "2026-12-08", priority: "high" },
			],
		});

		expect(result.paths).toEqual(["media/Active.md", "media/Review.md", "media/Todo.md"]);
	});

	it("returns an empty list and keeps the block running when nothing is covered", () => {
		const result = listed({
			notes: [
				{ path: "tasks/Other.md", fileClass: "Task", status: "todo", due: "2026-12-08", priority: "low" },
			],
		});

		expect(result.paths).toEqual([]);
		expect(result.blockRunning).toBe(true);
	});

	it("keeps the current timer open when another block's scheduled start arrives", () => {
		const result = onOtherBlockScheduled({
			currentRunning: true,
			otherStart: NOW,
			now: NOW,
		});

		expect(result.currentRunning).toBe(true);
		expect(result.reminderFired).toBe(true);
	});

	it("shows the rows already built and an error when a note does not finish", () => {
		const result = listed({
			hangPaths: ["media/Hung.md"],
			notes: [
				{ path: "media/Open.md", fileClass: "Media", status: "todo", due: "2026-12-08", priority: "high" },
				{ path: "media/Hung.md", fileClass: "Media", status: "todo", due: "2026-12-08", priority: "low" },
			],
		});

		expect(result.paths).toContain("media/Open.md");
		expect(result.error).toContain("media/Hung.md");
	});
});
