
export async function onRequest() {
  const apiUrl = "https://api.dharun.dev/v1/bullion";

  try {
    const response = await fetch(apiUrl, {
      headers: { "Accept": "application/json" }
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error("Gold API request failed");
    }

    return new Response(
      JSON.stringify({
        project: "SNP GOLD ANALYSISR",
        status: "API_CONNECTED",
        source: "IBJA benchmark via India API",
        live: false,
        updateType: "Benchmark rates; checked every two hours",
        fetchedAt: new Date().toISOString(),
        data: result.data ?? result
      }),
      {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*"
        }
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        project: "SNP GOLD ANALYSISR",
        status: "API_ERROR",
        message: error.message,
        live: false
      }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        }
      }
    );
  }
}
