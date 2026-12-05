// Quick verification of Pexels photo IDs
const testIds = [
  // men
  1639729, 1342609, 297933, 842811, 1682100, 769749,
  // women
  1036623, 1055691, 1103842, 1382731,
  // unisex
  8285143, 8285141, 6311393,
  // polo
  1661179, 1540260, 1163770,
  // henley
  1300401, 3768167,
];

const results: { id: number; ok: boolean; status: number }[] = [];

for (const id of testIds) {
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=100`;
  try {
    const res = await fetch(url, { method: "HEAD" });
    results.push({ id, ok: res.ok, status: res.status });
    console.log(`${res.ok ? "✅" : "❌"} ${id} → ${res.status}`);
  } catch {
    results.push({ id, ok: false, status: 0 });
    console.log(`❌ ${id} → ERROR`);
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} OK`);
if (failed.length) {
  console.log("Failed IDs:", failed.map((r) => r.id).join(", "));
}
