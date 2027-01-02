/**
 * Every route string in the app. Use these for <Link> and navigation, never a typed-out path.
 * Routes with an id are patterns: pass the id in `params`, e.g.
 * <Link to={paths.orders.detailRoute} params={{ orderId }} />
 */
export const paths = {
  welcome: "/welcome",
  setup: "/setup",
  today: "/",
  orders: {
    list: "/orders",
    add: "/orders/new",
    detailRoute: "/orders/$orderId",
    editRoute: "/orders/$orderId/edit",
  },
  links: {
    list: "/links",
    add: "/links/new",
    editRoute: "/links/$linkId",
  },
  settings: "/settings",
} as const;
