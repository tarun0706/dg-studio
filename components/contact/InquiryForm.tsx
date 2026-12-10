"use client";

import { useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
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
async function submitInquiry(data: Fields & { company: string }) {
  const res = await fetch("/api/inquiry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Couldn't send right now.");
  }
}

/** Matches `?type=` case-insensitively against the service names ("Print+Inquiry" → "Print Inquiry"). */
function serviceFrom(param: string | null): Service | "" {
  if (!param) return "";
  const wanted = param.trim().toLowerCase();
  return services.find((s) => s.toLowerCase() === wanted) ?? "";
}

const bigInput =
  "w-full scroll-mt-36 border-b border-line bg-transparent pb-3 font-serif text-2xl outline-none transition-colors duration-300 placeholder:text-muted/45 focus:border-fg aria-[invalid=true]:border-accent sm:text-3xl";

const serviceNotes: Record<Service, string> = {
  "Portrait Shoot": "Studio or outdoor",
  Wedding: "Full day, candid",
  Editorial: "Stories and features",
  Commercial: "Brands and products",
  "Print Inquiry": "Fine-art prints",
};
const timings = ["Flexible", "This month", "In 1–3 months", "Pick a date"] as const;

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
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
      await submitInquiry({ ...fields, company });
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
      <div role="status" className="caption-in flex min-h-[32rem] flex-col justify-center">
        <span className="grid size-14 place-items-center rounded-full border border-line">
          <Check className="size-5 text-accent" aria-hidden="true" />
        </span>
        <h2 className="mt-8 font-serif text-5xl leading-none sm:text-6xl">
          Thank you, {fields.name.trim().split(" ")[0]}.
        </h2>
        <p className="mt-5 max-w-md leading-relaxed text-muted">
          Your {fields.service.toLowerCase()} inquiry{fields.work ? ` about “${fields.work}”` : ""} is in. Expect a
          personal reply at <span className="text-fg">{fields.email}</span> within two working days.
        </p>
        <button
          type="button"
          onClick={() => {
            setFields({ service: "", name: "", email: "", when: "", date: "", vision: "", work: "" });
            setSubmitted(false);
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

  const done = {
    service: !!fields.service,
    you: fields.name.trim().length >= 2 && EMAIL.test(fields.email.trim()),
    when: !!fields.when,
    vision: fields.vision.trim().length >= 20,
  };
  const visionLeft = Math.max(0, 20 - fields.vision.trim().length);

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-14">
      {/* Honeypot for bots: hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
      </div>

      {/* 01 — What */}
      <fieldset>
        <Step n={1} done={done.service} as="legend">
          What are we making?
        </Step>
        <div
          role="radiogroup"
          aria-label="Service"
          className="mt-5 grid scroll-mt-36 grid-cols-2 gap-2.5 sm:grid-cols-3"
          {...err("service")}
        >
          {services.map((s, i) => {
            const selected = fields.service === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={selected}
                data-field={i === 0 ? "service" : undefined}
                onClick={() => set("service", s)}
                className={`group relative rounded-2xl border px-4 py-3.5 text-left transition-[border-color,background-color,color] duration-500 ${
                  selected ? "border-fg bg-fg/[0.04] text-fg" : "border-line text-muted hover:border-fg/50 hover:text-fg"
                }`}
              >
                <span className="flex items-center text-sm">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full bg-accent transition-all duration-500 ${selected ? "mr-2 w-1.5 opacity-100" : "mr-0 w-0 opacity-0"}`}
                  />
                  {s}
                </span>
                <span className="mt-1 block text-[11px] text-muted">{serviceNotes[s]}</span>
              </button>
            );
          })}
        </div>
        {errors.service && (
          <p id={`${id}-service-error`} className={errorText}>
            {errors.service}
          </p>
        )}
        {fields.work && (
          <p className="mt-4 flex w-fit items-center gap-3 rounded-full border border-line py-1.5 pr-1.5 pl-4 text-xs">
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
      </fieldset>

      {/* 02 — Who */}
      <fieldset>
        <Step n={2} done={done.you} as="legend">
          Who&apos;s asking?
        </Step>
        <div className="mt-4 grid gap-8 sm:grid-cols-2 sm:gap-6">
          <div>
            <label htmlFor={`${id}-name`} className="sr-only">
              Full name
            </label>
            <input
              id={`${id}-name`}
              data-field="name"
              autoComplete="name"
              value={fields.name}
              onChange={(e) => set("name", e.target.value)}
              className={bigInput}
              placeholder="Your name"
              {...err("name")}
            />
            {errors.name && (
              <p id={`${id}-name-error`} className={errorText}>
                {errors.name}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={`${id}-email`} className="sr-only">
              Email
            </label>
            <input
              id={`${id}-email`}
              data-field="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={fields.email}
              onChange={(e) => set("email", e.target.value)}
              className={bigInput}
              placeholder="Email"
              {...err("email")}
            />
            {errors.email && (
              <p id={`${id}-email-error`} className={errorText}>
                {errors.email}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* 03 — When */}
      <fieldset>
        <Step n={3} done={done.when} as="legend" note="optional">
          When?
        </Step>
        <div role="radiogroup" aria-label="Timing" className="mt-5 flex flex-wrap gap-2">
          {timings.map((t) => {
            const selected = t === "Pick a date" ? fields.when === "date" : fields.when === t;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  const when = t === "Pick a date" ? "date" : selected ? "" : t;
                  setFields((f) => ({ ...f, when, date: when === "date" ? f.date : "" }));
                  if (when === "date") setTimeout(() => dateRef.current?.focus(), 60);
                }}
                className={`rounded-full border px-4 py-2 text-xs transition-colors duration-300 ${
                  selected ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg"
                }`}
              >
                {t === "Pick a date" && fields.when === "date" && fields.date ? prettyDate(fields.date) : t}
              </button>
            );
          })}
        </div>
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            fields.when === "date" ? "mt-5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden sm:w-1/2 sm:pr-3">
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
              className={`${bigInput} [color-scheme:inherit]`}
              {...err("date")}
            />
          </div>
        </div>
        {errors.date && (
          <p id={`${id}-date-error`} className={errorText}>
            {errors.date}
          </p>
        )}
      </fieldset>

      {/* 04 — Vision */}
      <fieldset>
        <Step n={4} done={done.vision} as="legend">
          The vision
        </Step>
        <label htmlFor={`${id}-vision`} className="sr-only">
          Project vision
        </label>
        <textarea
          id={`${id}-vision`}
          data-field="vision"
          rows={4}
          value={fields.vision}
          onChange={(e) => set("vision", e.target.value)}
          className={`${bigInput} mt-4 resize-none text-xl leading-relaxed sm:text-2xl`}
          placeholder="Mood, place, the moments you don’t want to miss…"
          {...err("vision")}
        />
        {errors.vision ? (
          <p id={`${id}-vision-error`} className={errorText}>
            {errors.vision}
          </p>
        ) : (
          <p className="mt-2 font-mono text-[10px] tracking-[0.16em] text-muted uppercase" aria-live="polite">
            {visionLeft > 0 ? `${visionLeft} more characters` : "Perfect — that helps a lot"}
          </p>
        )}
      </fieldset>

      {status === "failed" && (
        <p role="alert" className="text-sm text-accent">
          {failure || "Something went wrong sending your inquiry."} Your details are still here — try again in a moment.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-5 border-t border-line pt-8">
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex items-center gap-2 rounded-full bg-fg px-7 py-3.5 text-xs tracking-[0.14em] text-bg uppercase transition-colors duration-300 hover:bg-accent hover:text-white disabled:opacity-60"
        >
          {status === "sending" ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              Send inquiry
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </>
          )}
        </button>
        <p className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">Personal reply within 48 hrs</p>
      </div>
    </form>
  );
}

/** Step heading: "01 / 04  What are we making?" — the number turns red once the step is filled. */
function Step({
  n,
  done,
  note,
  children,
}: {
  n: number;
  done: boolean;
  note?: string;
  as: "legend";
  children: React.ReactNode;
}) {
  return (
    <legend className="flex items-baseline gap-3">
      <span className="font-mono text-[11px] tracking-[0.16em] text-muted tabular-nums">
        <span className={`transition-colors duration-500 ${done ? "text-accent" : ""}`}>{String(n).padStart(2, "0")}</span> / 04
      </span>
      <span className="font-serif text-2xl leading-none sm:text-3xl">{children}</span>
      {note && <span className="text-[11px] text-muted">({note})</span>}
    </legend>
  );
}

/** Reads `?type=` and `?work=` from the URL. Render inside <Suspense> (the URL isn't known while prerendering). */
export default function InquiryFormFromParams() {
  const params = useSearchParams();
  return <InquiryForm initialService={serviceFrom(params.get("type"))} initialWork={params.get("work") ?? ""} />;
}
