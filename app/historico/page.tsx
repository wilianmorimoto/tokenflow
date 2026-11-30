import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";
import { listUserPromptLogs } from "../lib/prompt-logs";
import { HistoryList } from "./history-list";

export default async function HistoricoPage() {
	const userId = await requirePageUser();
	const firstPage = await listUserPromptLogs(userId, null);

	return (
		<AppShell title="Histórico">
			<HistoryList initial={firstPage} />
		</AppShell>
	);
}