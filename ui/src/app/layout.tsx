import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { LanguageProvider } from "@/context/LanguageContext";

export const metadata: Metadata = {
    title: "NanoAI Sovereign OS | V10",
    description: "The Autonomic AI Marketing Agency",
    icons: {
        icon: "/icon.svg",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="dark">
            <body>
                <LanguageProvider>
                    <WorkspaceProvider>
                        {children}
                    </WorkspaceProvider>
                </LanguageProvider>
            </body>
        </html>
    );
}
