const TERMINAL = new Set(["done", "expired", "archived"]);

export interface ExpireNote {
	path: string;
	hasStatus: boolean;
	status?: string;
	expiresOnDue: boolean;
	due?: string | null;
	timeEntries: { startTime: string; endTime?: string }[];
}

export interface ListExpiresInput {
	notes: ExpireNote[];
	now: string;
	hangPaths?: string[];
}

export interface ListExpiresResult {
	list: string[];
	notes: ExpireNote[];
	reports: string[];
	cardBlocked: boolean;
}

export interface AnswerExpiresInput {
	note: ExpireNote;
	answer: "yes" | "no";
	now: string;
	writeFails?: boolean;
}

function withClock(due: string): string {
	return /^\d{4}-\d{2}-\d{2}$/.test(due) ? `${due}T23:59:00` : due;
}

function isListed(note: ExpireNote, now: string): boolean {
	if (!note.hasStatus || !note.expiresOnDue) {
		return false;
	}
	if (note.due == null || note.due === "") {
		return false;
	}
	if (note.status !== undefined && TERMINAL.has(note.status)) {
		return false;
	}
	return note.due < now;
}

export function listExpiresOnDue(input: ListExpiresInput): ListExpiresResult {
	const hang = new Set(input.hangPaths ?? []);
	const reports: string[] = [];
	const list: string[] = [];
	const notes = input.notes.map((note) => {
		if (hang.has(note.path)) {
			reports.push(note.path);
			return note;
		}
		if (!isListed(note, input.now)) {
			return note;
		}
		list.push(note.path);
		const due = note.due ?? "";
		if (due === withClock(due)) {
			return note;
		}
		return { ...note, due: withClock(due) };
	});
	return { list, notes, reports, cardBlocked: false };
}

export function answerExpiresOnDue(input: AnswerExpiresInput): {
	note: ExpireNote;
	reported?: string;
} {
	if (input.writeFails) {
		return { note: input.note, reported: "Could not save the answer" };
	}
	if (input.answer === "no") {
		return { note: { ...input.note, status: "expired" } };
	}
	return {
		note: {
			...input.note,
			status: "done",
			timeEntries: input.note.timeEntries.map((entry) =>
				entry.endTime === undefined ? { ...entry, endTime: input.now } : entry
			),
		},
	};
}
