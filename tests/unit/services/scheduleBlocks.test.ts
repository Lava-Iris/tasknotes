import { applyScheduleWrite, deriveSchedule } from "../../../src/services/scheduleBlocks";

const DUE = "2026-12-08";
const NOW = "2026-12-08T12:00:00";

function derive(overrides: Partial<Parameters<typeof deriveSchedule>[0]> = {}) {
	return deriveSchedule({
		schedule: [{ hours: 1 }],
		due: DUE,
		timeEstimate: 60,
		status: "todo",
		classDefaultStart: null,
		now: NOW,
		...overrides,
	});
}

describe("deriveSchedule", () => {
	it("uses the class default start when a block has no start", () => {
		const result = derive({ classDefaultStart: "07:30", schedule: [{ hours: 1 }] });

		expect(result.blocks[0].start).toBe("2026-12-08T07:30:00");
	});

	it("uses 6:00 local on the due date when a block has no start and no class default", () => {
		const result = derive({ classDefaultStart: null, schedule: [{ hours: 1 }] });

		expect(result.blocks[0].start).toBe("2026-12-08T06:00:00");
	});

	it.each([
		{ label: "missing", hours: undefined },
		{ label: "zero", hours: 0 },
		{ label: "negative", hours: -2 },
	])("sets hours to timeEstimate / 60 when hours are $label", ({ hours }) => {
		const result = derive({ timeEstimate: 90, schedule: [{ start: "2026-12-08T10:00:00", hours }] });

		expect(result.blocks[0].hours).toBe(1.5);
		expect(result.timeEstimate).toBe(90);
	});

	it.each([
		{ label: "missing", timeEstimate: undefined },
		{ label: "not a number of minutes", timeEstimate: "soon" },
	])("uses 1 hour and clears a $label timeEstimate", ({ timeEstimate }) => {
		const result = derive({
			timeEstimate,
			schedule: [{ start: "2026-12-08T10:00:00", hours: 0 }],
		});

		expect(result.blocks[0].hours).toBe(1);
		expect(result.timeEstimate).toBeNull();
	});

	it("ends a block at start plus hours in local time", () => {
		const result = derive({
			schedule: [{ start: "2026-12-08T10:00:00", hours: 1.5 }],
		});

		expect(result.blocks[0].end).toBe("2026-12-08T11:30:00");
	});

	it("sets scheduled to the start of the earliest block that has not ended", () => {
		const result = derive({
			schedule: [
				{ start: "2026-12-08T08:00:00", hours: 1 },
				{ start: "2026-12-08T15:00:00", hours: 1 },
				{ start: "2026-12-08T13:00:00", hours: 1 },
			],
		});

		expect(result.scheduled).toBe("2026-12-08T13:00:00");
	});

	it("hides unfinished blocks while status is done, keeps past blocks, and keeps an edited block hidden", () => {
		const hidden = derive({
			status: "done",
			schedule: [
				{ start: "2026-12-08T08:00:00", hours: 1 },
				{ start: "2026-12-08T13:00:00", hours: 1 },
			],
		});
		const edited = derive({
			status: "done",
			schedule: [
				{ start: "2026-12-08T08:00:00", hours: 1 },
				{ start: "2026-12-08T13:00:00", hours: 3 },
			],
		});

		expect(hidden.blocks[0]).toMatchObject({ hidden: false, calendarEntry: true });
		expect(hidden.blocks[1]).toMatchObject({ hidden: true, calendarEntry: false });
		expect(edited.blocks[1].hidden).toBe(true);
	});

	it("shows a block that has not ended once status leaves done", () => {
		const result = derive({
			status: "todo",
			schedule: [{ start: "2026-12-08T13:00:00", hours: 1 }],
		});

		expect(result.blocks[0].hidden).toBe(false);
		expect(result.blocks[0].calendarEntry).toBe(true);
	});

	it("makes a visible block its own calendar entry and does not start a timer", () => {
		const result = derive({
			schedule: [{ start: "2026-12-08T13:00:00", hours: 1 }],
		});

		expect(result.blocks).toHaveLength(1);
		expect(result.blocks[0].calendarEntry).toBe(true);
		expect(result.blocks[0].startsTimer).toBe(false);
	});

	it("leaves the stored schedule unchanged when a value cannot be stored", () => {
		const stored = [{ start: "2026-12-08T10:00:00", hours: 1 }];
		const result = applyScheduleWrite({
			frontmatter: { schedule: stored, title: "Keep" },
			schedule: [{ start: "2026-12-08T10:00:00", hours: "nope" }],
		});

		expect(result.frontmatter.schedule).toEqual(stored);
		expect(result.frontmatter.title).toBe("Keep");
		expect(result.error).toEqual(expect.any(String));
		expect(result.error?.length).toBeGreaterThan(0);
	});
});
