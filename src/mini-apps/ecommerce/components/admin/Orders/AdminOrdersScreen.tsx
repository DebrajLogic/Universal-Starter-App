'use client';

// ============================================================================
// ADMIN ORDERS SCREEN
// Lists store orders and lets the admin update status or remove an order.
// ============================================================================

import type { Order } from '../../../data/types';
import { money } from '../../../lib/formatters';
import { StatusPill } from '../../orders/OrderStatus';

type AdminOrdersScreenProps = {
  orders: Order[];
  loading?: boolean;
  onChangeStatus: (order: Order, status: Order['status']) => void | Promise<void>;
  onDelete: (order: Order) => void | Promise<void>;
};

const ORDER_STATUSES: Order['status'][] = ['placed', 'processing', 'shipped', 'delivered', 'cancelled'];

const STATUS_STYLES: Record<Order['status'], string> = {
  placed: 'border-blue-200 bg-blue-50 text-blue-700',
  processing: 'border-amber-200 bg-amber-50 text-amber-700',
  shipped: 'border-violet-200 bg-violet-50 text-violet-700',
  delivered: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  cancelled: 'border-red-200 bg-red-50 text-red-700',
};

export default function AdminOrdersScreen({
  orders,
  loading = false,
  onChangeStatus,
  onDelete,
}: AdminOrdersScreenProps) {
  return (
    <div className="mt-5 max-h-[min(68vh,760px)] overflow-y-auto overscroll-contain rounded-2xl bg-color_2">
      {loading ? <div aria-busy="true" className="space-y-4 p-5">{[0,1,2,3].map(index => <div key={index} className="flex animate-pulse items-center justify-between gap-4 border-b border-color_3 pb-4"><div className="space-y-2"><div className="h-4 w-40 rounded bg-color_3"/><div className="h-3 w-56 max-w-full rounded bg-color_3"/></div><div className="h-8 w-24 rounded bg-color_3"/></div>)}</div> : orders.length === 0 ? (
        <p className="p-10 text-center text-sm text-color_5">Orders will appear here after checkout.</p>
      ) : (
        orders.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).map(order => (
          <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-color_3 p-5">
            <div>
              <p className="font-semibold">#{order.id.slice(0, 8)} · {order.customer_name}</p>
              <p className="mt-1 text-xs text-color_5">{order.customer_email} · {money(order.total)}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill status={order.status} />
              <select
                value={order.status}
                onChange={event => void onChangeStatus(order, event.target.value as Order['status'])}
                className={'rounded-lg border px-3 py-2 text-sm font-medium capitalize ' + STATUS_STYLES[order.status]}
              >
                {ORDER_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void onDelete(order)}
              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}
