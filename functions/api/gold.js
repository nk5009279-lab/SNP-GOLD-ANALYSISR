
export async function onRequest() {
  try {
    const [bullionResponse, xauResponse, fxResponse] =
      await Promise.allSettled([
        fetch("https://api.dharun.dev/v1/bullion"),
        fetch("https://api.gold-api.com/price/XAU"),
        fetch("https://api.frankfurter.dev/v2/rate/USD/INR")
      ]);

    if (
      bullionResponse.status !== "fulfilled" ||
      !bullionResponse.value.ok
    ) {
      throw new Error("India gold API unavailable");
    }

    const bullion = await bullionResponse.value.json();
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

    let xauUsd = null;
    let xauUpdatedAt = null;
    let usdInr = null;
    let fxDate = null;

    if (
      xauResponse.status === "fulfilled" &&
      xauResponse.value.ok
    ) {
      const xau = await xauResponse.value.json();

      if (Number.isFinite(Number(xau.price))) {
        xauUsd = Number(xau.price);
        xauUpdatedAt = xau.updatedAt ?? null;
      }
    }

    if (
      fxResponse.status === "fulfilled" &&
      fxResponse.value.ok
    ) {
      const fx = await fxResponse.value.json();

      if (Number.isFinite(Number(fx.rate))) {
        usdInr = Number(fx.rate);
        fxDate = fx.date ?? null;
      }
    }

    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_CONNECTED",
      source: {
        indiaGold: "IBJA benchmark via India API",
        internationalGold: "Gold API",
        currency: "Frankfurter"
      },
      live: false,
      date: bullion.data?.date ?? null,
      session: "PM",
      data: {
        gold22: Number(gold22.perGram),
        gold24: Number(gold24.perGram),
        silver: Number(silver.perGram),
        gold22Pavan: Number(gold22.perGram) * 8,
        xauUsd,
        xauUpdatedAt,
        usdInr,
        fxDate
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
