import {
	applySkipToBalance,
	openingApp,
	requestRest,
} from "../../../src/services/appLimits";

const NOW = "2026-12-08T15:00:00";

describe("openingApp", () => {
	it.each(["TikTok", "Instagram", "game"] as const)(
		"keeps %s closed and shows the reason while an urgent note is open",
		(app) => {
			const result = openingApp({
				app,
				openNotes: [{ priority: "urgent" }],
				lastOpenedAt: null,
				now: NOW,
				canReadVault: true,
				lastUrgent: false,
				phoneOff: false,
				actor: "device",
			});

			expect(result.closed).toBe(true);
			expect(result.reason.length).toBeGreaterThan(0);
		}
	);

	it("keeps an app closed when it was opened less than four hours ago", () => {
		const result = openingApp({
			app: "TikTok",
			openNotes: [{ priority: "low" }],
			lastOpenedAt: "2026-12-08T11:30:00",
			now: NOW,
			canReadVault: true,
			lastUrgent: false,
			phoneOff: false,
			actor: "device",
		});

		expect(result.closed).toBe(true);
	});

	it("checks a vault-reading device at the open attempt and again within 10 minutes", () => {
		const result = openingApp({
			app: "TikTok",
			openNotes: [{ priority: "urgent" }],
			lastOpenedAt: null,
			now: NOW,
			canReadVault: true,
			lastUrgent: false,
			phoneOff: false,
			actor: "device",
		});

		expect(result.closed).toBe(true);
		expect(result.nextCheckWithinMs).toBeGreaterThanOrEqual(0);
		expect(result.nextCheckWithinMs).toBeLessThanOrEqual(10 * 60 * 1000);
	});

	it("keeps the last urgent state when the device cannot read the vault", () => {
		const result = openingApp({
			app: "TikTok",
			openNotes: [],
			lastOpenedAt: null,
			now: NOW,
			canReadVault: false,
			lastUrgent: true,
			phoneOff: false,
			actor: "device",
		});

		expect(result.urgentState).toBe(true);
	});

	it("does not close an app on a phone that is off", () => {
		const result = openingApp({
			app: "TikTok",
			openNotes: [{ priority: "urgent" }],
			lastOpenedAt: "2026-12-08T14:00:00",
			now: NOW,
			canReadVault: true,
			lastUrgent: true,
			phoneOff: true,
			actor: "server",
		});

		expect(result.closed).toBe(false);
	});
});

describe("requestRest", () => {
	it("allows the first 30-minute rest of the day", () => {
		const result = requestRest({ kind: "30", history: [], now: NOW });

		expect(result.allowed).toBe(true);
	});

	it("allows a second 30-minute rest at least two hours later", () => {
		const result = requestRest({
			kind: "30",
			history: [{ at: "2026-12-08T10:00:00", kind: "30" }],
			now: "2026-12-08T12:00:00",
		});

		expect(result.allowed).toBe(true);
	});

	it("refuses a second 30-minute rest sooner than two hours", () => {
		const result = requestRest({
			kind: "30",
			history: [{ at: "2026-12-08T11:00:00", kind: "30" }],
			now: "2026-12-08T12:00:00",
		});

		expect(result.allowed).toBe(false);
	});

	it("refuses a third 30-minute rest", () => {
		const result = requestRest({
			kind: "30",
			history: [
				{ at: "2026-12-08T09:00:00", kind: "30" },
				{ at: "2026-12-08T12:00:00", kind: "30" },
			],
			now: NOW,
		});

		expect(result.allowed).toBe(false);
	});

	it("allows a 5-minute rest when the current hour has none", () => {
		const result = requestRest({
			kind: "5",
			history: [{ at: "2026-12-08T14:30:00", kind: "5" }],
			now: NOW,
		});

		expect(result.allowed).toBe(true);
	});

	it("refuses another 5-minute rest in the same hour", () => {
		const result = requestRest({
			kind: "5",
			history: [{ at: "2026-12-08T15:10:00", kind: "5" }],
			now: "2026-12-08T15:40:00",
		});

		expect(result.allowed).toBe(false);
	});
});

describe("applySkipToBalance", () => {
	it("decreases the rest balance by the skip cost when the balance covers it", () => {
		const result = applySkipToBalance({
			balanceMinutes: 40,
			costMinutes: 30,
			accepted: true,
		});

		expect(result.balanceMinutes).toBe(10);
	});
});
