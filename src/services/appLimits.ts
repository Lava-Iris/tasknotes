const LIMITED_APPS = new Set(["TikTok", "Instagram", "game"]);
const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;

export interface OpenNote {
	priority?: string;
}

export interface OpeningAppInput {
	app: string;
	openNotes: OpenNote[];
	lastOpenedAt: string | null;
	now: string;
	canReadVault: boolean;
	lastUrgent: boolean;
	phoneOff: boolean;
	actor: string;
}

export interface OpeningAppResult {
	closed: boolean;
	reason: string;
	nextCheckWithinMs: number;
	urgentState: boolean;
}

export interface RestEvent {
	at: string;
	kind: "30" | "5";
}

export function openingApp(input: OpeningAppInput): OpeningAppResult {
	if (input.phoneOff) {
		return { closed: false, reason: "", nextCheckWithinMs: 0, urgentState: input.lastUrgent };
	}
	const urgent = input.canReadVault
		? input.openNotes.some((note) => note.priority === "urgent")
		: input.lastUrgent;
	const openedRecently =
		input.lastOpenedAt !== null &&
		Date.parse(input.now) - Date.parse(input.lastOpenedAt) < FOUR_HOURS_MS;
	const urgentApp = urgent && LIMITED_APPS.has(input.app);
	const closed = urgentApp || openedRecently;
	let reason = "";
	if (urgentApp) {
		reason = "An urgent note is open";
	} else if (openedRecently) {
		reason = "This app was opened less than four hours ago";
	}
	return {
		closed,
		reason,
		nextCheckWithinMs: input.canReadVault ? TEN_MINUTES_MS : 0,
		urgentState: urgent,
	};
}

export function requestRest(input: { kind: "30" | "5"; history: RestEvent[]; now: string }): {
	allowed: boolean;
} {
	if (input.kind === "5") {
		const hour = input.now.slice(0, 13);
		const used = input.history.some((event) => event.kind === "5" && event.at.slice(0, 13) === hour);
		return { allowed: !used };
	}
	const day = input.now.slice(0, 10);
	const today = input.history.filter((event) => event.kind === "30" && event.at.slice(0, 10) === day);
	if (today.length >= 2) {
		return { allowed: false };
	}
	const previous = today[today.length - 1];
	if (previous && Date.parse(input.now) - Date.parse(previous.at) < TWO_HOURS_MS) {
		return { allowed: false };
	}
	return { allowed: true };
}

export function applySkipToBalance(input: {
	balanceMinutes: number;
	costMinutes: number;
	accepted: boolean;
}): { balanceMinutes: number } {
	if (!input.accepted) {
		return { balanceMinutes: input.balanceMinutes };
	}
	return { balanceMinutes: input.balanceMinutes - input.costMinutes };
}
