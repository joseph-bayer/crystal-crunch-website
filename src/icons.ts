// The icon left of each event's title, in the day's lists and on the week cards. Picked by the
// owner from lucide; an event missing here shows no icon.

import {
	BadgePercent,
	BookOpen,
	BoomBox,
	Coins,
	Disc3,
	Gift,
	Leaf,
	MoonStar,
	PackagePlus,
	Sailboat,
	Scissors,
	Ship,
	Shirt,
	Swords,
	Trophy,
	Waves,
	type LucideIcon,
} from "lucide-react";

// By event id
export const EVENT_ICONS: Record<string, LucideIcon> = {
	"day-swarm": BoomBox,
	"evening-swarm": BoomBox,
	"crane-game": Coins,
	"mystery-island": Sailboat,
	stylist: Shirt,
	daisy: Scissors,
	buena: BoomBox,
	"haircut-older": Scissors,
	"haircut-younger": Scissors,
	"bargain-shop": BadgePercent,
	"clefairy-dance": MoonStar,
	monica: Gift,
	tuscany: Gift,
	"crane-restock": PackagePlus,
	wesley: Gift,
	arthur: Gift,
	frieda: Gift,
	lapras: Waves,
	"lucky-number": BoomBox,
	santos: Gift,
	sunny: Gift,
	"bug-contest": Trophy,
	"move-tutor": BookOpen,
	"bitter-herbs": Leaf,
	"tm-return": Disc3,
	"rival-indigo": Swords,
	"rival-dragons-den": Swords,
	"ship-from-olivine": Ship,
	"ship-from-vermilion": Ship,
};

// By group name; the group's own row carries it
export const GROUP_ICONS: Record<string, LucideIcon> = {
	"Mystery Gifts": Gift,
	"Radio events": BoomBox,
};

// Beside the "Rematch calls" heading
export const REMATCH_ICON = Swords;
