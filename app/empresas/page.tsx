import { Suspense } from "react";
import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";
import { listCompanies } from "../lib/companies";
import { CompanyList } from "./company-list";
import { NewCompanyModal } from "./new-company-modal";

export default async function EmpresasPage() {
	const userId = await requirePageUser();
	const companies = await listCompanies(userId);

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
			<CompanyList companies={companies} />
		</AppShell>
	);
}