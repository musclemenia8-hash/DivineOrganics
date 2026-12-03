import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { saveSiteSetting } from '../../lib/storeService';
import { PoliciesSettings, StorefrontSettings } from '../../types';

export const AdminSettings: React.FC = () => {
  const { storefront, policies, refreshData, showToast } = useStore();
  const [sf, setSf] = useState<StorefrontSettings>({ ...storefront });
  const [messagesText, setMessagesText] = useState(
    (storefront.announcementMessages || []).join('\n')
  );
  const [pol, setPol] = useState<PoliciesSettings>({
    ...policies,
    faqs: policies.faqs.map((f) => ({ ...f })),
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedStorefront: StorefrontSettings = {
        ...sf,
        announcementMessages: messagesText
          .split('\n')
          .map((m) => m.trim())
          .filter(Boolean),
      };
      await Promise.all([
        saveSiteSetting<StorefrontSettings>('storefront', updatedStorefront),
        saveSiteSetting<PoliciesSettings>('policies', pol),
      ]);
      await refreshData(true);
      showToast('Website settings & policies updated live');
    } catch {
      showToast('Failed to save settings to Firestore.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Website Settings</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Edit business contact details, social links, announcement marquee, homepage copy, and policy pages.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#8C5630] disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {/* Business Contact & Social */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg text-[#263D2B]">Business Contact &amp; Social Links</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Business Mobile</label>
            <input
              type="text"
              value={sf.businessMobile}
              onChange={(e) => setSf({ ...sf, businessMobile: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">WhatsApp Order Number</label>
            <input
              type="text"
              value={sf.whatsappNumber}
              onChange={(e) => setSf({ ...sf, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Business Email</label>
            <input
              type="email"
              value={sf.businessEmail}
              onChange={(e) => setSf({ ...sf, businessEmail: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Instagram Handle</label>
            <input
              type="text"
              value={sf.instagramHandle}
              onChange={(e) => setSf({ ...sf, instagramHandle: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Instagram URL</label>
            <input
              type="url"
              value={sf.instagramUrl}
              onChange={(e) => setSf({ ...sf, instagramUrl: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Facebook URL</label>
            <input
              type="url"
              value={sf.facebookUrl}
              onChange={(e) => setSf({ ...sf, facebookUrl: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">YouTube URL (Optional)</label>
            <input
              type="url"
              value={sf.youtubeUrl}
              onChange={(e) => setSf({ ...sf, youtubeUrl: e.target.value })}
              placeholder="Leave blank to hide YouTube icon"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
        </div>
      </section>

      {/* Top Announcement Strip */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg text-[#263D2B]">Top Announcement Marquee Strip</h2>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#263D2B]">
            <input
              type="checkbox"
              checked={sf.announcementEnabled}
              onChange={(e) => setSf({ ...sf, announcementEnabled: e.target.checked })}
            />
            <span>Show Announcement Strip</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#263D2B] mb-1">
            Messages (one per line)
          </label>
          <textarea
            rows={4}
            value={messagesText}
            onChange={(e) => setMessagesText(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Background Color</label>
            <input
              type="color"
              value={sf.announcementBg}
              onChange={(e) => setSf({ ...sf, announcementBg: e.target.value })}
              className="h-9 w-24 rounded border border-[#263D2B]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Text Color</label>
            <input
              type="color"
              value={sf.announcementText}
              onChange={(e) => setSf({ ...sf, announcementText: e.target.value })}
              className="h-9 w-24 rounded border border-[#263D2B]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">
              Loop Duration (seconds)
            </label>
            <input
              type="number"
              min={12}
              max={90}
              value={sf.announcementSpeedSec}
              onChange={(e) =>
                setSf({ ...sf, announcementSpeedSec: Number(e.target.value) || 34 })
              }
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
        </div>
      </section>

      {/* Homepage Editorial Copy */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg text-[#263D2B]">Homepage Copy</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Hero Heading</label>
            <input
              type="text"
              value={sf.heroHeading}
              onChange={(e) => setSf({ ...sf, heroHeading: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Kashmir Collage Heading</label>
            <input
              type="text"
              value={sf.collageHeading}
              onChange={(e) => setSf({ ...sf, collageHeading: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Hero Short Description</label>
            <textarea
              rows={2}
              value={sf.heroDescription}
              onChange={(e) => setSf({ ...sf, heroDescription: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Collage Short Description</label>
            <textarea
              rows={2}
              value={sf.collageDescription}
              onChange={(e) => setSf({ ...sf, collageDescription: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
        </div>
      </section>

      {/* Policies & About Us */}
      <section className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg text-[#263D2B]">Policies &amp; Store Information Pages</h2>
        {(
          [
            ['aboutUs', 'About Us'],
            ['privacyPolicy', 'Privacy Policy'],
            ['shippingPolicy', 'Shipping Policy'],
            ['returnsRefundPolicy', 'Returns & Refund Policy'],
            ['termsAndConditions', 'Terms & Conditions'],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">{label}</label>
            <textarea
              rows={4}
              value={pol[key]}
              onChange={(e) => setPol({ ...pol, [key]: e.target.value })}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
        ))}
      </section>
    </form>
  );
};
