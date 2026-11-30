# Component Inspector naming rule

This rule applies to **every new React component** we build in MainApp, shared UI, and mini-apps.

## Required on every component

1. Give the component a clear, human-readable Inspector label.
2. Put `data-inspector-name` on the component's outer/root DOM element.
3. Add a short comment above the component explaining that the label is intentional and must be kept in sync with the component.
4. Add `data-source` with the exact source path when practical.

The Inspector reads `data-inspector-name` first. It does not rename the React function. For example, `export function MetricCard()` stays `MetricCard`, while the Inspector can show `Dashboard Metric Card`.

## Required component comment and root markup

Copy this pattern when creating a component:

```tsx
/**
 * COMPONENT INSPECTOR:
 * Keep data-inspector-name descriptive and specific.
 * Do not rename the React function just to change the Inspector label.
 */
export function MetricCard() {
  return (
    <section
      data-inspector-name="Dashboard Metric Card"
      data-source="src/path/to/MetricCard.tsx"
    >
      {/* Component UI */}
    </section>
  );
}
```

Use the component's real root element (`div`, `section`, `article`, `button`, etc.). If the component returns a fragment, add the attributes to the outer DOM element that represents the component.

## Naming rules

- Prefer purpose + component type: `Product Price`, `Dashboard Metric Card`, `Customer Account Header`.
- Avoid vague labels such as `Wrapper`, `Container`, `Content`, or `Component`.
- Keep repeated instances of the same component on the same label.
- Give nested components their own labels on their own root elements.
- Never use `data-component` as a substitute for `data-inspector-name` on new components. It remains supported for older components.

## Before finishing a component

- [ ] Clear Inspector label added.
- [ ] Required comment added above the component.
- [ ] `data-inspector-name` added to its root DOM element.
- [ ] Exact `data-source` path added.
