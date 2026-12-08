// The links at the top of the page, each with an icon. An empty url shows the link greyed out until
// it's filled in.

import { DownloadIcon, LibraryIcon, MessagesSquareIcon, SyringeIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { GitHubIcon } from "./GitHubIcon";

export interface SiteLink {
	label: string;
	url: string;
	note: string;
	icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const RELEASE = "2.1.1";

export const LINKS: SiteLink[] = [
	{ label: "Download the patch", url: "https://github.com/joseph-bayer/crystal-crunch/releases/latest", note: `Version ${RELEASE}: the .bps patch for your own Pokémon Crystal ROM`, icon: DownloadIcon },
	{ label: "Starter Injector", url: "https://joseph-bayer.github.io/crystal-crunch-starter-injector/", note: "Start with any Pokémon, or make your own", icon: SyringeIcon },
	{ label: "PokéCommunity", url: "https://www.pokecommunity.com/threads/pok%C3%A9mon-crystal-crunch-v2-1-released-12-06-2026-new-minigames-swarms-qol-features-and-more.544350/", note: "The thread: updates and discussion", icon: MessagesSquareIcon },
	// No Hackdex page yet: the button stays greyed until there is one
	{ label: "Hackdex", url: "", note: "Crystal Crunch on Hackdex", icon: LibraryIcon },
	{ label: "GitHub", url: "https://github.com/joseph-bayer/crystal-crunch", note: "The source, the changelog and bug reports", icon: GitHubIcon },
];
