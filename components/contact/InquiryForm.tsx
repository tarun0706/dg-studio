"use client";

import { useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
import { services, type Service } from "@/lib/site";
import { usePortfolio } from "@/lib/store";

type Fields = { service: Service | ""; name: string; email: string; date: string; vision: string; work: string };
type Errors = Partial<Record<keyof Fields, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.service) e.service = "Choose what you’d like to work on.";
  if (f.name.trim().length < 2) e.name = "Enter your full name.";
  if (!EMAIL.test(f.email.trim())) e.email = "Enter an email address like name@example.com.";
  if (f.date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(`${f.date}T00:00:00`) < today) e.date = "Pick a date from today onwards.";
  }
  if (f.vision.trim().length < 20) e.vision = "Tell us a little more — at least 20 characters.";
  return e;
}

/**
 * Sends the inquiry. Placeholder for now: connect Resend (via a Server Action or
 * route handler) or Formspree here. Throw to show the error message.
 */
async function submitInquiry(data: Fields) {
  await new Promise((r) => setTimeout(r, 900));
  if (process.env.NODE_ENV === "development") console.info("Inquiry (not sent yet):", data);
}

/** Matches `?type=` case-insensitively against the service names ("Print+Inquiry" → "Print Inquiry"). */
function serviceFrom(param: string | null): Service | "" {
  if (!param) return "";
  const wanted = param.trim().toLowerCase();
  return services.find((s) => s.toLowerCase() === wanted) ?? "";
}

const label = "mb-2 block text-[10px] tracking-[0.22em] text-muted uppercase";
const input =
  "w-full scroll-mt-36 border-b border-line bg-transparent pb-3 text-base outline-none transition-colors placeholder:text-muted/60 focus:border-fg aria-[invalid=true]:border-accent";
const errorText = "mt-2 text-xs text-accent";

export function InquiryForm({ initialService = "", initialWork = "" }: { initialService?: Service | ""; initialWork?: string }) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState<Fields>({
    service: initialService,
    name: "",
    email: "",
    date: "",
    vision: initialWork ? `I’m interested in a print of “${initialWork}”. ` : "",
    work: initialWork,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    const next = { ...fields, [key]: value };
    setFields(next);
    // After the first submit attempt, fix-as-you-type: errors clear as soon as the field is valid.
    if (submitted) setErrors(validate(next));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validate(fields);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      await submitInquiry(fields);
      setStatus("sent");
      // Bring the confirmation into view (it replaces the taller form), clear of the fixed navbar.
      const box = formRef.current?.parentElement;
      const { lenis } = usePortfolio.getState();
      if (box && lenis) lenis.scrollTo(box, { offset: -140 });
      else box?.scrollIntoView({ block: "start" });
    } catch {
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
            setFields({ service: "", name: "", email: "", date: "", vision: "", work: "" });
            setSubmitted(false);
            setErrors({});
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

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-10">
      <fieldset>
        <legend className={label}>What are we making?</legend>
        <div role="radiogroup" aria-label="Service" className="flex scroll-mt-36 flex-wrap gap-2" {...err("service")}>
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
                className={`rounded-full border px-4 py-2 text-xs tracking-[0.06em] transition-colors duration-300 ${
                  selected ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
        {errors.service && (
          <p id={`${id}-service-error`} className={errorText}>
            {errors.service}
          </p>
        )}
      </fieldset>

      {fields.work && (
        <p className="flex w-fit items-center gap-3 rounded-full border border-line py-1.5 pr-1.5 pl-4 text-xs">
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

      <div className="grid gap-10 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            Full name
          </label>
          <input
            id={`${id}-name`}
            data-field="name"
            autoComplete="name"
            value={fields.name}
            onChange={(e) => set("name", e.target.value)}
            className={input}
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
          <label htmlFor={`${id}-email`} className={label}>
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
            className={input}
            placeholder="name@example.com"
            {...err("email")}
          />
          {errors.email && (
            <p id={`${id}-email-error`} className={errorText}>
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="sm:w-1/2 sm:pr-5">
        <label htmlFor={`${id}-date`} className={label}>
          Preferred date <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <input
          id={`${id}-date`}
          data-field="date"
          type="date"
          value={fields.date}
          onChange={(e) => set("date", e.target.value)}
          className={`${input} [color-scheme:inherit]`}
          {...err("date")}
        />
        {errors.date && (
          <p id={`${id}-date-error`} className={errorText}>
            {errors.date}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-vision`} className={label}>
          Project vision
        </label>
        <textarea
          id={`${id}-vision`}
          data-field="vision"
          rows={5}
          value={fields.vision}
          onChange={(e) => set("vision", e.target.value)}
          className={`${input} resize-none leading-relaxed`}
          placeholder="Mood, location, timeline, where the images will live…"
          {...err("vision")}
        />
        {errors.vision && (
          <p id={`${id}-vision-error`} className={errorText}>
            {errors.vision}
          </p>
        )}
      </div>

      {status === "failed" && (
        <p role="alert" className="text-sm text-accent">
          Something went wrong sending your inquiry. Your details are still here — try again in a moment.
        </p>
      )}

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
    </form>
  );
}

/** Reads `?type=` and `?work=` from the URL. Render inside <Suspense> (the URL isn't known while prerendering). */
export default function InquiryFormFromParams() {
  const params = useSearchParams();
  return <InquiryForm initialService={serviceFrom(params.get("type"))} initialWork={params.get("work") ?? ""} />;
}
