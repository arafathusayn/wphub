import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { CONTACT } from "../Footer/footerData";

const INTERESTS = ["Memberships", "Meeting Rooms", "Event Spaces"];
// const LOCATION_OPTIONS = ['Borough', 'Liverpool Street', 'Fulham', 'Highbury & Islington', 'Holborn']

const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

type SubmitStatus = "idle" | "submitting" | "success" | "error";

const BG = "var(--color-base-100)";

const INPUT_CLASS =
  "w-full border border-gray-400 rounded px-3 text-gray-900 text-[16px] outline-none focus:border-gray-700";
const LABEL_CLASS = "block text-gray-800 text-[16px] mb-1.5";
const ERROR_CLASS = "text-[#fa4c13] text-[14px] mt-1";
const INPUT_STYLE = { backgroundColor: BG, height: "40px" };

// Max characters per field — caps abuse / junk payloads. The `maxLength`
// attribute stops normal typing/pasting; the validators re-check after trim
// as defense-in-depth (the attribute alone can be bypassed via devtools).
const MAX = {
  name: 50,
  email: 254, // RFC 5321 max email length
  company: 100,
  additional: 1000,
};

// Required text field: reject empty/whitespace-only and over-long values.
function requiredText(max: number) {
  return ({ value }: { value: string }) => {
    const v = value.trim();
    if (!v) return "Please complete this required field.";
    if (v.length > max) return `Please keep this under ${max} characters.`;
    return undefined;
  };
}

function FieldError({ message }: { message: string }) {
  return <p className={ERROR_CLASS}>{message}</p>;
}

export default function Enquire() {
  const [status, setStatus] = useState<SubmitStatus>("idle");

  const form = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      company: "",
      interest: "",
      location: "",
      additional: "",
      botcheck: "", // honeypot — real users leave this empty
    },
    onSubmit: async ({ value }) => {
      // Honeypot tripped: silently pretend success, send nothing.
      if (value.botcheck) {
        setStatus("success");
        return;
      }

      if (!WEB3FORMS_ACCESS_KEY) {
        console.error("VITE_WEB3FORMS_ACCESS_KEY is not set — cannot send enquiry.");
        setStatus("error");
        return;
      }

      // Trim so stray/leading/trailing whitespace never reaches the email.
      const firstName = value.firstName.trim();
      const lastName = value.lastName.trim();
      const email = value.email.trim();
      const company = value.company.trim();
      const additional = value.additional.trim();

      setStatus("submitting");
      try {
        const res = await fetch(WEB3FORMS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: `New enquiry from ${firstName} ${lastName} — Creators Hub`,
            from_name: "Creators Hub Website",
            replyto: email,
            "First Name": firstName,
            "Last Name": lastName,
            Email: email,
            Company: company,
            "Interested in": value.interest,
            "Additional Information": additional || "—",
          }),
        });
        const data = await res.json();
        if (data.success) {
          setStatus("success");
        } else {
          console.error("Web3Forms error:", data);
          setStatus("error");
        }
      } catch (err) {
        console.error("Enquiry submission failed:", err);
        setStatus("error");
      }
    },
  });

  return (
    <section className="w-full pt-8 pb-16 lg:pb-24" style={{ backgroundColor: BG }}>
      <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: "1280px" }}>
        <h2
          className="text-center text-gray-900 mb-4 text-[36px] lg:text-[48px]"
          style={{ fontWeight: 700 }}
        >
          Enquire
        </h2>
        <p
          className="text-center text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed"
          style={{ fontSize: "16px" }}
        >
          Get in touch with our team to discuss your workspace requirements or find out more about
          our offering.
        </p>

        {status === "success" ? (
          <div
            className="mx-auto text-center rounded-lg border border-gray-300 bg-white px-6 py-12"
            style={{ maxWidth: "700px" }}
          >
            <p className="text-gray-900 text-[22px] font-semibold mb-2">Thank you!</p>
            <p className="text-gray-600 text-[16px]">
              We've received your enquiry and our team will be in touch shortly.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
            style={{
              maxWidth: "700px",
              margin: "0 auto",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {/* First Name / Last Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <form.Field name="firstName" validators={{ onSubmit: requiredText(MAX.name) }}>
                {(field) => (
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor="firstName" className={LABEL_CLASS}>
                      Your First Name<span className="text-[#fa4c13]">*</span>
                    </label>
                    <input
                      id="firstName"
                      maxLength={MAX.name}
                      className={INPUT_CLASS}
                      style={INPUT_STYLE}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError message={String(field.state.meta.errors[0])} />
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field name="lastName" validators={{ onSubmit: requiredText(MAX.name) }}>
                {(field) => (
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor="lastName" className={LABEL_CLASS}>
                      Your Last Name<span className="text-[#fa4c13]">*</span>
                    </label>
                    <input
                      id="lastName"
                      maxLength={MAX.name}
                      className={INPUT_CLASS}
                      style={INPUT_STYLE}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError message={String(field.state.meta.errors[0])} />
                    )}
                  </div>
                )}
              </form.Field>
            </div>

            {/* Email / Company */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <form.Field
                name="email"
                validators={{
                  onSubmit: ({ value }) => {
                    const v = value.trim();
                    if (!v) return "Please complete this required field.";
                    if (v.length > MAX.email)
                      return `Please keep this under ${MAX.email} characters.`;
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Please enter a valid email.";
                    return undefined;
                  },
                }}
              >
                {(field) => (
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor="email" className={LABEL_CLASS}>
                      Your Email<span className="text-[#fa4c13]">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      maxLength={MAX.email}
                      className={INPUT_CLASS}
                      style={INPUT_STYLE}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError message={String(field.state.meta.errors[0])} />
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field name="company" validators={{ onSubmit: requiredText(MAX.company) }}>
                {(field) => (
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor="company" className={LABEL_CLASS}>
                      Your Company Name<span className="text-[#fa4c13]">*</span>
                    </label>
                    <input
                      id="company"
                      maxLength={MAX.company}
                      className={INPUT_CLASS}
                      style={INPUT_STYLE}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError message={String(field.state.meta.errors[0])} />
                    )}
                  </div>
                )}
              </form.Field>
            </div>

            {/* I'm interested in */}
            <form.Field
              name="interest"
              validators={{
                onSubmit: ({ value }) =>
                  !value ? "Please complete this required field." : undefined,
              }}
            >
              {(field) => (
                <div>
                  <label htmlFor="interest" className={LABEL_CLASS}>
                    I'm interested in<span className="text-[#fa4c13]">*</span>
                  </label>
                  <select
                    id="interest"
                    className={INPUT_CLASS}
                    style={INPUT_STYLE}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  >
                    <option value="" disabled />
                    {INTERESTS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {field.state.meta.errors.length > 0 && (
                    <FieldError message={String(field.state.meta.errors[0])} />
                  )}
                </div>
              )}
            </form.Field>

            {/* Location */}
            {/* <form.Field
            name="location"
            validators={{ onSubmit: ({ value }) => !value ? 'Please complete this required field.' : undefined }}
          >
            {(field) => (
              <div>
                <label htmlFor="location" className={LABEL_CLASS}>
                  Location<span className="text-[#fa4c13]">*</span>
                </label>
                <select
                  id="location"
                  className={INPUT_CLASS}
                  style={INPUT_STYLE}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                >
                  <option value="" disabled />
                  {LOCATION_OPTIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                {field.state.meta.errors.length > 0 && (
                  <FieldError message={String(field.state.meta.errors[0])} />
                )}
              </div>
            )}
          </form.Field> */}

            {/* Additional Information */}
            <form.Field
              name="additional"
              validators={{
                onSubmit: ({ value }) =>
                  value.trim().length > MAX.additional
                    ? `Please keep this under ${MAX.additional} characters.`
                    : undefined,
              }}
            >
              {(field) => (
                <div>
                  <label htmlFor="additional" className={LABEL_CLASS}>
                    Additional Information
                  </label>
                  <textarea
                    id="additional"
                    rows={4}
                    maxLength={MAX.additional}
                    className={`${INPUT_CLASS} resize-y`}
                    style={{ backgroundColor: BG, padding: "10px 12px" }}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </div>
              )}
            </form.Field>

            {/* Honeypot — hidden from real users; bots that fill it are rejected */}
            <form.Field name="botcheck">
              {(field) => (
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            </form.Field>

            {/* Privacy notice */}
            <p className="text-gray-600 leading-relaxed" style={{ fontSize: "16px" }}>
              Creators Hub needs the contact information you provide to us to contact you about our
              products and services.
              {/* <a href="#" className="underline text-gray-700 hover:opacity-70">Privacy Policy</a>. */}
            </p>

            {/* Error message */}
            {status === "error" && (
              <p className="text-[#fa4c13] text-[16px]">
                Something went wrong. Please try again, or email us directly at{" "}
                <a href={`mailto:${CONTACT.email}`} className="underline">
                  {CONTACT.email}
                </a>
                .
              </p>
            )}

            {/* Submit */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={status === "submitting"}
                className="px-10 py-3 rounded-full font-semibold transition-opacity hover:opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  border: "2px solid var(--color-primary)",
                  color: "var(--color-primary)",
                  backgroundColor: "transparent",
                  fontSize: "16px",
                }}
              >
                {status === "submitting" ? "Sending…" : "Enquire"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
