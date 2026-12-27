import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Inter,
  Source_Serif_4,
  JetBrains_Mono,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import StaggeredMenu from "@/components/StaggeredMenu";
import PageIndicator from "@/components/PageIndicator";
import PageTransition from "@/components/PageTransition";
import IntroLoader from "@/components/IntroLoader";
import CustomCursor from "@/components/CustomCursor";
import { SectionScrollProvider } from "@/components/sections/SectionScrollContext";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} – Avalanche accidents in Switzerland`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  // Title and description of link previews follow each page's own; the image
  // is app/opengraph-image.png.
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

const menuItems = [
  { label: "Home", ariaLabel: "Go to home page", link: "/" },
  { label: "About", ariaLabel: "About this project", link: "/about" },
  { label: "Research", ariaLabel: "How we built this", link: "/research" },
  {
    label: "Data Source",
    ariaLabel: "Where the data comes from",
    link: "/data-source",
  },
  {
    label: "Design Choices",
    ariaLabel: "Why we made these choices",
    link: "/design-choices",
  },
  {
    label: "References",
    ariaLabel: "Findings and References",
    link: "/references",
  },
  { label: "Contact", ariaLabel: "Get in touch", link: "/contact" },
];

const socialItems = [
  { label: "Twitter", link: "https://twitter.com" },
  { label: "GitHub", link: "https://github.com" },
  { label: "LinkedIn", link: "https://linkedin.com" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${fontSans.variable} ${fontSerif.variable} ${fontMono.variable} ${playfairDisplay.variable} antialiased`}
      >
        <IntroLoader />
        <CustomCursor />
        <SectionScrollProvider>
          <StaggeredMenu
            position="right"
            items={menuItems}
            socialItems={socialItems}
            displaySocials
            displayItemNumbering={true}
            menuButtonColor="#000"
            openMenuButtonColor="#000"
            changeMenuColorOnOpen={true}
            colors={["#3b4856", "#9eadbd"]}
            logoUrl="/logo.svg"
            accentColor="#1B5C85"
            isFixed={true}
          />
          <PageIndicator
            items={menuItems}
            hiddenPaths={["/dashboard", "/report"]}
          />
          <PageTransition>{children}</PageTransition>
        </SectionScrollProvider>
      </body>
    </html>
  );
}
