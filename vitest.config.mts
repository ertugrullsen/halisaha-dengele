import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // tsconfig.json'daki "@/*" yol eşlemesini kullan.
    tsconfigPaths: true,
  },
  test: {
    // Şimdilik yalnızca saf TypeScript fonksiyonları test ediliyor.
    // Bileşen testleri eklenince jsdom ortamı gerekecek.
    environment: "node",
  },
});
