import { clerkMiddleware } from "@clerk/nextjs/server";

// A proteção é feita em cada página (requirePageUser) e em cada rota de API (ensureUser)
export default clerkMiddleware();

export const config = {
	matcher: [
		"/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
		"/(api|trpc)(.*)",
	],
};