"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playShutter, setSoundOn, soundOn, subscribeSound } from "@/lib/shutter";

/** Mutes / unmutes the shutter click. Turning it on plays one so you hear it. */
export default function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundOn, () => true);
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      data-no-shutter
      onClick={() => {
        setSoundOn(!on);
        if (!on) playShutter();
      }}
      aria-pressed={on}
      aria-label={on ? "Mute shutter sound" : "Turn on shutter sound"}
      className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg"
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
    </button>
  );
}
