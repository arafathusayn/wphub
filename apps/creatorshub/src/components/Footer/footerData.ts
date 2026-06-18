export interface FooterLink {
  label: string;
  href: string;
}

export const CONTACT = {
  address: "Finlay Square, Nasirabad, Chattogram, Bangladesh",
  phone: "01886-375884",
  email: "hello@creatorshub.com.bd", // placeholder — replace with real email
  hours: "8 AM – 9 PM, 7 days a week",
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
  instagram: "#", // placeholder — add the real Instagram URL when available
  facebook: "https://www.facebook.com/CreatorsHubCTG/",
  whatsapp: "https://wa.me/8801886375884",
};
