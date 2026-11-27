"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, Info, MapPin, Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FormMessage } from "@/components/auth/FormParts";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import { placeOrder } from "@/lib/checkout-actions";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import type { CheckoutData } from "@/lib/orders";
import { getItems, refreshCartData } from "@/lib/store";
import { hasErrors, validateAddress, type FieldErrors } from "@/lib/validation";

type Method = "cash" | "card";
const NEW = "new";

/* ------------------------------ Pieces ------------------------------ */

/** A radio styled as a selectable card. The whole card is the label. */
function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  icon,
  title,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-ui",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background",
        checked ? "border-primary bg-sage-light" : "border-border bg-surface hover:border-sage",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-ui",
          checked ? "border-primary" : "border-border",
        )}
      >
        <span className={cn("size-2.5 rounded-full bg-primary transition-transform", checked ? "scale-100" : "scale-0")} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2 font-medium text-text">
          <span className="text-primary [&>svg]:size-4.5">{icon}</span>
          {title}
        </span>
        {children && <span className="text-sm text-text-muted">{children}</span>}
      </span>
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-6">
      <h2 className="text-xl">{title}</h2>
      {children}
    </Card>
  );
}

/* ------------------------------- Form ------------------------------- */

export default function CheckoutForm({ data }: { data: CheckoutData }) {
  const router = useRouter();
  const { lines, total, addresses } = data;

  const [addressId, setAddressId] = useState(addresses[0]?._id ?? NEW);
  const [address, setAddress] = useState({ city: "", details: "", phone: data.phone });
  const [save, setSave] = useState(true);
  const [method, setMethod] = useState<Method>("cash");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [priceNote, setPriceNote] = useState(false);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isNew = addressId === NEW;
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);

  // Prices: tell the customer if a price differs from what their cart showed,
  // then sync the cart (and header counter) with the server.
  useEffect(() => {
    const before = new Map(getItems().map((i) => [i.productId, i.price]));
    const changed = lines.some((l) => before.has(l.productId) && before.get(l.productId) !== l.price);
    void refreshCartData()
      .catch(() => {})
      .finally(() => {
        if (changed) setPriceNote(true);
      });
  }, [lines]);

  // Back from the payment page (browser back + page cache): allow trying again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      submitting.current = false;
      setPending(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const setField = (key: keyof typeof address, value: string) => {
    setAddress((a) => ({ ...a, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting.current) return; // no double submits
    setError("");

    if (isNew) {
      const errors = validateAddress(address);
      setFieldErrors(errors);
      if (hasErrors(errors)) {
        const first = Object.keys(errors)[0];
        formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
        return;
      }
    }

    submitting.current = true;
    setPending(true);
    const result = await placeOrder({
      method,
      address: isNew ? { kind: "new", ...address, save } : { kind: "saved", id: addressId },
      expectedTotal: total,
    }).catch(() => null);

    if (result?.ok) {
      if (result.kind === "card") {
        window.location.assign(result.url); // Stripe; comes back to /allorders
        return;
      }
      await refreshCartData().catch(() => {}); // header counter -> 0
      router.replace(`/checkout/success?order=${result.orderId}`);
      return;
    }

    submitting.current = false;
    setPending(false);
    if (!result) {
      setError("We couldn't reach the store. Please check your connection and try again.");
      return;
    }
    setError(result.error);
    if (result.fieldErrors) setFieldErrors(result.fieldErrors);
    if (result.unauthorized) router.push("/login?redirect=/checkout");
    else if (result.cartChanged) router.refresh(); // new total; the form keeps what was typed
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-8">
      <form ref={formRef} id="checkout-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {(data.notes.length > 0 || priceNote) && (
          <div role="status" className="flex gap-2.5 rounded-lg bg-sage-light p-4 text-sm text-text">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="flex flex-col gap-1">
              {data.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              {priceNote && <p>Some prices changed since you added them.</p>}
              <p className="font-medium">Your new total is {formatPrice(total)}.</p>
            </div>
          </div>
        )}

        <Section title="Delivery address">
          {addresses.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="sr-only">Choose a delivery address</legend>
              {addresses.map((a) => (
                <ChoiceCard
                  key={a._id}
                  name="address-choice"
                  value={a._id}
                  checked={addressId === a._id}
                  onChange={setAddressId}
                  icon={<MapPin aria-hidden="true" />}
                  title={a.city}
                >
                  {a.details}
                  <br />
                  {a.phone}
                </ChoiceCard>
              ))}
              <ChoiceCard
                name="address-choice"
                value={NEW}
                checked={isNew}
                onChange={setAddressId}
                icon={<Plus aria-hidden="true" />}
                title="Add new address"
              />
            </fieldset>
          )}

          {isNew && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="City"
                  name="city"
                  autoComplete="address-level2"
                  value={address.city}
                  onChange={(e) => setField("city", e.target.value)}
                  error={fieldErrors.city}
                  placeholder="e.g. Cairo"
                />
                <Input
                  label="Phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={address.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  error={fieldErrors.phone}
                  hint="For the courier, if needed."
                />
              </div>
              <Input
                label="Address details"
                name="details"
                autoComplete="street-address"
                value={address.details}
                onChange={(e) => setField("details", e.target.value)}
                error={fieldErrors.details}
                placeholder="Street, building, floor, apartment"
              />
              <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-text">
                <input
                  type="checkbox"
                  checked={save}
                  onChange={(e) => setSave(e.target.checked)}
                  className="size-4.5 accent-primary"
                />
                Save for next time
              </label>
            </div>
          )}
        </Section>

        <Section title="Payment method">
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Choose how to pay</legend>
            <ChoiceCard
              name="method"
              value="cash"
              checked={method === "cash"}
              onChange={(v) => setMethod(v as Method)}
              icon={<Banknote aria-hidden="true" />}
              title="Cash on delivery"
            >
              Pay when your order arrives.
            </ChoiceCard>
            <ChoiceCard
              name="method"
              value="card"
              checked={method === "card"}
              onChange={(v) => setMethod(v as Method)}
              icon={<CreditCard aria-hidden="true" />}
              title="Pay by card"
            >
              Secure payment on the next page.
            </ChoiceCard>
          </fieldset>
        </Section>
      </form>

      <aside className="lg:sticky lg:top-24">
        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <h2 className="text-xl">Order summary</h2>

          <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto pr-1" data-lenis-prevent aria-label={`${count} items`}>
            {lines.map((line) => (
              <li key={line.productId} className="flex items-center gap-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-md warm-glass">
                  <Image src={line.image} alt="" fill sizes="56px" className="product-tone object-contain p-1.5 mix-blend-multiply" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="line-clamp-2 text-sm text-text">{line.title}</span>
                  <span className="text-xs text-text-muted">Qty {line.quantity}</span>
                </span>
                <span className="shrink-0 text-sm font-medium text-text">{formatPrice(line.price * line.quantity)}</span>
              </li>
            ))}
          </ul>

          <dl className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-muted">Subtotal</dt>
              <dd className="font-medium text-text">{formatPrice(total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Delivery</dt>
              <dd className="font-medium text-primary">Free</dd>
            </div>
          </dl>

          <div className="flex justify-between border-t border-border pt-4">
            <span className="font-semibold text-text">Total</span>
            <span className="text-xl font-semibold text-text">{formatPrice(total)}</span>
          </div>

          <FormMessage>{error}</FormMessage>

          <Button type="submit" form="checkout-form" size="lg" className="w-full" loading={pending}>
            {method === "card" ? "Continue to payment" : "Place order"}
          </Button>
          {method === "card" && (
            <p className="text-center text-xs text-text-muted">You&apos;ll pay on a secure Stripe page, then come back here.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
