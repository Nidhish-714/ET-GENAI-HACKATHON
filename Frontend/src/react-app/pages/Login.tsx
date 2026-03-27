import { useState } from "react";
import { Button } from "@/react-app/components/ui/button";
import { Input } from "@/react-app/components/ui/input";

export default function Login() {
  const [token, setToken] = useState("");

  return (
    <div className="mx-auto mt-20 max-w-md rounded-xl border bg-card p-6">
      <h1 className="text-xl font-bold">Login</h1>
      <p className="mt-1 text-sm text-muted-foreground">Enter auth token to continue.</p>
      <Input className="mt-4" placeholder="Bearer token" value={token} onChange={(e) => setToken(e.target.value)} />
      <Button className="mt-3 w-full" onClick={() => {
        if (!token.trim()) return;
        localStorage.setItem("auth_token", token.trim());
        window.location.href = "/";
      }}>
        Continue
      </Button>
    </div>
  );
}
