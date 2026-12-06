import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Building2, LifeBuoy, Mail, MapPin, Presentation } from "lucide-react";
import { EmailLink } from "@/components/ui/email-link";

export const metadata: Metadata = {
  title: "Contact Us — Get in Touch",
  description:
    "Contact CopyPasteLearn: team and business seats with invoicing, help with an order or a refund, questions about a course, and partnerships.",
  alternates: { canonical: "/contact" },
  openGraph: { url: "/contact", type: "website" },
};

const DOMAIN = "copypastelearn.com";
const linkClass = "underline underline-offset-4 hover:text-primary";

export default function ContactPage() {
  return (
    <div>
      <div className="border-b bg-muted/30">
        <div className="container mx-auto px-4 py-12 lg:py-16">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Contact Us
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            Have a question, suggestion, or partnership idea? We&apos;d love to
            hear from you. Pick the subject below, so your message has what we
            need to answer it.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          {/* Teams: where "Contact sales" on the pricing page leads. */}
          <section
            id="teams"
            aria-labelledby="contact-teams"
            className="rounded-xl border bg-card p-6 md:col-span-2"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-teams" className="mb-2 text-xl font-semibold">
              Teams and business plans
            </h2>
            <p className="text-sm text-muted-foreground">
              The Business plan gives every seat what Pro includes: all the
              courses, and the ones added later. It adds SSO / SAML, a team
              dashboard with usage reports, invoices and purchase orders, and
              priority support. The price is custom, with volume discounts from
              10 seats. The{" "}
              <Link href="/pricing" className={linkClass}>
                pricing page
              </Link>{" "}
              compares it with Free and Pro.
            </p>
            <p className="mt-4 text-sm font-medium">
              To get a quote, write to{" "}
              <EmailLink user="hello" domain={DOMAIN} className={linkClass} />{" "}
              with:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>the number of seats you need</li>
              <li>the courses or the track your team wants to follow</li>
              <li>
                the company name and country for the invoice, and whether you
                need a purchase order
              </li>
              <li>whether you need SSO</li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              Not sure yet? The first lesson of every course is free to watch
              without an account, so your team can judge the{" "}
              <Link href="/courses" className={linkClass}>
                courses
              </Link>{" "}
              before you ask.
            </p>
          </section>

          <section
            aria-labelledby="contact-orders"
            className="rounded-xl border bg-card p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <LifeBuoy className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-orders" className="mb-2 font-semibold">
              Orders, access and refunds
            </h2>
            <p className="text-sm text-muted-foreground">
              Ebooks and templates you bought are in{" "}
              <Link href="/library" className={linkClass}>
                your library
              </Link>
              . If a download or a lesson does not open, or you want a refund,
              write to{" "}
              <EmailLink user="support" domain={DOMAIN} className={linkClass} />{" "}
              with your order ID and the email address you paid with. The{" "}
              <Link href="/refund-policy" className={linkClass}>
                refund policy
              </Link>{" "}
              and the{" "}
              <Link href="/digital-delivery-policy" className={linkClass}>
                digital delivery policy
              </Link>{" "}
              say what applies to your purchase.
            </p>
          </section>

          <section
            aria-labelledby="contact-courses"
            className="rounded-xl border bg-card p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <BookOpen className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-courses" className="mb-2 font-semibold">
              Courses and lessons
            </h2>
            <p className="text-sm text-muted-foreground">
              Found a mistake in a lesson, a command that no longer works, or a
              topic we should cover? Write to{" "}
              <EmailLink user="hello" domain={DOMAIN} className={linkClass} />{" "}
              and name the course and the lesson. Reports like these are how
              the courses stay correct.
            </p>
          </section>

          <section
            aria-labelledby="contact-lab"
            className="rounded-xl border bg-card p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Presentation className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-lab" className="mb-2 font-semibold">
              Executive Decision Lab
            </h2>
            <p className="text-sm text-muted-foreground">
              <Link href="/ai-platform-engineering" className={linkClass}>
                AI Platform Engineering for Enterprise Leaders
              </Link>{" "}
              is a cohort of eight live sessions. For group seats, an invoice
              or a question before you reserve, write to{" "}
              <EmailLink user="hello" domain={DOMAIN} className={linkClass} />.
            </p>
          </section>

          <section
            aria-labelledby="contact-email"
            className="rounded-xl border bg-card p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Mail className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-email" className="mb-2 font-semibold">
              Email
            </h2>
            <p className="text-sm text-muted-foreground">
              Partnerships, press and everything else:{" "}
              <EmailLink user="hello" domain={DOMAIN} className={linkClass} />
            </p>
          </section>

          <section
            aria-labelledby="contact-company"
            className="rounded-xl border bg-card p-6 md:col-span-2"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <MapPin className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h2 id="contact-company" className="mb-2 font-semibold">
              Location
            </h2>
            <p className="text-sm text-muted-foreground">
              Remote-first, worldwide. CopyPasteLearn is operated by Open
              Empower B.V., registered office at De Boelelaan 471, 1082 RK
              Amsterdam, The Netherlands (VAT NL866954958B01).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
