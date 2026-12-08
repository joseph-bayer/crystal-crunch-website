// The player's game progress: a box for each milestone, in story order. Events waiting on a
// milestone that isn't ticked are tucked away in the checklist. Kept in this browser for good.

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import type { Milestone } from "./lib/day";

export function Progress({ milestones, progress, onTick }: { milestones: Milestone[]; progress: string[]; onTick: (id: string, on: boolean) => void }) {
	return (
		<Card className="pb-6">
			<CardHeader>
				<CardTitle>Your progress</CardTitle>
				<CardDescription>Tick how far you've got. Events you haven't unlocked yet are tucked away at the bottom of each list.</CardDescription>
			</CardHeader>
			<CardContent>
				<ul className="flex flex-wrap gap-x-6 gap-y-2">
					{milestones.map((m) => (
						<li key={m.id} className="flex items-center gap-2">
							<Checkbox id={`progress-${m.id}`} checked={progress.includes(m.id)} onCheckedChange={(v) => onTick(m.id, v === true)} className="size-5 border-muted-foreground/60" />
							<label htmlFor={`progress-${m.id}`} className="cursor-pointer text-sm font-medium">
								{m.name}
							</label>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
}
