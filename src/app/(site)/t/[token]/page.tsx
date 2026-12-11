import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { routes, siteConfig } from "@/config/site";
import { pickStaffLanguage } from "@/features/team-access/staff-text";
import { TrainingFlow } from "@/features/training/components/training-flow";
import { WhmisCourseFlow } from "@/features/training/components/whmis-course-flow";
import { contentLanguages, UI_TEXT, type Language } from "@/features/training/module";
import { getPublicTraining } from "@/features/training/module-queries";

export const metadata: Metadata = {
  title: "Training",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Login-free micro-training opened from an employee's private link. */
export default function PublicTrainingPage({ params }: PageProps<"/t/[token]">) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-4 pt-6 pb-16">
        <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
          <Training params={params} />
        </Suspense>
      </div>
    </div>
  );
}

function Footer({ cite, notice }: { cite?: string; notice?: { language: Language; clinicName: string } }) {
  const text = notice && UI_TEXT[notice.language];
  return (
    <footer className="mt-12 text-xs text-slate-500">
      {notice && text && (
        // Notice at collection (Québec private sector Act, s. 8): who receives the worker's answers and where they are hosted.
        <p lang={notice.language} className="mx-auto mb-4 max-w-md text-center leading-relaxed">
          {text.privacyNotice.replace("{clinic}", notice.clinicName)}{" "}
          <a
            href={notice.language === "fr" ? routes.privacyFr : routes.privacy}
            className="underline underline-offset-2 hover:text-slate-600"
          >
            {text.privacyLink}
          </a>
        </p>
      )}
      <p className="flex items-center justify-center gap-1.5">
        <LogoMark className="size-4" />
        {siteConfig.name}
        {cite && ` · ${cite}`}
      </p>
    </footer>
  );
}

async function Training({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const training = await getPublicTraining(token);
  if (!training) {
    // The link is unknown or closed, so its clinic (and language) is unknown: say it in every language offered.
    return (
      <>
        <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <GraduationCap className="size-6" />
          </span>
          <h1 className="sr-only">HazLedger</h1>
          {(["en", "fr", "es"] as const).map((l) => (
            <p key={l} lang={l} className="mt-3 text-[15px] text-slate-700">
              {UI_TEXT[l].expired}
            </p>
          ))}
        </div>
        <Footer />
      </>
    );
  }
  const acceptLanguage = (await headers()).get("accept-language");
  if (training.kind === "whmis_general") {
    const initialLanguage = pickStaffLanguage(["en", "fr"], { province: training.province, acceptLanguage }) === "fr" ? "fr" : "en";
    return (
      <>
        <WhmisCourseFlow
          token={token}
          initialLanguage={initialLanguage}
          clinicName={training.clinicName}
          staffName={training.staffName}
          practiceNotes={training.practiceNotes}
          province={training.province}
        />
        <Footer cite={training.cite} notice={{ language: initialLanguage, clinicName: training.clinicName }} />
      </>
    );
  }
  const initialLanguage = pickStaffLanguage(contentLanguages(training.content), { province: training.region, acceptLanguage });
  return (
    <>
      <TrainingFlow
        token={token}
        initialLanguage={initialLanguage}
        content={training.content}
        practiceNotes={training.practiceNotes}
        productName={training.productName}
        clinicName={training.clinicName}
        staffName={training.staffName}
        signalWord={training.signalWord}
        pictograms={training.pictograms}
      />
      <Footer cite={training.cite} notice={{ language: initialLanguage, clinicName: training.clinicName }} />
    </>
  );
}
