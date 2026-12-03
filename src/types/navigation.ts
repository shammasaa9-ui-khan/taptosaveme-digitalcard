export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export interface PortalNavItem extends NavItem {
  iconKey:
    | "layout-dashboard"
    | "user"
    | "credit-card"
    | "users"
    | "settings"
    | "package"
    | "shopping-bag"
    | "shield";
}
