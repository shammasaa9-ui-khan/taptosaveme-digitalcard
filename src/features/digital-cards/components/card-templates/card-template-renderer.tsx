"use client";

import type { ComponentType } from "react";
import type { CardDesignId } from "@/constants";
import type { CardTemplateProps } from "./card-shared";
import { SignatureVioletCard } from "./signature-violet-card";
import { MinimalWhiteCard } from "./minimal-white-card";
import { ExecutiveSlateCard } from "./executive-slate-card";
import { GlassPrismCard } from "./glass-prism-card";
import { RoyalGradientCard } from "./royal-gradient-card";

const CARD_TEMPLATE_MAP: Record<
  CardDesignId,
  ComponentType<CardTemplateProps>
> = {
  "signature-violet": SignatureVioletCard,
  "minimal-white": MinimalWhiteCard,
  "executive-slate": ExecutiveSlateCard,
  "glass-prism": GlassPrismCard,
  "royal-gradient": RoyalGradientCard,
};

export function CardTemplateRenderer(props: CardTemplateProps) {
  const Template =
    CARD_TEMPLATE_MAP[props.card.designSlug] ?? SignatureVioletCard;
  return <Template {...props} />;
}
