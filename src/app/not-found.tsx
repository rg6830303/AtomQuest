import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="card max-w-md p-8 text-center">
        <div className="text-5xl font-bold text-navy-900">404</div>
        <div className="mt-2 text-base text-slate-600">We couldn't find that page.</div>
        <Link href="/" className="btn-primary mt-5 inline-flex">Go home</Link>
      </div>
    </div>
  );
}
