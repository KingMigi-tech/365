"use client";

import { useId, useRef, useState } from "react";
import type { MentorContext } from "@/lib/mentor/product-context";
import { MentorPanel } from "./MentorPanel";

export function MentorLauncher({ context, cinematic = false }: { context: MentorContext; cinematic?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  function close() { dialog.current?.close(); setOpen(false); trigger.current?.focus(); }
  return <>
    <div className={cinematic ? "mentor-life-toolbar" : "mentor-float-space"}>
      {cinematic && <span>Need a moment to understand?</span>}
      <button ref={trigger} className="mentor-launcher" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => { setOpen(true); dialog.current?.showModal(); }}>✦ Mentor</button>
    </div>
    <dialog ref={dialog} className="mentor-dialog" aria-labelledby={title} onClose={() => { setOpen(false); trigger.current?.focus(); }}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key !== "Tab") return;
        const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
        ) ?? []).filter(element => element.getClientRects().length > 0);
        const first = focusable[0]; const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }}>
      <div className="mentor-dialog-bar"><h2 id={title}>Mentor · {context.area === "life" ? "Life" : "Academy"}</h2><button onClick={close} autoFocus aria-label="Close Mentor">Close ×</button></div>
      {open && <MentorPanel key={context.identity} context={context} />}
    </dialog>
  </>;
}
