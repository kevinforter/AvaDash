interface SectionEyebrowProps {
  index: string;
  label: string;
}

export default function SectionEyebrow({ index, label }: SectionEyebrowProps) {
  return (
    <div className="flex items-center gap-4 mb-2 border-b border-foreground/15 pb-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1B5C85] whitespace-nowrap">
        [ {index} // {label} ]
      </span>
      <div className="h-px flex-1 bg-foreground/15" />
    </div>
  );
}
