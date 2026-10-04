import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";

export default async function HistoricoPage() {
	await requirePageUser();

	return (
		<AppShell title="Histórico">
			<p className="rounded-[20px] bg-panel p-8 text-subtle">
				O histórico de gerações será implementado nas próximas fases.
			</p>
		</AppShell>
	);
}