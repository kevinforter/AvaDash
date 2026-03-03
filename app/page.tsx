import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Github } from "lucide-react";

export default function Home() {
  return (
    <div className="flex h-screen w-full bg-background relative overflow-hidden">
      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center overscroll-none">
        <div className="max-w-3xl space-y-6">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-7xl">
            Welcome.
          </h1>
          <h2 className="text-lg text-muted-foreground sm:text-xl">
            To Fabrice and Kevin's DAVI project. Checkout our dashboard about
            the avalanche stats in Switzerland.
          </h2>
          <div className="flex gap-2 justify-center pt-4">
            <Button variant="default">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button variant="default" size="icon">
              <Link href="https://github.com/kevinforter/davi">
                <Github />
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
