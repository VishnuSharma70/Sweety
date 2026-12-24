export async function api(path, method = "GET", data) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (res.status === 204) return;
  const result = await res.json();
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("auth/"))
      window.dispatchEvent(new Event("expired"));
    throw Error(result.error || "Request failed.");
  }
  return result;
}
