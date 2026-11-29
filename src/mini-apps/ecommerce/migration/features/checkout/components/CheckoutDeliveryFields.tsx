import { CheckoutTextField } from "./CheckoutTextField";

export type CheckoutDeliveryDetails = { name: string; phone: string; address: string; city: string; postal: string };

export function CheckoutDeliveryFields({
  value,
  onChange,
  disabled = false,
}: {
  value: CheckoutDeliveryDetails;
  onChange: (next: CheckoutDeliveryDetails) => void;
  disabled?: boolean;
}) {
  const update = (key: keyof CheckoutDeliveryDetails, next: string) => onChange({ ...value, [key]: next });
  return <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
    <CheckoutTextField id="delivery-name" label="Full name" inputProps={{ value: value.name, onChange: e => update("name", e.target.value), required: true, autoComplete: "name" }} />
    <CheckoutTextField id="delivery-phone" label="Phone number" inputProps={{ value: value.phone, onChange: e => update("phone", e.target.value), required: true, type: "tel", autoComplete: "tel", placeholder: "Your contact number" }} />
    <CheckoutTextField id="delivery-address" label="Street address" multiline textareaProps={{ value: value.address, onChange: e => update("address", e.target.value), required: true, rows: 3, autoComplete: "street-address" }} />
    <div className="grid gap-4 sm:grid-cols-2">
      <CheckoutTextField id="delivery-city" label="City" inputProps={{ value: value.city, onChange: e => update("city", e.target.value), required: true, autoComplete: "address-level2" }} />
      <CheckoutTextField id="delivery-postal" label="PIN code" inputProps={{ value: value.postal, onChange: e => update("postal", e.target.value), required: true, inputMode: "numeric", autoComplete: "postal-code" }} />
    </div>
  </fieldset>;
}
