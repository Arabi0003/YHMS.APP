// The maintenance app uses plain CSS. An explicit config stops Next.js from walking up and loading the
// HMS repo's Tailwind PostCSS config (and its node_modules) from the parent folder.
const config = { plugins: {} };
export default config;
