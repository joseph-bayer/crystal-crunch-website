// The page's theme: the system's (the default), or light or dark picked by hand and kept in this
// browser. index.html applies the kept choice before the first paint, so the page doesn't flash.

export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "crystal-crunch-theme";

export function loadTheme(): Theme {
	const saved = localStorage.getItem(THEME_KEY);
	return saved === "light" || saved === "dark" ? saved : "system";
}

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

export function applyTheme(theme: Theme): void {
	const dark = theme === "dark" || (theme === "system" && systemDark());
	document.documentElement.classList.toggle("dark", dark);
	document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#10233a" : "#cfe9f6");
}

export function saveTheme(theme: Theme): void {
	if (theme === "system") localStorage.removeItem(THEME_KEY);
	else localStorage.setItem(THEME_KEY, theme);
	applyTheme(theme);
}

// Follows the system's changes while the theme is "system"; returns the unsubscribe.
export function followSystem(theme: Theme): () => void {
	const query = window.matchMedia("(prefers-color-scheme: dark)");
	const onChange = () => applyTheme(theme);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
}
