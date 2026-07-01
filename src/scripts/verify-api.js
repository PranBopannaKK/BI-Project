async function testAPI() {
  try {
    const res = await fetch("http://localhost:3000/api/analytics/executive");
    const data = await res.json();
    console.log("--- API RESPONSE AUDIT ---");
    console.log(JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("API Fetch Failed:", err.message);
  }
}
testAPI();
