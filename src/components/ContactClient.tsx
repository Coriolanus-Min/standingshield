"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, MapPin, Phone, Send, Check, MessageSquare, Building2, Package } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Locations from "./Locations";

const inquiryTypes = [
  { id: "wholesale", label: "Wholesale Inquiry", icon: Building2 },
  { id: "custom", label: "Custom Logo Branding", icon: MessageSquare },
  { id: "bulk", label: "Bulk Order (1000+)", icon: Package },
  { id: "other", label: "Other", icon: Mail },
];

export default function ContactClient() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [copied, setCopied] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    type: "wholesale",
    quantity: "",
    message: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const buildInquiryText = () => {
    const typeLabel = inquiryTypes.find((t) => t.id === form.type)?.label || form.type;
    return [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      `Company: ${form.company || "-"}`,
      `Inquiry Type: ${typeLabel}`,
      `Estimated Quantity: ${form.quantity || "-"}`,
      "",
      form.message,
    ].join("\n");
  };

  const buildMailto = () =>
    `mailto:a1414984822@gmail.com?subject=${encodeURIComponent(
      `Standing Shield B2B Inquiry — ${form.company || form.name}`
    )}&body=${encodeURIComponent(buildInquiryText())}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildInquiryText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSubmitError("Copy failed — please select and copy your message manually.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (honeypot.trim()) {
      setSubmitted(true);
      return;
    }
    setSubmitting(true);
    setSubmitError("");

    // Native HTML form POST into a fresh hidden iframe: avoids CORS preflight and FormSubmit's /ajax/ endpoint,
    // with a hard 14s timeout so a slow relay can never leave the button stuck on "Sending...".
    const typeLabel = inquiryTypes.find((t) => t.id === form.type)?.label || form.type;
    const frameName = `fs_frame_${Date.now()}`;
    const iframe = document.createElement("iframe");
    iframe.name = frameName;
    iframe.title = "Inquiry submission";
    iframe.style.display = "none";
    document.body.appendChild(iframe);

    const formEl = document.createElement("form");
    formEl.method = "POST";
    formEl.action = "https://formsubmit.co/a1414984822@gmail.com";
    formEl.target = frameName;
    formEl.style.display = "none";

    const fields: Record<string, string> = {
      _subject: `Standing Shield B2B — ${typeLabel} — ${form.name.trim().slice(0, 120)}`,
      _replyto: form.email.trim(),
      _template: "table",
      _captcha: "false",
      Name: form.name.trim().slice(0, 120),
      Email: form.email.trim(),
      Company: form.company.trim().slice(0, 200) || "-",
      "Inquiry Type": typeLabel,
      "Estimated Quantity": form.quantity.trim().slice(0, 100) || "-",
      Message: form.message.trim().slice(0, 5000),
    };
    for (const [k, v] of Object.entries(fields)) {
      const inp = document.createElement("input");
      inp.type = "hidden";
      inp.name = k;
      inp.value = v;
      formEl.appendChild(inp);
    }
    document.body.appendChild(formEl);

    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      iframe.removeEventListener("load", onLoad);
      setTimeout(() => {
        try {
          iframe.remove();
          formEl.remove();
        } catch {
          // ignore cleanup race
        }
      }, 500);
    };
    const onLoad = () => {
      if (settled) return;
      settled = true;
      cleanup();
      setSubmitting(false);
      setSubmitted(true);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      setSubmitting(false);
      setSubmitError(
        "Online delivery is taking longer than expected right now. To make sure your inquiry reaches us immediately, click 'Send via Email App' below (your message is pre-filled)."
      );
    }, 14000);

    iframe.addEventListener("load", onLoad);
    formEl.submit();
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <div className="pt-28 pb-8 px-6 md:px-12 max-w-7xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors text-sm mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Left: Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-orange-500 tracking-widest uppercase text-sm font-semibold mb-3">
              Get In Touch
            </p>
            <h1 className="text-4xl md:text-5xl font-serif text-white mb-6">
              Let&apos;s Build Together
            </h1>
            <p className="text-gray-400 leading-relaxed mb-6 max-w-md">
              Whether you are looking for wholesale pricing, custom logo printing or laser engraving,
              or a bulk order partnership, our B2B team is ready to shield your business.
            </p>

            <div className="rounded-2xl border border-orange-500/20 bg-orange-500/[0.06] p-5 mb-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-orange-400 mb-3">
                Two Bases · One Standard
              </p>
              <ul className="space-y-3 text-sm text-gray-300">
                <li className="flex gap-3">
                  <span className="text-orange-500 font-mono text-xs mt-0.5 flex-shrink-0">01</span>
                  <span>
                    <span className="text-white font-medium">Global Sourcing HQ — Yiwu.</span>{" "}
                    Product development, laser-engraving atelier and wholesale showroom inside the
                    world&apos;s largest small-commodity trade hub.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-500 font-mono text-xs mt-0.5 flex-shrink-0">02</span>
                  <span>
                    <span className="text-white font-medium">SEA Fulfillment Center — Bangkok.</span>{" "}
                    Bonded free-trade warehousing for fast, duty-optimized dispatch across
                    Southeast Asia and beyond.
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium mb-1">Email</h3>
                  <a
                    href="mailto:a1414984822@gmail.com"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    a1414984822@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium mb-1">Phone</h3>
                  <div className="space-y-1 text-gray-400">
                    <a
                      href="tel:+8615320012861"
                      className="block hover:text-white transition-colors"
                    >
                      China: +86 15320012861
                    </a>
                    <a
                      href="tel:+66827936884"
                      className="block hover:text-white transition-colors"
                    >
                      Thailand: +66 827936884
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium mb-1">Our Bases</h3>
                  <div className="text-gray-400 space-y-2">
                    <p className="font-medium text-white">Global Sourcing HQ — China</p>
                    <p>Yiwu International Trade City, Zone 6, B168, Yiwu, Zhejiang, China</p>
                    <p className="font-medium text-white mt-3">SEA Fulfillment Center — Thailand</p>
                    <p>Bangkok Free Trade Zone 7, Bang Phli Yai, Bang Phli District, Samut Prakan 10540, Thailand</p>
                  </div>
                  <a
                    href="#locations"
                    className="inline-flex items-center gap-1.5 text-orange-500 hover:text-orange-400 transition-colors text-sm mt-3"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    View on map
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {submitted ? (
              <div className="bg-white/[0.02] rounded-2xl border border-white/5 p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                  <Check className="w-8 h-8 text-green-500" />
                </div>
                <h2 className="text-2xl font-serif text-white mb-3">
                  Message Sent
                </h2>
                <p className="text-gray-400 mb-8">
                  Thank you for reaching out. Our B2B team will reply to {form.email} within 1–2 business days.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setForm({
                      name: "",
                      email: "",
                      company: "",
                      type: "wholesale",
                      quantity: "",
                      message: "",
                    });
                  }}
                  className="px-6 py-3 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors text-sm"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white/[0.02] rounded-2xl border border-white/5 p-8 md:p-10 space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={form.name}
                      onChange={handleChange}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-colors"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={form.email}
                      onChange={handleChange}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-colors"
                      placeholder="john@company.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Company
                    </label>
                    <input
                      type="text"
                      name="company"
                      value={form.company}
                      onChange={handleChange}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-colors"
                      placeholder="Acme Inc."
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Estimated Quantity
                    </label>
                    <input
                      type="text"
                      name="quantity"
                      value={form.quantity}
                      onChange={handleChange}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-colors"
                      placeholder="e.g. 500 units"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-3">
                    Inquiry Type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {inquiryTypes.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, type: type.id }))
                        }
                        className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm transition-all ${
                          form.type === type.id
                            ? "border-orange-500 bg-orange-500/10 text-white"
                            : "border-white/10 text-gray-400 hover:border-white/20"
                        }`}
                      >
                        <type.icon className="w-4 h-4 flex-shrink-0" />
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Message *
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 transition-colors resize-none"
                    placeholder="Tell us about your project, timeline, and any specific requirements..."
                  />
                </div>

                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                {submitError && (
                  <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4 text-sm text-gray-200">
                    <p className="mb-3">{submitError}</p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={buildMailto()}
                        className="px-4 py-2 rounded-lg bg-orange-500 text-black font-medium text-xs hover:bg-orange-400 transition-colors"
                      >
                        Send via Email App
                      </a>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="px-4 py-2 rounded-lg border border-white/20 text-white text-xs hover:bg-white/10 transition-colors"
                      >
                        {copied ? "Copied" : "Copy Inquiry"}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "Sending..." : "Send Inquiry"}
                </button>

                <p className="text-xs text-gray-400 text-center">
                  Delivered directly to a1414984822@gmail.com · Your information is never shared.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
                  <span className="text-gray-500">Prefer email directly?</span>
                  <a
                    href={buildMailto()}
                    className="text-orange-400 hover:text-orange-300 font-medium underline underline-offset-4 transition-colors"
                  >
                    Send via Email App
                  </a>
                  <span className="text-gray-600">·</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="text-gray-300 hover:text-white font-medium underline underline-offset-4 transition-colors"
                  >
                    {copied ? "Copied!" : "Copy Inquiry"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>

      <Locations />

      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
