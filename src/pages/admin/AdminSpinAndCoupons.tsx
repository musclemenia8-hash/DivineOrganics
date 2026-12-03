import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteCoupon, fetchCoupons, saveCoupon, saveSiteSetting } from '../../lib/storeService';
import { sanitizeSku } from '../../lib/validation';
import { Coupon, SpinWinSettings } from '../../types';

export const AdminSpinAndCoupons: React.FC = () => {
  const { spinWin, refreshData, showToast } = useStore();
  const [draft, setDraft] = useState<SpinWinSettings>(() => JSON.parse(JSON.stringify(spinWin)));
  const [savingSpin, setSavingSpin] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [newCode, setNewCode] = useState('');
  const [newPercent, setNewPercent] = useState(3);
  const [newMinOrder, setNewMinOrder] = useState(500);

  const loadCoupons = async () => {
    try {
      const list = await fetchCoupons();
      setCoupons(list);
    } catch {
      setCoupons([]);
    }
  };

  useEffect(() => {
    void loadCoupons();
  }, []);

  const handleSaveSpin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSpin(true);
    try {
      await saveSiteSetting<SpinWinSettings>('spinWin', draft);
      await refreshData(true);
      showToast('Spin & Win configuration saved — backend engine now uses updated probabilities');
    } catch {
      showToast('Failed to save Spin & Win settings.', 'error');
    } finally {
      setSavingSpin(false);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeSku(newCode);
    if (clean.length < 4) return;
    try {
      await saveCoupon(
        {
          id: `cpn-${clean.toLowerCase()}`,
          code: clean,
          discountPercent: Math.max(1, Math.min(10, Number(newPercent) || 2)),
          minOrderAmount: Math.max(0, Number(newMinOrder) || 0),
          maxUses: 100,
          usedCount: 0,
          active: true,
        },
        true
      );
      setNewCode('');
      await loadCoupons();
      showToast(`Coupon ${clean} saved`);
    } catch {
      showToast('Failed to save coupon.', 'error');
    }
  };

  const totalProbability = draft.rewards.reduce((sum, r) => sum + (Number(r.probability) || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">
          Spin &amp; Win &amp; Coupon Controls
        </h1>
        <p className="mt-1 text-sm text-[#263D2B]/75">
          Configure modest courtesy rewards and probabilities. Our Express backend reads this Firestore setting directly when drawing verified rewards.
        </p>
      </div>

      {/* Spin & Win Settings */}
      <form
        onSubmit={handleSaveSpin}
        className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263D2B]/15 pb-4">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#263D2B]">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
            />
            <span>Enable Spin &amp; Win Feature</span>
          </label>
          <span className="text-xs text-[#A66A3F] font-medium tabular-nums">
            Total Weight: {totalProbability}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Wheel Heading</label>
            <input
              type="text"
              value={draft.heading}
              onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">
              Coupon Validity (Days)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={draft.validityDays}
              onChange={(e) => setDraft({ ...draft, validityDays: Number(e.target.value) || 7 })}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#263D2B] mb-1">Subheading</label>
            <input
              type="text"
              value={draft.subheading}
              onChange={(e) => setDraft({ ...draft, subheading: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg text-[#263D2B]">Wheel Segments (Max 10% cap)</h2>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  rewards: [
                    ...draft.rewards,
                    {
                      id: `r-${Date.now()}`,
                      label: 'No Prize',
                      discountPercent: 0,
                      probability: 10,
                      minOrderAmount: 0,
                    },
                  ],
                })
              }
              className="px-3 py-1.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              + Add Segment
            </button>
          </div>

          {draft.rewards.map((r, idx) => (
            <div
              key={r.id}
              className="p-3 rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end"
            >
              <div>
                <label className="block text-[11px] text-[#263D2B]/80 mb-1">Label</label>
                <input
                  type="text"
                  value={r.label}
                  onChange={(e) => {
                    const next = [...draft.rewards];
                    next[idx] = { ...r, label: e.target.value };
                    setDraft({ ...draft, rewards: next });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#263D2B]/80 mb-1">Discount %</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={r.discountPercent}
                  onChange={(e) => {
                    const next = [...draft.rewards];
                    next[idx] = { ...r, discountPercent: Math.min(10, Number(e.target.value) || 0) };
                    setDraft({ ...draft, rewards: next });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#263D2B]/80 mb-1">Weight %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={r.probability}
                  onChange={(e) => {
                    const next = [...draft.rewards];
                    next[idx] = { ...r, probability: Number(e.target.value) || 0 };
                    setDraft({ ...draft, rewards: next });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#263D2B]/80 mb-1">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={r.minOrderAmount}
                  onChange={(e) => {
                    const next = [...draft.rewards];
                    next[idx] = { ...r, minOrderAmount: Number(e.target.value) || 0 };
                    setDraft({ ...draft, rewards: next });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div className="flex justify-end pb-1">
                {draft.rewards.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        rewards: draft.rewards.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-xs text-[#A66A3F] hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSpin}
            className="px-5 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#8C5630]"
          >
            <Save className="w-4 h-4" />
            <span>{savingSpin ? 'Saving...' : 'Save Spin & Win Rules'}</span>
          </button>
        </div>
      </form>

      {/* Firestore Managed Coupons */}
      <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg text-[#263D2B]">Managed Coupon Registry</h2>
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={newCode}
            onChange={(e) => setNewCode(sanitizeSku(e.target.value))}
            placeholder="CODE (e.g. KASHMIR3)"
            className="px-3 py-2 text-xs font-mono uppercase rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
          />
          <input
            type="number"
            min={1}
            max={10}
            value={newPercent}
            onChange={(e) => setNewPercent(Number(e.target.value) || 2)}
            placeholder="Discount %"
            className="px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
          />
          <input
            type="number"
            min={0}
            value={newMinOrder}
            onChange={(e) => setNewMinOrder(Number(e.target.value) || 0)}
            placeholder="Min Order (₹)"
            className="px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#8C5630]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Coupon</span>
          </button>
        </form>

        {coupons.length > 0 && (
          <div className="divide-y divide-[#263D2B]/15 text-xs sm:text-sm">
            {coupons.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-mono font-semibold text-[#263D2B]">{c.code}</span>
                  <span className="ml-3 text-[#263D2B]/75">
                    {c.discountPercent}% off · Min ₹{c.minOrderAmount || 0}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCoupon(c.id);
                    await loadCoupons();
                    showToast(`Deleted coupon ${c.code}`);
                  }}
                  className="p-1.5 text-[#A66A3F] hover:bg-[#F5E3D8] rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
