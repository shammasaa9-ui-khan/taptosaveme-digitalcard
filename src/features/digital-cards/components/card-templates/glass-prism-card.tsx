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

export function GlassPrismCard({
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
    <article className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-br from-violet-100 via-white to-purple-100 p-4 shadow-xl shadow-violet-900/10 sm:p-6">
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-violet-400/25 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-purple-400/20 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative rounded-2xl border border-white/80 bg-white/75 p-5 backdrop-blur-xl sm:p-6">
        <div className="flex flex-col items-center text-center">
          <CardAvatar
            avatarUrl={profile.avatarUrl}
            fullName={displayName}
            className="h-24 w-24 rounded-3xl border-2 border-white shadow-lg shadow-violet-900/10"
          />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {displayName}
          </h1>
          <CardCompanyLine
            designation={profile.designation}
            companyName={profile.companyName}
            className="mt-1 text-violet-700"
          />
          {profile.bio ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {profile.bio}
            </p>
          ) : null}
        </div>

        <div className="mt-6">
          <CardPrimaryActions
            onSaveContact={onSaveContact}
            onShare={onShare}
            saveClassName="bg-gradient-to-r from-violet-700 to-purple-600 text-white shadow-md shadow-violet-700/20 hover:opacity-95"
            shareClassName="border border-violet-200 bg-white/80 text-violet-900 hover:bg-white"
          />
        </div>

        <div className="mt-5">
          <CardSocialBar
            socialLinks={socialLinks}
            buttonClassName="border border-white bg-white/80 text-violet-700 shadow-sm hover:bg-violet-700 hover:text-white"
          />
        </div>

        <div className="mt-6">
          <CardContactRows
            profile={profile}
            rowClassName="border border-white bg-white/80 shadow-sm hover:bg-white"
            iconWrapClassName="bg-violet-100 text-violet-700"
            textClassName="text-slate-900"
            subTextClassName="text-slate-500"
          />
        </div>

        {qrCodeSlot ? <div className="mt-6">{qrCodeSlot}</div> : null}

        <div className="mt-6">
          <CardPublicUrlBar
            publicUrl={publicUrl}
            onCopyUrl={onCopyUrl}
            copied={copied}
            className="border border-white bg-white/80 text-violet-800"
          />
        </div>
      </div>
    </article>
  );
}
