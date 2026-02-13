import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const GREETING_KEY = "nba_last_greeting_time";
const VISITED_KEY = "nba_has_visited";

export function AIGreeting() {
  const { user } = useAuth();
  const [greeting, setGreeting] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user) return;

    const lastGreeting = localStorage.getItem(GREETING_KEY);
    const now = Date.now();
    const sixHours = 6 * 60 * 60 * 1000;

    if (lastGreeting && now - parseInt(lastGreeting) < sixHours) return;

    const hasVisited = localStorage.getItem(VISITED_KEY);
    const isReturning = !!hasVisited;

    const userName = user.firstName || user.email?.split("@")[0] || "";

    fetch("/api/greeting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ userName, isReturning }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.greeting) {
          setGreeting(data.greeting);
          setVisible(true);
          localStorage.setItem(GREETING_KEY, String(now));
          localStorage.setItem(VISITED_KEY, "true");

          setTimeout(() => setVisible(false), 10000);
        }
      })
      .catch(() => {});
  }, [user]);

  if (!greeting || !visible) return null;

  return (
    <div
      className="mx-4 mt-4 p-4 rounded-md border border-primary/20 bg-primary/5 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-500"
      data-testid="ai-greeting-banner"
    >
      <div className="bg-primary/10 p-2 rounded-md shrink-0">
        <Sparkles className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" data-testid="text-ai-greeting">{greeting}</p>
      </div>
      <Button
        size="icon"
        variant="ghost"
        onClick={() => setVisible(false)}
        data-testid="button-dismiss-greeting"
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
