export interface RoutineStep {
	link: string;
	status: string | null;
	broken: boolean;
}

export interface RoutineStepResult {
	current: string | null;
	complete: boolean;
	shownBroken: string[];
	writtenDone: string[];
}

export function currentRoutineStep(input: { steps: RoutineStep[] }): RoutineStepResult {
	const shownBroken: string[] = [];
	let current: string | null = null;
	for (const step of input.steps) {
		if (step.broken) {
			shownBroken.push(step.link);
			continue;
		}
		if (step.status !== "done") {
			current = step.link;
			break;
		}
	}
	const realSteps = input.steps.filter((step) => !step.broken);
	const complete = current === null && realSteps.every((step) => step.status === "done");
	return { current, complete, shownBroken, writtenDone: [] };
}
