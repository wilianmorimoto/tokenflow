import { Suspense } from "react";
import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";
import { listCompanies } from "../lib/companies";
import { listUserDesignSystems } from "../lib/design-systems";
import { CompanyList } from "./company-list";
import { NewCompanyModal } from "./new-company-modal";

export default async function EmpresasPage() {
	const userId = await requirePageUser();
	const [companies, designSystems] = await Promise.all([
		listCompanies(userId),
		listUserDesignSystems(userId),
	]);

	return (
		<AppShell
			title="Empresas gerenciadas"
			action={
				// useSearchParams (?nova=true) exige Suspense
				<Suspense>
					<NewCompanyModal />
				</Suspense>
			}
		>
			<CompanyList companies={companies} designSystems={designSystems} />
		</AppShell>
	);
}