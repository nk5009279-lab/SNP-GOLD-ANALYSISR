
export async function onRequest() {
  try {
    const response = await fetch("https://api.dharun.dev/v1/bullion", {
      headers: { Accept: "application/json" }
    });

    if (!response.ok) {
      throw new Error("Gold API request failed");
    }

    const result = await response.json();
    const rates = result.data?.rates ?? result.rates ?? [];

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
      throw new Error("Required gold or silver rates unavailable");
    }

    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_CONNECTED",
      source: "IBJA benchmark via India API",
      live: false,
      date: result.data?.date ?? null,
      session: "PM",
      data: {
        gold22: Number(gold22.perGram),
        gold24: Number(gold24.perGram),
        silver: Number(silver.perGram),
        gold22Pavan: Number(gold22.perGram) * 8,
        xauUsd: null,
        usdInr: null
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
      headers: { "Content-Type": "application/json" }
    });
  }
      }
