import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default function Login() { return <div className="wrap max-w-md py-16"><AuthForm /></div>; }
