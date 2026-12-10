export interface ScheduleBlockInput {
	start?: string;
	hours?: unknown;
}

export interface DerivedBlock {
	start: string;
	hours: number;
	end: string;
	hidden: boolean;
	calendarEntry: boolean;
	startsTimer: boolean;
}

export interface DeriveScheduleInput {
	schedule: ScheduleBlockInput[];
	due?: string | null;
	timeEstimate?: number | string | null;
	status?: string;
	classDefaultStart: string | null;
	now: string;
}

export interface DeriveScheduleResult {
	blocks: DerivedBlock[];
	timeEstimate: number | null;
	scheduled: string | null;
}

export interface ApplyScheduleWriteInput {
	frontmatter: Record<string, unknown>;
	schedule: ScheduleBlockInput[];
}

export interface ApplyScheduleWriteResult {
	frontmatter: Record<string, unknown>;
	error?: string;
}

function clock(value: string): string {
	return value.split(":").length === 2 ? `${value}:00` : value;
}

function addHours(start: string, hours: number): string {
	const [day, time] = start.split("T");
	const [year, month, date] = day.split("-").map(Number);
	const [hour, minute, second] = time.split(":").map(Number);
	const totalSeconds = Math.round(hour * 3600 + minute * 60 + second + hours * 3600);
	const dayShift = Math.floor(totalSeconds / 86400);
	const seconds = ((totalSeconds % 86400) + 86400) % 86400;
	const next = new Date(Date.UTC(year, month - 1, date + dayShift));
	const pad = (value: number) => String(value).padStart(2, "0");
	return [
		`${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`,
		`${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`,
	].join("T");
}

function numericEstimate(value: DeriveScheduleInput["timeEstimate"]): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function deriveSchedule(input: DeriveScheduleInput): DeriveScheduleResult {
	const estimate = numericEstimate(input.timeEstimate);
	const day = input.due ? input.due.slice(0, 10) : input.now.slice(0, 10);
	const fallbackClock = input.classDefaultStart ? clock(input.classDefaultStart) : "06:00:00";
	const blocks = input.schedule.map((block) => {
		const start = block.start ?? `${day}T${fallbackClock}`;
		const givenHours = typeof block.hours === "number" && block.hours > 0 ? block.hours : null;
		const hours = givenHours ?? (estimate === null ? 1 : estimate / 60);
		const end = addHours(start, hours);
		const unfinished = end > input.now;
		const hidden = input.status === "done" && unfinished;
		return {
			start,
			hours,
			end,
			hidden,
			calendarEntry: !hidden,
			startsTimer: false,
		};
	});
	const upcoming = blocks.filter((block) => block.end > input.now);
	upcoming.sort((left, right) => left.start.localeCompare(right.start));
	return {
		blocks,
		timeEstimate: estimate,
		scheduled: upcoming[0]?.start ?? null,
	};
}

export function applyScheduleWrite(input: ApplyScheduleWriteInput): ApplyScheduleWriteResult {
	const storable = input.schedule.every(
		(block) => typeof block.hours === "number" && Number.isFinite(block.hours)
	);
	if (!storable) {
		return { frontmatter: input.frontmatter, error: "That schedule value cannot be stored" };
	}
	return { frontmatter: { ...input.frontmatter, schedule: input.schedule } };
}
