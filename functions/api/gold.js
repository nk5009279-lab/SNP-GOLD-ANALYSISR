export async function onRequest() {
  return new Response(
    JSON.stringify({
      project: "SNP GOLD ANALYSISR",
      status: "Backend Connected",
      goldData: "Waiting for verified data source",
      live: false
    }),
    {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }
    }
  );
}
