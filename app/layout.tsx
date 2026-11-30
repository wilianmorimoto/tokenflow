import type { Metadata } from "next";
import { Geologica } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const geologica = Geologica({
	variable: "--font-geologica",
	subsets: ["latin"],
	weight: ["200", "400"],
});

export const metadata: Metadata = {
	title: "FrontGen",
	description: "Gere componentes HTML e CSS com IA seguindo os tokens do design system da sua empresa.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<ClerkProvider>
			<html lang="pt-BR" className={geologica.variable}>
				<body className="min-h-screen font-sans antialiased" suppressHydrationWarning>
					{children}
				</body>
			</html>
		</ClerkProvider>
	);
}