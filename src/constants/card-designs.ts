export type CardDesignId =
  | "signature-violet"
  | "minimal-white"
  | "executive-slate"
  | "glass-prism"
  | "royal-gradient";

export interface CardDesignMeta {
  id: CardDesignId;
  name: string;
  description: string;
}

/**
 * Placeholder registry supporting five digital card designs/types.
 * Visual templates will be implemented in the Digital Card Generator phase.
 */
export const CARD_DESIGNS: readonly CardDesignMeta[] = [
  {
    id: "signature-violet",
    name: "Signature Violet",
    description: "Deep royal purple surface with crisp white typography.",
  },
  {
    id: "minimal-white",
    name: "Minimal White",
    description: "Clean editorial white card with subtle violet accents.",
  },
  {
    id: "executive-slate",
    name: "Executive Slate",
    description: "High-contrast dark profile tailored for leadership.",
  },
  {
    id: "glass-prism",
    name: "Glass Prism",
    description: "Layered translucent finish with soft lavender highlights.",
  },
  {
    id: "royal-gradient",
    name: "Royal Gradient",
    description: "Vibrant purple gradient crafted for modern creators.",
  },
] as const;
