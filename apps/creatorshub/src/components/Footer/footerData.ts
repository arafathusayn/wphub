export interface FooterLink {
  label: string;
  href: string;
}

export const CONTACT = {
  address: "Finlay Square, Nasirabad, Chattogram, Bangladesh",
  phone: "01886-375884",
  email: "hello@creatorshub.com.bd", // placeholder — replace with real email
  hours: "10 AM – 10 PM, 7 days a week",
};

export const QUICK_LINKS: FooterLink[] = [
  { label: "Our Spaces", href: "#spaces" },
  { label: "Membership", href: "#membership" },
  { label: "Meeting Rooms", href: "#meeting-rooms" },
  { label: "Event Spaces", href: "#event-spaces" },
  { label: "Contact", href: "#enquire" },
];

export const LEGAL_LINKS: FooterLink[] = [
  { label: "Privacy Policy", href: "#" },
  { label: "Terms & Conditions", href: "#" },
];

export const SOCIAL = {
  linkedin: "#",
  instagram: "#",
  facebook: "#",
  whatsapp: "#",
};
