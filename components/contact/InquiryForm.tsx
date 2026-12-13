"use client";

import { useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { services, type Service } from "@/lib/site";
import { usePortfolio } from "@/lib/store";

type Fields = { service: Service | ""; name: string; email: string; when: string; date: string; vision: string; work: string };
type Errors = Partial<Record<keyof Fields, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.service) e.service = "Choose what you’d like to work on.";
  if (f.name.trim().length < 2) e.name = "Enter your full name.";
  if (!EMAIL.test(f.email.trim())) e.email = "Enter an email address like name@example.com.";
  if (f.when === "date" && !f.date) e.date = "Pick a date, or choose “Flexible”.";
  if (f.date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(`${f.date}T00:00:00`) < today) e.date = "Pick a date from today onwards.";
  }
  if (f.vision.trim().length < 20) e.vision = "Tell us a little more — at least 20 characters.";
  return e;
}

/** Sends the inquiry to /api/inquiry, which emails it to the studio. Throws with a message to show. */
async function submitInquiry(data: Fields & { company: string }): Promise<{ copySent: boolean }> {
  const res = await fetch("/api/inquiry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Couldn't send right now.");
  }
  const body = (await res.json().catch(() => ({}))) as { copySent?: boolean };
  return { copySent: !!body.copySent };
}

/** Matches `?type=` case-insensitively against the service names ("Print+Inquiry" → "Print Inquiry"). */
function serviceFrom(param: string | null): Service | "" {
  if (!param) return "";
  const wanted = param.trim().toLowerCase();
  return services.find((s) => s.toLowerCase() === wanted) ?? "";
}

/** The headline follows the mode dial. */
const headlines: Record<Service | "default", [string, string]> = {
  default: ["Tell me about", "your story."],
  "Portrait Shoot": ["Tell me about", "your portrait."],
  Wedding: ["Tell me about", "your day."],
  Editorial: ["Tell me about", "the story."],
  Commercial: ["Tell me about", "the brand."],
  "Print Inquiry": ["Which frame", "should hang?"],
};
const timings = ["Flexible", "This month", "In 1–3 months", "Pick a date"] as const;

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const errorText = "mt-2 text-xs text-accent";

export function InquiryForm({ initialService = "", initialWork = "" }: { initialService?: Service | ""; initialWork?: string }) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [fields, setFields] = useState<Fields>({
    service: initialService,
    name: "",
    email: "",
    when: "",
    date: "",
    vision: initialWork ? `I’m interested in a print of “${initialWork}”. ` : "",
    work: initialWork,
  });
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [failure, setFailure] = useState("");
  const [copySent, setCopySent] = useState(false);
  const [company, setCompany] = useState(""); // honeypot

  // Errors are derived: none until the first submit, then they clear as each field becomes valid.
  const errors: Errors = submitted ? validate(fields) : {};

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => setFields((f) => ({ ...f, [key]: value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validate(fields);
    const first = Object.keys(found)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const { copySent } = await submitInquiry({ ...fields, company });
      setCopySent(copySent);
      setStatus("sent");
      // Bring the confirmation into view (it replaces the taller form), clear of the fixed navbar.
      const box = formRef.current?.parentElement;
      const { lenis } = usePortfolio.getState();
      if (box && lenis) lenis.scrollTo(box, { offset: -140 });
      else box?.scrollIntoView({ block: "start" });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "");
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div role="status" className="caption-in relative flex min-h-[32rem] flex-col justify-center">
        <span aria-hidden="true" className="vf-corners pointer-events-none absolute -inset-6 sm:-inset-10 lg:-inset-12" />
        <p className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
          <span className="flex items-center gap-2">
            <Check className="size-3.5 text-accent" aria-hidden="true" />
            Frame captured
          </span>
          <span>
            Frame <span className="text-fg">4</span> / 4
          </span>
        </p>
        <h2 className="mt-10 font-serif text-5xl leading-[0.95] sm:text-6xl">
          Thank you, {fields.name.trim().split(" ")[0]}.
          <br />
          <span className="text-muted italic">Your inquiry is in.</span>
        </h2>
        <p className="mt-6 max-w-md leading-relaxed text-muted">
          Your {fields.service.toLowerCase()} inquiry{fields.work ? ` about “${fields.work}”` : ""} reached the studio.
          {copySent ? (
            <>
              {" "}A copy is on its way to <span className="text-fg">{fields.email}</span>, and a personal reply will follow
              within 48 hours.
            </>
          ) : (
            <>
              {" "}Expect a personal reply at <span className="text-fg">{fields.email}</span> within 48 hours.
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            setFields({ service: "", name: "", email: "", when: "", date: "", vision: "", work: "" });
            setSubmitted(false);
            setCopySent(false);
            setStatus("idle");
          }}
          className="mt-10 self-start text-xs tracking-[0.14em] text-muted uppercase underline-offset-4 hover:text-fg hover:underline"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  const err = (k: keyof Fields) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${id}-${k}-error` } : {});

  const done = [
    !!fields.service,
    fields.name.trim().length >= 2 && EMAIL.test(fields.email.trim()),
    fields.when !== "date" || !!fields.date,
    fields.vision.trim().length >= 20,
  ];
  const frame = done.filter(Boolean).length;
  const visionLeft = Math.max(0, 20 - fields.vision.trim().length);
  const headline = headlines[fields.service || "default"];

  const cycleService = (dir: 1 | -1) => {
    const i = fields.service ? services.indexOf(fields.service) : dir === 1 ? -1 : 0;
    set("service", services[(i + dir + services.length) % services.length]);
  };
  const cycleWhen = (dir: 1 | -1) => {
    const i = Math.max(0, timings.indexOf((fields.when || "Flexible") as (typeof timings)[number]));
    const t = timings[(i + dir + timings.length) % timings.length];
    const when = t === "Pick a date" ? "date" : t;
    setFields((f) => ({ ...f, when, date: when === "date" ? f.date : "" }));
    if (when === "date") setTimeout(() => dateRef.current?.focus(), 60);
  };
  const whenLabel = fields.when === "date" ? "Pick a date" : fields.when || "Flexible";

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="relative">
      {/* Viewfinder: AF corner brackets around the whole form */}
      <span aria-hidden="true" className="vf-corners pointer-events-none absolute -inset-6 sm:-inset-10 lg:-inset-12" />

      {/* Honeypot for bots: hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
      </div>

      {/* Top HUD */}
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
        <span className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-50 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          <span className="text-accent">Rec</span>
          <span>New inquiry</span>
        </span>
        <span aria-live="polite" className="tabular-nums">
          Frame <span className="text-fg">{frame}</span> / 4
        </span>
      </div>

      <h2 key={fields.service || "default"} className="caption-in mt-6 font-serif text-4xl leading-[0.95] sm:text-5xl">
        {headline[0]}
        <br />
        <span className="text-muted italic">{headline[1]}</span>
      </h2>

      {fields.work && (
        <p className="mt-6 flex w-fit items-center gap-3 rounded-full border border-line py-1.5 pr-1.5 pl-4 text-xs">
          <span className="text-muted">Regarding</span>
          <span className="font-serif text-base">{fields.work}</span>
          <button
            type="button"
            onClick={() => set("work", "")}
            aria-label={`Remove “${fields.work}” from this inquiry`}
            className="grid size-6 place-items-center rounded-full transition-colors hover:bg-surface"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </p>
      )}

      <div className="mt-8 border-t border-line">
        {/* MODE — a dial you click through, like a camera's mode wheel */}
        <Row label="Mode" error={errors.service} errorId={`${id}-service-error`}>
          <div role="group" aria-label="Shoot type" className="flex items-center justify-end gap-1">
            <DialButton label="Previous shoot type" onClick={() => cycleService(-1)} dir="prev" />
            <button
              type="button"
              data-field="service"
              onClick={() => cycleService(1)}
              aria-describedby={errors.service ? `${id}-service-error` : undefined}
              className="min-w-0 flex-1 truncate text-center text-sm sm:max-w-[11rem] sm:text-base"
            >
              <span key={fields.service} aria-live="polite" className={`caption-in inline-block ${fields.service ? "text-fg" : "text-muted"}`}>
                {fields.service || "Choose"}
              </span>
            </button>
            <DialButton label="Next shoot type" onClick={() => cycleService(1)} dir="next" />
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-end gap-1.5 pr-9">
            {services.map((s) => (
              <span
                key={s}
                className={`h-0.5 rounded-full transition-all duration-500 ${fields.service === s ? "w-4 bg-accent" : "w-1.5 bg-line"}`}
              />
            ))}
          </div>
        </Row>

        <Row label="Subject" htmlFor={`${id}-name`} error={errors.name} errorId={`${id}-name-error`}>
          <input
            id={`${id}-name`}
            data-field="name"
            autoComplete="name"
            value={fields.name}
            onChange={(e) => set("name", e.target.value)}
            className={rowInput}
            placeholder="Your name"
            {...err("name")}
          />
        </Row>

        <Row label="Contact" htmlFor={`${id}-email`} error={errors.email} errorId={`${id}-email-error`}>
          <input
            id={`${id}-email`}
            data-field="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={fields.email}
            onChange={(e) => set("email", e.target.value)}
            className={rowInput}
            placeholder="name@example.com"
            {...err("email")}
          />
        </Row>

        <Row label="Date" error={errors.date} errorId={`${id}-date-error`}>
          <div role="group" aria-label="Timing" className="flex items-center justify-end gap-1">
            <DialButton label="Previous timing" onClick={() => cycleWhen(-1)} dir="prev" />
            <button type="button" onClick={() => cycleWhen(1)} className="min-w-0 flex-1 truncate text-center text-sm sm:max-w-[11rem] sm:text-base">
              <span key={whenLabel} aria-live="polite" className="caption-in inline-block">
                {whenLabel}
              </span>
            </button>
            <DialButton label="Next timing" onClick={() => cycleWhen(1)} dir="next" />
          </div>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              fields.when === "date" ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="flex justify-end overflow-hidden">
              <label htmlFor={`${id}-date`} className="sr-only">
                Preferred date
              </label>
              <input
                ref={dateRef}
                id={`${id}-date`}
                data-field="date"
                type="date"
                tabIndex={fields.when === "date" ? 0 : -1}
                // Set on focus, not during render: "today" must come from the visitor's clock.
                onFocus={(e) => (e.currentTarget.min = todayIso())}
                value={fields.date}
                onChange={(e) => set("date", e.target.value)}
                className="bg-transparent text-right font-mono text-sm tracking-[0.1em] outline-none [color-scheme:inherit]"
                {...err("date")}
              />
            </div>
          </div>
        </Row>

        <div className="border-b border-line py-4">
          <div className="flex items-baseline justify-between">
            <label htmlFor={`${id}-vision`} className={rowLabel}>
              Notes
            </label>
            <span className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase" aria-live="polite">
              {visionLeft > 0 ? `${visionLeft} more` : "In focus"}
            </span>
          </div>
          <textarea
            id={`${id}-vision`}
            data-field="vision"
            rows={4}
            value={fields.vision}
            onChange={(e) => set("vision", e.target.value)}
            className="mt-3 w-full scroll-mt-36 resize-none bg-transparent text-base leading-relaxed outline-none placeholder:text-muted/50"
            placeholder="Mood, place, the moments you don’t want to miss…"
            {...err("vision")}
          />
          {errors.vision && (
            <p id={`${id}-vision-error`} className={errorText}>
              {errors.vision}
            </p>
          )}
        </div>
      </div>

      {status === "failed" && (
        <p role="alert" className="mt-6 text-sm text-accent">
          {failure || "Something went wrong sending your inquiry."} Your details are still here — try again in a moment.
        </p>
      )}

      {/* Shutter release */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
        <button type="submit" disabled={status === "sending"} className="group flex items-center gap-4 disabled:opacity-70">
          <span className="grid size-14 place-items-center rounded-full border-2 border-fg transition-transform duration-300 group-active:scale-95">
            <span
              className={`rounded-full bg-accent transition-all duration-300 ${
                status === "sending" ? "size-4 animate-pulse" : "size-10 group-hover:size-8"
              }`}
            />
          </span>
          <span className="font-mono text-[11px] tracking-[0.2em] uppercase">
            {status === "sending" ? "Sending…" : "Press to send"}
          </span>
        </button>
        <p className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">Personal reply within 48 hrs</p>
      </div>
    </form>
  );
}

const rowLabel = "font-mono text-[10px] tracking-[0.2em] text-muted uppercase";
const rowInput =
  "w-full scroll-mt-36 bg-transparent text-right text-sm outline-none placeholder:text-muted/50 sm:text-base aria-[invalid=true]:text-accent";

/** One settings row: mono label on the left, control on the right, error under it. */
function Row({
  label,
  htmlFor,
  error,
  errorId,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  errorId: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`border-b py-4 transition-colors duration-300 ${error ? "border-accent/60" : "border-line"} focus-within:border-fg/40`}>
      <div className="flex items-center gap-4">
        {htmlFor ? (
          <label htmlFor={htmlFor} className={`${rowLabel} w-16 shrink-0 sm:w-20`}>
            {label}
          </label>
        ) : (
          <span className={`${rowLabel} w-16 shrink-0 sm:w-20`}>{label}</span>
        )}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {error && (
        <p id={errorId} className={`${errorText} text-right`}>
          {error}
        </p>
      )}
    </div>
  );
}

function DialButton({ label, onClick, dir }: { label: string; onClick: () => void; dir: "prev" | "next" }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-fg/5 hover:text-fg"
    >
      <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

/** Reads `?type=` and `?work=` from the URL. Render inside <Suspense> (the URL isn't known while prerendering). */
export default function InquiryFormFromParams() {
  const params = useSearchParams();
  return <InquiryForm initialService={serviceFrom(params.get("type"))} initialWork={params.get("work") ?? ""} />;
}
