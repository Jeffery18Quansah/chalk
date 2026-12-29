import { Button } from "@/components/ui/button";

interface ErrorPanelInterface {
  title: string;
  onRetry: () => void;
}

/** What failed and Try again. */
export default function ErrorPanel({ title, onRetry }: ErrorPanelInterface) {
  return (
    <div role="alert" className="mt-6 rounded-card bg-late-soft p-4 text-late">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">Check your connection, then try again.</p>
      <Button variant="outline" size="sm" className="mt-3 border-late bg-transparent text-late" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
