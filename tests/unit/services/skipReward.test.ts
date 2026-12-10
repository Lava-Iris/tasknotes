import { skipReward } from "../../../src/services/skipReward";

const NEXT_PRIORITY: Record<string, string> = {
	none: "low",
	low: "medium",
	medium: "high",
};

function reward(overrides: Partial<Parameters<typeof skipReward>[0]> = {}) {
	return skipReward({
		action: "skip",
		priority: "low",
		skipCount: 0,
		compulsory: false,
		minutes: 60,
		energy: "medium",
		frog: true,
		points: 99,
		...overrides,
	});
}

describe("skipReward", () => {
	it.each([
		["high", 0, 30],
		["high", 1, 30],
		["medium", 0, 15],
		["medium", 1, 15],
		["low", 0, 5],
		["low", 1, 5],
		["none", 0, 5],
		["none", 1, 5],
	] as const)("prices a %s skip at skip count %s as %s minutes", (priority, skipCount, costMinutes) => {
		const result = reward({ action: "price", priority, skipCount });

		expect(result.costMinutes).toBe(costMinutes);
		expect(result.refused).toBe(false);
	});

	it.each([
		["high", 2],
		["medium", 4],
		["low", 6],
		["none", 8],
	] as const)("refuses a %s skip when the count is already %s and writes nothing", (priority, skipCount) => {
		const result = reward({ priority, skipCount });

		expect(result.refused).toBe(true);
		expect(result.written).toBe(false);
		expect(result.markedDone).toBe(false);
		expect(result.priority).toBe(priority);
	});

	it.each([
		{ label: "urgent", priority: "urgent" as const, compulsory: false },
		{ label: "compulsory", priority: "low" as const, compulsory: true },
	])("refuses a skip when the task is $label and writes nothing", ({ priority, compulsory }) => {
		const result = reward({ priority, compulsory, skipCount: 0 });

		expect(result.refused).toBe(true);
		expect(result.written).toBe(false);
		expect(result.markedDone).toBe(false);
	});

	it.each([
		["none", "low"],
		["low", "medium"],
		["medium", "high"],
	] as const)(
		"moves %s up to %s when a skip is accepted after two skips, and only one step",
		(priority, next) => {
			const result = reward({ priority, skipCount: 2 });

			expect(result.refused).toBe(false);
			expect(result.priority).toBe(next);
			expect(result.priority).toBe(NEXT_PRIORITY[priority]);
			expect(result.markedDone).toBe(false);
		}
	);

	it("does not mark the note done when a skip is accepted", () => {
		const result = reward({ priority: "low", skipCount: 0 });

		expect(result.refused).toBe(false);
		expect(result.markedDone).toBe(false);
	});

	it.each([
		[0, 1],
		[29, 1],
		[30, 2],
		[59, 2],
		[60, 3],
		[119, 3],
		[120, 5],
		[239, 5],
		[240, 8],
		[241, 13],
	] as const)("maps %s minutes to %s story points", (minutes, storyPoints) => {
		const result = reward({ action: "points", minutes });

		expect(result.storyPoints).toBe(storyPoints);
	});

	it("multiplies story points by priority, energy, and frog, and ignores a stored points value", () => {
		const result = reward({
			action: "reward",
			minutes: 60,
			priority: "medium",
			energy: "high",
			frog: true,
			points: 99,
		});

		expect(result.reward).toBe(13.5);
	});

	it("uses the priority after skip bumps as the reward multiplier", () => {
		const result = reward({
			action: "reward",
			minutes: 60,
			priority: "urgent",
			energy: "low",
			frog: true,
		});

		expect(result.reward).toBe(11.25);
	});

	it("multiplies a missing energy by 1", () => {
		const result = reward({
			action: "reward",
			minutes: 30,
			priority: "none",
			energy: null,
			frog: true,
		});

		expect(result.reward).toBe(3);
	});
});
