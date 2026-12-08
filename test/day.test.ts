import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
	DATA_FORMAT,
	dateKey,
	eventsFor,
	gather,
	rememberOnce,
	withOnce,
	loadProgress,
	PROGRESS_KEY,
	saveProgress,
	tickMilestone,
	unlocked,
	hourLabel,
	inWindow,
	loadTicks,
	saveTicks,
	STORAGE_KEY,
	timeOfDay,
	toggle,
	toggleAll,
	weekdayOf,
	weekOf,
	windowLabel,
	windowState,
	WEEKDAYS,
	type DailyData,
} from "../src/lib/day.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DATA = join(ROOT, "public", "data");
const releases = readdirSync(DATA);
const latest = JSON.parse(readFileSync(join(DATA, releases.sort().at(-1)!, "daily.json"), "utf8")) as DailyData;

class MemoryStore {
	items = new Map<string, string>();
	getItem = (k: string) => this.items.get(k) ?? null;
	setItem = (k: string, v: string) => void this.items.set(k, v);
}

describe("the data", () => {
	for (const release of releases) {
		test(`release ${release} is in the format the page reads`, () => {
			const data = JSON.parse(readFileSync(join(DATA, release, "daily.json"), "utf8")) as DailyData;
			assert.equal(data.format, DATA_FORMAT);
			assert.equal(data.release, release);
			assert.deepEqual(data.weekdays, [...WEEKDAYS]);
			for (const e of data.events) assert.ok(e.days.length > 0 && e.days.every((d) => WEEKDAYS.includes(d)), e.id);
		});
	}
});

describe("a day's events", () => {
	test("Monday has the every-day events, then Monday's", () => {
		const { daily, today } = eventsFor(latest, "MONDAY");
		assert.ok(daily.some((e) => e.id === "day-swarm"));
		assert.ok(daily.every((e) => e.days.length === 7));
		assert.deepEqual(
			today.map((e) => e.id).filter((id) => ["monica", "bargain-shop", "clefairy-dance", "rival-indigo"].includes(id)).sort(),
			["bargain-shop", "clefairy-dance", "monica", "rival-indigo"],
		);
		assert.ok(!today.some((e) => e.id === "bug-contest"));
	});

	test("the Bug Catching Contest is on Tuesday, Thursday, Saturday and Sunday", () => {
		const on = WEEKDAYS.filter((d) => eventsFor(latest, d).today.some((e) => e.id === "bug-contest"));
		assert.deepEqual(on, ["SUNDAY", "TUESDAY", "THURSDAY", "SATURDAY"]);
	});

	test("every weekday has three or four rematch calls", () => {
		for (const d of WEEKDAYS) assert.ok([3, 4].includes(latest.rematches[d].length), d);
	});
});

describe("time windows", () => {
	test("a window is open from its start up to its end", () => {
		const daisy = { from: 15, to: 16 };
		assert.equal(inWindow(daisy, 14), false);
		assert.equal(inWindow(daisy, 15), true);
		assert.equal(inWindow(daisy, 16), false);
		assert.deepEqual([14, 15, 16].map((h) => windowState(daisy, h)), ["later", "open", "over"]);
	});

	test("a window past midnight is open late and early, and never over", () => {
		const night = { from: 20, to: 4 };
		assert.deepEqual([3, 4, 12, 20, 23].map((h) => inWindow(night, h)), [true, false, false, true, true]);
		assert.equal(windowState(night, 12), "later");
	});

	test("the game's times of day", () => {
		assert.deepEqual([4, 9, 10, 16, 17, 19, 20, 0, 3].map((h) => timeOfDay(latest, h)),
			["Morning", "Morning", "Day", "Day", "Evening", "Evening", "Night", "Night", "Night"]);
	});

	test("hours read like a clock", () => {
		assert.deepEqual([0, 4, 12, 15, 24].map(hourLabel), ["midnight", "4 AM", "noon", "3 PM", "midnight"]);
		assert.equal(windowLabel({ from: 17, to: 24 }), "5 PM to midnight");
	});
});

describe("ticked boxes", () => {
	test("they stay ticked for the day", () => {
		const store = new MemoryStore();
		let ticks = loadTicks(store, "2026-12-07");
		ticks = toggle(ticks, "crane-game", true);
		saveTicks(store, ticks);
		assert.deepEqual(loadTicks(store, "2026-12-07").done, ["crane-game"]);
	});

	test("a new day starts with none ticked", () => {
		const store = new MemoryStore();
		saveTicks(store, { date: "2026-12-07", done: ["crane-game"] });
		assert.deepEqual(loadTicks(store, "2026-12-08"), { date: "2026-12-08", done: [] });
	});

	test("unticking removes it, and a broken save starts afresh", () => {
		assert.deepEqual(toggle({ date: "d", done: ["a", "b"] }, "a", false).done, ["b"]);
		const store = new MemoryStore();
		store.setItem(STORAGE_KEY, "{not json");
		assert.deepEqual(loadTicks(store, "d").done, []);
	});

	test("the day is the local date", () => {
		const late = new Date(2026, 11, 7, 23, 59);
		assert.equal(dateKey(late), "2026-12-07");
		assert.equal(weekdayOf(late), "MONDAY");
		assert.equal(dateKey(new Date(2026, 11, 8, 0, 0)), "2026-12-08");
	});
});

describe("groups", () => {
	test("a group's run of events becomes one item, in place", () => {
		const items = gather(latest.events);
		const group = items.find((i) => "group" in i && i.group === "Mystery Gifts");
		assert.ok(group && "events" in group);
		assert.deepEqual(group.events.map((e) => e.name), ["Carrie", "Kim", "Charlie"]);
		const radio = items.find((i) => "group" in i && i.group === "Radio events");
		assert.ok(radio && "events" in radio);
		assert.deepEqual(radio.events.map((e) => e.id), ["day-swarm", "evening-swarm", "buena"]);
		// Each group of n events takes one item instead of n
		assert.equal(items.length, latest.events.length - (3 - 1) - (3 - 1));
		const flat = items.flatMap((i) => ("group" in i ? i.events : [i.event]));
		assert.deepEqual(flat.map((e) => e.id), latest.events.map((e) => e.id));
	});

	test("a group's box ticks and unticks all its events, leaving the rest", () => {
		const start = { date: "2026-12-06", done: ["crane-game", "mystery-gift-kim"] };
		const ids = ["mystery-gift-carrie", "mystery-gift-kim", "mystery-gift-charlie"];
		const on = toggleAll(start, ids, true);
		assert.deepEqual([...on.done].sort(), ["crane-game", ...ids].sort());
		assert.deepEqual(toggleAll(on, ids, false).done, ["crane-game"]);
	});
});

describe("game progress", () => {
	const ms = latest.milestones;

	test("ticking a milestone ticks the earlier ones; unticking leaves the rest", () => {
		assert.deepEqual(tickMilestone(ms, [], "radio-tower", true).sort(), ["radio-and-coin-case", "radio-tower", "surf"]);
		assert.deepEqual(tickMilestone(ms, ["radio-and-coin-case", "surf", "radio-tower"], "surf", false), ["radio-and-coin-case", "radio-tower"]);
		assert.deepEqual(tickMilestone(ms, ["elite-four"], "radio-and-coin-case", true).sort(), ["elite-four", "radio-and-coin-case"]);
	});

	test("an event is unlocked by its milestone, or always without one", () => {
		const lapras = latest.events.find((e) => e.id === "lapras")!;
		const carrie = latest.events.find((e) => e.id === "mystery-gift-carrie")!;
		assert.equal(unlocked(lapras, []), false);
		assert.equal(unlocked(lapras, ["surf"]), true);
		assert.equal(unlocked(carrie, []), true);
		for (const e of latest.events) if (e.needs) assert.ok(ms.some((m) => m.id === e.needs), e.id);
	});

	test("progress is kept apart from the daily ticks and survives a bad value", () => {
		const map = new Map<string, string>();
		const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
		saveProgress(store, ["surf"]);
		assert.deepEqual(loadProgress(store), ["surf"]);
		assert.ok(map.has(PROGRESS_KEY));
		assert.notEqual(PROGRESS_KEY as string, STORAGE_KEY);
		map.set(PROGRESS_KEY, "{not json");
		assert.deepEqual(loadProgress(store), []);
	});
});

describe("once-only events", () => {
	test("ticking one remembers it for later days; unticking forgets it; others aren't kept", () => {
		const once = rememberOnce(latest.events, [], ["sunny", "crane-game"], true);
		assert.deepEqual(once, ["sunny"]);
		const nextWeek = withOnce({ date: "2026-12-13", done: [] }, once);
		assert.deepEqual(nextWeek.done, ["sunny"]);
		assert.deepEqual(rememberOnce(latest.events, once, ["sunny"], false), []);
		assert.ok(latest.events.find((e) => e.id === "sunny")?.once);
	});
});

describe("the week cards' dates", () => {
	test("this week runs Sunday to Saturday around today, across a month end", () => {
		const week = weekOf(new Date(2026, 11, 31, 15)); // a Thursday
		assert.deepEqual(week.map(dateKey), ["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
		assert.equal(weekOf(new Date(2026, 11, 6)).map(dateKey)[0], "2026-12-06");
	});
});
