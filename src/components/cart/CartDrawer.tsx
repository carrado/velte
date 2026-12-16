"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api-client";
import { cartApi } from "@/services/cart";
import { queryKeys } from "@/lib/query-keys";
import { useCartStore } from "@/store/cartStore";
import { useBuyerStore } from "@/store/buyerStore";
import {
  ShoppingCartIcon,
  CloseIcon,
  TrashIcon,
} from "@/components/icons/hero";
import { fmt } from "@/lib/product-price";
import { modalScrimClass } from "@/lib/modalScrim";
import { fulfillmentReady } from "@/lib/orderFulfillment";
import { useDeliveryCheck } from "@/hooks/useDeliveryCheck";
import { DeliveryStateSelect } from "@/components/products/DeliveryStateSelect";

function koboToNaira(kobo: number) {
  return kobo / 100;
}

/** Renders the cart drawer whenever `drawerOpen` is true — mount once on
 *  surfaces that can add to cart (product page, hub) without a cart icon. */
export function CartDrawerHost() {
  const open = useCartStore((s) => s.drawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  if (!open) return null;
  return <CartDrawer onClose={closeDrawer} />;
}

export function CartButton() {
  const count = useCartStore((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const openDrawer = useCartStore((s) => s.openDrawer);

  return (
    <button
      type="button"
      onClick={openDrawer}
      className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-700 dark:text-ink/80 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
      aria-label={count ? `Open cart, ${count} items` : "Open cart"}
    >
      <ShoppingCartIcon size={18} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-orange-500 px-1 text-center text-[10px] font-bold leading-4 text-white ring-2 ring-surface">
          {count}
        </span>
      )}
    </button>
  );
}

function CartDrawer({ onClose }: { onClose: () => void }) {
  const buyer = useBuyerStore((s) => s.buyer);
  const items = useCartStore((s) => s.items);
  const vendorName = useCartStore((s) => s.vendorName);
  const vendorId = useCartStore((s) => s.vendorId);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clear = useCartStore((s) => s.clear);
  const byol = useCartStore((s) => s.byol);
  const setByol = useCartStore((s) => s.setByol);
  const deliveryState = useCartStore((s) => s.deliveryState);
  const setDeliveryState = useCartStore((s) => s.setDeliveryState);
  // Collecting it yourself has no address; your own rider or a pickup is only
  // allowed inside the vendor's state, so those need the state and a check.
  const isSelf = byol?.courierKind === "self";
  // A Velte delivery company: priced by distance, so it needs the state and
  // the address, and coverage is checked by the quote rather than here.
  const firmId =
    byol?.courierKind === "company" ? (byol.logisticsFirmId ?? null) : null;
  const isFirm = Boolean(firmId);
  const needsState = byol?.courierKind === "personal" || isSelf || isFirm;
  const { check: deliveryCheck } = useDeliveryCheck(
    needsState && !isFirm ? (items[0]?.productId ?? null) : null,
    deliveryState,
  );
  const ownLogisticsAllowed = !needsState
    ? true
    : isFirm
      ? Boolean(deliveryState)
      : Boolean(
          deliveryState &&
          deliveryCheck &&
          (isSelf ? deliveryCheck.pickup : deliveryCheck.personalRider),
        );
  const [name, setName] = useState(buyer?.name ?? "");
  const [phone, setPhone] = useState(buyer?.phone ?? "");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (buyer?.name && !name.trim()) setName(buyer.name);
    if (buyer?.phone && !phone.trim()) setPhone(buyer.phone);
    // Prefill only when the field is still empty — a buyer who already
    // typed a delivery name/number must not have it overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- name/phone are the fields we are filling
  }, [buyer?.name, buyer?.phone]);

  const deliveryReady =
    fulfillmentReady({ name, phone, address }, { pickup: isSelf }) &&
    ownLogisticsAllowed;

  const fingerprint = items
    .map((item) => `${item.productId}:${item.quantity}`)
    .join(",");

  // The address is geocoded server-side for a delivery company's price, so it
  // is only sent once the buyer stops typing — and the price is not trusted
  // (the Pay button waits) until the quote has caught up with what's typed.
  const [settledAddress, setSettledAddress] = useState(address);
  useEffect(() => {
    const id = setTimeout(() => setSettledAddress(address), 700);
    return () => clearTimeout(id);
  }, [address]);
  const priceStale = isFirm && address.trim() !== settledAddress.trim();

  const {
    data: quote,
    isFetching,
    error: quoteError,
    refetch: refetchQuote,
  } = useQuery({
    queryKey: queryKeys.cart.quote(
      vendorId ?? "",
      isFirm
        ? `${fingerprint}|${firmId}|${deliveryState}|${settledAddress.trim()}`
        : fingerprint,
    ),
    queryFn: () =>
      cartApi.quote({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        byol: isFirm ? byol : null,
        fulfillment: isFirm
          ? { state: deliveryState, address: settledAddress.trim() || null }
          : undefined,
      }),
    enabled: Boolean(
      buyer && items.length > 0 && (!isFirm || Boolean(deliveryState)),
    ),
    placeholderData: isFirm ? keepPreviousData : undefined,
    retry: false,
  });
  const deliveryFeeKobo = isFirm ? (quote?.deliveryFeeKobo ?? 0) : 0;

  const checkout = useMutation({
    mutationFn: () =>
      cartApi.checkout({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        fulfillment: {
          name: name.trim(),
          phone: phone.trim(),
          address: isSelf ? null : address.trim(),
          state: deliveryState || null,
        },
        byol,
        expectedDeliveryFeeKobo: isFirm ? deliveryFeeKobo : undefined,
        promoterBuyerId: useCartStore.getState().promoterBuyerId,
        advertId: useCartStore.getState().advertId,
      }),
    onSuccess: (result) => {
      window.location.href = result.authorizationUrl;
    },
    onError: (error: unknown) => {
      // The delivery price moved between the quote and the click: show the
      // new total rather than charging an amount the buyer never saw.
      if (error instanceof ApiError && error.status === 409)
        void refetchQuote();
      toast.error(
        error instanceof Error ? error.message : "Couldn't start checkout.",
      );
    },
  });

  const localSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items],
  );

  return createPortal(
    <div className="fixed inset-0 z-[9998] flex justify-end">
      <button
        type="button"
        className={`absolute inset-0 ${modalScrimClass()}`}
        aria-label="Close cart"
        onClick={onClose}
      />
      <aside className="relative bg-surface w-full max-w-md h-full shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-dash-heading font-bold text-gray-900">Cart</h2>
            {vendorName && (
              <p className="text-dash-secondary text-gray-400 mt-0.5">
                {vendorName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-500 hover:bg-gray-50"
            aria-label="Close"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <p className="text-dash-secondary text-gray-500">
              Your cart is empty. Add a listing from search to check out in app.
            </p>
          ) : (
            <>
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3">
                  <div className="w-16 h-16 rounded-xl bg-gray-50 overflow-hidden shrink-0">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {item.name}
                    </p>
                    {item.options && item.options.length > 0 && (
                      <p className="text-xs text-gray-400 truncate">
                        {item.options.map((o) => o.option).join(" · ")}
                      </p>
                    )}
                    <p className="text-sm text-gray-500">
                      {fmt(item.unitPrice, "₦")}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.productId, item.quantity - 1)
                        }
                        className="w-7 h-7 rounded-lg border border-gray-200 text-gray-700"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.productId, item.quantity + 1)
                        }
                        className="w-7 h-7 rounded-lg border border-gray-200 text-gray-700"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="ml-auto text-gray-400 hover:text-red-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {byol && (
                <div className="rounded-xl border border-orange-200 bg-orange-50/60 px-3.5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        Your own courier
                      </p>
                      <p className="mt-0.5 text-xs text-gray-600">
                        {isSelf
                          ? "You collect it in person"
                          : `${byol.courierName} · ${
                              isFirm
                                ? "Velte delivery partner"
                                : byol.courierKind === "company"
                                  ? "Logistics company"
                                  : "Personal rider"
                            }`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setByol(null)}
                      className="shrink-0 text-xs font-semibold text-gray-500 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    {isSelf
                      ? "After you pay, you get a 6-digit pickup PIN and the vendor's pickup address once they accept. Show the PIN when you collect."
                      : isFirm
                        ? "After you pay, the company is asked to take the job. You track it on your orders page and read them a 6-digit delivery code at your door. They're paid only once you've received it."
                        : "After you pay, you get a 6-digit pickup PIN. Give it to your courier. The vendor hands the order over only when the courier says it."}
                  </p>
                  {isFirm && quoteError && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-xs font-medium text-amber-800">
                      {quoteError instanceof Error
                        ? quoteError.message
                        : "That company can't deliver this order."}{" "}
                      Remove it and choose another.
                    </p>
                  )}
                </div>
              )}
              {buyer && (
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <p className="text-sm font-semibold text-gray-900">
                    {isSelf ? "Your details" : "Delivery details"}
                  </p>
                  {needsState && (
                    <div>
                      <span className="text-xs font-medium text-gray-500">
                        State
                      </span>
                      <DeliveryStateSelect
                        value={deliveryState}
                        onChange={setDeliveryState}
                        className="mt-1 h-auto py-2.5 text-sm"
                      />
                      {deliveryState &&
                        deliveryCheck &&
                        !ownLogisticsAllowed && (
                          <p className="mt-1.5 text-xs text-amber-700">
                            {deliveryCheck.reason}
                          </p>
                        )}
                    </div>
                  )}
                  <label className="block">
                    <span className="text-xs font-medium text-gray-500">
                      Name
                    </span>
                    <input
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={80}
                      placeholder="Who should receive this"
                      className="mt-1 w-full rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orange-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-gray-500">
                      Phone
                    </span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0801 234 5678"
                      className="mt-1 w-full rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orange-400"
                    />
                  </label>
                  {!isSelf && (
                    <label className="block">
                      <span className="text-xs font-medium text-gray-500">
                        Address
                      </span>
                      <textarea
                        autoComplete="street-address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        maxLength={300}
                        rows={3}
                        placeholder="Street, area, landmark — e.g. 12 Independence Layout, Enugu, opposite Shoprite"
                        className="mt-1 w-full resize-none rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orange-400"
                      />
                    </label>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-4 space-y-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>
                {fmt(
                  quote ? koboToNaira(quote.subtotalKobo) : localSubtotal,
                  "₦",
                )}
              </span>
            </div>
            {isFirm && (
              <div className="flex justify-between text-sm text-gray-600">
                <span className="min-w-0 pr-3">
                  Delivery
                  {quote?.delivery && (
                    <span className="block truncate text-xs text-gray-400">
                      {quote.delivery.companyName}
                      {quote.delivery.estimated
                        ? " · estimate until you add your address"
                        : ""}
                    </span>
                  )}
                </span>
                <span className="shrink-0">
                  {quote
                    ? fmt(koboToNaira(deliveryFeeKobo), "₦")
                    : isFetching
                      ? "…"
                      : "—"}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm text-gray-600">
              <span>Service fee</span>
              <span>
                {quote
                  ? fmt(koboToNaira(quote.serviceFeeKobo), "₦")
                  : isFetching
                    ? "…"
                    : "—"}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-gray-900">
              <span>Total</span>
              <span>
                {quote
                  ? fmt(koboToNaira(quote.totalKobo), "₦")
                  : fmt(localSubtotal, "₦")}
              </span>
            </div>
            <p className="text-xs text-gray-400">
              We hold your payment and send it to the vendor after they confirm
              the order.
            </p>
            {buyer ? (
              <button
                type="button"
                onClick={() => checkout.mutate()}
                disabled={
                  checkout.isPending ||
                  !quote ||
                  !deliveryReady ||
                  priceStale ||
                  (isFirm && isFetching)
                }
                className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-semibold"
              >
                {checkout.isPending
                  ? "Starting checkout…"
                  : deliveryReady
                    ? "Pay now"
                    : needsState && !deliveryState
                      ? "Choose your state"
                      : "Add delivery details"}
              </button>
            ) : (
              <p className="text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
                Sign in with Google from the sidebar to pay. Your cart stays
                here.
              </p>
            )}
            <button
              type="button"
              onClick={clear}
              className="w-full py-2 text-sm font-semibold text-gray-500"
            >
              Empty cart
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
