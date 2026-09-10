import { useEffect, useState } from "react";

/* QR images live in Firestore at qr_links/current_qrs:
   { customer_qr_url, business_qr_url }. Publicly readable. Cached per session. */
let _cache = null;

export default function useQrLinks() {
  const [qr, setQr] = useState(_cache || { customer: null, business: null, loading: !_cache });

  useEffect(() => {
    if (_cache) return;
    let alive = true;
    (async () => {
      try {
        /* PERF: imported here rather than at module scope. A static import
           pulled the ~590 KB Firebase SDK into the chunk graph of every page,
           where Vite then modulepreloaded it and it competed for bandwidth
           with the LCP image. The fallback above covers the extra tick. */
        const { firestoreApi } = await import("../firebase");
        const { db, doc, getDoc } = await firestoreApi();
        const snap = await getDoc(doc(db, "qr_links", "current_qrs"));
        const d = snap.exists() ? snap.data() : {};
        const resolved = {
          customer: d.customer_qr_url || null,
          business: d.business_qr_url || null,
          loading: false,
        };
        _cache = resolved;
        if (alive) setQr(resolved);
      } catch (err) {
        console.error("qr_links fetch failed:", err);
        if (alive) setQr({ customer: null, business: null, loading: false });
      }
    })();
    return () => { alive = false; };
  }, []);

  return qr;
}
