const API = "/api";

export async function searchCity(q: string) {
  const res = await fetch(`${API}/weather/search?q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchForecast(lat: number, lng: number) {
  const res = await fetch(`${API}/weather/forecast?lat=${lat}&lng=${lng}`);
  if (!res.ok) throw new Error("Failed to fetch forecast");
  return res.json();
}

export async function getRulePreview(locationId: string) {
  const res = await fetch(`${API}/alerts/preview/${locationId}`);
  if (!res.ok) throw new Error("Failed to get preview");
  return res.json();
}

export async function createCheckout(priceId: string, userId: string, email: string) {
  const res = await fetch(`${API}/stripe/create-checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      priceId,
      userId,
      email,
      successUrl: `${window.location.origin}/billing?success=true`,
      cancelUrl: `${window.location.origin}/pricing`,
    }),
  });
  if (!res.ok) throw new Error("Failed to create checkout");
  const { url } = await res.json();
  return url;
}

export async function createPortalSession(customerId: string) {
  const res = await fetch(`${API}/stripe/create-portal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId,
      returnUrl: `${window.location.origin}/billing`,
    }),
  });
  if (!res.ok) throw new Error("Failed to create portal session");
  const { url } = await res.json();
  return url;
}
