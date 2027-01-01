"use client";

import React, { useState } from "react";
import {
  RotateCcw,
  Save,
  MapPin,
  Clock,
  Share2,
  Palette,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { REFERENCE_COLORS } from "@/lib/seed-data";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  BrandSettingsRecord,
  LaunchMode,
  StoreSettingsRecord,
  WebsiteSectionRecord,
} from "@/types/database";

interface HourRow {
  day: string;
  hours: string;
}

export function SettingsManager({
  initialBrand,
  initialStore,
  initialLocationHeading,
  locationSection,
}: {
  initialBrand: BrandSettingsRecord;
  initialStore: StoreSettingsRecord;
  initialLocationHeading: string;
  locationSection: WebsiteSectionRecord;
}) {
  const configured = isSupabaseConfigured();

  // Brand identity
  const [brandName, setBrandName] = useState(initialBrand.brand_name);
  const [tagline, setTagline] = useState(initialBrand.tagline);
  const [red, setRed] = useState(initialBrand.primary_red);
  const [cream, setCream] = useState(initialBrand.warm_cream);
  const [black, setBlack] = useState(initialBrand.deep_black);

  // Store location & launch status
  const [launchStatus, setLaunchStatus] = useState<LaunchMode>(initialStore.launch_status);
  const [locationHeading, setLocationHeading] = useState(initialLocationHeading);
  const [addressLine, setAddressLine] = useState(initialStore.address_line ?? "");
  const [city, setCity] = useState(initialStore.city ?? "Gurugram");
  const [stateName, setStateName] = useState(initialStore.state ?? "Haryana");
  const [pinCode, setPinCode] = useState(initialStore.pin_code ?? "");
  const [phone, setPhone] = useState(initialStore.phone ?? "");
  const [email, setEmail] = useState(initialStore.email ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initialStore.google_maps_url ?? "");
  const [announcementText, setAnnouncementText] = useState(
    initialStore.announcement_text ?? ""
  );

  // Opening hours rows
  const initialRows: HourRow[] = Object.entries(initialStore.opening_hours ?? {}).map(
    ([day, hours]) => ({ day, hours })
  );
  const [hourRows, setHourRows] = useState<HourRow[]>(
    initialRows.length > 0
      ? initialRows
      : [
          { day: "Mon – Fri", hours: "" },
          { day: "Sat – Sun", hours: "" },
        ]
  );

  // Social media links
  const [instagramUrl, setInstagramUrl] = useState(initialStore.instagram_url ?? "");
  const [facebookUrl, setFacebookUrl] = useState(initialStore.facebook_url ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(initialStore.youtube_url ?? "");

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const showNotice = (type: "ok" | "err", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 6000);
  };

  const addHourRow = () => {
    setHourRows((prev) => [...prev, { day: "", hours: "" }]);
  };

  const updateHourRow = (idx: number, field: "day" | "hours", value: string) => {
    setHourRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeHourRow = (idx: number) => {
    setHourRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const restoreDefaults = () => {
    setRed(REFERENCE_COLORS.red);
    setCream(REFERENCE_COLORS.cream);
    setBlack(REFERENCE_COLORS.black);
    showNotice(
      "ok",
      "Restored exact pixel-sampled reference colors (#D51519 / #FFF9E7 / #000000). Click Save to apply."
    );
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      showNotice(
        "err",
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to persist settings."
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      // Build clean opening hours map (ignore blank rows)
      const openingHoursObj: Record<string, string> = {};
      for (const row of hourRows) {
        const d = row.day.trim();
        const h = row.hours.trim();
        if (d && h) {
          openingHoursObj[d] = h;
        }
      }

      const [brandRes, storeRes, locRes] = await Promise.all([
        supabase
          .from("brand_settings")
          .update({
            brand_name: brandName.trim() || "THE CRAVE CLUB",
            tagline: tagline.trim() || "YOUR CRAVINGS. OUR OBSESSION.",
            primary_red: red,
            warm_cream: cream,
            deep_black: black,
          })
          .eq("singleton_key", "default")
          .select("id"),
        supabase
          .from("store_settings")
          .update({
            cafe_name: brandName.trim() || "THE CRAVE CLUB",
            launch_status: launchStatus,
            address_line: addressLine.trim() || null,
            city: city.trim() || "Gurugram",
            state: stateName.trim() || "Haryana",
            pin_code: pinCode.trim() || null,
            phone: phone.trim() || null,
            email: email.trim() || null,
            google_maps_url: googleMapsUrl.trim() || null,
            opening_hours: openingHoursObj,
            announcement_text: announcementText.trim() || null,
            instagram_url: instagramUrl.trim() || null,
            facebook_url: facebookUrl.trim() || null,
            youtube_url: youtubeUrl.trim() || null,
          })
          .eq("singleton_key", "default")
          .select("id"),
        supabase
          .from("website_sections")
          .update({
            published_content: {
              ...locationSection.published_content,
              heading:
                locationHeading.trim() ||
                (launchStatus === "live"
                  ? `VISIT US IN ${(city.trim() || "GURUGRAM").toUpperCase()}.`
                  : `COMING SOON TO ${(city.trim() || "GURUGRAM").toUpperCase()}.`),
            },
            draft_content: {
              ...locationSection.draft_content,
              heading:
                locationHeading.trim() ||
                (launchStatus === "live"
                  ? `VISIT US IN ${(city.trim() || "GURUGRAM").toUpperCase()}.`
                  : `COMING SOON TO ${(city.trim() || "GURUGRAM").toUpperCase()}.`),
            },
            published_at: new Date().toISOString(),
          })
          .eq("id", locationSection.id)
          .select("id"),
      ]);

      const firstErr = brandRes.error || storeRes.error || locRes.error;
      if (firstErr) {
        showNotice("err", `Could not save settings: ${firstErr.message}`);
        return;
      }

      if (
        !storeRes.data?.length ||
        !brandRes.data?.length ||
        !locRes.data?.length
      ) {
        showNotice(
          "err",
          "Permission denied (0 rows updated). Make sure your signed-in account has the 'owner' role in public.user_roles in Supabase."
        );
        return;
      }

      showNotice(
        "ok",
        "All store location, opening hours, social links & brand settings saved live to Supabase!"
      );
    } catch (err) {
      showNotice(
        "err",
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6 max-w-4xl pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">BRAND, STORE & SOCIAL SETTINGS</h1>
          <p className="text-sm text-[#000000]/70">
            Update your café address, launch status, opening hours, footer social links & brand palette.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] hover:bg-[#000000] px-6 py-3 rounded-xl text-sm tracking-wide cursor-pointer transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? "SAVING..." : "SAVE ALL SETTINGS"}
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border-2 text-xs font-bold flex items-center gap-2 ${
            notice.type === "ok"
              ? "bg-green-50 border-green-700 text-green-900"
              : "bg-[#D51519] border-[#000000] text-[#FFF9E7]"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      {/* 1. LOCATION & LAUNCH STATUS */}
      <section className="bg-white rounded-2xl border-2 border-[#000000] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b-2 border-[#000000]/10 pb-3">
          <MapPin className="w-5 h-5 text-[#D51519]" />
          <h2 className="font-display text-2xl">LOCATION & LAUNCH STATUS</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Launch Mode</span>
            <select
              value={launchStatus}
              onChange={(e) => setLaunchStatus(e.target.value as LaunchMode)}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm font-semibold"
            >
              <option value="pre_launch">Pre-Launch (Coming Soon)</option>
              <option value="live">Live (Now Open)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Find Us Heading</span>
            <input
              type="text"
              value={locationHeading}
              onChange={(e) => setLocationHeading(e.target.value)}
              placeholder="e.g. VISIT US IN GURUGRAM."
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-extrabold uppercase">Full Street Address</span>
          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="e.g. Shop 12, CyberHub / Sector 29 Market"
            className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
          />
          <span className="text-[11px] text-[#000000]/55 block">
            Replaces &ldquo;Exact café address will be announced right before launch.&rdquo; and updates the footer CONNECT section.
          </span>
        </label>

        <div className="grid sm:grid-cols-3 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">City</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">State</span>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">PIN Code</span>
            <input
              type="text"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="122001"
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Phone Number</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Email Address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@thecraveclub.in"
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-extrabold uppercase">Google Maps Directions URL</span>
          <input
            type="url"
            value={googleMapsUrl}
            onChange={(e) => setGoogleMapsUrl(e.target.value)}
            placeholder="https://maps.google.com/..."
            className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-extrabold uppercase">Top Hero Announcement Text</span>
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="NOW OPEN IN GURUGRAM — BIG BITES. BOLD FLAVOURS."
            className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
          />
        </label>
      </section>

      {/* 2. OPENING HOURS */}
      <section className="bg-white rounded-2xl border-2 border-[#000000] p-6 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[#000000]/10 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#D51519]" />
            <h2 className="font-display text-2xl">OPENING HOURS</h2>
          </div>
          <button
            type="button"
            onClick={addHourRow}
            className="inline-flex items-center gap-1 text-xs font-extrabold uppercase bg-[#000000] text-[#FFF9E7] px-3 py-1.5 rounded-lg hover:bg-[#D51519] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>

        <p className="text-xs text-[#000000]/65">
          Leave blank to show &ldquo;Opening hours to be confirmed soon.&rdquo; Fill in rows like{" "}
          <strong>Mon – Fri</strong> and <strong>11:00 AM – 11:00 PM</strong>.
        </p>

        <div className="space-y-2.5">
          {hourRows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 min-[540px]:flex">
              <input
                type="text"
                value={row.day}
                onChange={(e) => updateHourRow(idx, "day", e.target.value)}
                placeholder="Day (e.g. Mon – Fri)"
                className="min-w-0 flex-1 px-3 py-2 rounded-xl border-2 border-[#000000] bg-white text-sm"
              />
              <input
                type="text"
                value={row.hours}
                onChange={(e) => updateHourRow(idx, "hours", e.target.value)}
                placeholder="Hours (e.g. 11:00 AM – 11:00 PM)"
                className="min-w-0 flex-1 px-3 py-2 rounded-xl border-2 border-[#000000] bg-white text-sm"
              />
              <button
                type="button"
                onClick={() => removeHourRow(idx)}
                className="col-start-2 row-start-1 row-span-2 shrink-0 p-2 rounded-lg hover:bg-red-100 text-[#D51519] cursor-pointer"
                aria-label="Remove hours row"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. SOCIAL MEDIA LINKS (Footer CONNECT section) */}
      <section className="bg-white rounded-2xl border-2 border-[#000000] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b-2 border-[#000000]/10 pb-3">
          <Share2 className="w-5 h-5 text-[#D51519]" />
          <h2 className="font-display text-2xl">SOCIAL MEDIA LINKS (FOOTER CONNECT)</h2>
        </div>

        <p className="text-xs text-[#000000]/65">
          Any URL you add here appears automatically as a clickable button under <strong>CONNECT</strong> in the website footer.
        </p>

        <div className="grid sm:grid-cols-3 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Instagram URL</span>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Facebook URL</span>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">YouTube URL</span>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/@..."
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
        </div>
      </section>

      {/* 4. BRAND IDENTITY & COLORS */}
      <section className="bg-white rounded-2xl border-2 border-[#000000] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b-2 border-[#000000]/10 pb-3">
          <Palette className="w-5 h-5 text-[#D51519]" />
          <h2 className="font-display text-2xl">BRAND IDENTITY & COLORS</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Brand Name</span>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-extrabold uppercase">Official Tagline</span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-extrabold uppercase">Primary Red</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={red}
                onChange={(e) => setRed(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border"
              />
              <span className="font-mono text-xs font-bold">{red}</span>
            </div>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-extrabold uppercase">Warm Cream</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cream}
                onChange={(e) => setCream(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border"
              />
              <span className="font-mono text-xs font-bold">{cream}</span>
            </div>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-extrabold uppercase">Deep Black</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={black}
                onChange={(e) => setBlack(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border"
              />
              <span className="font-mono text-xs font-bold">{black}</span>
            </div>
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t">
          <button
            type="submit"
            disabled={saving}
            className="font-display inline-flex items-center gap-1.5 bg-[#D51519] text-[#FFF9E7] px-5 py-2.5 rounded-xl text-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "SAVING..." : "SAVE ALL SETTINGS"}
          </button>
          <button
            type="button"
            onClick={restoreDefaults}
            className="inline-flex items-center gap-1.5 border-2 border-[#000000] px-4 py-2 rounded-xl text-xs font-extrabold uppercase cursor-pointer hover:bg-[#FFF9E7]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restore Original Brand Settings
          </button>
        </div>
      </section>
    </form>
  );
}
