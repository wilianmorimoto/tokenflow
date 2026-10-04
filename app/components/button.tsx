import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger";

const base = "inline-flex h-10 items-center justify-center rounded-[10px] px-5 text-[15px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
	primary: "bg-mint text-panel hover:brightness-110",
	secondary: "bg-white text-panel hover:bg-white/85",
	danger: "bg-danger text-panel hover:brightness-110",
};

// Também usado em links (<Link>) que precisam ter a aparência de botão
export function buttonClassName(variant: Variant = "primary", className = "") {
	return `${base} ${variants[variant]} ${className}`.trim();
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: Variant;
};

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
	return <button type={type} className={buttonClassName(variant, className)} {...props} />;
}