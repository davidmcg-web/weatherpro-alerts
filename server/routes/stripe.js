import express from "express";
import { Router } from "express";
import { supabase, stripe } from "../index.js";

export const stripeRouter = Router();

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

stripeRouter.post("/webhook", async (req, res) => {
  if (!stripe || !WEBHOOK_SECRET) {
    return res.status(500).json({ error: "Stripe not configured" });
  }

  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object;
      const customerId = sub.customer;
      const cust = await stripe.customers.retrieve(customerId);
      let userId = cust?.metadata?.user_id;
      if (!userId && cust?.email) {
        const { data } = await supabase.auth.admin.listUsers();
        const u = data?.users?.find((x) => x.email === cust.email);
        if (u) userId = u.id;
      }
      if (!userId) break;

      const status = sub.status;
      const plan = sub.items?.data?.[0]?.price?.lookup_key === "pro" ? "pro" : "free";
      const smsEnabled = sub.items?.data?.some((i) => i.price?.lookup_key === "sms");

      await supabase.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_subscription_id: sub.id,
          stripe_customer_id: customerId,
          status,
          plan: status === "active" || status === "trialing" ? plan : "free",
          sms_enabled: smsEnabled,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      await supabase.from("profiles").update({ plan: status === "active" || status === "trialing" ? plan : "free" }).eq("user_id", userId);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      const { data: rows } = await supabase.from("subscriptions").select("user_id").eq("stripe_subscription_id", sub.id).single();
      if (rows) {
        await supabase.from("subscriptions").update({ status: "canceled", plan: "free", stripe_subscription_id: null }).eq("user_id", rows.user_id);
        await supabase.from("profiles").update({ plan: "free" }).eq("user_id", rows.user_id);
      }
      break;
    }
    default:
      break;
  }

  res.json({ received: true });
});

stripeRouter.post("/create-checkout", async (req, res) => {
  if (!stripe) return res.status(500).json({ error: "Stripe not configured" });
  const { priceId, userId, email, successUrl, cancelUrl } = req.body;
  if (!priceId || !userId || !email) return res.status(400).json({ error: "Missing params" });

  const { data: sub } = await supabase.from("subscriptions").select("stripe_customer_id").eq("user_id", userId).single();

  let customerId = sub?.stripe_customer_id;
  if (!customerId) {
    const cust = await stripe.customers.create({ email, metadata: { user_id: userId } });
    customerId = cust.id;
    await supabase.from("subscriptions").upsert({ user_id: userId, stripe_customer_id: customerId }, { onConflict: "user_id" });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl || `${process.env.FRONTEND_URL}/billing?success=true`,
    cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/pricing`,
  });

  res.json({ url: session.url });
});

stripeRouter.post("/create-portal", async (req, res) => {
  if (!stripe) return res.status(500).json({ error: "Stripe not configured" });
  const { customerId, returnUrl } = req.body;
  if (!customerId) return res.status(400).json({ error: "customerId required" });

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl || `${process.env.FRONTEND_URL}/billing`,
  });

  res.json({ url: session.url });
});
