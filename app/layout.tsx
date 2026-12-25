import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});

const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

const SITE_URL = 'https://tejapriyan-project-x.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'PROJECT X — AI That Builds Playable 3D Worlds',
  description:
    'Describe a world in natural language and explore it in real-time 3D WebGL with Three.js, autonomous AI NPCs with memory, an AI World Director, and live reality-patching commands — works out of the box with zero API keys.',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'PROJECT X',
    title: 'PROJECT X — AI That Builds Playable 3D Worlds',
    description:
      'Turn natural language prompts into explorable Three.js 3D worlds with dynamic lighting, weather, AI NPC conversations, missions, and live world patching.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PROJECT X — AI 3D World Builder',
    description:
      'Interactive Next.js + Three.js 3D world-building and simulation platform with NEON COAST demo mode and live natural language world editing.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'PROJECT X',
      url: SITE_URL,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Web Browser',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description:
        'AI-powered interactive 3D world-building and simulation platform built with Next.js and Three.js featuring structured WorldBlueprint synthesis, autonomous NPCs, live natural language world patching, and zero-key Demo Mode.',
      author: { '@type': 'Person', name: 'Teja Priyan', url: 'https://github.com/TejaPriyan' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Does PROJECT X require an OpenAI or Gemini API key to try?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. PROJECT X includes a full zero-dependency DemoProvider featuring the playable NEON COAST 3D world, NPC conversations, live world patching commands, and AI World Director events.',
          },
        },
        {
          '@type': 'Question',
          name: 'How do you edit a running 3D world in PROJECT X?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Press T inside any 3D world to open the Natural Language World Editor and issue commands such as adding buildings, switching weather or time of day, or spawning traffic without reloading.',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-slate-950 text-slate-100 font-sans antialiased min-h-screen selection:bg-cyan-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
