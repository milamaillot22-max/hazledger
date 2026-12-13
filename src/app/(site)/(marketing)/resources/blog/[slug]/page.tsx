import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Info } from "lucide-react";

import { FinalCta } from "@/components/marketing/final-cta";
import { TrialForm } from "@/components/marketing/trial-form";
import { routes, siteConfig } from "@/config/site";
import { getPost, POSTS, type Block, type Post } from "@/features/blog/posts";
import { SOLUTIONS } from "@/features/solutions/data";
import { articleStructuredData, jsonLd } from "@/lib/seo";
import { PageBackdrop } from "@/components/marketing/page-backdrop";

/** Fully static, so an unknown slug is answered with a real 404 status, not a streamed 200. */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/resources/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const path = routes.blogPost(post.slug);
  return {
    title: { absolute: `${post.seoTitle ?? post.title} | ${siteConfig.name}` },
    description: post.metaDescription ?? post.description,
    keywords: post.keywords,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      siteName: siteConfig.name,
      title: post.seoTitle ?? post.title,
      description: post.metaDescription ?? post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      images: [{ url: post.cover.src, width: post.cover.width, height: post.cover.height, alt: post.coverAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle ?? post.title,
      description: post.metaDescription ?? post.description,
      images: [post.cover.src],
    },
  };
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

const slugify = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Renders `[label](/path)` inside article text as internal (or external) links. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return part;
        const [, label, href] = m;
        const cls = "font-medium text-primary underline decoration-sky-200 underline-offset-4 hover:decoration-primary";
        return href.startsWith("/") ? (
          <Link key={i} href={href} className={cls}>
            {label}
          </Link>
        ) : (
          <a key={i} href={href} target="_blank" rel="noreferrer" className={cls}>
            {label}
          </a>
        );
      })}
    </>
  );
}

function DownloadCard({ post }: { post: Post }) {
  if (!post.download) return null;
  return (
    <aside className="card-soft flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div>
        <p className="font-heading text-lg font-semibold tracking-tight text-slate-900">{post.download.label}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-slate-500">{post.download.description}</p>
      </div>
      <a
        href={post.download.href}
        download
        className="btn-glow inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md px-6 text-[15px] font-semibold transition-colors"
      >
        <Download className="size-4" />
        Download PDF
      </a>
    </aside>
  );
}

function renderBlock(block: Block, i: number) {
  switch (block.type) {
    case "download":
      return null;
    case "p":
      return (
        <p key={i} className="text-[17px] leading-[1.75] text-slate-700">
          <Inline text={block.text} />
        </p>
      );
    case "h2":
      return (
        <h2 key={i} id={slugify(block.text)} className="scroll-mt-24 pt-6 font-heading text-[1.65rem] leading-tight font-semibold tracking-[-0.025em] text-slate-950">
          {block.text}
        </h2>
      );
    case "ul":
      return (
        <ul key={i} className="space-y-2.5 pl-1">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3 text-[16px] leading-relaxed text-slate-700">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "callout":
      return (
        <aside key={i} className="rounded-2xl border border-sky-100 bg-brand-soft/70 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-sky-900">
            <Info className="size-4" />
            {block.title}
          </p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-sky-950/80">
            <Inline text={block.text} />
          </p>
        </aside>
      );
    case "table":
      return (
        <div key={i} tabIndex={0} role="region" aria-label="Table" className="relative overflow-x-auto rounded-2xl border border-slate-200/80 focus-visible:outline-2 focus-visible:outline-primary">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold text-slate-700">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={`${r}-${row.join("|")}`} className="border-t border-slate-100">
                  {row.map((cell, c) => (
                    <td key={c} className={c === 0 ? "px-4 py-3 align-top font-medium text-slate-900" : "px-4 py-3 align-top text-slate-600"}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default async function BlogPostPage({ params }: PageProps<"/resources/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const picked = (post.related ?? []).map(getPost).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const related = [...picked, ...POSTS.filter((p) => p.slug !== post.slug && !picked.includes(p))].slice(0, 4);
  const toc = post.blocks.filter((b): b is Extract<Block, { type: "h2" }> => b.type === "h2");
  const specialtyLinks = SOLUTIONS.filter((s) => post.specialties.includes(s.sector));

  return (
    <>
      {articleStructuredData(post).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}

      <article>
        <header className="relative overflow-hidden bg-white">
          <PageBackdrop />
          <div className="relative mx-auto max-w-3xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
            <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link href="/" className="hover:text-slate-900">Home</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={routes.blog} className="inline-flex items-center gap-1 hover:text-slate-900">
                    <ArrowLeft className="size-3.5" />
                    Resources
                  </Link>
                </li>
              </ol>
            </nav>
            <p className="mt-6 text-xs font-semibold tracking-wider text-emerald-700 uppercase">{post.category}</p>
            <h1 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-[-0.03em] text-slate-900 sm:text-[2.6rem]">
              {post.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-500">{post.description}</p>
            <p className="mt-6 text-sm text-slate-500">
              By{" "}
              <Link href={`${routes.about}#editorial-policy`} className="font-medium text-slate-700 hover:text-primary">
                {siteConfig.name} Editorial
              </Link>{" "}
              · Published {formatDate(post.publishedAt)}
              {post.updatedAt && post.updatedAt !== post.publishedAt ? <> · Updated {formatDate(post.updatedAt)}</> : null} ·{" "}
              {post.readingMinutes} min read
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Checked against {post.sources.length} primary {post.sources.length === 1 ? "source" : "sources"}, cited below.
            </p>
          </div>
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
            <div className="relative aspect-[21/9] overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(15_23_42/0.3)] ring-1 ring-slate-200/70">
              <Image src={post.cover} alt={post.coverAlt} fill priority placeholder="blur" sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
          {post.summary ? (
            <aside aria-labelledby="short-answer" className="rounded-2xl border border-sky-100 bg-brand-soft/70 p-5">
              <p id="short-answer" className="flex items-center gap-2 text-sm font-semibold text-sky-900">
                <Info className="size-4" />
                Short answer
              </p>
              <p className="mt-1.5 text-[16px] leading-relaxed text-sky-950/85">
                <Inline text={post.summary} />
              </p>
            </aside>
          ) : null}
          {toc.length >= 4 ? (
            <nav aria-labelledby="toc" className="rounded-2xl bg-[#f5f8fc] p-6">
              <p id="toc" className="text-sm font-semibold text-slate-900">
                In this guide
              </p>
              <ol className="mt-3 space-y-1.5 text-[15px]">
                {toc.map((h) => (
                  <li key={h.text}>
                    <a href={`#${slugify(h.text)}`} className="text-slate-600 hover:text-primary">
                      {h.text}
                    </a>
                  </li>
                ))}
                {post.faq?.length ? (
                  <li>
                    <a href="#faq" className="text-slate-600 hover:text-primary">
                      Frequently asked questions
                    </a>
                  </li>
                ) : null}
              </ol>
            </nav>
          ) : null}
          {post.blocks.map((block, i) => (block.type === "download" ? <DownloadCard key={i} post={post} /> : renderBlock(block, i)))}

          {post.faq?.length ? (
            <section aria-labelledby="faq" className="pt-6">
              <h2 id="faq" className="scroll-mt-24 font-heading text-[1.65rem] leading-tight font-semibold tracking-[-0.025em] text-slate-950">
                Frequently asked questions
              </h2>
              <div className="mt-5 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-white">
                {post.faq.map((f) => (
                  <div key={f.q} className="p-5">
                    <h3 className="font-heading text-[17px] font-semibold text-slate-900">{f.q}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                      <Inline text={f.a} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {specialtyLinks.length ? (
            <section aria-labelledby="by-specialty" className="mt-10 border-t border-slate-200 pt-8">
              <h2 id="by-specialty" className="text-sm font-semibold text-slate-900">
                By specialty
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {specialtyLinks.map((sl) => (
                  <li key={sl.slug}>
                    <Link
                      href={routes.solution(sl.slug)}
                      className="inline-flex rounded-full bg-[#f5f8fc] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-primary"
                    >
                      {sl.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="sources" className="card-soft mt-10 rounded-3xl p-7">
            <h2 id="sources" className="text-sm font-semibold text-slate-900">
              Sources
            </h2>
            <ul className="mt-3 space-y-2">
              {post.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 text-sm text-primary hover:underline">
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0" />
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              General information, not legal advice. Check the current text of 29 CFR 1910.1200 and your State Plan for your
              situation.
            </p>
          </section>

          <aside className="card-soft relative mt-10 overflow-hidden rounded-3xl p-7 sm:p-9">
            <p className="font-heading text-xl font-semibold tracking-tight text-slate-900">Get your SDS library inspection-ready</p>
            <p className="mt-2 text-[15px] text-slate-500">Scan your binder, review it, and post one QR code for your whole team.</p>
            <TrialForm source={`blog-${post.slug}`} className="mt-6" />
          </aside>
        </div>
      </article>

      <nav aria-label="More articles" className="mx-auto max-w-3xl px-4 pb-6 sm:px-6">
        <p className="text-sm font-semibold text-slate-900">Keep reading</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {related.map((p) => (
            <li key={p.slug}>
              <Link href={routes.blogPost(p.slug)} className="card-soft lift block h-full rounded-2xl p-5 text-[15px] font-semibold leading-snug text-slate-900 hover:border-sky-200 hover:text-primary">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <FinalCta />
    </>
  );
}
