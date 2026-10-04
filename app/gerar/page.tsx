import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";

export default async function GerarPage() {
	await requirePageUser();

	return (
		<AppShell title="Geração de código">
			<p className="rounded-[20px] bg-panel p-8 text-subtle">
				O workspace de geração será implementado nas próximas fases.
			</p>
		</AppShell>
	);
}