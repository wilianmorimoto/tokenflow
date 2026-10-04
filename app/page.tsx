import Link from "next/link";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { PanelsTopLeft } from "lucide-react";
import { AppShell } from "./components/app-shell";
import { buttonClassName } from "./components/button";
import { ensureUser } from "./lib/auth";
import { listCompanies } from "./lib/companies";

export default async function HomePage() {
	const userId = await ensureUser();

	if (!userId) {
		return (
			<main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
				<div className="flex items-center gap-4">
					<PanelsTopLeft aria-hidden className="size-10 text-mint" />
					<h1 className="text-5xl">FrontGen</h1>
				</div>
				<p className="text-lg font-extralight text-subtle">
					Cadastre o design system da sua empresa e gere componentes HTML e CSS com IA seguindo as suas cores, fontes e espaçamentos.
				</p>
				<div className="flex gap-3">
					<SignInButton mode="modal">	
						<button className={buttonClassName("secondary")}>Entrar</button>
					</SignInButton>
					<SignUpButton mode="modal">
						<button className={buttonClassName("primary")}>Criar conta</button>
					</SignUpButton>
				</div>
			</main>
		);
	}

	const companies = await listCompanies(userId);

	return (
		<AppShell title="Bem-vindo ao FrontGen">
			<div className="flex flex-col items-start gap-5 rounded-[20px] bg-panel p-8">
				{companies.length === 0 ? (
					<>
						<p className="text-lg text-subtle">Você ainda não tem nenhuma empresa cadastrada.</p>
						<Link href="/empresas?nova=true" className={buttonClassName("primary")}>
							Cadastrar primeira empresa
						</Link>
					</>
				) : (
					<>
						<p className="text-lg text-subtle">
							{companies.length === 1
								? "Você tem 1 empresa cadastrada."
								: `Você tem ${companies.length} empresas cadastradas.`}
						</p>
						<Link href="/empresas" className={buttonClassName("secondary")}>
							Ver empresas
						</Link>
					</>
				)}
			</div>
		</AppShell>
	);
}