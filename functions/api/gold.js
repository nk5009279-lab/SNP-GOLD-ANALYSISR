
export async function onRequest() {
  try {
    const [bullionRes, xauRes, fxRes] =
      await Promise.allSettled([
        fetch("https://api.dharun.dev/v1/bullion"),
        fetch("https://api.gold-api.com/price/XAU"),
        fetch("https://api.frankfurter.dev/v2/rate/USD/INR")
      ]);

    // INDIA GOLD DATA
    if (
      bullionRes.status !== "fulfilled" ||
      !bullionRes.value.ok
    ) {
      throw new Error("India gold API unavailable");
    }

    const bullion = await bullionRes.value.json();
    const rates = bullion.data?.rates ?? bullion.rates ?? [];

    const gold22 = rates.find(
      r => r.metal === "gold" && r.karat === "22K"
    );

    const gold24 = rates.find(
      r => r.metal === "gold" && r.karat === "24K"
    );

    const silver = rates.find(
      r => r.metal === "silver" && r.purity === "999"
    );

    if (!gold22 || !gold24 || !silver) {
      throw new Error("India gold rates unavailable");
    }

    // OTHER DATA
    let xauUsd = null;
    let usdInr = null;
    let fxDate = null;

    // XAU / USD
    if (
      xauRes.status === "fulfilled" &&
      xauRes.value.ok
    ) {
      const xau = await xauRes.value.json();

      if (
        xau.price != null &&
        Number.isFinite(Number(xau.price))
      ) {
        xauUsd = Number(xau.price);
      }
    }

    // USD / INR
    if (
      fxRes.status === "fulfilled" &&
      fxRes.value.ok
    ) {
      const fx = await fxRes.value.json();

      if (
        fx.rate != null &&
        Number.isFinite(Number(fx.rate))
      ) {
        usdInr = Number(fx.rate);
        fxDate = fx.date ?? null;
      }
    }

    // FINAL RESPONSE
    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_CONNECTED",
      live: false,
      date: bullion.data?.date ?? null,
      session: "PM",

      comexStatus: "PAUSED_QUOTA",

      data: {
        gold22: Number(gold22.perGram),
        gold24: Number(gold24.perGram),
        silver: Number(silver.perGram),
        gold22Pavan: Number(gold22.perGram) * 8,
        xauUsd,
        usdInr,
        fxDate,

        comexGold: null,
        comexMonth: null,
        comexTime: null,
        comexDelayed: null
      }
    }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_ERROR",
      message: error.message,
      live: false
    }), {
      status: 502,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }
    });
  }
}
