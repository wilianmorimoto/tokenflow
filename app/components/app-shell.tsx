import type { ReactNode } from "react";
import { UserButton } from "@clerk/nextjs";
import { PanelsTopLeft } from "lucide-react";
import { SidebarNav } from "./sidebar-nav";

type AppShellProps = {
	title: string;
	action?: ReactNode;
	fullscreen?: boolean;
	children: ReactNode;
};

export function AppShell({ title, action, fullscreen = false, children }: AppShellProps) {
	return (
		<div className="flex min-h-screen flex-col lg:flex-row">
			<aside className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-panel px-4 py-3 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-8 lg:px-7.5 lg:py-8">
				<div className="flex items-center gap-3 lg:px-4">
					<PanelsTopLeft aria-hidden className="size-7 text-mint lg:size-9" />
					<span className="text-2xl lg:text-4xl">FrontGen</span>
				</div>

				<SidebarNav />

				<div className="ml-auto lg:ml-0 lg:mt-auto lg:px-4 lg:py-3">
					<UserButton
						showName
						appearance={{
							elements: {
								userButtonOuterIdentifier: {
									color: "#ffffff",
									fontSize: "1.25rem",
									fontWeight: 400,
									"@media (max-width: 1023px)": { display: "none" },
								},
							},
						}}
					/>
				</div>
			</aside>

			{fullscreen ? (
				<main className="min-w-0 flex-1">{children}</main>
			) : (
				<main className="flex-1 px-4 py-8 lg:px-15 lg:py-20">
					<div className="max-w-3xl">
						<div className="mb-10 flex flex-wrap items-center justify-between gap-4">
							<h1 className="text-3xl sm:text-5xl">{title}</h1>
							{action}
						</div>
						{children}
					</div>
				</main>
			)}
		</div>
	);
}