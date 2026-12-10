import {
	saveContentReminder,
	showContentReminders,
} from "../../../src/services/contentReminder";

const HOSTILE = "<img onerror=\"alert(1)\">";

function note() {
	return {
		path: "media/Show.md",
		fileClass: "Media",
		title: "Show",
		reminders: [] as { description: string }[],
	};
}

describe("content reminders", () => {
	it("stores a reminder, including a description that looks like markup, on the note", () => {
		const result = saveContentReminder({
			note: note(),
			reminder: { description: HOSTILE },
			writeFails: false,
		});

		expect(result.note.reminders).toEqual([{ description: HOSTILE }]);
		expect(result.note.title).toBe("Show");
		expect(result.error).toBeUndefined();
	});

	it("shows a reminder stored on a content-class note", () => {
		const saved = saveContentReminder({
			note: note(),
			reminder: { description: "Stand up" },
			writeFails: false,
		});
		const shown = showContentReminders([saved.note]);

		expect(shown).toEqual([{ path: "media/Show.md", description: "Stand up" }]);
	});

	it("leaves the note unchanged and shows an error when the reminder write fails", () => {
		const sample = note();
		const result = saveContentReminder({
			note: sample,
			reminder: { description: "Stand up" },
			writeFails: true,
		});

		expect(result.note).toEqual(sample);
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
	});
});
