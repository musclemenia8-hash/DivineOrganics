import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Facebook, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizeWhatsAppDigits } from '../lib/whatsapp';

interface PolicyDocPageProps {
  title: string;
  subtitle: string;
  policyKey: 'aboutUs' | 'privacyPolicy' | 'shippingPolicy' | 'returnsRefundPolicy' | 'termsAndConditions';
}

export const PolicyDocPage: React.FC<PolicyDocPageProps> = ({ title, subtitle, policyKey }) => {
  const { policies } = useStore();

  useEffect(() => {
    document.title = `${title} | DIVINE ORGANICS`;
    window.scrollTo({ top: 0 });
  }, [title]);

  const content = policies[policyKey] || '';

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8] py-9 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[#A66A3F] mb-3">
          <Link to="/" className="hover:underline">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#263D2B] font-medium">{title}</span>
        </nav>

        <article className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-6 sm:p-10">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#263D2B]">{title}</h1>
          <p className="mt-2 text-sm text-[#A66A3F] font-medium">{subtitle}</p>
          <div className="mt-6 pt-6 border-t border-[#263D2B]/15 text-sm sm:text-[15px] text-[#263D2B] leading-relaxed whitespace-pre-line">
            {content}
          </div>
        </article>
      </div>
    </main>
  );
};

export const FaqPage: React.FC = () => {
  const { policies } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    document.title = 'FAQs | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8] py-9 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[#A66A3F] mb-3">
          <Link to="/" className="hover:underline">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#263D2B] font-medium">FAQs</span>
        </nav>

        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#263D2B]">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-[#263D2B]/75">
          Answers on ordering, Pan India delivery, WhatsApp checkout, and custom gifting.
        </p>

        <div className="mt-7 space-y-3">
          {policies.faqs.map((faq, idx) => {
            const open = openIdx === idx;
            return (
              <div
                key={idx}
                className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-serif text-base sm:text-lg text-[#F5E3D8]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A66A3F] shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-5 pt-2 text-sm text-[#F5E3D8]/85 leading-relaxed border-t border-[#F5E3D8]/15">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
};

export const ContactPage: React.FC = () => {
  const { storefront } = useStore();
  const waHref = `https://wa.me/${normalizeWhatsAppDigits(
    storefront.whatsappNumber
  )}?text=${encodeURIComponent('Hello DIVINE ORGANICS, I would like to inquire about your products.')}`;

  useEffect(() => {
    document.title = 'Contact Us | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8] py-9 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[#A66A3F] mb-3">
          <Link to="/" className="hover:underline">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#263D2B] font-medium">Contact Us</span>
        </nav>

        <div className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-6 sm:p-10 space-y-8 shadow-md">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5E3D8]">
              Connect with DIVINE ORGANICS
            </h1>
            <p className="mt-2 text-sm text-[#F5E3D8]/80 max-w-xl leading-relaxed">
              Reach out directly for retail orders, seasonal harvest enquiries, bulk gifting, or wedding &amp; festive hampers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href={`tel:${storefront.businessMobile.replace(/\s+/g, '')}`}
              className="p-5 rounded-xl bg-[#1D3021] border border-[#F5E3D8]/15 hover:border-[#A66A3F] transition-colors flex items-start gap-3.5"
            >
              <Phone className="w-5 h-5 text-[#A66A3F] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#F5E3D8]/70">Mobile &amp; WhatsApp</p>
                <p className="mt-0.5 font-medium text-[#F5E3D8]">{storefront.businessMobile}</p>
              </div>
            </a>

            <a
              href={`mailto:${storefront.businessEmail}`}
              className="p-5 rounded-xl bg-[#1D3021] border border-[#F5E3D8]/15 hover:border-[#A66A3F] transition-colors flex items-start gap-3.5"
            >
              <Mail className="w-5 h-5 text-[#A66A3F] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#F5E3D8]/70">Business Email</p>
                <p className="mt-0.5 font-medium text-[#F5E3D8] break-all">
                  {storefront.businessEmail}
                </p>
              </div>
            </a>

            <a
              href={storefront.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-5 rounded-xl bg-[#1D3021] border border-[#F5E3D8]/15 hover:border-[#A66A3F] transition-colors flex items-start gap-3.5"
            >
              <Instagram className="w-5 h-5 text-[#A66A3F] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#F5E3D8]/70">Instagram</p>
                <p className="mt-0.5 font-medium text-[#F5E3D8]">{storefront.instagramHandle}</p>
              </div>
            </a>

            <a
              href={storefront.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-5 rounded-xl bg-[#1D3021] border border-[#F5E3D8]/15 hover:border-[#A66A3F] transition-colors flex items-start gap-3.5"
            >
              <Facebook className="w-5 h-5 text-[#A66A3F] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#F5E3D8]/70">Facebook</p>
                <p className="mt-0.5 font-medium text-[#F5E3D8]">Divine Organics Official Page</p>
              </div>
            </a>
          </div>

          <div className="pt-2">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat Directly on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
};
