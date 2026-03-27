import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border bg-card p-6 text-center">
      <h1 className="text-2xl font-bold">404</h1>
      <p className="mt-2 text-sm text-muted-foreground">Page not found.</p>
      <Link to="/" className="mt-4 inline-block text-emerald">Go to Dashboard</Link>
    </div>
  );
}
