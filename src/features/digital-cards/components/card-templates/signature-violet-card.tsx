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

export function SignatureVioletCard({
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
    <article className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-xl shadow-violet-950/10">
      <div className="relative h-28 bg-gradient-to-r from-violet-800 via-purple-700 to-violet-600 px-6 pt-5">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-violet-200">
          TapToSaveMe
        </span>
      </div>

      <div className="px-6 pb-7">
        <div className="-mt-12 flex flex-col items-center text-center">
          <CardAvatar
            avatarUrl={profile.avatarUrl}
            fullName={displayName}
            className="h-24 w-24 rounded-full border-4 border-white shadow-md"
          />
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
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
            saveClassName="bg-violet-700 text-white hover:bg-violet-800"
            shareClassName="border border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100"
          />
        </div>

        <div className="mt-5">
          <CardSocialBar
            socialLinks={socialLinks}
            buttonClassName="border border-violet-100 bg-violet-50 text-violet-700 hover:bg-violet-700 hover:text-white"
          />
        </div>

        <div className="mt-6">
          <CardContactRows
            profile={profile}
            rowClassName="border border-violet-100 bg-violet-50/40 hover:bg-violet-50"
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
            className="border border-violet-100 bg-violet-50/70 text-violet-800"
          />
        </div>
      </div>
    </article>
  );
}
