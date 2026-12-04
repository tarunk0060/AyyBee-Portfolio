export function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <p className="eyebrow" data-reveal="fade">
      <span className="eyebrow__index">{index}</span>
      <span>{label}</span>
    </p>
  );
}
