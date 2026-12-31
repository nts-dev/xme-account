import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The XME account page for companies. It runs on its own port (3003); the API is the User
// Management API in the main backend on port 4000, at /api/xme-user-management.
//   npm run dev       dev server on http://localhost:3003/xme-account/
//   npm run build     static files in dist/, served by Apache at https://xme.com.my/xme-account/
//   npm run preview   the built files on port 3003
// The dev and preview servers forward /three-api/xme-user-management to the backend, as Apache
// does online, so the browser sees one address and the sign-in cookie works the same as on xme.com.my.
// Which backend they use is UM_API_TARGET in .env.local (this PC only; never part of a build).
const apiProxy = (target) => ({
    "/three-api/xme-user-management": {
        target: target || "http://127.0.0.1:4000",
        rewrite: (path) => path.replace(/^\/three-api\//, "/api/"),
    },
});

export default defineConfig(({ mode }) => {
    const proxy = apiProxy(loadEnv(mode, import.meta.dirname, "UM_").UM_API_TARGET);
    return {
        base: "/xme-account/",
        plugins: [react()],
        server: { port: 3003, strictPort: true, proxy },
        preview: { port: 3003, strictPort: true, proxy },
    };
});
