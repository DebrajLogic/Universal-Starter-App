import { CheckoutTextField } from "./CheckoutTextField";

export type CheckoutAddress = { fullName: string; phone: string; email: string; address: string };

export function CheckoutAddressFields({
  value,
  onChange,
  disabled = false,
}: {
  value: CheckoutAddress;
  onChange: (next: CheckoutAddress) => void;
  disabled?: boolean;
}) {
  const update = (key: keyof CheckoutAddress, next: string) => onChange({ ...value, [key]: next });
  return <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2 disabled:opacity-60">
    <CheckoutTextField id="checkout-name" label="Full name" inputProps={{ value: value.fullName, onChange: e => update("fullName", e.target.value), required: true, autoComplete: "name" }} />
    <CheckoutTextField id="checkout-phone" label="Phone number" inputProps={{ value: value.phone, onChange: e => update("phone", e.target.value), required: true, type: "tel", autoComplete: "tel" }} />
    <div className="sm:col-span-2"><CheckoutTextField id="checkout-email" label="Email address" inputProps={{ value: value.email, onChange: e => update("email", e.target.value), required: true, type: "email", autoComplete: "email" }} /></div>
    <div className="sm:col-span-2"><CheckoutTextField id="checkout-address" label="Delivery address" multiline textareaProps={{ value: value.address, onChange: e => update("address", e.target.value), required: true, rows: 4, autoComplete: "street-address" }} /></div>
  </fieldset>;
}
