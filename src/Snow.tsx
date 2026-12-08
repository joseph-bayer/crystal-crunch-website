import { useEffect, useRef } from "react";

// Falling snow behind the page (shown in December only), drawn on a canvas that fills the window.
// The CSS (.snow) fades it from full strength at the window's edges to a quarter behind the
// content. Its colour is the theme's --snow; anyone who asks for less motion gets none.

interface Flake {
	x: number;
	y: number;
	r: number;
	speed: number;
	drift: number;
	phase: number;
	alpha: number;
}

// Flakes per million square pixels of window
const DENSITY = 160;

export function Snow() {
	const ref = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const canvas = ref.current;
		if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		let width = 0;
		let height = 0;
		const flakes: Flake[] = [];
		let colour = "#fff";
		const flake = (y: number): Flake => ({
			x: Math.random() * width,
			y,
			r: 1 + Math.random() * 2.2,
			speed: 18 + Math.random() * 42,
			drift: 8 + Math.random() * 20,
			phase: Math.random() * Math.PI * 2,
			alpha: 0.45 + Math.random() * 0.55,
		});
		const resize = () => {
			const dpr = window.devicePixelRatio || 1;
			width = window.innerWidth;
			height = window.innerHeight;
			canvas.width = width * dpr;
			canvas.height = height * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			const count = Math.round((width * height * DENSITY) / 1e6);
			while (flakes.length < count) flakes.push(flake(Math.random() * height));
			flakes.length = count;
		};
		const readColour = () => {
			colour = getComputedStyle(document.documentElement).getPropertyValue("--snow").trim() || "#fff";
		};
		resize();
		readColour();
		window.addEventListener("resize", resize);
		// The theme switch changes the class on <html>
		const observer = new MutationObserver(readColour);
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

		let last = performance.now();
		let frame = requestAnimationFrame(function draw(now) {
			// Seconds since the last frame, capped so a hidden tab doesn't jump the snow on return
			const dt = Math.min((now - last) / 1000, 0.1);
			last = now;
			ctx.clearRect(0, 0, width, height);
			ctx.fillStyle = colour;
			for (const f of flakes) {
				f.y += f.speed * dt;
				f.phase += dt;
				if (f.y - f.r > height) Object.assign(f, flake(-f.r));
				ctx.globalAlpha = f.alpha;
				ctx.beginPath();
				ctx.arc(f.x + Math.sin(f.phase) * f.drift, f.y, f.r, 0, Math.PI * 2);
				ctx.fill();
			}
			frame = requestAnimationFrame(draw);
		});

		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("resize", resize);
			observer.disconnect();
		};
	}, []);

	return <canvas ref={ref} className="snow" aria-hidden />;
}
