import { cookies } from "next/headers";
import { requestServerBackend } from "@lib/serverApi";
import AuthProvider from "./_components/auth/AuthProvider";
import AssistantChat from "./_components/AssistantChat";
import Footer from "./_components/Footer";
import Nav from "./_components/Nav";
import ThemeProvider from "./_components/theme/ThemeProvider";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const themeScript = `
  (() => {
    try {
      const storedTheme = localStorage.getItem("hirenova-theme");
      const theme =
        storedTheme === "light" || storedTheme === "dark"
          ? storedTheme
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";

      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    } catch {
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    }
  })();
`;
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://hirenova.isakibul.online";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HireNova | Find Your Opportunity",
    template: "%s | HireNova",
  },
  description:
    "HireNova is an AI-powered job suggestion platform that matches you with the best opportunities based on your skills and experience. Get personalized job recommendations and take your career to the next level with HireNova.",
  openGraph: {
    type: "website",
    siteName: "HireNova",
    title: "HireNova - AI-Powered Hiring & Career Platform",
    description:
      "Discover curated engineering, design, and product roles ranked intelligently by your skills with HireNova AI.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "HireNova - Find Your Opportunity",
    description:
      "AI-powered hiring platform with smart job matching, applicant ranking, and real-time hiring workflows.",
  },
};
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "hirenova_access";

async function getInitialSessionUser() {
  try {
    const cookieStore = await cookies();
    const authCookie = cookieStore.get(AUTH_COOKIE_NAME);

    if (!authCookie?.value) {
      return null;
    }

    const result = await requestServerBackend("/auth/session", {
      headers: {
        Cookie: `${authCookie.name}=${authCookie.value}`,
      },
    });

    if (!result.ok) {
      return undefined;
    }

    return result.data ?? null;
  } catch {
    return undefined;
  }
}

export default async function RootLayout({ children }) {
  const initialUser = await getInitialSessionUser();

  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <ThemeProvider>
          <AuthProvider initialUser={initialUser}>
            <div className="flex min-h-screen flex-col bg-(--site-bg) bg-[linear-gradient(135deg,rgb(15_107_79/0.06),transparent_30rem),linear-gradient(315deg,rgb(216_118_44/0.08),transparent_32rem)] text-(--site-fg)">
              <Nav />
              <main className="flex-1">{children}</main>
              <Footer />
              <AssistantChat />
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
