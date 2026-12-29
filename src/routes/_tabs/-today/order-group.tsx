import type { OrderModel, OrderStatus } from "@/models/order";
import OrderCard from "@/components/order-card";
import { dueNote, isLate } from "@/lib/order-rules";
import { cn } from "@/lib/utils";

interface OrderGroupInterface {
  title?: string;
  orders: OrderModel[];
  today: string;
  itemWord: string;
  photoUrls: Record<string, string> | undefined;
  onStatus: (order: OrderModel, status: OrderStatus) => void;
  late?: boolean;
  /** Hide the due line when the heading already says it (e.g. "Today"). */
  showDue?: boolean;
}

/** A heading and its order cards. To-do orders get one-tap Ready; ready ones get Delivered. */
export default function OrderGroup({ title, orders, today, itemWord, photoUrls, onStatus, late, showDue = true }: OrderGroupInterface) {
  if (orders.length === 0) return null;

  return (
    <section>
      {title && <h2 className={cn("type-section mt-[22px] mb-2.5", late && "text-late")}>{title}</h2>}
      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          itemWord={itemWord}
          photoUrl={order.photo_path ? photoUrls?.[order.photo_path] : undefined}
          note={showDue || isLate(order, today) ? dueNote(order, today) : undefined}
          noteIsLate={isLate(order, today)}
          action={
            order.status === "to_do"
              ? { label: "Ready", onClick: () => onStatus(order, "ready") }
              : { label: "Delivered", onClick: () => onStatus(order, "delivered") }
          }
        />
      ))}
    </section>
  );
}
