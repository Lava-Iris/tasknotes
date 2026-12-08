import { planNoteTimer } from "../../../src/services/task-service/taskTimeTrackingPlanning";

const NOW = "2026-12-08T10:00:00";
const LATER = "2026-12-08T11:00:00";
const CLOSED_AT = "2026-12-08T10:30:00";

type Note = {
	path: string;
	status?: string;
	hasStatusField: boolean;
	timeEntries: { startTime: string; endTime?: string }[];
	compulsory: boolean;
	reminders: { description: string }[];
};

function note(overrides: Partial<Note> = {}): Note {
	return {
		path: "notes/One.md",
		status: "todo",
		hasStatusField: true,
		timeEntries: [],
		compulsory: false,
		reminders: [],
		...overrides,
	};
}

function openEntry() {
	return { startTime: "2026-12-08T09:00:00" };
}

function run(overrides: Partial<Parameters<typeof planNoteTimer>[0]> = {}) {
	return planNoteTimer({
		command: "start",
		notes: [note()],
		targetPath: "notes/One.md",
		now: NOW,
		...overrides,
	});
}

function targetOf(result: { notes: Note[] }, notePath = "notes/One.md"): Note {
	const found = result.notes.find((item) => item.path === notePath);
	expect(found).toBeDefined();
	return found as Note;
}

describe("planNoteTimer", () => {
	it("keeps the first timer open and sets the second note to active", () => {
		const first = note({
			path: "notes/First.md",
			status: "active",
			timeEntries: [openEntry()],
		});
		const second = note({ path: "notes/Second.md", status: "todo" });
		const result = run({ notes: [first, second], targetPath: second.path });
		const started = targetOf(result, second.path);

		expect(targetOf(result, first.path).timeEntries).toEqual([openEntry()]);
		expect(started.status).toBe("active");
		expect(started.timeEntries.some((entry) => entry.endTime === undefined)).toBe(true);
	});

	it("starts a timer without writing status and shows Pause when the class has no status", () => {
		const result = run({
			notes: [note({ hasStatusField: false, status: undefined })],
		});
		const started = targetOf(result);

		expect(started.status).toBeUndefined();
		expect(started.timeEntries.some((entry) => entry.endTime === undefined)).toBe(true);
		expect(result.control).toBe("Pause");
	});

	it("starts a timer and leaves status active when status is already active", () => {
		const result = run({ notes: [note({ status: "active" })] });
		const started = targetOf(result);

		expect(started.status).toBe("active");
		expect(started.timeEntries.some((entry) => entry.endTime === undefined)).toBe(true);
	});

	it("returns Already running and writes nothing when a timer is already open", () => {
		const existing = [note({ status: "active", timeEntries: [openEntry()] })];
		const result = run({ notes: existing });

		expect(result.message).toBe("Already running");
		expect(result.notes).toEqual(existing);
	});

	it.each(["done", "expired", "archived", "backburner"])(
		"shows an error and writes nothing when status is %s",
		(status) => {
			const existing = [note({ status })];
			const result = run({ notes: existing });

			expect(result.error).toEqual(expect.any(String));
			expect(result.error?.length).toBeGreaterThan(0);
			expect(result.notes).toEqual(existing);
		}
	);

	it.each(["pause", "stop"] as const)(
		"%s closes the open timer and leaves status unchanged",
		(command) => {
			const result = run({
				command,
				notes: [note({ status: "active", timeEntries: [openEntry()] })],
			});
			const stopped = targetOf(result);

			expect(stopped.status).toBe("active");
			expect(stopped.timeEntries[0].endTime).toBe(NOW);
		}
	);

	it("returns No timer and writes nothing when Pause or Stop has no open timer", () => {
		const existing = [note({ status: "active" })];
		const result = run({ command: "pause", notes: existing });

		expect(result.message).toBe("No timer");
		expect(result.notes).toEqual(existing);
	});

	it("stores a reminder and leaves the timer open when the planned end arrives", () => {
		const result = run({
			command: "tick",
			now: LATER,
			plannedEnd: LATER,
			notes: [note({ status: "active", timeEntries: [openEntry()] })],
		});
		const ticking = targetOf(result);

		expect(ticking.reminders.length).toBeGreaterThan(0);
		expect(ticking.timeEntries[0].endTime).toBeUndefined();
	});

	it("stops the timer, leaves status unchanged, and shows a prompt when End runs", () => {
		const result = run({
			command: "end",
			notes: [note({ status: "active", timeEntries: [openEntry()] })],
		});
		const ended = targetOf(result);

		expect(ended.status).toBe("active");
		expect(ended.timeEntries[0].endTime).toBe(NOW);
		expect(result.promptShown).toBe(true);
	});

	it("leaves the timer stopped and the status unchanged when the end prompt is dismissed", () => {
		const ended = run({
			command: "end",
			notes: [note({ status: "active", timeEntries: [openEntry()] })],
		});
		const dismissed = run({
			command: "dismiss",
			notes: ended.notes,
			now: LATER,
		});

		expect(targetOf(dismissed).status).toBe("active");
		expect(targetOf(dismissed).timeEntries[0].endTime).toBe(NOW);
	});

	it("keeps the time entry open, includes the closed time, shows the reminder, and keeps the timer running on launch", () => {
		const result = run({
			command: "launch",
			now: LATER,
			closedAt: CLOSED_AT,
			notes: [note({ status: "active", timeEntries: [openEntry()] })],
		});
		const relaunched = targetOf(result);

		expect(relaunched.timeEntries[0].endTime).toBeUndefined();
		expect(result.closedTimeIncluded).toBe(true);
		expect(result.reminderShown).toBe(true);
		expect(result.running).toBe(true);
	});

	it("shows the moment Obsidian closed and lets the logged time be edited", () => {
		const result = run({
			command: "launch",
			now: LATER,
			closedAt: CLOSED_AT,
			notes: [note({ status: "active", timeEntries: [openEntry()] })],
		});

		expect(result.closedAtShown).toBe(CLOSED_AT);
		expect(result.loggedTimeEditable).toBe(true);
	});

	it("writes nothing when a compulsory note is cancelled", () => {
		const existing = [note({ status: "active", compulsory: true, timeEntries: [openEntry()] })];
		const result = run({ command: "cancel", notes: existing });

		expect(result.notes).toEqual(existing);
	});

	it("shows the rows already built and an error when a live-list note does not finish", () => {
		const finished = note({ path: "notes/Finished.md" });
		const hung = note({ path: "notes/Hung.md" });
		const result = run({
			command: "refresh",
			notes: [finished, hung],
			hangPaths: [hung.path],
		});

		expect(result.rows.map((row) => row.path)).toContain(finished.path);
		expect(result.error).toContain(hung.path);
	});
});
