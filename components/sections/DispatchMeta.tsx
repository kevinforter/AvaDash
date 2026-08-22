interface DispatchMetaProps {
  edition: string;
  section: string;
}

export default function DispatchMeta({ edition, section }: DispatchMetaProps) {
  return (
    <div className="w-full max-w-4xl mx-auto flex justify-between items-center border-t border-b border-foreground/20 py-2 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
      <span>AVA Dash &mdash; Dispatch</span>
      <span className="hidden sm:inline">{edition}</span>
      <span>Section: {section}</span>
    </div>
  );
}
