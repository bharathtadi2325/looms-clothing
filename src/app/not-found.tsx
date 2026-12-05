import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-32 text-center"><h1 className="display text-6xl">Not found</h1><Link href="/shop" className="btn mt-10">Back to the shop</Link></div>;
}
