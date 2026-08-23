export interface SectionMeta {
  id: string;
  path: string;
  label: string;
}

export const sections: SectionMeta[] = [
  { id: "home", path: "/", label: "Home" },
  { id: "about", path: "/about", label: "About" },
  { id: "research", path: "/research", label: "Research" },
  { id: "data-source", path: "/data-source", label: "Data Source" },
  { id: "design-choices", path: "/design-choices", label: "Design Choices" },
  { id: "references", path: "/references", label: "References" },
  { id: "contact", path: "/contact", label: "Contact" },
];

export function isSectionRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return sections.some((s) => s.path === pathname);
}

export function sectionIndexForPath(
  pathname: string | null | undefined,
): number {
  if (!pathname) return -1;
  return sections.findIndex((s) => s.path === pathname);
}
