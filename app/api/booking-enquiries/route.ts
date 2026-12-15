import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const NOTIFICATION_EMAIL = "Llwydkim@gmail.com";

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Booking API configuration error: missing Supabase URL or SUPABASE_SERVICE_ROLE_KEY.");
      return NextResponse.json(
        { error: "Booking service is not configured." },
        { status: 500 },
      );
    }

    const body = await request.json();
    const contact_name = cleanText(body?.contact_name, 120);
    const email = cleanText(body?.email, 254).toLowerCase();
    const phone = cleanText(body?.phone, 40);
    const event_type = cleanText(body?.event_type, 100);
    const message = cleanText(body?.message, 5000);

    if (!contact_name || !email || !event_type || !message) {
      return NextResponse.json(
        { error: "Please complete all required booking fields." },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: enquiry, error: insertError } = await supabase
      .from("booking_enquiries")
      .insert({
        contact_name,
        email,
        phone: phone || null,
        event_type,
        message,
        status: "new",
      })
      .select("id")
      .single();

    if (insertError || !enquiry) {
      console.error("Booking enquiry save failed:", insertError);
      return NextResponse.json(
        { error: "We couldn't save your enquiry. Please try again shortly." },
        { status: 500 },
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL || "Kimnation <onboarding@resend.dev>";
    let emailSent = false;

    if (!apiKey) {
      console.error("Booking enquiry saved, but email notification was skipped: RESEND_API_KEY is not configured.");
    } else {
      const emailHtml = `
        <h2>New Kimnation booking enquiry</h2>
        <p><strong>Name:</strong> ${escapeHtml(contact_name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(phone || "Not provided")}</p>
        <p><strong>Event type:</strong> ${escapeHtml(event_type)}</p>
        <p><strong>Details:</strong></p>
        <p>${escapeHtml(message).replaceAll("\n", "<br />")}</p>
        <hr />
        <p>Enquiry reference: ${escapeHtml(String(enquiry.id))}</p>
      `;

      try {
        const resendResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [NOTIFICATION_EMAIL],
            reply_to: email,
            subject: `New Kimnation booking enquiry — ${contact_name}`,
            html: emailHtml,
          }),
          cache: "no-store",
        });

        if (!resendResponse.ok) {
          const errorBody = await resendResponse.text();
          console.error("RESEND_BOOKING_NOTIFICATION_FAILED", {
            status: resendResponse.status,
            response: errorBody,
            senderConfigured: Boolean(process.env.RESEND_FROM_EMAIL),
          });
        } else {
          emailSent = true;
          console.info("RESEND_BOOKING_NOTIFICATION_SENT", {
            enquiryId: enquiry.id,
          });
        }
      } catch (emailError) {
        console.error("RESEND_BOOKING_NOTIFICATION_REQUEST_FAILED", emailError);
      }
    }

    return NextResponse.json({
      success: true,
      emailSent,
      enquiryId: enquiry.id,
    });
  } catch (error) {
    console.error("Booking enquiry API error:", error);
    return NextResponse.json(
      { error: "Unable to process the booking enquiry. Please try again." },
      { status: 500 },
    );
  }
}
