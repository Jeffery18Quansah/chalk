/** Every route string in the app. Use these for <Link> and navigation, never a typed-out path. */
export const paths = {
  welcome: "/welcome",
  setup: "/setup",
  today: "/",
  orders: {
    list: "/orders",
    add: "/orders/new",
    detail: (orderId: string) => `/orders/${orderId}`,
  },
  settings: "/settings",
} as const;
