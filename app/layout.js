export const metadata = {
  title: "AEO/GEO Citation Readiness Audit — Callbox",
  description:
    "Scores Callbox pages for AI-answer citation readiness against a 14-element GEO/AEO framework.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
