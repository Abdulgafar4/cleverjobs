import { useMemo, useState } from 'react';
import { Building2, Check, Gift, ListChecks, Sparkles, UserCheck, type LucideIcon } from 'lucide-react';
import { parseJobDescription, type Block, type ListItem, type Section, type SectionKind } from '@/lib/jobDescription';

const ICONS: Record<SectionKind, LucideIcon> = {
  about: Building2,
  tasks: ListChecks,
  requirements: UserCheck,
  benefits: Gift,
  other: Sparkles,
};

const COLLAPSE_AFTER_CHARS = 420;

function ItemText({ item }: { item: ListItem }) {
  return (
    <span className="min-w-0 flex-1">
      {item.lead && <span className="block font-semibold text-foreground">{item.lead}</span>}
      <span className="text-foreground/75">{item.text}</span>
    </span>
  );
}

function ItemList({ items, kind }: { items: ListItem[]; kind: SectionKind }) {
  if (kind === 'tasks') {
    return (
      <ol className="space-y-5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-4">
            <span className="w-8 shrink-0 text-2xl font-light tabular-nums leading-none text-primary/70">
              {String(i + 1).padStart(2, '0')}
            </span>
            <ItemText item={item} />
          </li>
        ))}
      </ol>
    );
  }

  if (kind === 'benefits') {
    return (
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={i} className="rounded-lg bg-primary/5 px-4 py-3 text-sm">
            <ItemText item={item} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="divide-y">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
          <ItemText item={item} />
        </li>
      ))}
    </ul>
  );
}

function BlockView({ block, kind }: { block: Block; kind: SectionKind }) {
  switch (block.type) {
    case 'paragraph':
      return <p className="whitespace-pre-line break-words leading-7 text-foreground/80">{block.text}</p>;
    case 'subheading':
      return <h4 className="pt-2 font-semibold text-foreground">{block.text}</h4>;
    case 'list':
      return <ItemList items={block.items} kind={kind} />;
    case 'pay':
      return (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
          <p className="text-sm text-muted-foreground">{block.label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">{block.range}</p>
        </div>
      );
  }
}

function SectionView({ section }: { section: Section }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = ICONS[section.kind];
  const length = section.blocks.reduce((sum, b) => sum + ('text' in b ? b.text.length : 0), 0);
  const collapsible = section.kind === 'about' && length > COLLAPSE_AFTER_CHARS;

  return (
    <section className="grid gap-4 border-t py-8 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[11rem_1fr] lg:gap-8">
      <header className="flex items-center gap-3 lg:flex-col lg:items-start">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="text-lg font-semibold leading-snug">{section.title}</h3>
      </header>
      <div className="min-w-0">
        <div className={`space-y-4 ${collapsible && !expanded ? 'max-h-40 overflow-hidden [mask-image:linear-gradient(black_50%,transparent)]' : ''}`}>
          {section.blocks.map((block, i) => (
            <BlockView key={i} block={block} kind={section.kind} />
          ))}
        </div>
        {collapsible && (
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            aria-expanded={expanded}
            className="mt-2 text-sm font-semibold text-primary hover:underline"
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </section>
  );
}

export default function JobDescription({ description }: { description: string }) {
  const sections = useMemo(() => parseJobDescription(description), [description]);

  if (sections.length === 0) {
    return <p className="text-muted-foreground">No description was provided for this job.</p>;
  }

  return (
    <div>
      {sections.map((section, i) => (
        <SectionView key={i} section={section} />
      ))}
    </div>
  );
}
