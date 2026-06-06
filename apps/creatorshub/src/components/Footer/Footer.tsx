import { CONTACT, type FooterLink, LEGAL_LINKS, QUICK_LINKS, SOCIAL } from "./footerData";

const TEXT_COLOR = "var(--color-neutral-content)";
const BG_COLOR = "var(--color-neutral)";

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="font-bold mb-5 text-[16px]" style={{ color: TEXT_COLOR }}>
      {children}
    </h4>
  );
}

function FooterAnchor({ label, href }: FooterLink) {
  return (
    <a
      href={href}
      className="block mb-3 text-[14px] transition-opacity hover:opacity-70"
      style={{ color: TEXT_COLOR }}
    >
      {label}
    </a>
  );
}

export default function Footer() {
  return (
    <footer style={{ backgroundColor: BG_COLOR }}>
      <div className="mx-auto px-6 lg:px-8 pt-16 pb-10" style={{ maxWidth: "1280px" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          {/* Column 1 — Contact */}
          <div>
            <FooterHeading>Contact</FooterHeading>
            <p className="text-[14px] mb-3 leading-relaxed" style={{ color: TEXT_COLOR }}>
              {CONTACT.address}
            </p>
            <a
              href={`tel:${CONTACT.phone.replace(/[^\d+]/g, "")}`}
              className="block mb-2 text-[14px] transition-opacity hover:opacity-70"
              style={{ color: TEXT_COLOR }}
            >
              {CONTACT.phone}
            </a>
            <a
              href={`mailto:${CONTACT.email}`}
              className="block mb-3 text-[14px] transition-opacity hover:opacity-70"
              style={{ color: TEXT_COLOR }}
            >
              {CONTACT.email}
            </a>
            <p className="text-[14px] leading-relaxed" style={{ color: TEXT_COLOR }}>
              {CONTACT.hours}
            </p>
          </div>

          {/* Column 2 — Quick Links */}
          <div>
            <FooterHeading>Quick Links</FooterHeading>
            {QUICK_LINKS.map((l) => (
              <FooterAnchor key={l.label} {...l} />
            ))}
          </div>

          {/* Column 3 — Social */}
          <div>
            <FooterHeading>Follow Us</FooterHeading>
            <div className="flex items-center gap-4">
              <a
                href={SOCIAL.linkedin}
                aria-label="LinkedIn"
                className="w-9 h-9 rounded-full border border-gray-300 flex items-center justify-center transition-opacity hover:opacity-70"
              >
                <span className="sr-only">LinkedIn</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill={TEXT_COLOR}
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <a
                href={SOCIAL.instagram}
                aria-label="Instagram"
                className="w-9 h-9 rounded-full border border-gray-300 flex items-center justify-center transition-opacity hover:opacity-70"
              >
                <span className="sr-only">Instagram</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={TEXT_COLOR}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href={SOCIAL.facebook}
                aria-label="Facebook"
                className="w-9 h-9 rounded-full border border-gray-300 flex items-center justify-center transition-opacity hover:opacity-70"
              >
                <span className="sr-only">Facebook</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill={TEXT_COLOR}
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href={SOCIAL.whatsapp}
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-full border border-gray-300 flex items-center justify-center transition-opacity hover:opacity-70"
              >
                <span className="sr-only">WhatsApp</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill={TEXT_COLOR}
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
                </svg>
              </a>
            </div>

            <div className="mt-10">
              <FooterHeading>Legal</FooterHeading>
              {LEGAL_LINKS.map((l) => (
                <FooterAnchor key={l.label} {...l} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200" />

      <div
        className="mx-auto px-6 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-3"
        style={{ maxWidth: "1280px" }}
      >
        <p className="text-[13px]" style={{ color: TEXT_COLOR }}>
          Copyright ©{new Date().getFullYear()} Creators Hub
        </p>
      </div>
    </footer>
  );
}
