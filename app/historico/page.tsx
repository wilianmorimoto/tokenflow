import { AppShell } from "../components/app-shell";
import { requirePageUser } from "../lib/auth";
import { listUserConversations } from "../lib/conversations";
import { HistoryList } from "./history-list";

export default async function HistoricoPage() {
	const userId = await requirePageUser();
	const firstPage = await listUserConversations(userId, null);

	return (
		<AppShell title="Histórico">
			<HistoryList initial={firstPage} />
		</AppShell>
	);
}