// The page: the title and summary, the links, then today's checklist.

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { Checklist } from "./Checklist";
import { DATA_FORMAT, loadProgress, saveProgress, tickMilestone, type DailyData } from "./lib/day";
import { LINKS, RELEASE, type SiteLink } from "./links";
import { Progress } from "./Progress";
import { Snow } from "./Snow";
import { ThemeSwitch } from "./ThemeSwitch";

// The current time, ticking each second so the clock and the day stay right past midnight.
function useNow(): Date {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), 1000);
		return () => clearInterval(timer);
	}, []);
	return now;
}

export function App() {
	const now = useNow();
	const [data, setData] = useState<DailyData | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [progress, setProgress] = useState(() => loadProgress(localStorage));
	const onTick = (id: string, on: boolean) => {
		if (!data) return;
		const next = tickMilestone(data.milestones, progress, id, on);
		saveProgress(localStorage, next);
		setProgress(next);
	};

	useEffect(() => {
		fetch(`data/${RELEASE}/daily.json`)
			.then((r) => (r.ok ? r.json() : Promise.reject(new Error(`couldn't load the checklist (${r.status})`))))
			.then((d: DailyData) => {
				if (d.format !== DATA_FORMAT) throw new Error(`the checklist data is format ${d.format}; this page reads format ${DATA_FORMAT}`);
				setData(d);
			})
			.catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
	}, []);

	return (
		<>
			{/* Snow in December only, by the device's clock */}
			{now.getMonth() === 11 && <Snow />}
			{/* The title bar stays at the top as the page scrolls, on frosted glass */}
			<div className="glass-bar sticky top-0 z-20">
				<div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
					{/* The intro's running Suicune: a strip of four 64x48 frames, stepped through by CSS */}
					<div
						className="suicune-run shrink-0"
						role="img"
						aria-label="Suicune running, from the game's intro"
						style={{ backgroundImage: `url(data/${RELEASE}/suicune_run.png)` }}
					/>
					<h1 className="min-w-0 font-heading text-[26px] leading-tight font-extrabold sm:text-[32px]">Pokémon Crystal Crunch</h1>
					<LinkButton link={LINKS[0]!} primary />
					<div className="ml-auto">
						<ThemeSwitch />
					</div>
				</div>
			</div>
		<div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-4 pt-6 pb-10">
			<header className="flex flex-col gap-3">
				<p className="text-muted-foreground">
					An enhancement hack of Pokémon Crystal: followers, overworld wild encounters, new forms, Blackjack, and more!
				</p>
				<nav className="flex flex-wrap items-center gap-2" aria-label="Other resources">
					<span className="mr-1 font-heading text-base font-bold">Other resources</span>
					{LINKS.slice(1).map((link) => (
						<LinkButton key={link.label} link={link} />
					))}
				</nav>
			</header>

			<main>
				{error && <p className="text-sm text-destructive">{error}</p>}
				{!data && !error && <p className="text-sm text-muted-foreground">Loading today's checklist…</p>}
				{data && (
					<div className="flex flex-col gap-6">
						<Progress milestones={data.milestones} progress={progress} onTick={onTick} />
						<Checklist data={data} now={now} progress={progress} />
					</div>
				)}
			</main>

			<footer className="mt-auto text-xs text-muted-foreground">
				Crystal Crunch {data?.release ?? RELEASE}</footer>
		</div>
		</>
	);
}

// A link as a pill button with its icon and a tooltip; greyed out until it has an address.
function LinkButton({ link, primary }: { link: SiteLink; primary?: boolean }) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				{link.url ? (
					<Button asChild variant={primary ? "default" : "outline"} size="sm" className="rounded-full px-3 font-heading text-base">
						<a href={link.url} target="_blank" rel="noreferrer">
							<link.icon className="size-4" />
							{link.label}
						</a>
					</Button>
				) : (
					<span tabIndex={0}>
						<Button variant="outline" size="sm" className="rounded-full px-3 font-heading text-base" disabled>
							<link.icon className="size-4" />
							{link.label}
						</Button>
					</span>
				)}
			</TooltipTrigger>
			<TooltipContent>{link.url ? link.note : "Link coming soon"}</TooltipContent>
		</Tooltip>
	);
}
