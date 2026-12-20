import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '../../components/ui/index.jsx';

const pages = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This policy explains how Repeato handles information when you browse the site or use its ordering and loyalty features.',
    sections: [
      {
        title: 'Information you provide',
        body: 'Depending on the features you use, this may include your name, email address, phone number, saved delivery addresses, orders, loyalty activity, and messages you send to support. Restaurant partners may also provide business, menu, and contact details.',
      },
      {
        title: 'How information is used',
        body: 'We use information to create and secure accounts, process and display orders, operate rewards and promotions, communicate service updates, support restaurant partners, and maintain the reliability of the service.',
      },
      {
        title: 'Sharing and disclosure',
        body: 'Order details needed to prepare and fulfil an order are shared with the relevant restaurant. Information may also be handled by service providers that operate the application or database, or disclosed when required by law. We do not sell personal information.',
      },
      {
        title: 'Storage, security, and retention',
        body: 'Information is stored for as long as needed to provide the service, meet operational needs, and comply with applicable requirements. We use reasonable safeguards, but no internet service can guarantee absolute security. This development version may use browser-held demo data; production deployments may store account and order data in the application database.',
      },
      {
        title: 'Your choices',
        body: 'Keep your account details accurate and do not share your password. You may request access, correction, or deletion of personal information through the support channel made available by Repeato, subject to legal and operational requirements.',
      },
      {
        title: 'Updates and contact',
        body: 'We may update this policy as the service changes. The latest version will be posted on this page. For privacy questions, contact Repeato through the support channel provided in the application.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    intro: 'These terms describe the basic rules for using Repeato’s ordering, restaurant, and loyalty features.',
    sections: [
      {
        title: 'Accounts',
        body: 'Provide accurate account information, protect your login credentials, and promptly report suspected unauthorized access. You are responsible for activity carried out through your account.',
      },
      {
        title: 'Orders and payments',
        body: 'Review your order, fulfilment method, address, and displayed charges before submitting it. Restaurants are responsible for their menus, availability, preparation, and fulfilment. Payment methods and order status depend on the integrations enabled for the deployment. This demo does not itself confirm an online payment unless a verified payment integration is active.',
      },
      {
        title: 'Rewards and promotions',
        body: 'Reward points, stamps, coupons, and campaigns are subject to their displayed conditions, availability, and expiry. Repeato may correct an error or suspend a promotion where misuse or a technical issue is suspected.',
      },
      {
        title: 'Restaurant partners',
        body: 'Restaurant partners are responsible for keeping business, menu, pricing, allergen, and contact information accurate and for meeting requirements applicable to their business.',
      },
      {
        title: 'Acceptable use',
        body: 'Do not misuse the service, interfere with its security, submit fraudulent orders, or access another person’s account or data without permission. We may restrict access when necessary to protect users or the service.',
      },
      {
        title: 'Availability and changes',
        body: 'Features may change or be temporarily unavailable for maintenance or operational reasons. We may update these terms by posting a revised version here. Continued use after an update means you accept the revised terms.',
      },
      {
        title: 'Questions',
        body: 'For questions about these terms or an order, contact Repeato or the relevant restaurant through the support options provided in the application.',
      },
    ],
  },
};

export default function LegalPage({ type }) {
  const page = pages[type];

  return (
    <div className="app-page-backdrop min-h-screen">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <Logo dark />
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-white">
            <ArrowLeft size={16} />
            Back to Repeato
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <article className="rounded-3xl border border-black/5 bg-white p-6 shadow-card sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{page.title}</h1>
          <p className="mt-4 leading-7 text-muted">{page.intro}</p>

          <div className="mt-6 rounded-2xl bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-800">
            This page is general information for the current Repeato application and should be reviewed for your organization before production use.
          </div>

          <div className="mt-8 space-y-7">
            {page.sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-bold">{section.title}</h2>
                <p className="mt-2 leading-7 text-muted">{section.body}</p>
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
