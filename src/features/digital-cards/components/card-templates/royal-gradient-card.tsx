"use client";

import {
  CardAvatar,
  CardCompanyLine,
  CardContactRows,
  CardPrimaryActions,
  CardPublicUrlBar,
  CardSocialBar,
  type CardTemplateProps,
} from "./card-shared";

export function RoyalGradientCard({
  card,
  onSaveContact,
  onShare,
  onCopyUrl,
  copied,
  qrCodeSlot,
}: CardTemplateProps) {
  const { profile, socialLinks, publicUrl } = card;
  const displayName = profile.fullName || card.title;

  return (
    <article className="mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-br from-violet-800 via-purple-700 to-indigo-800 p-6 text-white shadow-2xl shadow-violet-950/25 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <CardAvatar
          avatarUrl={profile.avatarUrl}
          fullName={displayName}
          className="h-24 w-24 rounded-full border-4 border-white/30 shadow-lg"
        />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
          {displayName}
        </h1>
        <CardCompanyLine
          designation={profile.designation}
          companyName={profile.companyName}
          className="mt-1 text-violet-100"
        />
        {profile.bio ? (
          <p className="mt-3 text-sm leading-relaxed text-violet-100/90">
            {profile.bio}
          </p>
        ) : null}
      </div>

      <div className="mt-6">
        <CardPrimaryActions
          onSaveContact={onSaveContact}
          onShare={onShare}
          saveClassName="bg-white text-violet-900 hover:bg-violet-50"
          shareClassName="border border-white/25 bg-white/10 text-white hover:bg-white/20"
        />
      </div>

      <div className="mt-5">
        <CardSocialBar
          socialLinks={socialLinks}
          buttonClassName="border border-white/20 bg-white/10 text-white hover:bg-white hover:text-violet-800"
        />
      </div>

      <div className="mt-6">
        <CardContactRows
          profile={profile}
          rowClassName="border border-white/15 bg-white/10 hover:bg-white/15"
          iconWrapClassName="bg-white/15 text-white"
          textClassName="text-white"
          subTextClassName="text-violet-200"
        />
      </div>

      {qrCodeSlot ? (
        <div className="mt-6 rounded-2xl bg-white p-4 text-slate-900">
          {qrCodeSlot}
        </div>
      ) : null}

      <div className="mt-6">
        <CardPublicUrlBar
          publicUrl={publicUrl}
          onCopyUrl={onCopyUrl}
          copied={copied}
          className="border border-white/20 bg-white/10 text-violet-100"
        />
      </div>
    </article>
  );
}
