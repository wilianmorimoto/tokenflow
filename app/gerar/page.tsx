import Link from "next/link";
import { AppShell } from "../components/app-shell";
import { buttonClassName } from "../components/button";
import { requirePageUser } from "../lib/auth";
import { listCompanies } from "../lib/companies";
import { listUserDesignSystems } from "../lib/design-systems";
import { Workspace } from "./workspace";

export default async function GerarPage() {
	const userId = await requirePageUser();
	const [companies, designSystems] = await Promise.all([
		listCompanies(userId),
		listUserDesignSystems(userId),
	]);

	const groups = companies
		.map((company) => ({
			id_company: company.id_company,
			name: company.name,
			designSystems: designSystems
				.filter((ds) => ds.id_company === company.id_company)
				.map((ds) => ({ id_design_system: ds.id_design_system, title: ds.title })),
		}))
		.filter((group) => group.designSystems.length > 0);

	return (
		<AppShell title="Geração de código" fullscreen={groups.length > 0}>
			{groups.length === 0 ? (
				<div className="flex flex-col items-start gap-5 rounded-[20px] bg-panel p-8">
					<p className="text-lg text-subtle">
						Para gerar componentes, cadastre uma empresa e pelo menos um design system.
					</p>
					<Link href="/empresas" className={buttonClassName("primary")}>
						Ir para empresas
					</Link>
				</div>
			) : (
				<Workspace groups={groups} />
			)}
		</AppShell>
	);
}