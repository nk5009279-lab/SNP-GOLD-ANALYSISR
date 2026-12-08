
export async function onRequest() {
  try {
    const [bullionRes, xauRes, fxRes, comexRes] =
      await Promise.allSettled([
        fetch("https://api.dharun.dev/v1/bullion"),
        fetch("https://api.gold-api.com/price/XAU"),
        fetch("https://api.frankfurter.dev/v2/rate/USD/INR"),
        fetch("https://api.goldprice.dev/v1/futures/XAU")
      ]);

    if (bullionRes.status !== "fulfilled" ||
        !bullionRes.value.ok) {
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

    let xauUsd = null;
    let usdInr = null;
    let comexGold = null;
    let comexMonth = null;
    let comexTime = null;
    let comexDelayed = null;
    let fxDate = null;

    if (xauRes.status === "fulfilled" && xauRes.value.ok) {
      const xau = await xauRes.value.json();
      if (Number.isFinite(Number(xau.price))) {
        xauUsd = Number(xau.price);
      }
    }

    if (fxRes.status === "fulfilled" && fxRes.value.ok) {
      const fx = await fxRes.value.json();
      if (Number.isFinite(Number(fx.rate))) {
        usdInr = Number(fx.rate);
        fxDate = fx.date ?? null;
      }
    }

    
let comexDebug = null;

if (comexRes.status === "fulfilled") {
  const raw = await comexRes.value.text();

  try {
    const comex = JSON.parse(raw);

    comexDebug = {
      httpStatus: comexRes.value.status,
      response: comex
    };

    if (Number.isFinite(Number(comex.price))) {
      comexGold = Number(comex.price);
      comexMonth = comex.contract_month ?? null;
      comexTime = comex.timestamp ?? null;
      comexDelayed = comex.delayed_minutes ?? 15;
    }
  } catch {
    comexDebug = {
      httpStatus: comexRes.value.status,
      response: raw.slice(0, 400)
    };
  }
} else {
  comexDebug = { error: "COMEX request failed" };
}


      if (Number.isFinite(Number(comex.price))) {
        comexGold = Number(comex.price);
        comexMonth = comex.contract_month ?? null;
        comexTime = comex.timestamp ?? null;
        comexDelayed = comex.delayed_minutes ?? 15;
      }
    }

    return new Response(JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "API_CONNECTED",
      live: false,
      date: bullion.data?.date ?? null,
      session: "PM",
      comexDebug,
      data: {
        gold22: Number(gold22.perGram),
        gold24: Number(gold24.perGram),
        silver: Number(silver.perGram),
        gold22Pavan: Number(gold22.perGram) * 8,
        xauUsd,
        usdInr,
        fxDate,
        comexGold,
        comexMonth,
        comexTime,
        comexDelayed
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
