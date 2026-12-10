import { answerExpiresOnDue, listExpiresOnDue } from "../../../src/services/expiresOnDue";

const NOW = "2026-12-08T12:00:00";

type ExpireNote = {
	path: string;
	hasStatus: boolean;
	status?: string;
	expiresOnDue: boolean;
	due?: string | null;
	timeEntries: { startTime: string; endTime?: string }[];
};

function note(overrides: Partial<ExpireNote> = {}): ExpireNote {
	return {
		path: "items/Milk.md",
		hasStatus: true,
		status: "todo",
		expiresOnDue: true,
		due: "2026-12-01T08:00:00",
		timeEntries: [],
		...overrides,
	};
}

describe("listExpiresOnDue", () => {
	it("lists a note whose due has passed and whose status is still open", () => {
		const result = listExpiresOnDue({ notes: [note()], now: NOW });

		expect(result.list).toEqual(["items/Milk.md"]);
	});

	it.each([
		{ label: "done", note: note({ status: "done" }) },
		{ label: "expired", note: note({ status: "expired" }) },
		{ label: "archived", note: note({ status: "archived" }) },
		{ label: "a class with no status", note: note({ hasStatus: false, status: undefined }) },
	])("does not list or write a note that is $label", ({ note: sample }) => {
		const result = listExpiresOnDue({ notes: [sample], now: NOW });

		expect(result.list).toEqual([]);
		expect(result.notes).toEqual([sample]);
	});

	it.each([null, ""] as const)("skips a note whose due is empty (%p)", (due) => {
		const sample = note({ due });
		const result = listExpiresOnDue({ notes: [sample], now: NOW });

		expect(result.list).toEqual([]);
		expect(result.notes).toEqual([sample]);
	});

	it("writes a time onto a date-only due when the note is listed", () => {
		const result = listExpiresOnDue({
			notes: [note({ due: "2026-12-01" })],
			now: NOW,
		});

		expect(result.list).toEqual(["items/Milk.md"]);
		expect(result.notes[0].due).toMatch(/T\d{2}:\d{2}/);
		expect(result.notes[0].due).not.toBe("2026-12-01");
	});

	it("lists the same unanswered notes on the next launch", () => {
		const notes = [note()];
		const first = listExpiresOnDue({ notes, now: NOW });
		const second = listExpiresOnDue({ notes: first.notes, now: "2026-12-09T12:00:00" });

		expect(second.list).toEqual(first.list);
		expect(second.notes[0].status).toBe("todo");
	});

	it("reports a note that does not finish and does not block the card", () => {
		const finished = note();
		const hung = note({ path: "items/Hung.md" });
		const result = listExpiresOnDue({
			notes: [finished, hung],
			now: NOW,
			hangPaths: [hung.path],
		});

		expect(result.list).toContain(finished.path);
		expect(result.reports).toContain(hung.path);
		expect(result.cardBlocked).toBe(false);
	});
});

describe("answerExpiresOnDue", () => {
	it("sets done and stops an open timer when the answer is yes", () => {
		const result = answerExpiresOnDue({
			note: note({ timeEntries: [{ startTime: "2026-12-08T09:00:00" }] }),
			answer: "yes",
			now: NOW,
		});

		expect(result.note.status).toBe("done");
		expect(result.note.timeEntries[0].endTime).toBe(NOW);
	});

	it("sets expired when the answer is no", () => {
		const result = answerExpiresOnDue({ note: note(), answer: "no", now: NOW });

		expect(result.note.status).toBe("expired");
	});

	it("leaves the note unchanged and reports the failure when the answer cannot be saved", () => {
		const sample = note({ status: "todo" });
		const result = answerExpiresOnDue({
			note: sample,
			answer: "yes",
			now: NOW,
			writeFails: true,
		});

		expect(result.note).toEqual(sample);
		expect(result.reported).toEqual(expect.any(String));
		expect(result.reported?.length).toBeGreaterThan(0);
	});
});
