import { ROUTES } from "@/constants";
import type { NavItem, PortalNavItem } from "@/types";

export const MARKETING_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: ROUTES.HOME },
  { label: "Features", href: ROUTES.FEATURES },
  { label: "About", href: ROUTES.ABOUT },
  { label: "Contact", href: ROUTES.CONTACT },
];

export const CUSTOMER_NAV_ITEMS: readonly PortalNavItem[] = [
  { label: "Overview", href: ROUTES.DASHBOARD, iconKey: "layout-dashboard" },
  { label: "Profile", href: ROUTES.DASHBOARD_PROFILE, iconKey: "user" },
  { label: "My Card", href: ROUTES.DASHBOARD_MY_CARD, iconKey: "credit-card" },
  { label: "Contacts", href: ROUTES.DASHBOARD_CONTACTS, iconKey: "users" },
  { label: "Settings", href: ROUTES.DASHBOARD_SETTINGS, iconKey: "settings" },
];

export const ADMIN_NAV_ITEMS: readonly PortalNavItem[] = [
  { label: "Overview", href: ROUTES.ADMIN, iconKey: "layout-dashboard" },
  { label: "Customers", href: ROUTES.ADMIN_CUSTOMERS, iconKey: "users" },
  { label: "Digital Cards", href: ROUTES.ADMIN_DIGITAL_CARDS, iconKey: "credit-card" },
];

export const SUPER_ADMIN_NAV_ITEMS: readonly PortalNavItem[] = [
  { label: "Overview", href: ROUTES.SUPER_ADMIN, iconKey: "layout-dashboard" },
  { label: "Customers", href: ROUTES.SUPER_ADMIN_CUSTOMERS, iconKey: "users" },
  { label: "Digital Cards", href: ROUTES.SUPER_ADMIN_DIGITAL_CARDS, iconKey: "credit-card" },
  { label: "Packages", href: ROUTES.SUPER_ADMIN_PACKAGES, iconKey: "package" },
  { label: "Orders", href: ROUTES.SUPER_ADMIN_ORDERS, iconKey: "shopping-bag" },
  { label: "Staff", href: ROUTES.SUPER_ADMIN_STAFF, iconKey: "shield" },
  { label: "Settings", href: ROUTES.SUPER_ADMIN_SETTINGS, iconKey: "settings" },
];
