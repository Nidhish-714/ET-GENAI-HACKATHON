import { Button } from "@/react-app/components/ui/button";

export default function Settings() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Auth and preferences</p>
        <Button className="mt-3" variant="outline" onClick={() => {
          localStorage.removeItem("auth_token");
          window.location.href = "/login";
        }}>
          Log out
        </Button>
      </div>
    </div>
  );
}
