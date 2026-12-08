import { currentRoutineStep } from "../../../src/services/routineStep";

describe("currentRoutineStep", () => {
	it("selects the second step when the first is done and the second is not", () => {
		const result = currentRoutineStep({
			steps: [
				{ link: "tasks/First.md", status: "done", broken: false },
				{ link: "tasks/Second.md", status: "todo", broken: false },
			],
		});

		expect(result.current).toBe("tasks/Second.md");
		expect(result.complete).toBe(false);
	});

	it("shows a broken link and still reaches the later real step", () => {
		const result = currentRoutineStep({
			steps: [
				{ link: "tasks/Missing.md", status: null, broken: true },
				{ link: "tasks/Real.md", status: "todo", broken: false },
			],
		});

		expect(result.shownBroken).toContain("tasks/Missing.md");
		expect(result.current).toBe("tasks/Real.md");
	});

	it("does not write a broken link as done", () => {
		const result = currentRoutineStep({
			steps: [{ link: "tasks/Missing.md", status: null, broken: true }],
		});

		expect(result.writtenDone).toEqual([]);
	});

	it("shows a step with no status when no earlier real step is unfinished", () => {
		const result = currentRoutineStep({
			steps: [
				{ link: "tasks/First.md", status: "done", broken: false },
				{ link: "tasks/Open.md", status: null, broken: false },
			],
		});

		expect(result.current).toBe("tasks/Open.md");
	});

	it("shows the routine complete and has no current step when every real step is done", () => {
		const result = currentRoutineStep({
			steps: [
				{ link: "tasks/First.md", status: "done", broken: false },
				{ link: "tasks/Second.md", status: "done", broken: false },
			],
		});

		expect(result.complete).toBe(true);
		expect(result.current).toBeNull();
	});
});
