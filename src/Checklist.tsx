// Today's checklist: the local date and time, every event for today with its checkbox, today's
// rematch calls, and the week at a glance. Ticks are kept for the local day.

import { createContext, useContext, useEffect, useState } from "react";
import { ChevronRightIcon, InfoIcon, MoonIcon, SunIcon, SunriseIcon, SunsetIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import type { LucideIcon } from "lucide-react";

import { Hint } from "./Hint";
import { EVENT_ICONS, GROUP_ICONS, REMATCH_ICON } from "./icons";

import {
	dateKey,
	eventsFor,
	everyDay,
	gather,
	loadOnce,
	loadTicks,
	loadWeekly,
	rememberOnce,
	rememberWeekly,
	saveOnce,
	saveWeekly,
	rematchId,
	saveTicks,
	timeOfDay,
	toggle,
	toggleAll,
	unlocked,
	withOnce,
	weekdayOf,
	weeklyDone,
	weekOf,
	windowLabel,
	windowState,
	WEEKDAYS,
	type DailyData,
	type DailyEvent,
	type Ticks,
	type Weekday,
} from "./lib/day";

const dayName = (d: Weekday) => d[0] + d.slice(1).toLowerCase();

const WINDOW_BADGE = {
	open: { text: "Open now", className: "border-ok bg-ok text-white" },
	later: { text: "Later today", className: "" },
	over: { text: "Over for today", className: "opacity-60" },
} as const;

type OnToggle = (ids: string[], on: boolean) => void;

// The boxes: a darker edge than the theme's input border, which barely shows on the cards
const BOX = "mt-1 size-5 border-muted-foreground/60";

// The game's time of day as a symbol beside the clock, as tall as the clock's text, its name on hover
// or tap and for screen readers.
const TIME_ICONS = { Morning: SunriseIcon, Day: SunIcon, Evening: SunsetIcon, Night: MoonIcon } as Record<string, typeof SunIcon>;

function TimeOfDayIcon({ name }: { name: string }) {
	const Icon = TIME_ICONS[name] ?? SunIcon;
	return (
		<Hint text={`${name} in the game`}>
			<button type="button" className="inline-flex cursor-default text-base" aria-label={`${name} in the game`}>
				<Icon className="size-[1em] text-foreground" aria-hidden />
			</button>
		</Hint>
	);
}

// A tear-off calendar's page: the month on a violet band over the day's number.
function DatePad({ date }: { date: Date }) {
	return (
		<div className="w-[72px] shrink-0 overflow-hidden rounded-sm border bg-card text-center shadow-[0_3px_0_var(--border)]" aria-hidden>
			<span className="block bg-today py-1 font-heading text-base font-bold leading-none text-white uppercase">{date.toLocaleDateString(undefined, { month: "short" })}</span>
			<span className="block py-1.5 font-heading text-[32px] font-extrabold leading-none">{date.getDate()}</span>
		</div>
	);
}

function useTicks(today: string): [Ticks, OnToggle, () => void] {
	const [ticks, setTicks] = useState(() => loadTicks(localStorage, today));
	// A new day (the page left open past midnight) starts with nothing ticked
	useEffect(() => {
		if (ticks.date !== today) setTicks(loadTicks(localStorage, today));
	}, [today, ticks.date]);
	const set = (next: Ticks) => {
		saveTicks(localStorage, next);
		setTicks(next);
	};
	return [ticks, (ids, on) => set(ids.length === 1 ? toggle(ticks, ids[0]!, on) : toggleAll(ticks, ids, on)), () => set({ date: today, done: [] })];
}

function Item({ id, icon: Icon, title, detail, where, badges, checked, doneForWeek, onChange }: {
	id: string;
	icon?: LucideIcon;
	title: string;
	detail?: string;
	where?: string;
	badges?: React.ReactNode;
	checked: boolean;
	// A weekly event done this week: no box to tick, just the badge until its week starts again
	doneForWeek?: boolean;
	onChange: (on: boolean) => void;
}) {
	const box = `check-${id}`;
	return (
		<li className="flex items-start gap-3 py-2">
			{doneForWeek ? (
				<Badge className="mt-1 shrink-0 border-ok bg-ok text-white">Done this week</Badge>
			) : (
				<Checkbox id={box} checked={checked} onCheckedChange={(v) => onChange(v === true)} className={BOX} />
			)}
			<label htmlFor={doneForWeek ? undefined : box} className={`flex min-w-0 flex-1 flex-col gap-0.5 ${doneForWeek ? "" : "cursor-pointer"}`}>
				<span className="flex flex-wrap items-center gap-2">
					{/* The icon in the crystal violet */}
					<span className={`inline-flex items-center gap-1.5 font-semibold ${checked ? "text-muted-foreground line-through" : ""}`}>
						{Icon && <Icon className="size-4 shrink-0 text-primary" aria-hidden />}
						{title}
					</span>
					{badges}
				</span>
				{where && <span className="text-sm text-muted-foreground">{where}</span>}
				{detail && <span className="text-sm">{detail}</span>}
			</label>
		</li>
	);
}

// Inside a "Not unlocked yet" list: the milestones' names, for each event's "Needs ..." badge
const LockedNames = createContext<Record<string, string> | null>(null);

function EventBadges({ event, hour }: { event: DailyEvent; hour: number }) {
	const state = event.time && windowState(event.time, hour);
	const locked = useContext(LockedNames);
	return (
		<>
			{locked && event.needs && <Badge variant="destructive">Needs {locked[event.needs]}</Badge>}
			{event.time && (
				<Badge variant="outline" className={state ? WINDOW_BADGE[state].className : ""}>
					{windowLabel(event.time)}
					{state && ` · ${WINDOW_BADGE[state].text}`}
				</Badge>
			)}
			{event.once && <Badge className="bg-primary/15 text-primary">Once</Badge>}
			{event.weekly && <Badge className="bg-primary/15 text-primary">Weekly · new number {dayName(event.weekly)}s</Badge>}
		</>
	);
}

function EventItem({ event, hour, ticks, onToggle }: { event: DailyEvent; hour: number; ticks: Ticks; onToggle: OnToggle }) {
	return (
		<Item
			id={event.id}
			icon={EVENT_ICONS[event.id]}
			title={event.name}
			where={event.where}
			detail={event.what}
			badges={<EventBadges event={event} hour={hour} />}
			checked={ticks.done.includes(event.id)}
			doneForWeek={!!event.weekly && ticks.done.includes(event.id)}
			onChange={(on) => onToggle([event.id], on)}
		/>
	);
}

// A group (the Mystery Gifts): one box that ticks them all, then a box for each.
function GroupItem({ group, events, hour, ticks, onToggle }: { group: string; events: DailyEvent[]; hour: number; ticks: Ticks; onToggle: OnToggle }) {
	const ids = events.map((e) => e.id);
	const all = ids.every((id) => ticks.done.includes(id));
	const box = `check-group-${group}`;
	const Icon = GROUP_ICONS[group];
	return (
		<li className="flex flex-col py-2">
			<div className="flex items-start gap-3">
				<Checkbox id={box} checked={all} onCheckedChange={(v) => onToggle(ids, v === true)} className={BOX} />
				<label htmlFor={box} className="cursor-pointer pt-0.5">
					<span className={`inline-flex items-center gap-1.5 font-semibold ${all ? "text-muted-foreground line-through" : ""}`}>
						{Icon && <Icon className="size-4 shrink-0 text-primary" aria-hidden />}
						{group}
					</span>
				</label>
			</div>
			<ul className="ml-8">
				{events.map((e) => (
					<Item
						key={e.id}
						id={e.id}
						title={e.name}
						where={e.where}
						detail={e.what}
						badges={<EventBadges event={e} hour={hour} />}
						checked={ticks.done.includes(e.id)}
						onChange={(on) => onToggle([e.id], on)}
					/>
				))}
			</ul>
		</li>
	);
}

function EventList({ events, hour, ticks, onToggle }: { events: DailyEvent[]; hour: number; ticks: Ticks; onToggle: OnToggle }) {
	return gather(events).map((item) =>
		"group" in item ? (
			<GroupItem key={`group-${item.group}`} group={item.group} events={item.events} hour={hour} ticks={ticks} onToggle={onToggle} />
		) : (
			<EventItem key={item.event.id} event={item.event} hour={hour} ticks={ticks} onToggle={onToggle} />
		),
	);
}

// An info icon whose hint says where a trainer waits.
function PlaceInfo({ place }: { place?: string }) {
	if (!place) return null;
	return (
		<Hint text={place}>
			<button type="button" className="text-muted-foreground hover:text-foreground" aria-label={`Where: ${place}`}>
				<InfoIcon className="size-4" />
			</button>
		</Hint>
	);
}

// A list under a heading; `sub` makes it a smaller heading inside another section.
function Section({ title, icon: Icon, description, sub, children }: { title: string; icon?: LucideIcon; description?: string; sub?: boolean; children: React.ReactNode }) {
	const Heading = sub ? "h4" : "h3";
	return (
		<section className="flex flex-col">
			<Heading className="flex items-center gap-2 font-heading text-base font-bold">
				{Icon && <Icon className="size-4 shrink-0 text-primary" aria-hidden />}
				{title}
			</Heading>
			{description && <p className="text-sm text-muted-foreground">{description}</p>}
			<ul className="divide-y">{children}</ul>
		</section>
	);
}

// A column's events: the unlocked ones, then the rest under a closed "Not unlocked yet (N)".
function Column({ events, progress, names, hour, ticks, onToggle }: { events: DailyEvent[]; progress: string[]; names: Record<string, string>; hour: number; ticks: Ticks; onToggle: OnToggle }) {
	const open = events.filter((e) => unlocked(e, progress));
	const locked = events.filter((e) => !unlocked(e, progress));
	return (
		<>
			<EventList events={open} hour={hour} ticks={ticks} onToggle={onToggle} />
			{locked.length > 0 && (
				<li className="py-2">
					<Collapsible>
						<CollapsibleTrigger className="group flex cursor-pointer items-center gap-1 font-heading text-base text-muted-foreground hover:text-foreground">
							<ChevronRightIcon className="size-4 transition-transform group-data-[state=open]:rotate-90" />
							Not unlocked yet ({locked.length})
						</CollapsibleTrigger>
						<CollapsibleContent>
							<LockedNames.Provider value={names}>
								<ul className="divide-y">
									<EventList events={locked} hour={hour} ticks={ticks} onToggle={onToggle} />
								</ul>
							</LockedNames.Provider>
						</CollapsibleContent>
					</Collapsible>
				</li>
			)}
		</>
	);
}

export function Checklist({ data, now, progress }: { data: DailyData; now: Date; progress: string[] }) {
	const today = dateKey(now);
	const day = weekdayOf(now);
	const hour = now.getHours();
	const [dayTicks, onDayToggle, clear] = useTicks(today);
	// Once-only events stay ticked from the day they were done
	const [once, setOnce] = useState(() => loadOnce(localStorage));
	// Weekly events stay done until their week starts again; "Clear today" leaves them be
	const [weekly, setWeekly] = useState(() => loadWeekly(localStorage));
	const thisWeek = weeklyDone(data.events, weekly, now);
	const ticks = withOnce(dayTicks, [...once, ...thisWeek]);
	const onToggle: OnToggle = (ids, on) => {
		const weeklyIds = ids.filter((id) => data.events.some((e) => e.id === id && e.weekly));
		if (on && weeklyIds.length > 0) {
			const nextWeekly = rememberWeekly(data.events, weekly, weeklyIds, now);
			saveWeekly(localStorage, nextWeekly);
			setWeekly(nextWeekly);
		}
		const dayIds = ids.filter((id) => !weeklyIds.includes(id));
		if (dayIds.length === 0) return;
		const next = rememberOnce(data.events, once, dayIds, on);
		if (next.length !== once.length || next.some((id) => !once.includes(id))) {
			saveOnce(localStorage, next);
			setOnce(next);
		}
		onDayToggle(dayIds, on);
	};
	const { daily, today: todays } = eventsFor(data, day);
	const rematches = data.rematches[day] ?? [];
	const names = Object.fromEntries(data.milestones.map((m) => [m.id, m.name]));
	// Only what's unlocked counts toward the day's progress
	const ids = [...daily, ...todays]
		.filter((e) => unlocked(e, progress))
		.map((e) => e.id)
		.concat(rematches.map(rematchId));
	const done = ids.filter((id) => ticks.done.includes(id)).length;
	const week = weekOf(now);

	return (
		<div className="flex flex-col gap-6">
			<Card>
				<CardHeader>
					{/* A tear-off desk calendar's page: the month band and the day's number, then the weekday and the time */}
					<div className="flex items-center gap-4">
						<DatePad date={now} />
						<div className="flex flex-col gap-1">
							<CardTitle className="text-2xl">{now.toLocaleDateString(undefined, { weekday: "long" })}</CardTitle>
							<CardDescription className="flex flex-wrap items-center gap-2">
								<span className="font-mono text-base text-foreground tabular-nums">{now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>
								<TimeOfDayIcon name={timeOfDay(data, hour)} />
							</CardDescription>
						</div>
					</div>
					<CardAction className="flex flex-col items-end gap-1">
						<span className="text-sm text-muted-foreground tabular-nums">
							{done} of {ids.length} done
						</span>
						<Button variant="ghost" size="sm" className="font-heading text-base" onClick={clear} disabled={dayTicks.done.length === 0}>
							Clear today
						</Button>
					</CardAction>
				</CardHeader>
				<CardContent className="flex flex-col gap-6">
					{/* Side by side on wider screens, with a rule between */}
					<div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-0">
						<div className="md:pr-8">
							<Section title="Every day">
								<Column events={daily} progress={progress} names={names} hour={hour} ticks={ticks} onToggle={onToggle} />
							</Section>
						</div>
						<Separator className="md:hidden" />
						<div className="flex flex-col gap-6 md:border-l md:pl-8">
							<Section title={`${dayName(day)} only`}>
								<Column events={todays} progress={progress} names={names} hour={hour} ticks={ticks} onToggle={onToggle} />
							</Section>
							<Section sub icon={REMATCH_ICON} title="Rematch calls" description="Registered trainers you can call today to set up a rematch.">
								{rematches.map((name) => (
									<Item key={name} id={rematchId(name)} title={name} badges={<PlaceInfo place={data.rematchPlaces[name]} />} checked={ticks.done.includes(rematchId(name))} onChange={(on) => onToggle([rematchId(name)], on)} />
								))}
							</Section>
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>This week</CardTitle>
					<CardDescription>What happens on which day, beside the every-day events.</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{WEEKDAYS.map((d, i) => {
							const isToday = d === day;
							const date = week[i]!;
							return (
								// A desk calendar's page: a band naming the day and date, today's in crystal violet
								<div key={d} className={`flex flex-col overflow-hidden rounded-sm border bg-card backdrop-blur-sm ${isToday ? "border-today" : ""}`} aria-current={isToday ? "date" : undefined}>
									<span className={`flex justify-between px-3 py-1.5 font-heading text-base font-bold leading-none text-white ${isToday ? "bg-today" : "bg-band"}`}>
										<span>
											{dayName(d)} {date.getDate()}
										</span>
										{isToday && <span>Today</span>}
									</span>
									<ul className="flex flex-col gap-1 p-3 text-sm text-muted-foreground">
										{data.events
											.filter((e) => (!everyDay(e) && e.days.includes(d)) || e.weekly === d)
											.map((e) => {
												const Icon = EVENT_ICONS[e.id];
												const open = unlocked(e, progress);
												// A weekly event shows on the day its week starts
												const name = e.weekly ? `${e.name} (new number)` : e.name;
												const line = (
													<span className={`flex items-center gap-2 ${open ? "" : "opacity-50"}`} tabIndex={open ? undefined : 0}>
														{Icon && <Icon className={`size-4 shrink-0 ${isToday ? "text-primary" : ""}`} aria-hidden />}
														{name}
													</span>
												);
												return <li key={e.id}>{open ? line : <Hint text={`Needs ${names[e.needs!]}`}>{line}</Hint>}</li>;
											})}
									</ul>
								</div>
							);
						})}
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
