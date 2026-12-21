import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Home/Footer";
import SectionLabel from "@/components/Home/SectionLabel";

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-washi text-walnut flex flex-col">
    <header className="border-b border-sand bg-washi sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-3 group" aria-label="Kami Sensei Home">
          <img
            src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png"
            alt="Kami Sensei"
            className="h-11 w-auto transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <img
            src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png"
            alt="Kami Sensei"
            className="h-4 w-auto hidden sm:block"
          />
        </Link>

        <Link
          to="/"
          className="text-xs tracking-widest uppercase inline-flex items-center gap-2 text-walnut/70 hover:text-walnut transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>
      </div>
    </header>

    <main className="flex-1">
      <section className="bg-oat border-b border-sand py-16 lg:py-24">
        <div className="max-w-4xl mx-auto px-6 lg:px-10">
          <SectionLabel hanko="法" title="Legal" jp="（プライバシーポリシー）" className="mb-6" />
          <h1 className="font-serif text-4xl lg:text-5xl leading-tight mb-4">
            Privacy Policy
          </h1>
          <p className="text-sm text-walnut/65">
            Last updated: December 21, 2026 · Applies to Kami Sensei (kamisensei.com)
          </p>
        </div>
      </section>

      <article className="py-16 lg:py-24">
        <div className="max-w-4xl mx-auto px-6 lg:px-10 space-y-12 text-walnut/80 leading-relaxed">
          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">1. Data Controller</h2>
            <p>
              The administrator of personal data processed through the Kami Sensei website
              (<strong>kamisensei.com</strong>) and Kami Sensei Academy online services is{" "}
              <strong>Kami Sensei</strong> (contact email:{" "}
              <a href="mailto:hello@kamisensei.pl" className="underline hover:text-wood">
                hello@kamisensei.pl
              </a>
              ). We process personal data in accordance with Regulation (EU) 2016/679 of the
              European Parliament and of the Council (GDPR) and applicable Polish data protection
              laws.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">2. What Data We Collect</h2>
            <p>We only collect personal data that you voluntarily provide or that is strictly necessary to operate our services:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Consultation & Contact Requests:</strong> email address, optional full name,
                phone number and message content submitted via consultation or inquiry forms.
              </li>
              <li>
                <strong>Academy Orders & Accounts:</strong> full name, email address, optional phone
                number, optional invoicing/company details and course enrollment records required to
                grant access to online video trainings and PDF materials.
              </li>
              <li>
                <strong>Technical & Security Logs:</strong> standard server access metadata (IP
                address, timestamp, browser type) used solely to maintain security and reliability.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">3. Purposes and Legal Basis</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Responding to consultation requests and inquiries (Article 6(1)(b) and 6(1)(f) GDPR).
              </li>
              <li>
                Fulfilling training orders, providing access to digital educational materials and
                managing user accounts (Article 6(1)(b) GDPR).
              </li>
              <li>
                Compliance with accounting, tax and legal obligations (Article 6(1)(c) GDPR).
              </li>
              <li>
                Ensuring website security, preventing unauthorized access and protecting digital
                course materials (Article 6(1)(f) GDPR).
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">4. Cookies and Local Storage</h2>
            <p>
              Our website uses strictly necessary session and authentication cookies (such as
              HTTP-only login tokens for Kami Sensei Academy and administration accounts) as well as
              essential browser storage to ensure proper operation of forms and user interfaces. We
              do not sell your personal data to third parties or run intrusive cross-site
              advertising trackers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">5. Data Recipients & Third-Party Services</h2>
            <p>
              Personal data may be processed by trusted infrastructure and technology providers
              acting on our behalf (including EU-based server hosting, email delivery and internal
              cloud storage tools such as Google Workspace / Google Drive for internal operational
              archiving). Any use of Google APIs adheres strictly to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-wood"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We never sell or transfer Google user data
              to third parties for advertising or unrelated purposes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">6. Data Retention</h2>
            <p>
              We retain personal data only for as long as necessary to fulfil the purpose for which
              it was collected: for the duration of an active Academy account or consultation process,
              and afterwards for the period required by applicable accounting, tax or statutory
              limitation regulations.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">7. Your Rights Under GDPR</h2>
            <p>You have the right to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>access your personal data and receive a copy of it,</li>
              <li>request rectification of inaccurate or incomplete data,</li>
              <li>request erasure of your data (“right to be forgotten”) where applicable,</li>
              <li>request restriction of processing or object to processing,</li>
              <li>receive your data in a portable format,</li>
              <li>withdraw consent at any time without affecting prior lawful processing,</li>
              <li>
                lodge a complaint with the supervisory authority (in Poland: Prezes Urzędu Ochrony
                Danych Osobowych — UODO).
              </li>
            </ul>
            <p>
              To exercise any of these rights, contact us at{" "}
              <a href="mailto:hello@kamisensei.pl" className="underline hover:text-wood">
                hello@kamisensei.pl
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-walnut">8. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time to reflect changes in our
              services or legal requirements. The current version is always available at{" "}
              <strong>/privacy-policy</strong> with the effective date shown at the top of the page.
            </p>
          </section>
        </div>
      </article>
    </main>

    <Footer />
  </div>
);

export default PrivacyPolicy;
