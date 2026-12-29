import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { getAllOrdersService } from "@/services/orders";
import { Button } from "@/components/ui/button";
import { ordersToCsv } from "@/lib/orders-csv";
import { haptic } from "@/lib/haptics";

interface ExportButtonInterface {
  itemWord: string;
  today: string;
}

/** Downloads every order as a CSV. On iPhone the share sheet opens, to save it to Files or send it. */
export default function ExportButton({ itemWord, today }: ExportButtonInterface) {
  // state
  const [busy, setBusy] = useState(false);

  // functions
  const exportOrders = () => {
    setBusy(true);
    getAllOrdersService()
      .then((orders) => {
        // The BOM makes Excel read GH₵ and names with accents correctly.
        const file = new File(["\uFEFF", ordersToCsv(orders, itemWord)], `chalk-orders-${today}.csv`, { type: "text/csv" });

        if (navigator.canShare?.({ files: [file] })) {
          return navigator.share({ files: [file], title: "Chalk orders" }).catch((error: Error) => {
            if (error.name !== "AbortError") throw error; // closing the share sheet isn't a failure
          });
        }

        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => {
        haptic("warning");
        toast.error("Couldn't export. Check your connection and try again.");
      })
      .finally(() => setBusy(false));
  };

  return (
    <Button variant="secondary" className="w-full" onClick={exportOrders} disabled={busy}>
      <DownloadSimpleIcon size={20} aria-hidden="true" />
      {busy ? "Preparing…" : "Export orders (CSV)"}
    </Button>
  );
}
