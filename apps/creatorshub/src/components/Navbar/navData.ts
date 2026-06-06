export interface NavItem {
  label: string;
  hasDropdown: boolean;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Our Spaces", hasDropdown: false, href: "#spaces" },
  { label: "Membership", hasDropdown: false, href: "#membership" },
  { label: "Meeting Rooms", hasDropdown: false, href: "#meeting-rooms" },
  { label: "Event Spaces", hasDropdown: false, href: "#event-spaces" },
];

export const MOBILE_NAV: NavItem[] = [
  { label: "Our Spaces", hasDropdown: false, href: "#spaces" },
  { label: "Membership", hasDropdown: false, href: "#membership" },
  { label: "Meeting Rooms", hasDropdown: false, href: "#meeting-rooms" },
  { label: "Event Spaces", hasDropdown: false, href: "#event-spaces" },
  { label: "Contact", hasDropdown: false, href: "#enquire" },
];
