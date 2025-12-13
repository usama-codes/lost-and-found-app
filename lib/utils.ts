export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function calculateBadge(points: number): "bronze" | "silver" | "gold" {
  if (points >= 25) return "gold";
  if (points >= 10) return "silver";
  return "bronze";
}

export function getBadgeColor(badge: "bronze" | "silver" | "gold"): string {
  switch (badge) {
    case "gold":
      return "text-yellow-500 border-yellow-500";
    case "silver":
      return "text-gray-400 border-gray-400";
    case "bronze":
      return "text-orange-600 border-orange-600";
  }
}

export function isValidEduEmail(email: string): boolean {
  const emailLower = email.toLowerCase();
  // Support both @student.nust.edu.pk and @nust.edu.pk
  return emailLower.endsWith("@student.nust.edu.pk") || 
         emailLower.endsWith("@nust.edu.pk") ||
         emailLower.endsWith(".edu.pk");
}

export const CATEGORIES = [
  "ID Cards & Documents",
  "Electronics",
  "Personal Accessories",
  "Automobile Accessories",
  "Clothing & Wearables",
  "Bags & Backpacks",
  "Wallets & Cash",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];
