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

export function ExecutiveSlateCard({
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
    <article className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-violet-500/30 bg-slate-950 p-6 text-white shadow-2xl sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="rounded-full bg-gradient-to-tr from-violet-600 to-purple-400 p-1">
          <CardAvatar
            avatarUrl={profile.avatarUrl}
            fullName={displayName}
            className="h-24 w-24 rounded-full border-2 border-slate-950"
          />
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
          {displayName}
        </h1>
        <CardCompanyLine
          designation={profile.designation}
          companyName={profile.companyName}
          className="mt-1 text-violet-300"
        />
        {profile.bio ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {profile.bio}
          </p>
        ) : null}
      </div>

      <div className="mt-6">
        <CardPrimaryActions
          onSaveContact={onSaveContact}
          onShare={onShare}
          saveClassName="bg-violet-600 text-white hover:bg-violet-500"
          shareClassName="border border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"
        />
      </div>

      <div className="mt-5">
        <CardSocialBar
          socialLinks={socialLinks}
          buttonClassName="border border-slate-800 bg-slate-900 text-violet-300 hover:border-violet-500 hover:text-white"
        />
      </div>

      <div className="mt-6">
        <CardContactRows
          profile={profile}
          rowClassName="border border-slate-800 bg-slate-900/90 hover:border-violet-500/60"
          iconWrapClassName="bg-violet-950 text-violet-300"
          textClassName="text-slate-100"
          subTextClassName="text-slate-400"
        />
      </div>

      {qrCodeSlot ? <div className="mt-6">{qrCodeSlot}</div> : null}

      <div className="mt-6">
        <CardPublicUrlBar
          publicUrl={publicUrl}
          onCopyUrl={onCopyUrl}
          copied={copied}
          className="border border-slate-800 bg-slate-900 text-violet-300"
        />
      </div>
    </article>
  );
}
