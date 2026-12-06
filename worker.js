// Placeholder for CI hash-gate verification only.
// Intentionally NOT the accepted baseline; the gate must reject this file.
export default {
  async fetch() {
    return new Response("placeholder", { status: 200 });
  },
};
