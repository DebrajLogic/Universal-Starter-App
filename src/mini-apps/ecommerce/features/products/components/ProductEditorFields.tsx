import { CheckoutTextField } from "../../../shared/components/CheckoutTextField";

export type ProductEditorValue = {
  name: string;
  description: string;
  category: string;
  price: string;
  discount: string;
  stock: string;
  image: string;
};

export function ProductEditorFields({
  value,
  categories,
  onChange,
  disabled = false,
}: {
  value: ProductEditorValue;
  categories: string[];
  onChange: (next: ProductEditorValue) => void;
  disabled?: boolean;
}) {
  const update = (key: keyof ProductEditorValue, next: string) => onChange({ ...value, [key]: next });
  return (
    <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2 disabled:opacity-60">
      <CheckoutTextField id="product-name" label="Product name" inputProps={{ value: value.name, onChange: e => update("name", e.target.value), required: true, maxLength: 120 }} />
      <label className="block text-sm">Category
        <select value={value.category} onChange={e => update("category", e.target.value)} required className="mt-2 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-3">
          <option value="">Choose a category</option>
          {categories.map(category => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      <CheckoutTextField id="product-price" label="Price (INR)" inputProps={{ type: "number", min: 1, value: value.price, onChange: e => update("price", e.target.value), required: true }} />
      <CheckoutTextField id="product-discount" label="Discount (%)" inputProps={{ type: "number", min: 0, max: 90, value: value.discount, onChange: e => update("discount", e.target.value) }} />
      <CheckoutTextField id="product-stock" label="Stock" inputProps={{ type: "number", min: 0, max: 99999, value: value.stock, onChange: e => update("stock", e.target.value), required: true }} />
      <div className="sm:col-span-2">
        <CheckoutTextField id="product-image" label="Image URLs (one per line)" multiline textareaProps={{ rows: 3, value: value.image, onChange: e => update("image", e.target.value), placeholder: "https://example.com/main-image.jpg\nhttps://example.com/side-view.jpg" }} />
        <p className="mt-1 text-xs text-color_5">The first URL is the main product image.</p>
      </div>
      <div className="sm:col-span-2">
        <CheckoutTextField id="product-description" label="Description" multiline textareaProps={{ rows: 5, value: value.description, onChange: e => update("description", e.target.value), maxLength: 3000 }} />
      </div>
    </fieldset>
  );
}
