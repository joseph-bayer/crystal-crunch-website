import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { type Theme, followSystem, loadTheme, saveTheme } from "./theme";

const CHOICES: { theme: Theme; label: string; Icon: typeof SunIcon }[] = [
	{ theme: "system", label: "Match the system", Icon: MonitorIcon },
	{ theme: "light", label: "Light", Icon: SunIcon },
	{ theme: "dark", label: "Dark", Icon: MoonIcon },
];

// System, light or dark, as three buttons in one pill.
export function ThemeSwitch() {
	const [theme, setTheme] = useState(loadTheme);
	useEffect(() => followSystem(theme), [theme]);
	return (
		<div className="flex shrink-0 rounded-full border bg-card p-0.5" role="group" aria-label="Theme">
			{CHOICES.map(({ theme: t, label, Icon }) => (
				<button
					key={t}
					type="button"
					title={label}
					aria-label={label}
					aria-pressed={theme === t}
					className={`rounded-full p-1.5 ${theme === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
					onClick={() => {
						saveTheme(t);
						setTheme(t);
					}}
				>
					<Icon className="size-4" />
				</button>
			))}
		</div>
	);
}
