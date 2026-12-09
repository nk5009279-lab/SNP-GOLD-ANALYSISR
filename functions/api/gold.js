
export async function onRequest() {
  const jsonHeaders = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  function validPrice(value) {
    const n = Number(value);
    return value !== null &&
      value !== undefined &&
      value !== "" &&
      Number.isFinite(n) &&
      n > 0
      ? n
      : null;
  }

  try {
    const [bullionRes, xauRes, fxRes] =
      await Promise.allSettled([
        fetch("https://api.dharun.dev/v1/bullion", {
          cache: "no-store"
        }),
        fetch("https://api.gold-api.com/price/XAU", {
          cache: "no-store"
        }),
        fetch("https://api.frankfurter.dev/v2/rate/USD/INR", {
          cache: "no-store"
        })
      ]);

    // INDIA BULLION DATA
    if (
      bullionRes.status !== "fulfilled" ||
      !bullionRes.value.ok
    ) {
      throw new Error("India gold API unavailable");
    }

    const bullion = await bullionRes.value.json();
    const rates = bullion.data?.rates ?? bullion.rates ?? [];

    if (!Array.isArray(rates)) {
      throw new Error("Invalid bullion API response");
    }

    const gold22Row = rates.find(
      r => r.metal === "gold" && r.karat === "22K"
    );

    const gold24Row = rates.find(
      r => r.metal === "gold" && r.karat === "24K"
    );

    const silverRow = rates.find(
      r => r.metal === "silver" && r.purity === "999"
    );

    const gold22 = validPrice(gold22Row?.perGram);
    const gold24 = validPrice(gold24Row?.perGram);
    const silver = validPrice(silverRow?.perGram);

    if (gold22 === null || gold24 === null || silver === null) {
      throw new Error("Invalid or missing India gold prices");
    }

    // XAU / USD
    let xauUsd = null;

    if (
      xauRes.status === "fulfilled" &&
      xauRes.value.ok
    ) {
      try {
        const xau = await xauRes.value.json();
        xauUsd = validPrice(xau.price);
      } catch {
        xauUsd = null;
      }
    }

    // USD / INR
    let usdInr = null;
    let fxDate = null;

    if (
      fxRes.status === "fulfilled" &&
      fxRes.value.ok
    ) {
      try {
        const fx = await fxRes.value.json();
        usdInr = validPrice(fx.rate);
        fxDate = usdInr !== null ? fx.date ?? null : null;
      } catch {
        usdInr = null;
      }
    }

    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_CONNECTED",
      dataStatus:
        xauUsd !== null && usdInr !== null
          ? "ALL_SOURCES_OK"
          : "PARTIAL_DATA",
      live: false,
      date: bullion.data?.date ?? null,
      session: "PM",
      comexStatus: "PAUSED_QUOTA",

      sourceStatus: {
        indiaBullion: "OK",
        xauUsd: xauUsd !== null ? "OK" : "UNAVAILABLE",
        usdInr: usdInr !== null ? "OK" : "UNAVAILABLE",
        comex: "PAUSED_QUOTA"
      },

      data: {
        gold22,
        gold24,
        silver,
        gold22Pavan: gold22 * 8,
        xauUsd,
        usdInr,
        fxDate,
        comexGold: null,
        comexMonth: null,
        comexTime: null,
        comexDelayed: null
      }
    }), {
      headers: jsonHeaders
    });

  } catch (error) {
    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_ERROR",
      message: error.message,
      live: false
    }), {
      status: 502,
      headers: jsonHeaders
    });
  }
}
