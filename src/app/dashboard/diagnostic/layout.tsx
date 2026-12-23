import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://medconnecte.com";

  return {
    title: "Orientation Médicale par Intelligence Artificielle",
    description:
      "Obtenez une orientation instantanée grâce à notre IA médicale avancée. Analysez vos symptômes, recevez des recommandations et orientations vers les spécialistes en Guinée.",
    keywords: [
      "orientation IA Guinée",
      "intelligence artificielle médicale",
      "analyse symptômes en ligne",
      "orientation médicale Conakry",
      "assistant médical virtuel",
      "santé numérique Guinée",
      "orientation médicale IA",
      "télémédecine Guinée",
    ],
    openGraph: {
      title: "Orientation Médicale IA : MedConnecte Guinée",
      description:
        "Analysez vos symptômes avec notre IA médicale avancée. Orientation instantanée vers les spécialistes.",
      url: `${baseUrl}/dashboard/diagnostic`,
      siteName: "MedConnecte Guinée",
      images: [
        {
          url: "/og-diagnostic-ia.png",
          width: 1200,
          height: 630,
          alt: "Orientation Médicale par IA : MedConnecte",
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Orientation Médicale IA : MedConnecte Guinée",
      description:
        "Analysez vos symptômes avec notre IA médicale. Orientation instantanée vers les spécialistes.",
      images: ["/og-diagnostic-ia.png"],
    },
    alternates: {
      canonical: `${baseUrl}/dashboard/diagnostic`,
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function DiagnosticLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
