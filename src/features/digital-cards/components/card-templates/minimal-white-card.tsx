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

export function MinimalWhiteCard({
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
    <article className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
        <CardAvatar
          avatarUrl={profile.avatarUrl}
          fullName={displayName}
          className="h-20 w-20 shrink-0 rounded-2xl border border-violet-100"
        />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-700">
            Digital Profile
          </p>
          <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight text-slate-950">
            {displayName}
          </h1>
          <CardCompanyLine
            designation={profile.designation}
            companyName={profile.companyName}
            className="mt-1 justify-start text-xs text-slate-600"
          />
        </div>
      </div>

      {profile.bio ? (
        <p className="mt-5 text-sm leading-relaxed text-slate-600">
          {profile.bio}
        </p>
      ) : null}

      <div className="mt-6">
        <CardPrimaryActions
          onSaveContact={onSaveContact}
          onShare={onShare}
          saveClassName="bg-slate-950 text-white hover:bg-violet-800"
          shareClassName="border border-slate-200 bg-white text-slate-900 hover:border-violet-300 hover:bg-violet-50"
        />
      </div>

      <div className="mt-6">
        <CardContactRows
          profile={profile}
          rowClassName="border border-slate-100 bg-slate-50/70 hover:border-violet-200 hover:bg-violet-50/40"
          iconWrapClassName="bg-white text-violet-700 ring-1 ring-slate-200"
          textClassName="text-slate-900"
          subTextClassName="text-slate-500"
        />
      </div>

      <div className="mt-6">
        <CardSocialBar
          socialLinks={socialLinks}
          buttonClassName="border border-slate-200 bg-white text-slate-700 hover:border-violet-400 hover:text-violet-700"
        />
      </div>

      {qrCodeSlot ? <div className="mt-6">{qrCodeSlot}</div> : null}

      <div className="mt-6">
        <CardPublicUrlBar
          publicUrl={publicUrl}
          onCopyUrl={onCopyUrl}
          copied={copied}
          className="border border-slate-200 bg-slate-50 text-slate-700"
        />
      </div>
    </article>
  );
}
