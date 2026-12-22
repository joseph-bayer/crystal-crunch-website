// A tooltip that also works on touch screens. Radix tooltips open on hover and keyboard focus only,
// so a tap did nothing on a phone: here a tap opens the hint, a second tap closes it, and a tap
// anywhere else closes it too (the tooltip's own outside-press dismissal). Mouse and keyboard work
// as before.

import { useRef, useState } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Hint({ text, children }: { text: string; children: React.ReactElement }) {
	const [open, setOpen] = useState(false);
	// The press that started this tap: whether it was a touch, and whether the hint was open then
	// (the tooltip closes itself on any press of its trigger, before the click arrives)
	const press = useRef({ touch: false, wasOpen: false });
	return (
		<Tooltip open={open} onOpenChange={setOpen}>
			<TooltipTrigger
				asChild
				onPointerDown={(e) => {
					press.current = { touch: e.pointerType !== "mouse", wasOpen: open };
				}}
				onClick={(e) => {
					// Inside a checkbox's label, a tap on the hint mustn't tick the box
					e.preventDefault();
					if (press.current.touch) setOpen(!press.current.wasOpen);
				}}
			>
				{children}
			</TooltipTrigger>
			<TooltipContent>{text}</TooltipContent>
		</Tooltip>
	);
}
