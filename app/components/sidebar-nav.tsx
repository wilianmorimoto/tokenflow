"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Code, FileText } from "lucide-react";

const items = [
	{ href: "/gerar", label: "Geração de código", icon: Code },
	{ href: "/empresas", label: "Empresas", icon: FileText },
	{ href: "/historico", label: "Histórico", icon: Clock },
];

export function SidebarNav() {
	const pathname = usePathname();

	return (
		<nav aria-label="Principal" className="order-last grid w-full grid-cols-3 gap-1 lg:order-0 lg:flex lg:w-auto lg:flex-col">
			{items.map(({ href, label, icon: Icon }) => {
				const active = pathname === href || pathname.startsWith(`${href}/`);

				return (
					<Link
						key={href}
						href={href}
						aria-current={active ? "page" : undefined}
						className={`flex flex-col items-center gap-1 rounded-[10px] px-2 py-2 text-center text-xs transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-mint lg:flex-row lg:gap-4 lg:px-4 lg:py-3 lg:text-left lg:text-xl ${active ? "bg-raised" : ""}`}
					>
						<Icon aria-hidden className={`size-5 lg:size-6 ${active ? "text-mint" : "text-subtle"}`} />
						{label}
					</Link>
				);
			})}
		</nav>
	);
}