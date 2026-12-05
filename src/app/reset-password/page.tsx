import { ResetForm } from "@/components/AuthForms";
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <div className="wrap max-w-md py-16"><ResetForm token={(await searchParams).token ?? ""} /></div>;
}
