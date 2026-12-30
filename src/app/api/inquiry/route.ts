import { NextResponse } from "next/server";

const TO_EMAIL = "a1414984822@gmail.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TYPE_LABELS: Record<string, string> = {
  wholesale: "Wholesale Inquiry",
  custom: "Custom Logo Branding",
  bulk: "Bulk Order (1000+)",
  other: "Other",
};

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request format." }, { status: 400 });
  }

  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
  const company = typeof body.company === "string" ? body.company.trim().slice(0, 200) : "";
  const quantity = typeof body.quantity === "string" ? body.quantity.trim().slice(0, 100) : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 5000) : "";
  const type = typeof body.type === "string" ? body.type : "other";

  if (!name || !EMAIL_RE.test(email) || message.length < 5) {
    return NextResponse.json(
      { ok: false, message: "Please provide your name, a valid email address and a short message." },
      { status: 400 }
    );
  }

  const typeLabel = TYPE_LABELS[type] || "General Inquiry";

  const reqOrigin = request.headers.get("origin") || "";
  const fwdHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const fwdProto = request.headers.get("x-forwarded-proto") || "https";
  const fallbackOrigin = fwdHost
    ? `${fwdProto}://${fwdHost}`
    : process.env.NEXT_PUBLIC_SITE_URL || "https://standing-shield.vercel.app";
  const origin =
    reqOrigin.startsWith("https://") || reqOrigin.startsWith("http://")
      ? reqOrigin
      : fallbackOrigin;

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${TO_EMAIL}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: origin,
        Referer: `${origin}/contact`,
      },
      body: JSON.stringify({
        _subject: `Standing Shield B2B — ${typeLabel} — ${name}`,
        _replyto: email,
        _template: "table",
        _captcha: "false",
        Name: name,
        Email: email,
        Company: company || "-",
        "Inquiry Type": typeLabel,
        "Estimated Quantity": quantity || "-",
        Message: message,
      }),
      signal: AbortSignal.timeout(20000),
    });

    const rawText = await res.text().catch(() => "");
    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
    const success = res.ok && (data?.success === true || data?.success === "true");
    if (success) {
      return NextResponse.json({ ok: true });
    }

    const relayMsg = typeof data?.message === "string" ? data.message : "";
    const needsActivation = /activation/i.test(relayMsg);
    return NextResponse.json(
      {
        ok: false,
        code: needsActivation ? "activation_required" : "relay_error",
        message: needsActivation
          ? "Online relay is being activated on this domain. Please use the Send via Email App or Copy Inquiry option below to reach us directly."
          : relayMsg || "Email relay did not accept the message. Please use the email app or copy option below.",
        relayStatus: res.status,
        relayDetail: rawText.slice(0, 220),
      },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Could not reach the email service right now. Please use the email app or copy option below." },
      { status: 502 }
    );
  }
}
