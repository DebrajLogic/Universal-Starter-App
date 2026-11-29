// Consistent heading block for feature sections.
export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div>
      {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.22em] text-color_5">{eyebrow}</p>}
      <h2 className="mt-2 font-serif text-3xl">{title}</h2>
      {description && <p className="mt-2 text-sm text-color_5">{description}</p>}
    </div>
  );
}
