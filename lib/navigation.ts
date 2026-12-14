import type { LocalizedText } from "@/lib/i18n";

export type NavItem = {
  label: LocalizedText;
  href: string;
};

export const navItems: NavItem[] = [
  { label: { en: "Trainer", ja: "トレーナー" }, href: "/" },
  { label: { en: "Practice", ja: "練習" }, href: "/practice" },
  { label: { en: "Sounds", ja: "音" }, href: "/sounds" },
];

export const signOutLabel: LocalizedText = { en: "Sign out", ja: "ログアウト" };

export const primaryNavLabel: LocalizedText = {
  en: "Primary navigation",
  ja: "メインナビゲーション",
};

// "/" only matches the home page; other items also match their sub-pages
// (e.g. /sounds/r counts as Sounds).
export function isNavItemCurrent(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
