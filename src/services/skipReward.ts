const SKIP_COST: Record<string, number> = { high: 30, medium: 15, low: 5, none: 5 };
const SKIP_CAP: Record<string, number> = { high: 2, medium: 4, low: 6, none: 8 };
const NEXT_PRIORITY: Record<string, string> = {
	none: "low",
	low: "medium",
	medium: "high",
	high: "urgent",
};
const PRIORITY_MULTIPLIER: Record<string, number> = {
	none: 1,
	low: 1.25,
	medium: 1.5,
	high: 2,
	urgent: 2.5,
};
const ENERGY_MULTIPLIER: Record<string, number> = { low: 1, medium: 1.5, high: 2 };

export interface SkipRewardInput {
	action: "skip" | "price" | "points" | "reward";
	priority: string;
	skipCount: number;
	compulsory: boolean;
	minutes: number;
	energy: string | null;
	frog: boolean;
	points: number;
}

export interface SkipRewardResult {
	costMinutes?: number;
	refused: boolean;
	written: boolean;
	markedDone: boolean;
	priority: string;
	storyPoints?: number;
	reward?: number;
}

function storyPoints(minutes: number): number {
	if (minutes > 240) return 13;
	if (minutes >= 240) return 8;
	if (minutes >= 120) return 5;
	if (minutes >= 60) return 3;
	if (minutes >= 30) return 2;
	return 1;
}

export function skipReward(input: SkipRewardInput): SkipRewardResult {
	const costMinutes = SKIP_COST[input.priority] ?? 0;
	const base = {
		refused: false,
		written: false,
		markedDone: false,
		priority: input.priority,
	};
	if (input.action === "price") {
		return { ...base, costMinutes };
	}
	if (input.action === "points") {
		return { ...base, storyPoints: storyPoints(input.minutes) };
	}
	if (input.action === "reward") {
		const points = storyPoints(input.minutes);
		const energy = input.energy === null ? 1 : (ENERGY_MULTIPLIER[input.energy] ?? 1);
		const frog = input.frog ? 1.5 : 1;
		return {
			...base,
			storyPoints: points,
			reward: points * (PRIORITY_MULTIPLIER[input.priority] ?? 1) * energy * frog,
		};
	}

	if (input.compulsory || input.priority === "urgent") {
		return { ...base, costMinutes, refused: true };
	}
	const cap = SKIP_CAP[input.priority];
	if (cap !== undefined && input.skipCount >= cap) {
		return { ...base, costMinutes, refused: true };
	}
	const bumped =
		input.skipCount > 0 && input.skipCount % 2 === 0
			? (NEXT_PRIORITY[input.priority] ?? input.priority)
			: input.priority;
	return { ...base, costMinutes, written: true, priority: bumped };
}
