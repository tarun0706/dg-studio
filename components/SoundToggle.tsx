"use client";

import { useSyncExternalStore } from "react";
import { setSoundOn, playShutter, soundOn, subscribeSound } from "@/lib/shutter";

/**
 * "Sound on / off" switch for the shutter click, in the footer. Turning it on
 * plays one release so you hear it; turning it off stays silent.
 */
export default function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundOn, () => true);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-no-shutter
      onClick={() => {
        setSoundOn(!on);
        if (!on) playShutter(true);
      }}
      className="group inline-flex items-center gap-2.5 text-[11px] tracking-[0.18em] text-muted uppercase transition-colors hover:text-fg"
    >
      {/* Equaliser bars: dancing when on, flat when off */}
      <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[2px] rounded-full bg-current ${on ? "sound-bar" : "h-[2px]"}`}
            style={on ? { animationDelay: `${i * -0.22}s` } : undefined}
          />
        ))}
      </span>
      Sound <span className="text-fg">{on ? "On" : "Off"}</span>
    </button>
  );
}
