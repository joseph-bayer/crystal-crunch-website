// The checklist's logic, apart from the page: which events fall on a day, which time windows are
// open at an hour, and the ticked boxes kept for one local day. The data is crystal-crunch's
// utils/export_website_data.py output (public/data/<release>/daily.json).

export const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

// An hour range, from 0 to 24; `to` below `from` runs past midnight (night: 20 to 4).
export interface Window {
	from: number;
	to: number;
}

export interface DailyEvent {
	id: string;
	// Events listed together under one group show as one item with a box each (the Mystery Gifts)
	group?: string;
	// The game progress milestone the event waits on, if any
	needs?: string;
	name: string;
	what: string;
	where: string;
	days: Weekday[];
	time?: Window;
	once?: boolean;
	// A weekly event can be done on any day, once a week: the weekday its week starts on
	weekly?: Weekday;
}

export interface DailyData {
	format: number;
	release: string;
	weekdays: Weekday[];
	timesOfDay: ({ name: string } & Window)[];
	// Game progress, in story order
	milestones: Milestone[];
	events: DailyEvent[];
	rematches: Record<Weekday, string[]>;
	// Where each rematch trainer waits, e.g. Route 34
	rematchPlaces: Record<string, string>;
}

export interface Milestone {
	id: string;
	name: string;
}

export const DATA_FORMAT = 1;

export function weekdayOf(date: Date): Weekday {
	return WEEKDAYS[date.getDay()]!;
}

// The local date as YYYY-MM-DD: the key a day's ticks are kept under.
export function dateKey(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// This week's dates, Sunday first, for the week cards.
export function weekOf(date: Date): Date[] {
	return WEEKDAYS.map((_, i) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay() + i));
}

export const everyDay = (e: DailyEvent) => e.days.length === WEEKDAYS.length;

// Today's events: the every-day ones, then the ones for this weekday only.
export function eventsFor(data: DailyData, day: Weekday): { daily: DailyEvent[]; today: DailyEvent[] } {
	return {
		daily: data.events.filter(everyDay),
		today: data.events.filter((e) => !everyDay(e) && e.days.includes(day)),
	};
}

export type ListItem = { event: DailyEvent } | { group: string; events: DailyEvent[] };

// A list's events with each run of one group gathered into a single item.
export function gather(events: DailyEvent[]): ListItem[] {
	const items: ListItem[] = [];
	for (const event of events) {
		const last = items[items.length - 1];
		if (!event.group) items.push({ event });
		else if (last && "group" in last && last.group === event.group) last.events.push(event);
		else items.push({ group: event.group, events: [event] });
	}
	return items;
}

export function inWindow(w: Window, hour: number): boolean {
	return w.from <= w.to ? hour >= w.from && hour < w.to : hour >= w.from || hour < w.to;
}

export type WindowState = "open" | "later" | "over";

// Where today's hour sits against an event's window. A window past midnight is never over: it opens
// again tonight.
export function windowState(w: Window, hour: number): WindowState {
	if (inWindow(w, hour)) return "open";
	if (w.from > w.to) return "later";
	return hour < w.from ? "later" : "over";
}

export function timeOfDay(data: DailyData, hour: number): string {
	return data.timesOfDay.find((t) => inWindow(t, hour))?.name ?? "";
}

// An hour as a clock reads it: 0 and 24 are midnight, 12 is noon.
export function hourLabel(hour: number): string {
	if (hour % 24 === 0) return "midnight";
	if (hour === 12) return "noon";
	return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export function windowLabel(w: Window): string {
	return `${hourLabel(w.from)} to ${hourLabel(w.to)}`;
}

export const rematchId = (name: string) => `rematch:${name}`;

// The ticked boxes, kept for one local day. Anything stored for another day is dropped.
export interface Ticks {
	date: string;
	done: string[];
}

export const STORAGE_KEY = "crystal-crunch-checklist";

// The part of localStorage the ticks use (so the tests can hand in their own).
export interface KeyValueStore {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export function loadTicks(store: Pick<KeyValueStore, "getItem">, today: string): Ticks {
	try {
		const saved = JSON.parse(store.getItem(STORAGE_KEY) ?? "null") as Ticks | null;
		if (saved && saved.date === today && Array.isArray(saved.done)) return { date: today, done: saved.done.filter((d) => typeof d === "string") };
	} catch {
		// unreadable: start the day afresh
	}
	return { date: today, done: [] };
}

export function saveTicks(store: Pick<KeyValueStore, "setItem">, ticks: Ticks): void {
	store.setItem(STORAGE_KEY, JSON.stringify(ticks));
}

export function toggle(ticks: Ticks, id: string, on: boolean): Ticks {
	return toggleAll(ticks, [id], on);
}

// Ticks or unticks several boxes at once (a group's own box).
export function toggleAll(ticks: Ticks, ids: string[], on: boolean): Ticks {
	const done = ticks.done.filter((d) => !ids.includes(d));
	return { date: ticks.date, done: on ? [...done, ...ids] : done };
}

// Game progress: the milestones the player has ticked, kept for good (not per day).
export const PROGRESS_KEY = "crystal-crunch-progress";

// A list of ids kept under a key; an unreadable value reads as empty.
function loadList(store: Pick<KeyValueStore, "getItem">, key: string): string[] {
	try {
		const saved = JSON.parse(store.getItem(key) ?? "null") as unknown;
		if (Array.isArray(saved)) return saved.filter((d): d is string => typeof d === "string");
	} catch {
		// unreadable: nothing ticked
	}
	return [];
}

export const loadProgress = (store: Pick<KeyValueStore, "getItem">) => loadList(store, PROGRESS_KEY);

export function saveProgress(store: Pick<KeyValueStore, "setItem">, progress: string[]): void {
	store.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

// Ticking a milestone ticks the ones before it too, since they come first in the story; unticking
// one leaves the rest.
export function tickMilestone(milestones: Milestone[], progress: string[], id: string, on: boolean): string[] {
	if (!on) return progress.filter((p) => p !== id);
	const upTo = milestones.findIndex((m) => m.id === id);
	const earlier = milestones.slice(0, upTo + 1).map((m) => m.id);
	return [...progress.filter((p) => !earlier.includes(p)), ...earlier];
}

export const unlocked = (event: DailyEvent, progress: string[]) => !event.needs || progress.includes(event.needs);

// "Once" events (the weekday siblings' gifts): ticked once, they stay ticked on later days. Unticking
// one forgets it.
export const ONCE_KEY = "crystal-crunch-once";

export const loadOnce = (store: Pick<KeyValueStore, "getItem">) => loadList(store, ONCE_KEY);
export const saveOnce = (store: Pick<KeyValueStore, "setItem">, once: string[]) => store.setItem(ONCE_KEY, JSON.stringify(once));

// Adds or removes the once-only events among `ids`; the rest are left to the day's ticks.
export function rememberOnce(events: DailyEvent[], once: string[], ids: string[], on: boolean): string[] {
	const onceIds = ids.filter((id) => events.some((e) => e.id === id && e.once));
	const rest = once.filter((id) => !onceIds.includes(id));
	return on ? [...rest, ...onceIds] : rest;
}

// The boxes to show ticked: today's ticks plus every once-only event ever ticked.
export const withOnce = (ticks: Ticks, once: string[]): Ticks => ({ date: ticks.date, done: [...new Set([...ticks.done, ...once])] });

// Weekly events (the Lucky Number Show): ticked once, they stay done until their week starts again.
// Kept as each event's id and the local date its week started when it was ticked.
export const WEEKLY_KEY = "crystal-crunch-weekly";

export type WeeklyTicks = Record<string, string>;

// The local date the week containing `date` started on: the latest `start` weekday on or before it.
export function weekStart(date: Date, start: Weekday): string {
	const back = (date.getDay() - WEEKDAYS.indexOf(start) + 7) % 7;
	return dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - back));
}

export function loadWeekly(store: Pick<KeyValueStore, "getItem">): WeeklyTicks {
	try {
		const saved = JSON.parse(store.getItem(WEEKLY_KEY) ?? "null") as unknown;
		if (saved && typeof saved === "object" && !Array.isArray(saved))
			return Object.fromEntries(Object.entries(saved).filter((e): e is [string, string] => typeof e[1] === "string"));
	} catch {
		// unreadable: nothing done this week
	}
	return {};
}

export const saveWeekly = (store: Pick<KeyValueStore, "setItem">, weekly: WeeklyTicks) => store.setItem(WEEKLY_KEY, JSON.stringify(weekly));

export const doneThisWeek = (event: DailyEvent, weekly: WeeklyTicks, now: Date) => !!event.weekly && weekly[event.id] === weekStart(now, event.weekly);

// Marks the weekly events among `ids` done for the week `now` is in; the rest are left to the day's
// ticks. There's no unticking: a weekly tick lapses by itself when its next week starts.
export function rememberWeekly(events: DailyEvent[], weekly: WeeklyTicks, ids: string[], now: Date): WeeklyTicks {
	const next = { ...weekly };
	for (const e of events) if (e.weekly && ids.includes(e.id)) next[e.id] = weekStart(now, e.weekly);
	return next;
}

// The ids of the weekly events done this week, to count and show as done beside the day's ticks.
export const weeklyDone = (events: DailyEvent[], weekly: WeeklyTicks, now: Date) => events.filter((e) => doneThisWeek(e, weekly, now)).map((e) => e.id);
